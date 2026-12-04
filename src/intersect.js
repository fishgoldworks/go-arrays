'use strict';

const { inputs, counts, appendValue } = require('./internal/multiset');

/**
 * Creates a multiset intersection using the smallest occurrence count across inputs.
 *
 * Matching uses `===`, so `NaN` never matches another input. A one-input call copies all values, including
 * `NaN`. Holes read as `undefined`.
 *
 * Captured values and result entries are own data properties, unaffected by inherited numeric setters or
 * readonly slots.
 *
 * @template T
 * @param {ArrayLike<T>[]} arrays The array-like inputs. Each length is validated before indexed values are
 * read.
 * @returns {T[]} A new dense array of shared occurrences in first-input order, or `[]` with no inputs.
 * @throws {TypeError} If an input is not a supported array-like value, or its observed `length` is invalid.
 * @throws Errors from accessors or proxies propagate.
 * @example
 * A.intersect([2, 1, 2], [1, 2]);  // => [2, 1]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#intersectarrays
 */
function intersect(...arrays) {
  const sources = inputs(arrays);

  if (sources.length === 0) {
    return [];
  }

  const values = new Array(sources[0].length);
  const remaining = counts(sources[0], values);

  // Identity-preserving one-input intersection includes NaN and dense holes.
  if (sources.length === 1) {
    return values;
  }

  for (let i = 1; i < sources.length; i++) {
    const other = counts(sources[i]);

    for (const [value, count] of remaining) {
      const limit = Math.min(count, other.get(value) || 0);

      if (limit === 0) remaining.delete(value);
      else remaining.set(value, limit);
    }
  }

  const result = [];
  const { length } = sources[0];

  for (let i = 0; i < length; i++) {
    const value = values[i];
    const count = remaining.get(value) || 0;

    if (count > 0) {
      appendValue(result, value);
      remaining.set(value, count - 1);
    }
  }

  return result;
}

module.exports = intersect;
