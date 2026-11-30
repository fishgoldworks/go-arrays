'use strict';

const { collect } = require('./internal/matching');

/**
 * Returns value-and-index records for all values matching any supplied target.
 *
 * An outer target array supplies alternatives, tested in order with short-circuit matching. Each
 * position appears at most once. Nested arrays are literal values. Empty alternatives match nothing;
 * `literal(value)` forces one data target. Literal matching skips holes; predicates can visit them as
 * `undefined`. Callbacks are synchronous, are not awaited and receive `(value, originalIndex,
 * originalCollection)` with `this` bound to the original collection. The starting length is captured:
 * later value changes can be seen, but appended positions are not visited.
 * Result entries are own data properties, bypassing inherited setters and readonly slots.
 * Sparse alternative snapshots retain holes and can observe later inherited entries. At an absent
 * source position, the currently available predicates determine whether its value is read.
 *
 * Predicates are invoked directly, without reading their `call` property.
 *
 * @template T
 * @param {ArrayLike<T>} array The non-function array-like input, with an integer length from `0`
 * through `2^32 - 1`.
 * @param {import('../index.js').Targets<T>} target A literal, synchronous predicate or ordered array
 * of alternatives. Use `literal(value)` to force one data target.
 * @param {number} [fromIndex] The finite safe-integer starting position; negative indexes are relative
 * to length. Defaults to `0`.
 * @returns {import('../index.js').Match<T>[]} A new dense array of `{ value, index }` records in
 * source order, or `[]` when nothing matches.
 * @throws {TypeError} When an invalid array-like input or invalid observable length.
 * @throws {TypeError} When nonnumeric index, range or size arguments; `RangeError` for non-finite,
 * fractional or unsafe integers.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * A.searchAll(['a', 'b', 'a'], 'a');   // => [{ value: 'a', index: 0 }, { value: 'a', index: 2 }]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#searchallarray-target-fromindex
 */
function searchAll(array, target, fromIndex) {
  return collect(array, target, fromIndex, 'record');
}

module.exports = searchAll;
