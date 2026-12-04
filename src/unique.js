'use strict';

const { arrayLike, callback, capacity } = require('./internal/validate');
const equal = require('./internal/equal');

// Private lists must create own values even when a numeric prototype slot exists.
function appendOwn(array, value) {
  const index = array.length;

  if (index in array) {
    capacity(index, 1);
    Object.defineProperty(array, index, { value, writable: true, enumerable: true, configurable: true });
  } else array.push(value);
}

/**
 * Returns the first occurrence of each value, using structural equality or a custom comparison function.
 *
 * Default structural comparison supports arrays, plain objects, dates and regular expressions, including
 * cycles and shared-reference topology. Other instances compare by identity. `NaN` deduplicates and signed
 * zeros match. Holes become `undefined`. A custom comparator uses runtime truthiness and is not awaited;
 * TypeScript requires a `boolean` result. This is not a general-purpose deep-equality engine.
 *
 * Arrays and nonarrays are distinct even with the same prototype. Supported graph traversal and
 * representative lists create own entries, bypassing inherited numeric setters and readonly slots.
 * Comparators receive `(retainedRepresentative, candidate)` with an `undefined` receiver (bound functions
 * retain their bound receiver). A comparator requiring object state must be bound or use a closure.
 *
 * If a supported RegExp flag has no intrinsic getter at import time, regular expressions compare by
 * identity. Flags unsupported by the engine do not prevent structural comparison.
 *
 * @template T
 * @param {ArrayLike<T>} array The non-function array-like input, with an integer length from `0` through
 * `2^32 - 1`.
 * @param {import('../index.js').Equality<T>} [equals] A synchronous comparison of `(retainedRepresentative,
 * candidate)`. Truthy results skip the candidate; TypeScript requires `boolean`.
 * @returns {T[]} A new dense array of first representatives, retaining original item references.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws {TypeError} If `equals` is defined but is not a function.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * A.unique([{ id: 1 }, { id: 1 }, { id: 2 }]);   // => [{ id: 1 }, { id: 2 }]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#uniquearray-equals
 */
function unique(array, equals) {
  const length = arrayLike(array);

  if (equals !== undefined) callback(equals, 'equals');
  const compare = equals === undefined ? equal : equals;
  const result = [];
  const objects = [];
  const primitives = new Set();

  for (let i = 0; i < length; i++) {
    const value = array[i];

    if (equals === undefined && (value === null || typeof value !== 'object')) {
      if (!primitives.has(value)) {
        primitives.add(value);
        appendOwn(result, value);
      }

      continue;
    }

    const candidates = equals === undefined ? objects : result;
    let duplicate = false;

    for (const existing of candidates) {
      if (compare(existing, value)) {
        duplicate = true;
        break;
      }
    }

    if (!duplicate) {
      appendOwn(result, value);
      if (equals === undefined) appendOwn(objects, value);
    }
  }

  return result;
}

module.exports = unique;
