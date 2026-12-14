// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LeaveCalculator } from "./LeaveCalculator";

const KEY = "kosovo-leave-calculator:v1";

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2025, 2, 15, 12, 0, 0)); // 15.03.2025
  window.localStorage.clear();
  window.localStorage.setItem(
    KEY,
    JSON.stringify({
      settings: { startDate: "2024-01-01", workWeek: 5, yearMode: "startDate", carryoverMonths: 6 },
      absences: [{ id: "x1", type: "annual", start: "2024-07-01", end: "2024-07-12" }],
    }),
  );
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

function typeDate(label: RegExp, value: string, scope: HTMLElement = document.body) {
  const input = within(scope).getByLabelText(label);
  fireEvent.change(input, { target: { value } });
  fireEvent.blur(input);
}

describe("LeaveCalculator (UI smoke test)", () => {
  it("renders saved data in Albanian", () => {
    render(<LeaveCalculator />);
    expect(screen.getByRole("heading", { name: "Përmbledhje e pushimit vjetor" })).toBeTruthy();
    const years = screen.getByRole("table", { name: /Ditët e pushimit vjetor/ });
    expect(within(years).getByText("Viti 1")).toBeTruthy();
    expect(within(years).getByText("01.01.2024 – 31.12.2024")).toBeTruthy();
    // 10 working days used of 20 in year 1, deadline 30.06.2025
    expect(screen.getByText("10 ditë skadojnë më 30.06.2025")).toBeTruthy();
    expect((screen.getByLabelText(/Data e fillimit të punës/) as HTMLInputElement).value).toBe("01.01.2024");
  });

  it("adds, edits and deletes an absence and saves to localStorage", () => {
    render(<LeaveCalculator />);
    const form = screen.getByRole("form", { name: "Shto mungesë" });
    fireEvent.change(within(form).getByLabelText("Lloji"), { target: { value: "sick" } });
    typeDate(/^Data e fillimit\s*\*?$/, "03.03.2025", form);
    typeDate(/^Data e mbarimit/, "05.03.2025", form);
    expect(within(form).getByText("3 ditë pune në këtë periudhë")).toBeTruthy();
    act(() => {
      fireEvent.click(within(form).getByRole("button", { name: "Shto mungesën" }));
    });

    const saved = JSON.parse(window.localStorage.getItem(KEY)!);
    expect(saved.absences).toHaveLength(2);
    expect(saved.absences[1]).toMatchObject({ type: "sick", start: "2025-03-03", end: "2025-03-05" });

    const list = screen.getByRole("list", { name: "Lista e mungesave" });
    expect(within(list).getByText("Pushim mjekësor")).toBeTruthy();

    // Edit
    act(() => {
      fireEvent.click(screen.getByRole("button", { name: "Ndrysho: Pushim mjekësor, 03.03.2025 – 05.03.2025" }));
    });
    // Opens in a modal dialog
    const dialog = screen.getByRole("dialog", { name: "Ndrysho mungesën" });
    const editForm = within(dialog).getByRole("form", { name: "Ndrysho mungesën" });
    expect((within(editForm).getByLabelText(/^Data e fillimit\s*\*?$/) as HTMLInputElement).value).toBe("03.03.2025");
    typeDate(/^Data e mbarimit/, "04.03.2025", editForm);
    act(() => {
      fireEvent.click(within(editForm).getByRole("button", { name: "Ruaj ndryshimet" }));
    });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(JSON.parse(window.localStorage.getItem(KEY)!).absences[1].end).toBe("2025-03-04");

    // Delete
    vi.spyOn(window, "confirm").mockReturnValue(true);
    act(() => {
      fireEvent.click(screen.getByRole("button", { name: "Fshi: Pushim mjekësor, 03.03.2025 – 04.03.2025" }));
    });
    expect(JSON.parse(window.localStorage.getItem(KEY)!).absences).toHaveLength(1);
  });
});

