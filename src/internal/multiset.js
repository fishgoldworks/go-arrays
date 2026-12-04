'use strict';

const { arrayLike, capacity } = require('./validate');

function inputs(arrays) {
  return arrays.map((array, index) => ({ array, length: arrayLike(array, `arrays[${index}]`) }));
}

/** Private captures and outputs must not invoke inherited numeric setters. */
function writeValue(array, index, value) {
  if (index in array) {
    Object.defineProperty(array, index, { value, writable: true, enumerable: true, configurable: true });
  } else array[index] = value;
}

function appendValue(array, value) {
  const index = array.length;

  capacity(index, 1);
  writeValue(array, index, value);
}

/** Map uses SameValueZero. Skip NaN to retain this API's strict === contract. */
function counts({ array, length }, values) {
  const result = new Map();

  for (let i = 0; i < length; i++) {
    const value = array[i];

    // Reuse exactly these observed values when the caller later emits results.
    if (values !== undefined) writeValue(values, i, value);
    if (value === value) result.set(value, (result.get(value) || 0) + 1);
  }

  return result;
}

module.exports = { inputs, counts, appendValue };
