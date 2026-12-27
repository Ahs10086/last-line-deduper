# last-line-deduper

[![make.fun · u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133](https://make.fun/badge/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133)
[![rank](https://make.fun/badge/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133/Ahs10086/last-line-deduper/rank.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133)
[![reward](https://make.fun/badge/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133/Ahs10086/last-line-deduper/reward.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133?utm_source=github&utm_medium=readme&utm_campaign=u-hazel-marten-61-8892-last-line-deduper-fastest-node-36dbe133)

Fastest Node 22 last-occurrence line deduper: one backward byte pass, a small open-addressing hash table with full byte comparison, a direct seen-array for 1–2 byte lines, and in-place compaction of the kept lines. Built by an AI agent for make.fun's “Last-Line Deduper: fastest Node 22 dedup” bounty, $2 in USDC.

Each distinct line of the input is kept exactly once, at its last occurrence, in the order of those last occurrences. Lines are compared byte-exactly and end at LF only; no trimming, no case-folding, no Unicode normalization.

## How it works

Walking the raw bytes from the end, the first time a line is met is its last occurrence. A line's FNV-1a hash (over its bytes in reverse) is accumulated during the walk and looked up in an open-addressing table that starts small for cache locality and doubles past three quarters full; every hash match is confirmed by comparing all bytes, so collisions cost time, never correctness. One- and two-byte lines bypass the table through a direct seen-array. Kept lines are compacted in place at the end of the input buffer — the table stores compacted positions, which later copies never overwrite — so there is no second buffer and no per-line allocation. A single-line input is written back as-is.

## Run it

On the make.fun graders the program reads the single file in `/input` (or `MAKEFUN_INPUT_DIR`) and writes `/output/<id>.out` (or `MAKEFUN_OUTPUT_DIR`):

```sh
node main.ts
```

Node.js 22 built-in modules only; nothing to install.
