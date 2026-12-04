# Scenario coverage

Runtime scenarios run in CommonJS and native ESM mode, locally and against the installed package. The format runs exercise the same cases. Use the test runner output for current totals.

## Scenario suites

| File under `test/`                 | Original cases | Behavioural classes                                                                                                                                                               |
| ---------------------------------- | -------------: | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `scenarios-inputs.test.js`         |            390 | All 60 exports accounted for; accepted input representations, inherited slots, argument objects, frozen and proxy inputs, validation, cross-realm identity and user errors.       |
| `scenarios-search.test.js`         |             92 | All start-boundary classes; strict special values and references; early exit, holes and predicates, alternative snapshotting, empty and overlapping subsequences.                 |
| `scenarios-callbacks.test.js`      |             82 | Captured lengths and values, deleted/filled slots, context, original indexes, validation order, callback exceptions, match/replacement phases and partial writes.                 |
| `scenarios-mutation.test.js`       |             49 | Capacity overflow, no-op access, self-aliasing, sparse insertion, literal bulk data, intrinsic methods, sealed/frozen/nonconfigurable properties and deterministic shuffle paths. |
| `scenarios-values.test.js`         |             31 | UTF-16 indexing, concat spreadability, pick, scoped structural equality, graph topology, opaque values, flattening cycles and getter effects, iterator state.                     |
| `scenarios-paths.test.js`          |             42 | Malformed and unsafe paths, explicit escaping, snapshots, defaults, own accessors, inherited containers, numeric/symbol paths, restricted writes and failure propagation.         |
| `scenarios-keyed-ordering.test.js` |             29 | Membership protocol/aliasing, key snapshots and consumption, group references, collision metadata, comparator domain/context/sign, stable ties and rule snapshots.                |
| `scenarios-protocol.test.js`       |             14 | CJS/ESM initialization with valid/colliding literal registries, noninspection, wrapper identity versus copying/proxying/serialization.                                            |
| `scenarios-models.test.js`         |             13 | Bounded exhaustive independent reference models; see finite domains below.                                                                                                        |

## Per-export coverage

Every export appears in the executable input-contract registry. In addition to the earlier function-specific and regression suites, the following suites cover distinct contract classes. The registry test fails when an export is added without a matching entry. No public function is omitted.

