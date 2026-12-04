/**
 * Creates a multiset union using the largest occurrence count across inputs.
 *
 * Preserves first-input order, then adds the earliest required extra occurrences from later inputs.
 * Matching uses `===`; every `NaN` occurrence is distinct. Holes read as `undefined`.
 *
 * Captured values and result entries are own data properties, unaffected by inherited numeric setters or
 * readonly slots.
 *
 * @param arrays The array-like inputs. Each length is validated before indexed values are read.
 * @returns A new dense array with maximum multiplicities, or `[]` with no inputs.
 * @throws {TypeError} If an input is not a supported array-like value, or its observed `length` is invalid.
 * @throws {RangeError} If the result would exceed the maximum array length.
 * @throws Errors from accessors or proxies propagate.
 * @example
 * A.union([1], [1, 2, 1]);       // => [1, 1, 2]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#unionarrays
 */
import { union } from '../index.js';
export = union;
