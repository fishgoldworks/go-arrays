/**
 * Creates an array by flattening nested arrays to a selected depth.
 *
 * Only actual arrays are flattened. Holes are skipped at every visited level, including at depth `0`. The
 * root and each expanded nested array have their observable lengths validated and captured once per
 * occurrence. Values at the depth limit are retained without inspecting their lengths. Output entries are
 * own data properties, unaffected by inherited numeric setters or readonly slots. `Infinity` uses iterative
 * traversal and rejects cyclic nesting; a finite depth can leave a cycle unexpanded. Structural array-like
 * payload types may represent either records or actual arrays, so their result types include both retention
 * and expansion; broad object payloads stay unknown.
 *
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param [depth] A nonnegative safe integer or `Infinity`. Defaults to `1`.
 * @returns A new dense array of flattened values, retaining unflattened item references.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws {TypeError} If `depth` has an invalid type.
 * @throws {RangeError} If numeric `depth` is neither a nonnegative safe integer nor `Infinity`.
 * @throws {RangeError} If cyclic nesting is encountered with `depth: Infinity`.
 * @throws Errors from accessors or proxies propagate.
 * @example
 * A.flat([1, [2, [3]]]);         // => [1, 2, [3]]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#flatarray-depth--1
 */
import { flat } from '../index.js';
export = flat;
