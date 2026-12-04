'use strict';

const { inputs, appendValue } = require('./internal/multiset');

/**
 * Creates a multiset difference by subtracting later occurrences from the first input.
 *
 * Each later occurrence removes at most one matching occurrence. Matching uses `===`; `NaN` survives
 * subtraction. Later inputs are read before the first. Holes read as `undefined`.
 *
 * Captured values and result entries are own data properties, unaffected by inherited numeric setters or
 * readonly slots.
 *
 * @template T
 * @param {ArrayLike<T>[]} arrays The array-like inputs. Each length is validated before indexed values are
 * read.
 * @returns {T[]} A new dense array of surviving first-input occurrences in their original order, or `[]`
 * with no inputs.
 * @throws {TypeError} If an input is not a supported array-like value, or its observed `length` is invalid.
 * @throws Errors from accessors or proxies propagate.
 * @example
 * A.diff([1, 1, 2], [1]);        // => [1, 2]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#diffarrays
 */
function diff(...arrays) {
  const sources = inputs(arrays);

  if (sources.length === 0) {
    return [];
  }

  const removed = new Map();

  for (let i = 1; i < sources.length; i++) {
    const { array, length } = sources[i];

    for (let j = 0; j < length; j++) {
      const value = array[j];

      if (value === value) removed.set(value, (removed.get(value) || 0) + 1);
    }
  }

  const { array, length } = sources[0];
  const result = [];

  for (let i = 0; i < length; i++) {
    const value = array[i];
    const count = removed.get(value) || 0;

    if (count > 0) removed.set(value, count - 1);
    else appendValue(result, value);
  }

  return result;
}

module.exports = diff;
