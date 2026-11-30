'use strict';

const { arrayLike, integer, capacity } = require('./internal/validate');

// Both output values and traversal frames must bypass inherited numeric setters.
function appendOwn(array, value) {
  const index = array.length;

  if (index in array) {
    capacity(index, 1);
    Object.defineProperty(array, index, { value, writable: true, enumerable: true, configurable: true });
  } else array.push(value);
}

/**
 * Creates an array by flattening nested arrays to a selected depth.
 *
 * Only actual arrays are flattened. Holes are skipped at every visited level, including at depth `0`.
 * The root and each expanded nested array have their observable lengths validated and captured once
 * per occurrence. Values at the depth limit are retained without inspecting their lengths.
 * Output entries are own data properties, unaffected by inherited numeric setters or readonly slots.
 * `Infinity` uses iterative traversal and rejects cyclic nesting; a finite depth can leave a cycle
 * unexpanded. Structural array-like payload types may represent either records or actual arrays,
 * so their result types include both retention and expansion; broad object payloads stay unknown.
 *
 * @template T
 * @param {ArrayLike<T>} array The non-function array-like input, with an integer length from `0`
 * through `2^32 - 1`.
 * @param {number} [depth] A nonnegative safe integer or `Infinity`. Defaults to `1`.
 * @returns {unknown[]} A new dense array of flattened values, retaining unflattened item references.
 * @throws {TypeError} When an invalid array-like input or invalid observable length.
 * @throws {TypeError} When nonnumeric index, range or size arguments; `RangeError` for non-finite,
 * fractional or unsafe integers, or bounds that violate this operation’s rules.
 * @throws {RangeError} When cyclic nesting when `depth` is `Infinity`.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * A.flat([1, [2, [3]]], Infinity);   // => [1, 2, 3]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#flatarray-depth--1
 */
function flat(array, depth = 1) {
  const length = arrayLike(array);

  if (depth !== Infinity) {
    integer(depth, 'depth');
    if (depth < 0) throw new RangeError('depth must be nonnegative');
  }

  const result = [];
  const root = Object(array);

  // The common finite depths need no frame allocations or active-path tracking.
  if (depth === 0) {
    for (let i = 0; i < length; i++) if (i in root) appendOwn(result, root[i]);

    return result;
  }

  if (depth === 1) {
    for (let i = 0; i < length; i++) {
      if (!(i in root)) continue;
      const value = root[i];

      if (Array.isArray(value)) {
        const size = arrayLike(value, 'nested array');

        for (let j = 0; j < size; j++) if (j in value) appendOwn(result, value[j]);
      } else appendOwn(result, value);
    }

    return result;
  }

  const stack = [{ source: root, length, index: 0, depth }];
  const active = depth === Infinity ? new Set([root]) : null;

  while (stack.length > 0) {
    const frame = stack[stack.length - 1];

    if (frame.index >= frame.length) {
      if (active) active.delete(frame.source);
      stack.pop();
      continue;
    }

    const index = frame.index++;

    if (!(index in frame.source)) continue;
    const value = frame.source[index];

    if (frame.depth > 0 && Array.isArray(value)) {
      if (active && active.has(value)) throw new RangeError('cannot infinitely flatten a cyclic array');
      if (active) active.add(value);
      appendOwn(stack, { source: value, length: arrayLike(value, 'nested array'), index: 0, depth: frame.depth - 1 });
    } else {
      appendOwn(result, value);
    }
  }

  return result;
}

module.exports = flat;
