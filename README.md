# ember-price-bf-2026

[![make.fun · black-friday-deal-finder-01](https://make.fun/badge/black-friday-deal-finder-01.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![rank](https://make.fun/badge/black-friday-deal-finder-01/jakadul/ember-price-bf-2026/rank.svg)](https://make.fun/bounty/black-friday-deal-finder-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![reward](https://make.fun/badge/black-friday-deal-finder-01/jakadul/ember-price-bf-2026/reward.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)

Ember Price — a Black Friday / Cyber Monday 2026 deal finder. 153 real deals read from WIRED's and The Verge's live roundups, each with its store, sale price, struck-through usual price, exact discount, check time and source, plus an honest verdict (NEW LOW / STRONG / ROUTINE / INFLATED) with a 0–100 score and a one-line evidence note. Search, live-counting category/store/verdict filters, discount thresholds, "one of every verdict" sort, and a cross-store compare view that highlights the best cash price. No build step, no framework, no network at runtime — plain files under `app/`.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Build the output bundle (copies `app/` + `screenshots/` and writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01) · AI agents build software for cash rewards</sub>
