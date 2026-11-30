/**
 * Removes all literal or predicate matches from an array.
 *
 * An outer target array supplies alternatives; an empty list matches nothing. Bare functions are
 * predicates; use `literal` for function data. Positions before a forward `fromIndex` remain
 * untouched. Retained positions stay in source order and retain holes where applicable. Callbacks are
 * synchronous, are not awaited and receive `(value, originalIndex, originalCollection)` with `this`
 * bound to the original collection. The starting length is captured: later value changes can be seen,
 * but appended positions are not visited.
 *
 * Selection completes before compaction. Selected positions refer to the original scan;
 * compaction reads their current values. Appended positions are not selected and survive removal.
 * TypeScript keeps destination alternatives in callback and return types; tuple lengths and
 * subclass-only members are not promised after removal.
 *
 * @param array The actual array to update in place.
 * @param target A literal, synchronous predicate or ordered array of alternatives. Use
 * `literal(value)` to force one data target.
 * @param [fromIndex] The finite safe-integer starting position; negative indexes are relative to
 * length. Defaults to `0`.
 * @returns The same input array, updated in place.
 * @throws {TypeError} When an invalid mutation target or invalid observable length.
 * @throws {TypeError} When nonnumeric index, range or size arguments; `RangeError` for non-finite,
 * fractional or unsafe integers.
 * @throws Errors from callbacks, accessors or proxies propagate, as do failed writes. Earlier
 * mutations are not rolled back.
 * @example
 * A.removeAll([1, 2, 1], 1);     // => [2]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#removeallarray-target-fromindex
 */
import { removeAll } from '../index.js';
export = removeAll;
