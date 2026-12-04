'use strict';

const { arrayLike, callback } = require('./internal/validate');

const missing = (value) => value === null || value === undefined || (typeof value === 'number' && Number.isNaN(value));

// Private caches must not consult or write inherited indexed properties.
function setOwn(array, index, value) {
  if (index in array)
    Object.defineProperty(array, index, { value, writable: true, enumerable: true, configurable: true });
  else array[index] = value;
}

function normalizeRules(rules) {
  if (!Array.isArray(rules)) throw new TypeError('rules must be an array');
  const length = arrayLike(rules, 'rules');
  const result = new Array(length);

  for (let i = 0; i < length; i++) {
    const rule = rules[i];

    if (rule === null || typeof rule !== 'object' || Array.isArray(rule)) {
      throw new TypeError('each ordering rule must be an object');
    }

    // Read configuration once before any selector can mutate caller-owned rules.
    const select = callback(rule.select, 'rule.select');
    const order = rule.order;
    const nulls = rule.nulls;
    const compare = rule.compare;

    if (order !== undefined && order !== 'asc' && order !== 'desc') {
      throw new TypeError("rule.order must be 'asc' or 'desc'");
    }

    if (nulls !== undefined && nulls !== 'first' && nulls !== 'last') {
      throw new TypeError("rule.nulls must be 'first' or 'last'");
    }

    if (compare !== undefined) callback(compare, 'rule.compare');
    setOwn(result, i, { select, direction: order === 'desc' ? -1 : 1, missingFirst: nulls === 'first', compare });
  }

  return result;
}

/**
 * Creates a stably ordered array using selector and comparison rules.
 *
 * Computes each rule key once per present item. `null`, `undefined` and numeric `NaN` share the missing-key
 * class, placed by `nulls` independently of direction. Without a comparator, nonmissing keys for each rule
 * must be one primitive kind: number, bigint, string or boolean. Custom comparators receive nonmissing keys
 * and must return finite numbers. Empty rules make a dense copy; rules are validated even for empty input.
 *
 * Selectors ignore their own `call` property. Comparators receive an undefined receiver; bound comparators
 * retain their bound receiver. Private caches and outputs use own indexed data entries.
 *
 * @template T, K
 * @param {ArrayLike<T>} array The non-function array-like input, with an integer length from `0` through
 * `2^32 - 1`.
 * @param {import('../index.js').OrderRule<T, K>[]} rules An actual array of rules with `select`, optional
 * `order` (`asc`/`desc`), `nulls` (`first`/`last`), and `compare`. Rule defaults are `asc` and `last`.
 * @returns {T[]} A new dense array of the original values in rule order; ties preserve source order.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws {TypeError} If `rules` is not an array, a rule or selected key is invalid, or a comparator result
 * is not a finite number.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * A.orderBy(
 *   [{ priority: 1, age: 3 }, { priority: 2, age: 1 }, { priority: 1, age: 2 }],
 *   [{ select: item => item.priority, order: 'desc' }, { select: item => item.age }]
 * );                             // => [{ priority: 2, age: 1 }, { priority: 1, age: 2 }, { priority: 1, age: 3 }]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#orderbyarray-rules
 */
function orderBy(array, rules) {
  const length = arrayLike(array);
  const normalized = normalizeRules(rules);
  const source = Object(array);
  const keyTypes = new Array(normalized.length);
  const entries = [];

  for (let i = 0; i < length; i++) {
    if (!(i in source)) continue;
    const value = source[i];
    const keys = new Array(normalized.length);

    for (let r = 0; r < normalized.length; r++) {
      const rule = normalized[r];
      const key = Reflect.apply(rule.select, array, [value, i, array]);

      if (rule.compare === undefined && !missing(key)) {
        const type = typeof key;

        if (type !== 'number' && type !== 'bigint' && type !== 'string' && type !== 'boolean') {
          throw new TypeError('nonprimitive ordering keys require rule.compare');
        }

        if (Object.prototype.hasOwnProperty.call(keyTypes, r) && keyTypes[r] !== type) {
          throw new TypeError('mixed ordering key types require rule.compare or a normalized selector');
        }

        setOwn(keyTypes, r, type);
      }

      setOwn(keys, r, key);
    }

    setOwn(entries, entries.length, { value, index: i, keys });
  }

  entries.sort((a, b) => {
    for (let r = 0; r < normalized.length; r++) {
      const rule = normalized[r];
      const left = a.keys[r],
        right = b.keys[r];
      const leftMissing = missing(left),
        rightMissing = missing(right);

      if (leftMissing || rightMissing) {
        if (leftMissing && rightMissing) continue;

        return leftMissing === rule.missingFirst ? -1 : 1;
      }

      const compare = rule.compare;
      const result = compare === undefined ? (left < right ? -1 : left > right ? 1 : 0) : compare(left, right);

      if (typeof result !== 'number' || !Number.isFinite(result)) {
        throw new TypeError('rule.compare must return a finite number');
      }

      if (result !== 0) {
        return (result < 0 ? -1 : 1) * rule.direction;
      }
    }

    return a.index - b.index;
  });

  return entries.map((entry) => entry.value);
}

module.exports = orderBy;
