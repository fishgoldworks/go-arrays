'use strict';

const { capacity, arrayLike } = require('./validate');

/** Move elements without densifying holes or expanding function arguments. */
function insertValues(array, index, values) {
  const count = values.length;
  const length = arrayLike(array);

  capacity(length, count);
  if (count === 0) {
    return array;
  }

  // Capturing insertion values can run getters that shrink the destination.
  index = Math.min(index, length);
  for (let i = length - 1; i >= index; i--) {
    if (i in array) array[i + count] = array[i];
    else delete array[i + count];
  }

  for (let i = 0; i < count; i++) array[index + i] = values[i];
  array.length = length + count;

  return array;
}

/** Stable O(n) compaction. Selected positions always refer to the input positions. */
function compact(array, selected, retain) {
  const length = arrayLike(array);
  let write = 0;

  for (let read = 0; read < length; read++) {
    if (selected.has(read) !== retain) continue;
    if (write !== read) {
      if (read in array) array[write] = array[read];
      else delete array[write];
    }

    write++;
  }

  if (write !== length) array.length = write;

  return array;
}

/** findAllIndexes already supplies sorted, unique indexes: no Set is needed. */
function compactSorted(array, indexes, retain) {
  // Capture length after matching: predicates can grow or shrink the array.
  const length = arrayLike(array);
  let write = 0;
  let cursor = 0;

  for (let read = 0; read < length; read++) {
    const selected = cursor < indexes.length && indexes[cursor] === read;

    if (selected) cursor++;
    if (selected !== retain) continue;
    if (write !== read) {
      if (read in array) array[write] = array[read];
      else delete array[write];
    }

    write++;
  }

  if (write !== length) array.length = write;

  return array;
}

/** Remove one captured half-open span without splice/species allocation. */
function removeSpan(array, start, end, length) {
  const count = Math.max(end - start, 0);

  if (count === 0) {
    return array;
  }

  // Preserve V8's highly optimized splice path for ordinary local arrays. Array
  // subclasses and arrays with an own constructor take the allocation-free path
  // so discarded splice results cannot invoke caller-controlled species hooks.
  if (Object.getPrototypeOf(array) === Array.prototype && !Object.prototype.hasOwnProperty.call(array, 'constructor')) {
    Array.prototype.splice.call(array, start, count);

    return array;
  }

  if (end < length) Array.prototype.copyWithin.call(array, start, end, length);
  array.length = length - count;

  return array;
}

module.exports = { insertValues, compact, compactSorted, removeSpan };
