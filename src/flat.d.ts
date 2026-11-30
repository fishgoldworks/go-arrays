/**
 * Creates an array by flattening nested arrays to a selected depth.
 *
 * Only actual arrays are flattened. Holes are skipped at every visited level, including at depth `0`.
 * The root and each expanded nested array have their observable lengths validated and captured once
 * per occurrence. Values at the depth limit are retained without inspecting their lengths.
 * Output entries are own data properties, unaffected by inherited numeric setters or readonly slots.
 * `Infinity` uses iterative traversal and rejects cyclic nesting; a finite depth can leave a cycle
 * unexpanded. Structural array-like payload types may represent either records or actual arrays,
 * so their result types include both retention and expansion; broad object payloads stay unknown.
 *
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param [depth] A nonnegative safe integer or `Infinity`. Defaults to `1`.
 * @returns A new dense array of flattened values, retaining unflattened item references.
 * @throws {TypeError} When an invalid array-like input or invalid observable length.
 * @throws {TypeError} When nonnumeric index, range or size arguments; `RangeError` for non-finite,
 * fractional or unsafe integers, or bounds that violate this operation’s rules.
 * @throws {RangeError} When cyclic nesting when `depth` is `Infinity`.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * A.flat([1, [2, [3]]], Infinity);   // => [1, 2, 3]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#flatarray-depth--1
 */
import { flat } from '../index.js';
export = flat;
