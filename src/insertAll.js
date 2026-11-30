'use strict';

const { mutableArray, arrayLike, capacity } = require('./internal/validate');
const { boundary } = require('./internal/bounds');
const { insertValues } = require('./internal/mutation');

/**
 * Adds a list of values or one non-array value at a normalised array boundary.
 *
 * An array is always a list of values. Array-source values are captured before any library shifts,
 * including hidden aliasing through proxies. Source holes become explicit `undefined`. Capacity is
 * checked before and after capture; a boundary past a getter-shrunk end is clamped. Capture errors
 * cause no library shifts, but getter side effects are not rolled back. Captured values are own data
 * properties, bypassing inherited setters and readonly slots; destination writes keep ordinary
 * assignment semantics. In TypeScript, use `insert` or an outer array for ambiguous array-like/object
 * data, and narrow a union destination unless the values fit every member.
 *
 * Returned TypeScript aliases preserve destination alternatives and widen mutable tuples to element arrays.
 * They do not make native array-method typing universally sound; see the migration notes.
 *
 * @template T
 * @param {T[]} array The actual array to update in place.
 * @param {number} index The finite safe-integer insertion boundary; negative indexes are relative to
 * length and clamp to the input.
 * @param {T[] | T} values An array of values to add, or one non-array value. An array-valued item
 * needs an outer array.
 * @returns {T[]} The same input array, updated in place.
 * @throws {TypeError} When an invalid mutation target or invalid observable length.
 * @throws {TypeError} When nonnumeric index, range or size arguments; `RangeError` for non-finite,
 * fractional or unsafe integers.
 * @throws {RangeError} if the resulting array would exceed the maximum array length.
 * @throws Errors from callbacks, accessors or proxies propagate, as do failed writes. Earlier
 * mutations are not rolled back.
 * @example
 * A.insertAll([1, 4], 1, [2, 3]);  // => [1, 2, 3, 4]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#insertallarray-index-values
 */
function insertAll(array, index, values) {
  const length = mutableArray(array);

  if (index === undefined) throw new TypeError('index is required');
  const start = boundary(index, length);
  let items;

  if (Array.isArray(values)) {
    const count = arrayLike(values, 'values');

    // Check capacity before allocating or reading a potentially enormous source.
    capacity(length, count);
    items = new Array(count);
    for (let i = 0; i < count; i++) {
      const value = values[i];

      // A source getter can add inherited slots while capture is in progress.
      if (i in items) {
        Object.defineProperty(items, i, { value, writable: true, enumerable: true, configurable: true });
      } else items[i] = value;
    }
  } else items = [values];

  // insertValues rechecks capacity after getters, which can change array.length.
  return insertValues(array, start, items);
}

module.exports = insertAll;
