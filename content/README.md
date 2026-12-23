One table per machine. Columns: key | en | hi | bn | mr | gu | pa | or | ta | te | kn | ml.

- `x.n` wheel name, `x.up` "if this goes up", `x.q` "what happens to this", `x.+` it goes up, `x.-` it goes down
- `a>b` the reason a moves b, `a>b.seen` an everyday fact that settles it
- `x1` a wrong reason people often give
- `x.w` words that mean this wheel, `x.hi` / `x.lo` words that mean it went up / down (word stems, comma separated)

Run `node tools/build-content.mjs` after editing. The build fails if a cell is missing.