| Public function                                                       | Additional focused coverage                                                                                                                 |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| [`append`](API.md#appendarray-values)                                 | Mutation/aliasing/restricted-property cases, callback phases where relevant, plus bounded positional models.                                |
| [`appendAll`](API.md#appendallarray-values)                           | Mutation/aliasing/restricted-property cases, callback phases where relevant, plus bounded positional models.                                |
| [`asArray`](API.md#asarrayvalues)                                     | Conversion/equality/flattening/iteration contracts; collection callback lifecycle and independent range/multiset models as applicable.      |
| [`chunk`](API.md#chunkarray-size)                                     | Conversion/equality/flattening/iteration contracts; collection callback lifecycle and independent range/multiset models as applicable.      |
| [`concat`](API.md#concatarrays)                                       | Conversion/equality/flattening/iteration contracts; collection callback lifecycle and independent range/multiset models as applicable.      |
| [`contains`](API.md#containsarray-value-fromindex)                    | Search boundaries, strict values, callback side effects and subsequence/reference models.                                                   |
| [`copy`](API.md#copyarray-fromindex-toindex)                          | Conversion/equality/flattening/iteration contracts; collection callback lifecycle and independent range/multiset models as applicable.      |
| [`count`](API.md#countarray-target-fromindex)                         | Search boundaries, strict values, callback side effects and subsequence/reference models.                                                   |
| [`countBy`](API.md#countbyarray-keyselector)                          | Callback lifecycle, grouping/key membership, collision behaviour and compound ordering; input matrix covers batching/partitioning variants. |
| [`diff`](API.md#diffarrays)                                           | Conversion/equality/flattening/iteration contracts; collection callback lifecycle and independent range/multiset models as applicable.      |
| [`excludeBy`](API.md#excludebyarray-keys-keyselector)                 | Callback lifecycle, grouping/key membership, collision behaviour and compound ordering; input matrix covers batching/partitioning variants. |
| [`fill`](API.md#fillarray-value-fromindex-toindex)                    | Mutation/aliasing/restricted-property cases, callback phases where relevant, plus bounded positional models.                                |
| [`filter`](API.md#filterarray-fn)                                     | Conversion/equality/flattening/iteration contracts; collection callback lifecycle and independent range/multiset models as applicable.      |
| [`find`](API.md#findarray-target-fromindex)                           | Search boundaries, strict values, callback side effects and subsequence/reference models.                                                   |
| [`findAll`](API.md#findallarray-target-fromindex)                     | Search boundaries, strict values, callback side effects and subsequence/reference models.                                                   |
| [`findAllIndexes`](API.md#findallindexesarray-target-fromindex)       | Search boundaries, strict values, callback side effects and subsequence/reference models.                                                   |
| [`findIndex`](API.md#findindexarray-target-fromindex)                 | Search boundaries, strict values, callback side effects and subsequence/reference models.                                                   |
| [`findLast`](API.md#findlastarray-target-fromindex)                   | Search boundaries, strict values, callback side effects and subsequence/reference models.                                                   |
| [`findLastIndex`](API.md#findlastindexarray-target-fromindex)         | Search boundaries, strict values, callback side effects and subsequence/reference models.                                                   |
| [`flat`](API.md#flatarray-depth--1)                                   | Conversion/equality/flattening/iteration contracts; collection callback lifecycle and independent range/multiset models as applicable.      |
| [`forEach`](API.md#foreacharray-fn)                                   | Conversion/equality/flattening/iteration contracts; collection callback lifecycle and independent range/multiset models as applicable.      |
| [`getEach`](API.md#geteacharray-proppath-defaultvalue)                | Path syntax/security, own-property semantics, getter/setter effects, defaults and typed paths.                                              |
| [`groupBy`](API.md#groupbyarray-keyselector)                          | Callback lifecycle, grouping/key membership, collision behaviour and compound ordering; input matrix covers batching/partitioning variants. |
| [`includeBy`](API.md#includebyarray-keys-keyselector)                 | Callback lifecycle, grouping/key membership, collision behaviour and compound ordering; input matrix covers batching/partitioning variants. |
| [`indexOf`](API.md#indexofarray-value-fromindex)                      | Search boundaries, strict values, callback side effects and subsequence/reference models.                                                   |
| [`indexOfSub`](API.md#indexofsubarray-subarray-fromindex)             | Search boundaries, strict values, callback side effects and subsequence/reference models.                                                   |
| [`insert`](API.md#insertarray-index-values)                           | Mutation/aliasing/restricted-property cases, callback phases where relevant, plus bounded positional models.                                |
| [`insertAll`](API.md#insertallarray-index-values)                     | Mutation/aliasing/restricted-property cases, callback phases where relevant, plus bounded positional models.                                |
| [`intersect`](API.md#intersectarrays)                                 | Conversion/equality/flattening/iteration contracts; collection callback lifecycle and independent range/multiset models as applicable.      |
| [`iterator`](API.md#iteratorarray-fromindex-toindex-step)             | Conversion/equality/flattening/iteration contracts; collection callback lifecycle and independent range/multiset models as applicable.      |
| [`keyBy`](API.md#keybyarray-keyselector-options)                      | Callback lifecycle, grouping/key membership, collision behaviour and compound ordering; input matrix covers batching/partitioning variants. |
| [`lastIndexOf`](API.md#lastindexofarray-value-fromindex)              | Search boundaries, strict values, callback side effects and subsequence/reference models.                                                   |
| [`lastIndexOfSub`](API.md#lastindexofsubarray-subarray-fromindex)     | Search boundaries, strict values, callback side effects and subsequence/reference models.                                                   |
| [`literal`](API.md#literalvalue)                                      | Frozen wrapper identity, registry startup and module-format protocol boundaries.                                                            |
| [`map`](API.md#maparray-fn)                                           | Conversion/equality/flattening/iteration contracts; collection callback lifecycle and independent range/multiset models as applicable.      |
| [`move`](API.md#movearray-fromindex-toindex)                          | Mutation/aliasing/restricted-property cases, callback phases where relevant, plus bounded positional models.                                |
| [`orderBy`](API.md#orderbyarray-rules)                                | Callback lifecycle, grouping/key membership, collision behaviour and compound ordering; input matrix covers batching/partitioning variants. |
| [`partition`](API.md#partitionarray-predicate)                        | Callback lifecycle, grouping/key membership, collision behaviour and compound ordering; input matrix covers batching/partitioning variants. |
| [`pick`](API.md#pickarray-indexes)                                    | Conversion/equality/flattening/iteration contracts; collection callback lifecycle and independent range/multiset models as applicable.      |
| [`remove`](API.md#removearray-target-fromindex)                       | Mutation/aliasing/restricted-property cases, callback phases where relevant, plus bounded positional models.                                |
| [`removeAll`](API.md#removeallarray-target-fromindex)                 | Mutation/aliasing/restricted-property cases, callback phases where relevant, plus bounded positional models.                                |
| [`removeAt`](API.md#removeatarray-positions)                          | Mutation/aliasing/restricted-property cases, callback phases where relevant, plus bounded positional models.                                |
| [`removeLast`](API.md#removelastarray-target-fromindex)               | Mutation/aliasing/restricted-property cases, callback phases where relevant, plus bounded positional models.                                |
| [`removeRange`](API.md#removerangearray-fromindex-toindex)            | Mutation/aliasing/restricted-property cases, callback phases where relevant, plus bounded positional models.                                |
| [`replace`](API.md#replacearray-target-replacement-fromindex)         | Mutation/aliasing/restricted-property cases, callback phases where relevant, plus bounded positional models.                                |
| [`replaceAll`](API.md#replaceallarray-target-replacement-fromindex)   | Mutation/aliasing/restricted-property cases, callback phases where relevant, plus bounded positional models.                                |
| [`replaceLast`](API.md#replacelastarray-target-replacement-fromindex) | Mutation/aliasing/restricted-property cases, callback phases where relevant, plus bounded positional models.                                |
| [`retainAll`](API.md#retainallarray-target-fromindex)                 | Mutation/aliasing/restricted-property cases, callback phases where relevant, plus bounded positional models.                                |
| [`retainRange`](API.md#retainrangearray-fromindex-toindex)            | Mutation/aliasing/restricted-property cases, callback phases where relevant, plus bounded positional models.                                |
| [`reverse`](API.md#reversearray)                                      | Mutation/aliasing/restricted-property cases, callback phases where relevant, plus bounded positional models.                                |
| [`search`](API.md#searcharray-target-fromindex)                       | Search boundaries, strict values, callback side effects and subsequence/reference models.                                                   |
| [`searchAll`](API.md#searchallarray-target-fromindex)                 | Search boundaries, strict values, callback side effects and subsequence/reference models.                                                   |
| [`searchLast`](API.md#searchlastarray-target-fromindex)               | Search boundaries, strict values, callback side effects and subsequence/reference models.                                                   |
| [`setEach`](API.md#seteacharray-proppath-value)                       | Path syntax/security, own-property semantics, getter/setter effects, defaults and typed paths.                                              |
| [`shuffle`](API.md#shufflearray)                                      | Mutation/aliasing/restricted-property cases, callback phases where relevant, plus bounded positional models.                                |
| [`sort`](API.md#sortarray-comparefn)                                  | Mutation/aliasing/restricted-property cases, callback phases where relevant, plus bounded positional models.                                |
| [`toArray`](API.md#toarrayarray)                                      | Conversion/equality/flattening/iteration contracts; collection callback lifecycle and independent range/multiset models as applicable.      |
| [`union`](API.md#unionarrays)                                         | Conversion/equality/flattening/iteration contracts; collection callback lifecycle and independent range/multiset models as applicable.      |
| [`unique`](API.md#uniquearray-equals)                                 | Conversion/equality/flattening/iteration contracts; collection callback lifecycle and independent range/multiset models as applicable.      |
| [`uniqueBy`](API.md#uniquebyarray-keyselector)                        | Callback lifecycle, grouping/key membership, collision behaviour and compound ordering; input matrix covers batching/partitioning variants. |

## Bounded exhaustive reference checks

These are exhaustive **within their stated finite domains**, not random samples and not a proof over all JavaScript inputs. Expected results use independent scan/token/native reference models; none use private implementation helpers or another go-arrays function as their oracle.

| Model                                                                                                                                                                                                                               | Domain / constraints                                                                                             |              Combinations |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------: |
| Each of [`copy`](API.md#copyarray-fromindex-toindex), [`removeRange`](API.md#removerangearray-fromindex-toindex), [`retainRange`](API.md#retainrangearray-fromindex-toindex) and [`fill`](API.md#fillarray-value-fromindex-toindex) | All arrays of length 0–3 over hole/undefined/0/1; eight boundary representations at both ends                    |  5,440 each; 21,760 total |
| [`move`](API.md#movearray-fromindex-toindex)                                                                                                                                                                                        | Every valid pair of positions in those arrays; positive and negative forms of each position                      |                     2,576 |
| [`removeAt`](API.md#removeatarray-positions)                                                                                                                                                                                        | Every position subset; repeated and equivalent negative indexes plus ignored out-of-range positions              |                       585 |
| [`insert`](API.md#insertarray-index-values) and [`insertAll`](API.md#insertallarray-index-values)                                                                                                                                   | Seven boundary representations; empty, scalar, hole-containing and undefined-containing supplied lists           |                     2,380 |
| Each subsequence search                                                                                                                                                                                                             | All source arrays above, all patterns of length 0–2 over the same alphabet, eight start-boundary representations | 14,280 each; 28,560 total |
| Each of [`diff`](API.md#diffarrays), [`intersect`](API.md#intersectarrays) and [`union`](API.md#unionarrays)                                                                                                                        | Every pair of the 85 sparse arrays                                                                               |  7,225 each; 21,675 total |
| [`orderBy`](API.md#orderbyarray-rules)                                                                                                                                                                                              | All 625 length-four key combinations over null/undefined/NaN/0/1; both directions and both missing placements    |                     2,500 |
| **Total**                                                                                                                                                                                                                           | Some cases assert multiple outputs or invariants                                                                 |                **80,036** |

The original 4,000 seeded reference iterations remain, giving 84,036 reference/model iterations across the combined suite. Runtime test counts do not inflate these internal loop iterations into separate node:test cases.

## Declaration checks

`test/types/scenarios.cts` and `.mts` cover readonly/typed mutation targets, mutation return types, destination-type inference, literal and callback replacement types, missing fields, collection inference, type guards, iterator completion, key selectors, comparator pairing/results, optional/union flattening depths, nested paths, dictionaries, and readonly collision diagnostics.

`test/types-exact/scenarios.cts` and `.mts` add exact-optional leaf and parent writes, complete versus incomplete tuple creation, and exact option-property restrictions. These compile in the existing strict NodeNext configurations with noUncheckedIndexedAccess and without skipLibCheck. Existing declaration tests are retained.

## Tests of the tests

Targeted runtime and declaration mutations run in disposable copies. Each runtime mutation's selected pristine test must pass exactly once, and the changed copy must fail that same test with an assertion reported by structured runner events. Declaration mutations require the clean compiler fixture projects and the expected owning-fixture diagnostic. Missing modules, syntax failures, and timeouts do not count as detected regressions. The tool-only regressions (`npm run test:tooling`) also check comment/string anchor collisions, unrelated hook failures, duplicate or absent selections, timeouts, and safe worker cleanup. These are targeted probes, not an exhaustive mutation score.

## Deliberate limits

Arbitrary callback/proxy programs, unbounded collection sizes, every JS engine/version, hostile modification of all built-ins, resource exhaustion, nondeterministic scheduling, and statistically proving Math.random quality are not enumerable here. Tests for [`shuffle`](API.md#shufflearray) use controlled draws rather than flaky frequency thresholds. Frozen/proxy failures are tested; the API does not promise transaction rollback. Different serialization/realm behaviour remains outside literal protocol guarantees. Very large/deep cases already in the baseline remain. Measured source coverage does not prove semantic correctness.

## Standalone browser distribution

`npm run build` produces readable/minified UMD files and source maps in `package/dist/`.
`npm run test:artifacts` checks their CommonJS, AMD and browser-global loaders.
Install pinned engines with `npx playwright install chromium firefox webkit`, then run
`npm run test:browser -- --tarball /path/to/package.tgz` for the installed browser matrix.
`verify:all` reuses its exact candidate for Chromium, Firefox and WebKit and executes
the script-tag README example. Existing native-module and other consumer checks remain in place.
