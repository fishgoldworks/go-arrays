'use strict';

const { inputs, counts, appendValue } = require('./internal/multiset');

/**
 * Creates a multiset union using the largest occurrence count across inputs.
 *
 * Preserves first-input order, then adds the earliest required extra occurrences from later inputs.
 * Matching uses `===`; every `NaN` occurrence is distinct. Holes read as `undefined`.
 *
 * Captured values and result entries are own data properties, unaffected by inherited numeric setters or
 * readonly slots.
 *
 * @template T
 * @param {ArrayLike<T>[]} arrays The array-like inputs. Each length is validated before indexed values are
 * read.
 * @returns {T[]} A new dense array with maximum multiplicities, or `[]` with no inputs.
 * @throws {TypeError} If an input is not a supported array-like value, or its observed `length` is invalid.
 * @throws {RangeError} If the result would exceed the maximum array length.
 * @throws Errors from accessors or proxies propagate.
 * @example
 * A.union([1], [1, 2, 1]);       // => [1, 1, 2]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#unionarrays
 */
function union(...arrays) {
  const sources = inputs(arrays);

  if (sources.length === 0) {
    return [];
  }

  // The entire first input survives. Read each position once, including holes.
  const result = new Array(sources[0].length);
  const maximum = counts(sources[0], result);

  for (let sourceIndex = 1; sourceIndex < sources.length; sourceIndex++) {
    const source = sources[sourceIndex];
    const { length } = source;
    const values = new Array(length);
    const needed = counts(source, values);

    for (let i = 0; i < length; i++) {
      const value = values[i];

      if (value !== value) {
        appendValue(result, value);
        continue;
      }

      const present = maximum.get(value) || 0;

      if (present < needed.get(value)) {
        maximum.set(value, present + 1);
        appendValue(result, value);
      }
    }
  }

  return result;
}

module.exports = union;
