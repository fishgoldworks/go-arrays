'use strict';

const MAX_LENGTH = 0xffffffff;

/** Validate rather than silently coercing an invalid collection. */
function arrayLike(value, name = 'array') {
  if (value === null || (typeof value !== 'object' && typeof value !== 'string')) {
    throw new TypeError(`${name} must be an array-like value`);
  }

  const length = value.length;

  if (!Number.isSafeInteger(length) || length < 0 || length > MAX_LENGTH) {
    throw new TypeError(`${name}.length must be an integer between 0 and ${MAX_LENGTH}`);
  }

  return length;
}

function mutableArray(value) {
  if (!Array.isArray(value)) throw new TypeError('array must be a mutable Array');

  // Array.isArray also accepts proxies, whose length reads are interceptable.
  return arrayLike(value);
}

function integer(value, name = 'index') {
  if (typeof value !== 'number') throw new TypeError(`${name} must be a number`);
  if (!Number.isSafeInteger(value)) throw new RangeError(`${name} must be a safe integer`);

  return value;
}

function callback(value, name = 'callback') {
  if (typeof value !== 'function') throw new TypeError(`${name} must be a function`);

  return value;
}

function capacity(length, added) {
  if (added > MAX_LENGTH - length) throw new RangeError('result exceeds the maximum array length');
}

module.exports = { MAX_LENGTH, arrayLike, mutableArray, integer, callback, capacity };
