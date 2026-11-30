'use strict';

// Compatible copies and module formats share identity recognition in one global.
// This registry is a cooperation protocol, not a security or serialization boundary.
// Resolve the host global without installing a globalThis polyfill.
const host = typeof globalThis !== 'undefined' ? globalThis : typeof self !== 'undefined' ? self : global;
const registryKey = Symbol.for('go-arrays.literal.registry.v1');
const descriptor = Object.getOwnPropertyDescriptor(host, registryKey);
let wrappers;

if (descriptor) {
  if (!Object.prototype.hasOwnProperty.call(descriptor, 'value')) {
    throw new TypeError('incompatible go-arrays literal registry');
  }

  wrappers = descriptor.value;
  // Intrinsic brand checking does not inspect user targets or invoke getters.
  try {
    WeakMap.prototype.has.call(wrappers, registryKey);
  } catch (_error) {
    // eslint-disable-next-line preserve-caught-error -- Intrinsic brand failures use the documented stable registry error on Node 8.
    throw new TypeError('incompatible go-arrays literal registry');
  }
} else {
  wrappers = new WeakMap();
  Object.defineProperty(host, registryKey, { value: wrappers });
}

const has = WeakMap.prototype.has;
const get = WeakMap.prototype.get;
const set = WeakMap.prototype.set;

/**
 * Creates a wrapper that treats a value as literal data in overloaded matching or replacement parameters.
 *
 * The payload is not cloned or frozen. The wrapper unwraps exactly one layer in overloaded
 * target/replacement slots; always-literal slots store or compare the wrapper itself. Compatible
 * copies share recognition within the same global realm; marker-shaped objects are not recognised
 * wrappers.
 *
 * @template T
 * @param {T} value The payload to treat as data in overloaded parameters.
 * @returns {import('../../index.js').Literal<T>} A new frozen wrapper whose readonly `value` is the
 * original payload.
 * @example
 * A.literal('data').value;       // => 'data'
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#literalvalue
 */
function literal(value) {
  const wrapper = Object.freeze(Object.defineProperty({ value }, '__go_arrays_literal_v1__', { value: true }));

  set.call(wrappers, wrapper, value);

  return wrapper;
}

function isLiteral(value) {
  return value !== null && typeof value === 'object' && has.call(wrappers, value);
}

function unwrap(value) {
  return get.call(wrappers, value);
}

module.exports = { literal, isLiteral, unwrap };
