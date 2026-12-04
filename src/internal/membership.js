'use strict';

const { arrayLike, callback } = require('./validate');

function snapshotKeys(keys) {
  const type = typeof keys;

  if (keys === null || (type !== 'object' && type !== 'function' && type !== 'string')) {
    throw new TypeError('keys must be array-like or iterable');
  }

  // Non-function array-likes take precedence, including skipping absent key slots.
  // A function's length is its arity; iterable functions use the iterator protocol.
  if (type === 'string' || (type !== 'function' && 'length' in keys)) {
    const length = arrayLike(keys, 'keys');
    const source = Object(keys);
    const result = new Set();

    for (let i = 0; i < length; i++) if (i in source) result.add(source[i]);

    return result;
  }

  // Always copy, including Sets: callbacks cannot change the membership snapshot.
  // Native Set construction reads and calls the iterator method once.
  return new Set(keys);
}

function selectByMembership(array, keys, keySelector, include) {
  const length = arrayLike(array);

  callback(keySelector, 'keySelector');
  const selected = snapshotKeys(keys);
  const source = Object(array);
  const result = [];

  for (let i = 0; i < length; i++) {
    if (!(i in source)) continue;
    const value = source[i];
    const key = Reflect.apply(keySelector, array, [value, i, array]);

    if (selected.has(key) === include) {
      const index = result.length;

      if (index in result)
        Object.defineProperty(result, index, { value, writable: true, enumerable: true, configurable: true });
      else result[index] = value;
    }
  }

  return result;
}

module.exports = { selectByMembership };
