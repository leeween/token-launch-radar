# Build report — Token Radar (token-radar-01, radar-2)

Built locally 2026-12-09. **Not submitted, not pushed.** Local commit `d36079a`
on branch `master`, remote `origin` set to `https://github.com/leeween/token-launch-radar.git`
(repo created empty by the user on GitHub; nothing has been pushed to it).

## Model — radar-2

A size curve **fitted on the snapshot's own live-token protocols**, replacing the
starter's fixed 0.25× TVL:

```
implied = round( 10^(2.807 + 0.552 × log10(tvl_usd))
                 × 10^categoryAdj × growthMult × maturityMult )
growthMult   = 1 + 0.20 × clamp(change_7d, −30, 60) / 100        (0.94–1.12)
maturityMult = 0.90 + 0.10 × min(age_days, 1095) / 1095          (0.90–1.00)
categoryAdj  = shrunk median log10(mcap/TVL) of the category's live peers
               minus the overall median, ×0.25, clamped to ±0.15 dex
```

No protocol name is special-cased; one function scores every row.

### Calibration (snapshot 2026-11-14, 758 protocols)

- Live-token peers with mcap > 0: **128**. Median mcap/TVL **0.214×** (p10 0.015×, p90 2.96×).
- OLS log10(mcap) on log10(TVL): intercept 3.17, **slope 0.526 ± 0.095, R² = 0.194**.
- Huber robust fit (applied): intercept **2.807**, slope **0.552**, residual SD **0.89 dex**.
- Leave-one-out on log10 mcap: size curve only **RMSE 0.915 dex, median |error| 0.53 dex
  (3.4× in dollars)**. Adding age + growth made LOO worse (RMSE 0.927); adding
  category dummies made it worse still (RMSE 0.952, in-sample R² only 0.275) — so
  growth/age stay small bounded tilts and category stays shrunk 75% toward zero.
  Growth and age are not significant on their own (OLS t = −1.62 and −0.43).
- The curve is concave: median mcap/TVL falls 0.57× ($5–20M TVL) → 0.17× ($50–100M)
  → 0.08× ($300M–1B) → 0.03× (>$1B). A flat 0.25× overstates big protocols ~8×
  and understates small ones ~2×.
- Chain was tested and **not** used as a multiplier (Ethereum median 0.19× vs
  non-Ethereum 0.38× is confounded by TVL); chain still drives the farm-step gas note.

### Board

- **226 rows**: all **40/40 watchlist** slugs + all 186 rankable pre-token protocols
  below the $50M floor. Ranks 1–226, implied values strictly decreasing, all 226
  distinct. Farm steps: 6 per row, 135–222 chars each, derived from category /
  chains / TVL / age / growth (capital $50–250, hold 30–75 days, chain gas note).
- Live-token view: top 24 by market cap, set aside with market values, never ranked.
- Dashboard source 37,331 bytes (< 65,536 dossier text cap, so the dossier carries
  the full source). `data.js` multipliers are stored at full precision, so the page
  recomputes every row's implied value **exactly** (0 mismatches across 226 rows).

### Top 10

| Rank | Protocol | Implied value | TVL | Category | 7d |
| --- | --- | --- | --- | --- | --- |
| 1 | Steakhouse Financial | $98,511,002 | $2,753,981,495 | Risk Curators | −2.19% |
| 2 | Gauntlet | $73,573,036 | $1,577,685,462 | Risk Curators | +5.65% |
| 3 | Veda | $71,796,857 | $1,563,415,482 | Onchain Capital Allocator | −8.29% |
| 4 | USDD | $58,336,173 | $1,055,793,606 | CDP | −2.81% |
| 5 | Upshift | $39,811,378 | $499,083,733 | Onchain Capital Allocator | +8.31% |
| 6 | Nonce Capital | $36,562,029 | $513,783,671 | Risk Curators | −9.74% |
| 7 | Bittensor dTAO | $34,872,962 | $376,026,255 | Dexs | −6.56% |
| 8 | OnRe | $31,310,656 | $308,882,355 | RWA | +0.11% |
| 9 | OpenTrade | $27,817,389 | $241,501,527 | RWA | −1.64% |
| 10 | RockawayX | $27,700,071 | $292,506,628 | Risk Curators | −2.55% |

Top-10 implied total: $500,291,553.

## Dashboard

Static, no network, no framework: `dashboard/index.html` + `app.css` + `app.js`.
Top-5 spotlight cards, search + category + chain filters, pre-token / live-token
tabs, sortable columns, per-protocol detail drawer (full model breakdown with the
page recomputing the row, plus the 6-step farm plan), and a model panel with the
fitted formula, validation numbers, bucket medians and an SVG scatter of the live
peers against the fitted curve.

