'use strict';

const { arrayLike, callback } = require('./internal/validate');

/**
 * Creates two arrays of present values: predicate matches and nonmatches.
 *
 * Calls the predicate once per present item. Truthy results select the first array; other results select
 * the second. A sound type guard narrows both results. Callbacks are synchronous, are not awaited and
 * receive `(value, originalIndex, originalCollection)` with `this` bound to the original collection. The
 * starting length is captured: later value changes can be seen, but appended positions are not visited.
 *
 * Both output groups create own data properties, bypassing inherited numeric setters and readonly slots.
 * Callbacks are invoked without reading their `call` property; bound functions and arrows keep their normal
 * receiver semantics. Numeric-keyed array-like records preserve element inference in both output groups.
 *
 * @template T
 * @param {ArrayLike<T>} array The non-function array-like input, with an integer length from `0` through
 * `2^32 - 1`.
 * @param {import('../index.js').Predicate<T>} predicate A synchronous function called with `(value, index,
 * array)` and `this` bound to the original input. Truthy results select a match.
 * @returns {[T[], T[]]} Two new dense arrays, `[matched, unmatched]`, preserving source order and item
 * references.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws {TypeError} If `predicate` is not a function.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * A.partition([1, 2, 3, 4], n => n % 2 === 0);   // => [[2, 4], [1, 3]]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#partitionarray-predicate
 */
function partition(array, predicate) {
  const length = arrayLike(array);

  callback(predicate, 'predicate');
  const source = Object(array);
  const matched = [];
  const unmatched = [];

  for (let i = 0; i < length; i++) {
    if (!(i in source)) continue;
    const value = source[i];
    const result = Reflect.apply(predicate, array, [value, i, array]) ? matched : unmatched;
    const index = result.length;

    if (index in result) {
      Object.defineProperty(result, index, { value, writable: true, enumerable: true, configurable: true });
    } else result[index] = value;
  }

  return [matched, unmatched];
}

module.exports = partition;
