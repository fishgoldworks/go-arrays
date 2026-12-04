# Reproducing performance comparisons

Run `npm run benchmark -- <unpacked-baseline-directory> <output.json>`.
The runner is `benchmarks/benchmark-collections.js`, exposed through
`scripts/benchmark.js`. Keep extracted packages and output in a task-owned
temporary directory outside this repository.

The unchanged historical package archives are consumed comparison fixtures:
0.3.1 for primitive matching/compaction/flattening/equality changes, 0.3.2 for
accessor and insertion snapshot comparisons, 0.3.3 for copying/selection, and
0.3.7 for observable-length validation. They are intentionally retained and
excluded from the published package. Extract one with your archive tool before
passing its `package` directory to the runner.

Each workload runs in a fresh Node process. The runner checks output equality,
warms both versions, calibrates separate batches, alternates baseline/candidate
timing order and reports median microseconds per call. Output allocation and
mutator input copies are timed; fixture construction and assertions are not.
Reports include samples, batch counts, Node/V8 versions and CPU identity.

Set `BENCH_FORMAT=esm` for native ESM. Supported formats are `cjs` (the default) and `esm`; unknown formats and extra positional arguments are rejected. `BENCH_ROUNDS`, `BENCH_MS` and
`BENCH_FILTER` control sample count, batch duration and workload selection.
`BENCH_ISOLATE=0` is a diagnostic mode; use isolated processes for comparisons.
Historical workload labels remain stable so existing filters keep working.
A filter that selects no workloads fails in both modes. CommonJS baselines use the
directory's declared `main` or Node's index fallback, even when a sibling JSON file
has the same name; ESM baselines provide `index.mjs`. Unexpected worker errors fail
the command and retain their diagnostics.

Run timing comparisons without other CPU-intensive work. Timings are not CI
pass/fail thresholds. Ratios below 1 indicate slower candidate calls, and no
single library-wide speedup is meaningful. Controlled copying and insertion
snapshots can cost more for ordinary arrays while protecting accessor/aliasing
semantics. Additional length validation also has a cost. Measure representative
inputs on the intended runtime; past local results are not universal guarantees.
