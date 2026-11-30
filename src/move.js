'use strict';

const { mutableArray, integer } = require('./internal/validate');

/**
 * Moves one array position to its final destination index.
 *
 * Both positions must exist, even for empty input; negative positions are relative to the original
 * length. The destination is the final index and does not clamp. Both indexes are validated before
 * writes. A same-position move does nothing; holes are preserved. TypeScript preserves destination
 * alternatives in the returned element-array type, not original tuple positions.
 *
 * @template T
 * @param {T[]} array The actual array to update in place.
 * @param {number} fromIndex The finite safe-integer source position; negative indexes are relative to
 * the original length. Must identify an existing position.
 * @param {number} toIndex The finite safe-integer final destination position; negative indexes are
 * relative to the original length. Must identify an existing position.
 * @returns {T[]} The same input array, updated in place.
 * @throws {TypeError} When an invalid mutation target or invalid observable length.
 * @throws {TypeError} When nonnumeric index, range or size arguments; `RangeError` for non-finite,
 * fractional or unsafe integers, or bounds that violate this operation’s rules.
 * @throws Errors from callbacks, accessors or proxies propagate, as do failed writes. Earlier
 * mutations are not rolled back.
 * @example
 * A.move(['overview', 'files', 'activity', 'settings'], 1, 3);   // => ['overview', 'activity', 'settings', 'files']
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#movearray-fromindex-toindex
 */
function move(array, fromIndex, toIndex) {
  const length = mutableArray(array);

  integer(fromIndex, 'fromIndex');
  integer(toIndex, 'toIndex');
  const from = fromIndex < 0 ? length + fromIndex : fromIndex;
  const to = toIndex < 0 ? length + toIndex : toIndex;

  if (from < 0 || from >= length || to < 0 || to >= length) {
    throw new RangeError('move positions must be within the array');
  }

  if (from === to) {
    return array;
  }

  const present = from in array;
  const value = present ? array[from] : undefined;
  const step = from < to ? 1 : -1;

  for (let i = from; i !== to; i += step) {
    if (i + step in array) array[i] = array[i + step];
    else delete array[i];
  }

  if (present) array[to] = value;
  else delete array[to];

  return array;
}

module.exports = move;