describe("LeaveCalculator: 2026 summer leave entered through the form", () => {
  it("shows 10 + 6 working days, weekends excluded", () => {
    vi.setSystemTime(new Date(2026, 11, 14, 12, 0, 0));
    window.localStorage.setItem(
      KEY,
      JSON.stringify({ settings: { startDate: "2024-01-01", workWeek: 5, yearMode: "startDate", carryoverMonths: 6 }, absences: [] }),
    );
    render(<LeaveCalculator />);
    for (const [from, to, preview] of [
      ["27.07.2026", "07.08.2026", "10 ditë pune në këtë periudhë"],
      ["02.09.2026", "09.09.2026", "6 ditë pune në këtë periudhë"],
    ]) {
      const form = screen.getByRole("form", { name: "Shto mungesë" });
      typeDate(/^Data e fillimit\s*\*?$/, from, form);
      typeDate(/^Data e mbarimit/, to, form);
      expect(within(form).getByText(preview)).toBeTruthy();
      act(() => {
        fireEvent.click(within(form).getByRole("button", { name: "Shto mungesën" }));
      });
    }
    const list = screen.getByRole("list", { name: "Lista e mungesave" });
    // Each card shows the days counted and the leave year they were charged to
    expect(within(list).getByText("10 ditë")).toBeTruthy();
    expect(within(list).getByText("6 ditë")).toBeTruthy();
    expect(within(list).getByText("Viti 3: 10")).toBeTruthy();
    expect(within(list).getByText("Viti 3: 6")).toBeTruthy();
    const years = screen.getByRole("table", { name: /Ditët e pushimit vjetor/ });
    const row2026 = within(years).getByText("01.01.2026 – 31.12.2026").closest("tr")!;
    const cells = within(row2026).getAllByRole("cell").map((c) => c.firstChild?.textContent);
    // period, entitled, used, remaining, expired, valid until
    expect(cells.slice(1, 5)).toEqual(["20", "16", "4", "0"]);
  });
});

describe("LeaveCalculator: add from the floating button (phones)", () => {
  it("opens the add form in a modal and closes it after saving", () => {
    render(<LeaveCalculator />);
    act(() => {
      fireEvent.click(screen.getByRole("button", { name: "Shto mungesë" }));
    });
    const dialog = screen.getByRole("dialog", { name: "Shto mungesë" });
    typeDate(/^Data e fillimit\s*\*?$/, "10.03.2025", dialog);
    typeDate(/^Data e mbarimit/, "10032025", dialog); // phone keypad: digits only
    act(() => {
      fireEvent.click(within(dialog).getByRole("button", { name: "Shto mungesën" }));
    });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(JSON.parse(window.localStorage.getItem(KEY)!).absences).toHaveLength(2);
  });
});

describe("LeaveCalculator: backup", () => {
  it("exports the saved data as a JSON download", async () => {
    let blob: Blob | null = null;
    const create = vi.fn((b: Blob) => {
      blob = b;
      return "blob:test";
    });
    Object.assign(URL, { createObjectURL: create, revokeObjectURL: vi.fn() });
    const click = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});
    render(<LeaveCalculator />);
    act(() => {
      fireEvent.click(screen.getByRole("button", { name: "Eksporto të dhënat si skedar JSON" }));
    });
    expect(click).toHaveBeenCalled();
    const data = JSON.parse(await blob!.text());
    expect(data).toMatchObject({ app: "kosovo-leave-calculator", version: 1, settings: { startDate: "2024-01-01" } });
    expect(data.absences).toHaveLength(1);
    expect(screen.getByText("Skedari u shkarkua.")).toBeTruthy();
  });

  it("imports a backup after confirmation and replaces the data", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    render(<LeaveCalculator />);
    const backup = {
      app: "kosovo-leave-calculator",
      version: 1,
      exportedAt: "2026-12-14T10:00:00.000Z",
      settings: { startDate: "2023-05-01", workWeek: 5, yearMode: "startDate", carryoverMonths: 6 },
      absences: [
        { id: "b1", type: "annual", start: "2024-08-05", end: "2024-08-16" },
        { id: "b2", type: "marriage", start: "2024-09-02", end: "2024-09-06" },
      ],
    };
    const file = new File([JSON.stringify(backup)], "pushimet.json", { type: "application/json" });
    await act(async () => {
      fireEvent.change(screen.getByTestId("backup-file"), { target: { files: [file] } });
    });
    expect(await screen.findByText("Të dhënat u importuan: 2 mungesa.")).toBeTruthy();
    const saved = JSON.parse(window.localStorage.getItem(KEY)!);
    expect(saved.settings.startDate).toBe("2023-05-01");
    expect(saved.absences.map((a: { id: string }) => a.id)).toEqual(["b1", "b2"]);
    expect((screen.getByLabelText(/Data e fillimit të punës/) as HTMLInputElement).value).toBe("01.05.2023");
  });

  it("refuses a file that is not a backup and keeps the data", async () => {
    render(<LeaveCalculator />);
    const file = new File([JSON.stringify({ hello: "world" })], "x.json", { type: "application/json" });
    await act(async () => {
      fireEvent.change(screen.getByTestId("backup-file"), { target: { files: [file] } });
    });
    expect(await screen.findByText("Ky skedar nuk është kopje rezervë e këtij llogaritësi.")).toBeTruthy();
    expect(JSON.parse(window.localStorage.getItem(KEY)!).absences).toHaveLength(1);
  });
});
