# Poker Night Tracker

A Poker Night Tracker web app.

## Stack

- Next.js 14 (App Router), TypeScript, Tailwind CSS
- Supabase (auth + postgres + realtime)

## Game Rules

- $15 buy-in = 2,250 chips. Chip-to-dollar rate: $15/2250
- Supports up to 10 players per group
- Players enter FINAL chip counts. App deducts buy-in (and any add-on buy-ins) to calculate net profit/loss
- Settlement logic follows Splitwise-style minimized transfers

## Data & State

- All sessions persist in Supabase. Leaderboard is all-time cumulative.
- Use Supabase Row Level Security for multi-group support later
- Never use localStorage for app state - everything goes through Supabase

## Development

- Run `npm run lint` and `npm run build` to verify changes before committing

## Verification

- After any component change, run `npm run build` to verify no type errors
- After any Supabase migration, run `supabase db push` and check for errors
- After modifying settlement logic, run the test suite: `npm test -- -t settlement` (vitest; plain `npm test` runs everything incl. stats)
