# Leave rules used by the calculator

This file lists every rule the calculator applies, the article it comes from, and every assumption made where the law is silent or unclear. All numbers live in [`lib/leave/rules.ts`](../lib/leave/rules.ts). The engine is in [`lib/leave/calculate.ts`](../lib/leave/calculate.ts).

> Only for information. This is not legal advice.

## Legal sources

| Source | Status (checked 14.12.2026) |
|---|---|
| **Ligji Nr. 03/L-212 i Punës**, Official Gazette No. 90, 01.12.2010. [gzk.rks-gov.net, ActID 2735](https://gzk.rks-gov.net/ActDocumentDetail.aspx?ActID=2735) | In force. The Gazette shows no act that repeals or replaces it, and no new Labour Law has been adopted. |
| Amended by **Ligji Nr. 08/L-142** (GZ 18/2024, 23.08.2024). Subject: minimum wage, benefits set at the minimum wage, income-tax brackets. | **Assumed not to touch the leave articles.** The full text was not read; this is inferred from the title. |
| Amended by **Ligji Nr. 08/L-283** (GZ 23/2024, 26.12.2024). Subject: aligning special laws with the Law on Misdemeanours 05/L-087. | **Assumed to change only the fines.** The full text was not read. |
| **Ligji Nr. 03/L-064 për Festat Zyrtare** (GZ 30/2008). [ActID 2539](https://gzk.rks-gov.net/ActDetail.aspx?ActID=2539) | In force. The only amendment listed is 03/L-089 (2008, an omnibus law); the holiday list in Art. 2 still matches the official 2024 and 2025 calendars. |
| Constitutional Court judgment **KO158/23** (2024) | Turned up in the search, but could not be read. **Not checked.** |

## Annual leave (pushimi vjetor)

| Rule | Article | How it is applied |
|---|---|---|
| At least 4 weeks = **20 working days** per year | 32(1) | Base entitlement for every leave year. |
| **+1 day per 5 years** of work experience | 32(2) | Experience = prior experience (years + months, an input) + full months worked at this employer. See *Assumption A3* for timing. |
| **At least 30 working days** for jobs with harmful conditions | 32(3) | A toggle. The total is `max(20 + extras, 30)`. |
| **+2 days** for mothers with a child under 3, single parents, persons with disabilities | 32(4) | Three toggles. They do not stack: at most +2. |
| Holidays on working days are **not counted** as leave | 34(1) | Holidays and Art. 4 substitute days are skipped (see *Holidays*). |
| Sick days during annual leave are **not counted** as annual leave | 34(2) | If a *sick* or *work-injury* entry covers a day of annual leave, the day is not charged. |
| Right to **use** leave starts after **6 months** of continuous work | 35 | Leave before that date is allowed but gets a warning. |
| **1.5 working days per month** if 6 months are not complete, or employment ended before the right arose | 36 | Used for (a) the first year in calendar-year mode, (b) "earned so far" in the current leave year, (c) "days payable if employment ended today". |
| Leave can be split; one part must be **≥ 10 consecutive working days** | 37(5) | Warns for each finished leave year with annual leave but no such block. Gives an info note for the current year. |
| The rest must be used **by 30 June** of the next year | 37(6) | Deadline in calendar-year mode. For start-date mode, see *Assumption A2*. |
| Unused leave is paid in cash **only when employment ends** | 32(5), 38 | Shows "days payable if employment ended today". |

### Leave years

- **Start-date mode (default).** Year 1 runs from the start date to the day before the first anniversary, year 2 follows, and so on. Each year gets the full entitlement. Year 1 can be used from month 6 on (Art. 35).
- **Calendar-year mode ("Viti kalendarik (sipas ligjit)").** Years run from 1 January to 31 December. The first year is pro-rated: `min(full entitlement, 1.5 × full months worked in that year)`. There is no pro-rating if employment started on 1 January. Deadline: 30 June of the next year.
- **Oldest balance first.** Each leave day is charged to the oldest year whose balance is still valid on that day: on or after the year's start, and on or before its deadline. A day may be split across two balances when a half day is left over.
- **Expired.** After its deadline, a year's unused days count as *expired*.
- **Over the balance.** If no valid balance is left, the day is still recorded. It is charged to the leave year that contains it and flagged as *over the balance*, so that year's "remaining" goes negative.

## Other leave types

These are tracked separately and **never reduce annual leave**. Days are counted as working days, with weekends and holidays excluded.

| Type | Rule | Article | Check |
|---|---|---|---|
| Pushim mjekësor (sick leave) | Up to 20 working days a year at 100%, paid by the employer | 59(1) | Warns when a **calendar year** has more than 20. |
| | Medical certificate | 54(4) | Info note for entries longer than 3 calendar days. The law says the employer **may** ask for one; it is not automatic. |
| Lëndim/sëmundje në punë (work injury) | 70% pay, 10–90 working days | 59(3–4) | Warns above 90. Overrides annual leave like sick leave. |
| Martesë (marriage) | 5 paid days | 39(1.1) | Warns when one entry exceeds 5 working days. |
| Vdekje e familjarit (death of a close family member) | 5 paid days | 39(1.2), 3(1.16) | Same, 5. |
| Lindje e fëmijës (birth of a child) | 3 paid days | 39(1.3) | Same, 3. See *Assumption A9*. |
| Dhurim gjaku (blood donation) | 1 paid day | 39(1.5) | Same, 1. |
| Pushim i lehonisë (maternity) | 12 months: 6 at 70% (employer), 3 at 50% of the average wage (Government), 3 optional unpaid; may start up to 45 days before the birth | 49 | Shows the three phases with dates. Warns above 12 months. |
| Pushim i atësisë (paternity) | 2 paid days + 2 weeks unpaid, until the child turns 3 | 50(2) | Info note when an entry exceeds 2 working days. |
| Pa pagesë (unpaid) | With the employer's approval; employment rights are suspended | 40 | Info note. |
| Tjetër (other) | From a contract or collective agreement | 39(1.4) | No limit. |

## Holidays

The list follows Law 03/L-064, Art. 2.1: 1 and 2 January, 7 January (Orthodox Christmas), 17 February, 9 April, 1 May, 9 May, Catholic and Orthodox **Easter Monday**, the **first day** of Bajrami i Madh and of Bajrami i Vogël, and 25 December.

- **Naming.** In Kosovo's official holiday calendars, **Bajrami i Madh = Fitër Bajrami (Eid al-Fitr)** and **Bajrami i Vogël = Kurban Bajrami (Eid al-Adha)**.
- **Art. 4 (weekends).** A holiday on a Saturday or Sunday gives a day off on the next working day. This matches the official 2024 calendar: 7 January (Sun) → 8 January, 17 February (Sat) → 19 February, 16 June (Sun) → 17 June.
- **Easter Mondays** are computed with the standard Gregorian and Julian Easter algorithms. They are exact, and a unit test recomputes them to check the table.
- **Bajram dates.** The table covers 2020–2035 in [`lib/leave/holidays.ts`](../lib/leave/holidays.ts).

  | Years | Source | Marked |
  |---|---|---|
  | 2024, 2025 | Official government holiday calendars ([2024](https://bqk-kos.org/wp-content/uploads/2024/11/Kalendari-festave-zyrtare-_-2024.pdf), [2025](https://bqk-kos.org/wp-content/uploads/2025/01/Kalendari-i-festave-2025.pdf)) | confirmed |
  | 2022, 2026 | Ministry of Education school-calendar instructions (konsultimet.rks-gov.net) and news reports | confirmed (no official holiday calendar found) |
  | 2020, 2021, 2023 | News reports and timeanddate.com only | confirmed (weakly sourced, see A8) |
  | 2027 | Diyanet 2027 calendar | **estimated** |
  | 2028–2035 | Astronomical Hijri calendar | **estimated** (may be ±1 day) |

- **Outside 2020–2035** there is no holiday data. Absences in those years get a warning, and holidays in them are not subtracted.

## Assumptions

| # | Assumption | Why |
|---|---|---|
| A1 | Leave is counted in **working days, Monday–Friday** by default. A setting switches to a 6-day week (Monday–Saturday). | The law speaks of working days but does not define the week. |
| A2 | In start-date mode, unused days **expire 6 months after the leave year ends** (configurable, 0–60 months). | Mirrors "30 June of the next year" for calendar years (Art. 37(6)). |
| A3 | The +1 day per 5 years applies to the **leave year in which the 5-year mark is reached** (before its last day). With no prior experience, in start-date mode this is year 6, which starts on the 5th anniversary. With prior experience or in calendar-year mode, the mark can fall mid-year; the whole year then gets the extra day. | The law does not say how to handle a mark reached mid-year. This reading favours the employee. |
| A4 | The Art. 32(4) toggles and the harmful-conditions toggle apply to **all** leave years. | The calculator does not store dates for these situations (e.g. the child's birthday). |
| A5 | Art. 36 is applied as 1.5 days per **full** month (e.g. 15.03 → 14.04). Half days are kept (13.5). | The law says "per calendar month"; counting full months is the cautious reading. |
| A6 | Sick-leave and work-injury days **replace** annual leave on the days they overlap. Other leave types that overlap annual leave only produce a warning; the annual day still counts. | Art. 34(2) mentions only illness. |
| A7 | The 20-day sick-leave limit is counted per **calendar year**. The 10-day block is checked inside each **leave year** (by date, not by which balance was charged). | Art. 59(1) says "per year"; Art. 37(5) says "in the year". |
| A8 | Art. 4 substitute days: one per weekend holiday, on the next Monday–Friday that is not already a holiday or substitute. Two holidays on the same date give **one** day off. This is confirmed for both Easter Mondays on 21.04.2025. For 1–2 January on a weekend the rule gives **two** substitute days (e.g. 3 and 4 January 2022); one third-party source lists only 3 January for 2022, so this is **not confirmed**. | Literal reading of Art. 4. |
| A9 | "Birth of a child" (Art. 39(1.3)) uses **3 days**. Art. 50(2) separately gives fathers **2 paid days**. The two articles overlap; the calculator shows both rules and does not merge them. | The law is inconsistent here. |
| A10 | For a 6-day week, Art. 4 still treats Saturday as a weekend for holidays: a holiday on Saturday is a day off **and** gives a substitute Monday. | Art. 4 names Saturday and Sunday explicitly. |
| A11 | Unpaid leave (Art. 40) does **not** reduce service time or the 6-month period. | Art. 35 says unpaid leave does not interrupt the 6 months. Suspension under Art. 40 is not modelled. |
| A12 | "Earned so far" and "payable today" count only leave days up to today. Planned future leave is ignored for these two figures but does reduce the balances in the table. | Pay-out happens at the end of employment. |
| A13 | The leave years shown run up to today, or up to the last planned absence if that is later. | |

## Not verified

- Which articles 08/L-142 and 08/L-283 change in Law 03/L-212. The leave articles are assumed unchanged.
- Constitutional Court judgment KO158/23.
- Bajram dates for 2020, 2021 and 2023 against an official calendar. The 2022 Kurban Bajram date (09.07; one source says 10.07).
- Substitute days actually given in 2021 and in January 2022.
- All Bajram dates from 2027 on. Update them each year from the Government's calendar, which the Holidays Commission issues by the end of October (Law 03/L-064, Art. 5.3).
