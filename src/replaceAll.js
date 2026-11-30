'use strict';

const { mutableArray } = require('./internal/validate');
const { collectMatches } = require('./internal/matching');
const applyReplacement = require('./internal/replacement');

/**
 * Replaces all matches in an array with a value or callback result.
 *
 * An outer target array supplies alternatives. A bare replacement function is invoked for each
 * selected match; use `literal(fn)` to store function data. Matches are selected before replacements
 * run. Callbacks receive the current value and original index, and can affect later values. Removed
 * positions are not recreated. Results are stored without awaiting them; previous writes are not
 * rolled back after an error. Callbacks are synchronous, are not awaited and receive `(value,
 * originalIndex, originalCollection)` with `this` bound to the original collection. The starting
 * length is captured: later value changes can be seen, but appended positions are not visited.
 * Predicate and replacement callbacks are invoked without reading their `call` property. Bound
 * functions and arrows retain their normal receiver semantics.
 * Replacement types preserve the destination alternatives: results must fit every possible array.
 * Callback collections and returned aliases widen mutable tuples to element arrays, not fixed positions.
 * Inferred callable replacements are checked as callbacks even for broad object-valued destinations.
 *
 * @template T
 * @param {T[]} array The actual array to update in place.
 * @param {import('../index.js').Targets<T>} target A literal, synchronous predicate or ordered array
 * of alternatives. Use `literal(value)` to force one data target.
 * @param {T | import('../index.js').Literal<T> | import('../index.js').Callback<T, T>} replacement The
 * replacement value or synchronous callback; wrap a function with `literal` to store it as data.
 * @param {number} [fromIndex] The finite safe-integer starting position; negative indexes are relative
 * to length. Defaults to `0`.
 * @returns {T[]} The same input array, updated in place.
 * @throws {TypeError} When an invalid mutation target or invalid observable length.
 * @throws {TypeError} When nonnumeric index, range or size arguments; `RangeError` for non-finite,
 * fractional or unsafe integers.
 * @throws Errors from callbacks, accessors or proxies propagate, as do failed writes. Earlier
 * mutations are not rolled back.
 * @example
 * A.replaceAll([10, 20, 30], n => n >= 20, (_, index) => index);   // => [10, 1, 2]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#replaceallarray-target-replacement-fromindex
 */
function replaceAll(array, target, replacement, fromIndex) {
  mutableArray(array);
  const matches = collectMatches(array, target, fromIndex);

  for (const match of matches) applyReplacement(array, match, replacement);

  return array;
}

module.exports = replaceAll;
