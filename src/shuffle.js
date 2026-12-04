'use strict';

const { mutableArray } = require('./internal/validate');

/**
 * Shuffles array positions in place using Fisher–Yates swaps.
 *
 * Uses `Math.random` and preserves positional holes. The result is nondeterministic and is not suitable for
 * cryptographic selection. TypeScript preserves destination alternatives in the returned element-array
 * type, not original tuple positions.
 *
 * @template T
 * @param {T[]} array The actual array to update in place.
 * @returns {T[]} The same input array, updated in place.
 * @throws {TypeError} If `array` is not an actual array, or an observed array `length` is invalid.
 * @throws Errors from accessors or proxies propagate, as do failed writes. Earlier mutations are not rolled
 * back.
 * @example
 * A.shuffle([1, 2, 3]).length;   // => 3
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#shufflearray
 */
function shuffle(array) {
  const length = mutableArray(array);

  for (let i = length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));

    if (j === i) continue;
    const presentI = i in array;
    const presentJ = j in array;
    const valueI = presentI ? array[i] : undefined;
    const valueJ = presentJ ? array[j] : undefined;

    if (presentJ) array[i] = valueJ;
    else delete array[i];
    if (presentI) array[j] = valueI;
    else delete array[j];
  }

  return array;
}

module.exports = shuffle;
