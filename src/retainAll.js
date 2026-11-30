'use strict';

const { mutableArray } = require('./internal/validate');
const findAllIndexes = require('./findAllIndexes');
const { compactSorted } = require('./internal/mutation');

/**
 * Retains only matching positions at or after a starting index.
 *
 * An outer target array supplies alternatives; an empty list matches nothing. Bare functions are
 * predicates; use `literal` for function data. The prefix before `fromIndex` is also removed. Retained
 * positions stay in source order and retain holes where applicable. Callbacks are synchronous, are not
 * awaited and receive `(value, originalIndex, originalCollection)` with `this` bound to the original
 * collection. The starting length is captured: later value changes can be seen, but appended positions
 * are not visited.
 *
 * Selection completes before compaction. Selected positions refer to the original scan; compaction
 * reads their current values. Appended positions are not selected and are discarded, as is the
 * prefix before fromIndex. TypeScript keeps destination alternatives in callback and return types;
 * tuple lengths and subclass-only members are not promised after removal.
 *
 * @template T
 * @param {T[]} array The actual array to update in place.
 * @param {import('../index.js').Targets<T>} target A literal, synchronous predicate or ordered array
 * of alternatives. Use `literal(value)` to force one data target.
 * @param {number} [fromIndex] The finite safe-integer starting position; negative indexes are relative
 * to length. Defaults to `0`.
 * @returns {T[]} The same input array, updated in place.
 * @throws {TypeError} When an invalid mutation target or invalid observable length.
 * @throws {TypeError} When nonnumeric index, range or size arguments; `RangeError` for non-finite,
 * fractional or unsafe integers.
 * @throws Errors from callbacks, accessors or proxies propagate, as do failed writes. Earlier
 * mutations are not rolled back.
 * @example
 * A.retainAll([1, 2, 3, 4], n => n % 2 === 0, 2);  // => [4]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#retainallarray-target-fromindex
 */
function retainAll(array, target, fromIndex) {
  mutableArray(array);
  const selected = findAllIndexes(array, target, fromIndex);

  return compactSorted(array, selected, true);
}

module.exports = retainAll;
