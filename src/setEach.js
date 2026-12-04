'use strict';

const { mutableArray } = require('./internal/validate');
const { parse, set } = require('./internal/path');

/**
 * Sets an own-property path on each present object in an array.
 *
 * Mutates nested objects as well as returning the array. Creates missing/nullish containers as arrays for
 * canonical array-index next keys, or objects otherwise. It will not overwrite nonnull primitive
 * intermediates. Newly created containers are independent; existing objects and the supplied value
 * reference remain shared. Function values are stored, not invoked. Skips absent item positions and rejects
 * unsafe path segments and standard prototype write destinations. TypeScript preserves destination
 * alternatives in returned element arrays, and writes must fit every possible record/path variant. Known
 * primitive/function containers are rejected statically; functions at terminal paths remain data.
 *
 * Required named parent types are assumed to describe own properties. If a parent is inherited or
 * supplied by a prototype getter, assign a complete own parent before writing below it.
 *
 * @template T
 * @param {T[]} array The actual array to update in place.
 * @param {import('../index.js').PropertyPath} propPath An own-property path: dot/bracket string, direct key
 * or nonempty dense array of string/number/symbol keys.
 * @param {unknown} value The value allowed by the selected path; known TypeScript paths constrain its type.
 * The same value or reference is assigned to every selected path.
 * @returns {T[]} The same input array, updated in place.
 * @throws {TypeError} If `array` is not an actual array, or an observed array `length` is invalid.
 * @throws {TypeError} If a path, key or write destination is unsupported or unsafe.
 * @throws {SyntaxError} If a string path is malformed.
 * @throws {RangeError} If a numeric path key or bracket index is not a safe integer.
 * @throws Errors from accessors or proxies propagate, as do failed writes. Earlier mutations are not rolled
 * back.
 * @example
 * A.setEach([{}, {}], 'profile.active', true);   // => [{ profile: { active: true } }, { profile: { active: true } }]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#seteacharray-proppath-value
 */
function setEach(array, propPath, value) {
  const length = mutableArray(array);
  const keys = parse(propPath);

  for (let i = 0; i < length; i++) if (i in array) set(array[i], keys, value);

  return array;
}

module.exports = setEach;
