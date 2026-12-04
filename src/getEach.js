'use strict';

const { arrayLike } = require('./internal/validate');
const { parse, get } = require('./internal/path');

/**
 * Returns the value at an own-property path in each input position.
 *
 * Preserves `null`. Source holes produce the default. Paths do not follow inherited properties. Numeric
 * keys are property names, not end-relative positions. Results and parsed path tokens use own data
 * properties, bypassing inherited numeric setters and readonly slots.
 *
 * @template T, D
 * @param {ArrayLike<T>} array The non-function array-like input, with an integer length from `0` through
 * `2^32 - 1`.
 * @param {import('../index.js').PropertyPath} propPath An own-property path: dot/bracket string, direct key
 * or nonempty dense array of string/number/symbol keys.
 * @param {D} [defaultValue] The value to use for missing or `undefined` path values; `null` is preserved.
 * Defaults to `undefined`.
 * @returns {unknown[]} A new dense array of path values; missing or `undefined` values use `defaultValue`,
 * or `undefined` when no default is supplied.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws {TypeError} If a path or key is unsupported or unsafe.
 * @throws {SyntaxError} If a string path is malformed.
 * @throws {RangeError} If a numeric path key or bracket index is not a safe integer.
 * @throws Errors from accessors or proxies propagate.
 * @example
 * A.getEach([{ profile: { name: 'Mia' } }, {}], 'profile.name', 'Unknown');  // => ['Mia', 'Unknown']
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#geteacharray-proppath-defaultvalue
 */
function getEach(array, propPath, defaultValue) {
  const length = arrayLike(array);
  const keys = parse(propPath);
  const result = new Array(length);

  for (let i = 0; i < length; i++) {
    const value = get(array[i], keys, defaultValue);

    if (i in result) Object.defineProperty(result, i, { value, writable: true, enumerable: true, configurable: true });
    else result[i] = value;
  }

  return result;
}

module.exports = getEach;
