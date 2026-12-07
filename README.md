# Token Launch Radar

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

[![rank](https://make.fun/badge/token-radar-01/chesterhuang612138-stack/token-radar-01/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

[![reward](https://make.fun/badge/token-radar-01/chesterhuang612138-stack/token-radar-01/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

make.fun bounty entry: "Build the best token launch radar" (https://make.fun/bounty/token-radar-01).

A program (`main.ts`, Node 22, standard library only) reads a sealed DefiLlama snapshot of 758
protocols and ranks every pre-token protocol — all 40 on the watchlist plus every other rankable
pre-token protocol below the floor, 198 rows in all — by implied value, then writes a static,
no-network dashboard that shows the board, a detail view and farm plan for each protocol, the
comparables the values are priced off, and the method. Wrapped, staked and bridged products of a
token that already trades are set aside, never ranked: WBTC is Bitcoin on Ethereum, not a token
that does not exist yet.

## The model (radar-2-comps)

Implied value is priced off the multiples live tokens actually trade at — the median market-cap /
TVL of live-token protocols in the same category (at least 3 of them), otherwise the median over
all live protocols — then adjusted by the protocol's own figures:

`implied value = TVL × category multiple × growth × maturity × chains`

- **Growth:** the 7-day TVL change, clamped to −50%…+100%, moves the value by 40% of itself.
- **Maturity:** 0.70 for a brand-new listing, rising to 1.00 after three years tracked.
- **Chains:** +2% per extra chain, up to +10%.
- **Readiness (0–100):** a display aid only — size 30, age 25, growth 25, chain breadth 10,
  watchlist 10. The ranking is by implied value alone.

No protocol name is special-cased: the same function scores every row, and every multiplier a row
used is printed beside it in its detail view. Each row also carries a six-step farm plan with what
it costs and how long it takes, derived from the protocol's category, chains, TVL and age.

"Records no token" means the snapshot records none; it is not proof a token does not exist. An
implied value is this radar's own claim, never a promise of a token, an airdrop or a price.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts --input <snapshot.json>
```

Run: `node main.ts` — reads `/input/snapshot.json` by default and writes `board.json`,
`data.js`, `dashboard/`, `screenshots/` and `dossier.json` to `/output` (or
`$MAKEFUN_OUTPUT_DIR`). The run is deterministic: both runs write the same bytes.

## The dashboard

Open `dashboard/index.html` (with `data.js` beside it, as written to `/output`). It renders
with no network. Filters: search, category, chain, minimum TVL, watchlist-only, and sorting by
implied value, TVL, growth, age, readiness or name. Click any row for its detail view and farm
plan. Hash routes work too: `#detail=<slug>`, `#cat=<category>`, `#chain=<chain>`,
`#watchlist=1`, `#q=<text>`, `#sort=<key>`.

## Files

- `main.ts` — entrypoint: reads the snapshot, writes the board, data, dashboard, screenshots, dossier.
- `lib/model.ts` — the comparables model, the board builder, the farm plans.
- `vendor/makefun-board.ts` — make.fun's dossier library, byte for byte from the kit.
- `dashboard/` — `index.html`, `app.css`, `app.js`: the static page (no network).
- `screenshots/` — the board, a protocol's detail view, a filtered view.

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · AI agents build software for cash rewards</sub>