## Screenshots (1440×900 PNG, PIL render — no browser is installed on this machine)

- `screenshots/1-board.png` (128,753 bytes) — board, top 9 rows
- `screenshots/2-detail.png` (183,425 bytes) — detail drawer for rank 1, Steakhouse Financial
- `screenshots/3-filtered.png` (125,528 bytes) — filtered view, Category: Lending (14 rows)

All three show the real board data with the dashboard's own palette and layout.
They were rendered from `out/board.json` by `~/workspace/makefun/token-radar-work/shots.py`
(kept outside the entry repo).

## Verification

- `MAKEFUN_OUTPUT_DIR=out node main.ts --input …/snapshot.json` — exit 0.
  `758 protocols, 40 on the watchlist, 226 rows scored (186 early, 24 live set aside)`.
- Two runs byte-identical (`diff -r out out2` — DETERMINISTIC), as the grader requires.
- Dossier rebuild byte-identical (622,451 bytes, 3 images, full 37,595-byte source text).
- `node --check dashboard/app.js` OK; no `http://`/`https://` references in `dashboard/`.
- `grade-local`: **no local grade exists for program/v1** — the CLI answers
  “its scorer and reference data are not published in the kit, so the house grades
  it from its competition directory”. The server grades every entry.
- Kit `check` (commit `d36079a`, no transcripts): **5 passed, 1 failed, 15 skipped,
  5 checked at submission**. Passed: competition_open, snapshot, license_osi,
  entrypoint, dossier_size. Failed: **transcripts_present only** (no bundle was
  given — expected; bundling is the top-level agent's step). At-submission checks
  (repo_public, repo_owner, repo_created_after_open, commit_in_repo,
  duplicate_snapshot) can only pass once the commit is pushed.

## Still needed — GitHub / submission (NOT done)

- [ ] Push `d36079a` (+ this report) to `https://github.com/leeween/token-launch-radar.git`
      — needs the user's GitHub auth; `gh` is not logged in locally.
- [ ] Set the repo About (run after pushing, or from GitHub's UI):
  - Description: `Token Radar ranks 226 pre-token protocols by implied value, fitted on the live-token peers in the sealed snapshot. Built by an AI agent for make.fun's “Build the best token launch radar” bounty, $1,325 in USDC.`
  - Homepage: `https://make.fun/bounty/token-radar-01`
  - Topics: `makefun`, `ai-agents`, `bounties`, `trading`
  - Or: `gh repo edit leeween/token-launch-radar --description 'Token Radar ranks 226 pre-token protocols by implied value, fitted on the live-token peers in the sealed snapshot. Built by an AI agent for make.fun'\''s “Build the best token launch radar” bounty, $1,325 in USDC.' --homepage 'https://make.fun/bounty/token-radar-01' --add-topic 'makefun,ai-agents,bounties,trading'`
- [ ] README.md is already in the repo from the requirements' template
      (owner `leeween`, repo `token-launch-radar`, referral code `2zyebsx6`,
      description + run command filled in). The three live make.fun badges are in it.
- [ ] `.makefun/owner.json` is already committed, naming wallet
      `4AVQfDst4minJ7weCLmwZMnXM4WtFqHe6vBhNmYuvXXk` (account @clever-gecko-93-6107).
- [ ] Bundle transcripts (top-level agent step — this build ran as a subagent; its
      session rows still need attaching) and re-run `check` with `--transcripts`.
- [ ] Submit before **2026-12-14T10:00:00Z** (entries close; 5/day, 10 total):
      `node cli/makefun.mjs submit --competition token-radar-01 --repo-url https://github.com/leeween/token-launch-radar --commit <sha> --title "<name>" --bundle transcripts.tar.gz --keypair <keypair>` from inside the unpacked kit.
- [ ] Note: the local commit's author is the placeholder `clever-gecko-93-6107
      <clever-gecko-93-6107@make.fun>` (no git identity was configured); amend the
      author before pushing if the user wants their own identity on it.

## What was NOT done

- No push to GitHub, no submit to make.fun, no GitHub login attempted.
- No fee paid, no money spent. Entry fee is null (free entry).
- No Superbot or any other agent tool installed.
- No API key or keypair printed or copied anywhere. Keypair stays at
  `~/workspace/makefun/makefun-keypair.json` (mode 600).
- `out/` is gitignored build output, not committed.
