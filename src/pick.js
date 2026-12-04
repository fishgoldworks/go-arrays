'use strict';

const { arrayLike, integer } = require('./internal/validate');

/**
 * Returns values at the requested positions in request order.
 *
 * Negative indexes are relative to the original length. Duplicate requests remain duplicates. Source holes
 * read as `undefined`. The index array is unchanged; its length is captured once and each request is
 * validated. Every request creates an own result data property, including an `undefined` result.
 *
 * @template T
 * @param {ArrayLike<T>} array The non-function array-like input, with an integer length from `0` through
 * `2^32 - 1`.
 * @param {readonly number[]} indexes An actual array of finite safe-integer indexes, with negative indexes
 * relative to the original length.
 * @returns {(T | undefined)[]} A new dense array with one value per requested index; out-of-range positions
 * produce `undefined`.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws {TypeError} If `indexes` is not an actual array or a requested index is not a number.
 * @throws {RangeError} If a requested index is not a safe integer.
 * @throws Errors from accessors or proxies propagate.
 * @example
 * A.pick(['a', 'b', 'c'], [2, 0, -1]);   // => ['c', 'a', 'c']
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#pickarray-indexes
 */
function pick(array, indexes) {
  const length = arrayLike(array);

  if (!Array.isArray(indexes)) throw new TypeError('indexes must be an Array');
  // Source and request getters must not extend this operation indefinitely.
  const count = arrayLike(indexes, 'indexes');
  const result = new Array(count);

  for (let i = 0; i < count; i++) {
    const raw = integer(indexes[i]);
    const index = raw < 0 ? length + raw : raw;
    const value = index >= 0 && index < length ? array[index] : undefined;

    // Each request produces an own data property, including an absent result.
    if (i in result) {
      Object.defineProperty(result, i, { value, writable: true, enumerable: true, configurable: true });
    } else result[i] = value;
  }

  return result;
}

module.exports = pick;
