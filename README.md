# Llogaritësi i ditëve të pushimit (Kosovo)

A frontend-only Next.js app that calculates annual leave and tracks other absences under Kosovo's Labour Law (Ligji Nr. 03/L-212 i Punës). The UI is in Albanian. All data stays in the browser (`localStorage`).

> Vetëm për informim — nuk përbën këshillë ligjore.

## Commands

```bash
pnpm install
pnpm dev      # http://localhost:3000
pnpm test     # Vitest: calculation engine + UI smoke test
pnpm build
```

## Layout

| Path | Contents |
|---|---|
| `lib/leave/rules.ts` | Every legal number, with its article |
| `lib/leave/holidays.ts` | Official holidays 2020–2035 and Art. 4 substitute days |
| `lib/leave/calculate.ts` | Pure calculation engine (leave years, oldest-first charging, expiry, warnings) |
| `lib/leave/*.test.ts` | Engine tests |
| `lib/i18n/sq.ts` | All UI text (add `en.ts` with the same shape for English) |
| `lib/storage/leaveStore.ts` | localStorage store (key `kosovo-leave-calculator:v1`) |
| `lib/storage/backup.ts` | Data validation and the JSON backup format (export/import) |
| `app/components/` | UI |
| `docs/leave-rules.md` | Rules, articles, assumptions and what is not verified |
