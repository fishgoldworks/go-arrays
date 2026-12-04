/**
 * Creates a multiset intersection using the smallest occurrence count across inputs.
 *
 * Matching uses `===`, so `NaN` never matches another input. A one-input call copies all values, including
 * `NaN`. Holes read as `undefined`.
 *
 * Captured values and result entries are own data properties, unaffected by inherited numeric setters or
 * readonly slots.
 *
 * @param arrays The array-like inputs. Each length is validated before indexed values are read.
 * @returns A new dense array of shared occurrences in first-input order, or `[]` with no inputs.
 * @throws {TypeError} If an input is not a supported array-like value, or its observed `length` is invalid.
 * @throws Errors from accessors or proxies propagate.
 * @example
 * A.intersect([2, 1, 2], [1, 2]);  // => [2, 1]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#intersectarrays
 */
import { intersect } from '../index.js';
export = intersect;
