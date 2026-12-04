'use strict';

const { integer } = require('./validate');

/** Normalize a slice/insertion boundary, not a position to be removed. */
function boundary(index, length, fallback = 0) {
  if (index === undefined) {
    return fallback;
  }

  integer(index);
  // Array positions use canonical +0, including a caller-supplied -0.
  if (index === 0) index = 0;

  return index < 0 ? Math.max(length + index, 0) : Math.min(index, length);
}

function backwards(index, length) {
  if (index === undefined) {
    return length - 1;
  }

  integer(index);
  // Array positions use canonical +0, including a caller-supplied -0.
  if (index === 0) index = 0;

  return index < 0 ? Math.max(length + index, -1) : Math.min(index, length - 1);
}

function range(length, fromIndex, toIndex) {
  return [boundary(fromIndex, length), boundary(toIndex, length, length)];
}

module.exports = { boundary, backwards, range };
