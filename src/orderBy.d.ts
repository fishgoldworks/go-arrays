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
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param rules An actual array of rules with `select`, optional `order` (`asc`/`desc`), `nulls`
 * (`first`/`last`), and `compare`. Rule defaults are `asc` and `last`.
 * @returns A new dense array of the original values in rule order; ties preserve source order.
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
import Arrays = require('../index');
declare const orderBy: typeof Arrays.orderBy;
export = orderBy;
