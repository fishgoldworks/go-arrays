'use strict';

const { arrayLike, integer } = require('./internal/validate');

/**
 * Creates batches containing at most the requested number of positions.
 *
 * The last batch can be shorter. Holes and item references are preserved. Present batch elements and outer
 * batch entries are own data properties, bypassing inherited setters and readonly slots. This groups data; it
 * does not schedule work or limit concurrency.
 *
 * @template T
 * @param {ArrayLike<T>} array The non-function array-like input, with an integer length from `0`
 * through `2^32 - 1`.
 * @param {number} size The positive safe-integer maximum number of positions per batch.
 * @returns {T[][]} A new array of ordinary batch arrays, or `[]` for empty input.
 * @throws {TypeError} When an invalid array-like input or invalid observable length.
 * @throws {TypeError} When nonnumeric index, range or size arguments; `RangeError` for non-finite,
 * fractional or unsafe integers, or bounds that violate this operation’s rules.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * A.chunk([101, 102, 103, 104, 105], 2);   // => [[101, 102], [103, 104], [105]]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#chunkarray-size
 */
function chunk(array, size) {
  const length = arrayLike(array);

  integer(size, 'size');
  if (size <= 0) throw new RangeError('size must be positive');
  const source = Object(array);
  const result = [];

  for (let start = 0; start < length;) {
    // Bound by remaining length before adding, even for MAX_SAFE_INTEGER sizes.
    const count = Math.min(size, length - start);
    const batch = new Array(count);

    for (let i = 0; i < count; i++) {
      if (!(start + i in source)) continue;
      const value = source[start + i];

      if (i in batch) {
        Object.defineProperty(batch, i, { value, writable: true, enumerable: true, configurable: true });
      } else batch[i] = value;
    }

    const outputIndex = result.length;

    if (outputIndex in result) {
      Object.defineProperty(result, outputIndex, {
        value: batch,
        writable: true,
        enumerable: true,
        configurable: true
      });
    } else result.push(batch);
    start += count;
  }

  return result;
}

module.exports = chunk;
