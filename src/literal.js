'use strict';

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
 * @returns {import('../index.js').Literal<T>} A new frozen wrapper whose readonly `value` is the
 * original payload.
 * @example
 * A.literal('data').value;       // => 'data'
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#literalvalue
 */
module.exports = require('./internal/literal').literal;
