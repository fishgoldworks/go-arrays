/**
 * Returns the value at an own-property path in each input position.
 *
 * Preserves `null`. Source holes produce the default. Paths do not follow inherited properties.
 * Numeric keys are property names, not end-relative positions. Results and parsed path tokens use own
 * data properties, bypassing inherited numeric setters and readonly slots.
 *
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param propPath An own-property path: dot/bracket string, direct key or nonempty dense array of
 * string/number/symbol keys.
 * @param [defaultValue] The value to use for missing or `undefined` path values; `null` is preserved.
 * Defaults to `undefined`.
 * @returns A new dense array of path values; missing or `undefined` values use `defaultValue`, or
 * `undefined` when no default is supplied.
 * @throws {TypeError} When an invalid array-like input or invalid observable length.
 * @throws {TypeError} When invalid or unsafe path keys; `SyntaxError` for malformed string paths;
 * `RangeError` for invalid numeric keys.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * A.getEach([{ profile: { name: 'Mia' } }, {}], 'profile.name', 'Unknown');  // => ['Mia', 'Unknown']
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#geteacharray-proppath-defaultvalue
 */
import { getEach } from '../index.js';
export = getEach;
