import arrays = require('./index.js');
export default arrays;

/**
 * Adds individual values to the end of an array.
 *
 * Each value is data, including arrays and functions.
 *
 * Returned TypeScript aliases preserve destination alternatives and widen mutable tuples to element arrays.
 * Native array methods and explicitly widened aliases can still bypass these type constraints.
 *
 * @param array The actual array to update in place.
 * @param values Individual values to add; arrays and functions remain data.
 * @returns The same input array, updated in place.
 * @throws {TypeError} If `array` is not an actual array, or an observed array `length` is invalid.
 * @throws {RangeError} If the resulting array would exceed the maximum array length.
 * @throws Errors from accessors or proxies propagate, as do failed writes. Earlier mutations are not rolled
 * back.
 * @example
 * A.append([1], 2, 3);           // => [1, 2, 3]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#appendarray-values
 */
export const append: typeof arrays.append;

/**
 * Adds a list of values or one non-array value to the end of an array.
 *
 * An array is always a list of values; use `append` or an outer array to append an array-valued item.
 * Source length is captured once, self-appending is supported, and source holes become explicit
 * `undefined`.
 *
 * Returned TypeScript aliases preserve destination alternatives and widen mutable tuples to element arrays.
 * Native array methods and explicitly widened aliases can still bypass these type constraints.
 *
 * @param array The actual array to update in place.
 * @param values An array of values to add, or one non-array value. An array-valued item needs an outer
 * array.
 * @returns The same input array, updated in place.
 * @throws {TypeError} If `array` is not an actual array, or an observed array `length` is invalid.
 * @throws {RangeError} If the resulting array would exceed the maximum array length.
 * @throws Errors from accessors or proxies propagate, as do failed writes. Earlier mutations are not rolled
 * back.
 * @example
 * A.appendAll([1], [2, 3]);      // => [1, 2, 3]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#appendallarray-values
 */
export const appendAll: typeof arrays.appendAll;

/**
 * Returns a single array unchanged or collects the supplied values into a new array.
 *
 * A single array keeps its identity, holes and readonly/tuple type. Values are not cloned. Widened
 * array-like or broad object types include the possibility of an unwrapped array.
 *
 * @param values The values to collect; one actual array is returned unchanged.
 * @returns The original array for one array argument; otherwise a new array of the arguments, or `[]` when
 * none are supplied.
 * @example
 * A.asArray(1, 2);               // => [1, 2]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#asarrayvalues
 */
export const asArray: typeof arrays.asArray;

/**
 * Creates batches containing at most the requested number of positions.
 *
 * The last batch can be shorter. Holes and item references are preserved. Present batch elements and outer
 * batch entries are own data properties, bypassing inherited setters and readonly slots. This groups data;
 * it does not schedule work or limit concurrency.
 *
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param size The positive safe-integer maximum number of positions per batch.
 * @returns A new array of ordinary batch arrays, or `[]` for empty input.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws {TypeError} If `size` is not a number.
 * @throws {RangeError} If `size` is not a positive safe integer.
 * @throws Errors from accessors or proxies propagate.
 * @example
 * A.chunk([101, 102, 103, 104, 105], 2);   // => [[101, 102], [103, 104], [105]]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#chunkarray-size
 */
export const chunk: typeof arrays.chunk;

/**
 * Creates an array by copying the first input and concatenating the remaining values.
 *
 * The first input is copied positionally without consulting its own spreadability or constructor hooks.
 * Later inputs follow native `Symbol.isConcatSpreadable` and length-coercion rules; arrays normally spread
 * and scalars remain single values. Holes and item references are preserved. Each later argument is
 * concatenated by a separate native call on the accumulated array. Global changes to `Array.prototype` or
 * `Array[Symbol.species]` can therefore affect intermediate arrays, including their spreading and inherited
 * numeric getters.
 *
 * @param arrays The first input must be array-like; later arguments use native concatenation spreadability.
 * @returns A new array containing the copied first input and the concatenated values, or `[]` with no
 * arguments.
 * @throws {TypeError} If a supplied first input is not a supported array-like value, or its observed
 * `length` is invalid.
 * @throws {TypeError} If native concatenation cannot convert a later spreadable length to a number, or its
 * combined length exceeds `Number.MAX_SAFE_INTEGER`.
 * @throws {RangeError} If native concatenation's final array length is outside `0` through `2^32 - 1`.
 * @throws Errors from later-input coercion, accessors or proxies propagate.
 * @example
 * A.concat([1], [2], 3);         // => [1, 2, 3]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#concatarrays
 */
export const concat: typeof arrays.concat;

/**
 * Checks whether an array-like value contains a strictly equal value.
 *
 * Functions and arrays are always literal values. `NaN` does not match itself; signed zeros match. Absent
 * positions are skipped.
 *
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param value The literal value to match with `===`.
 * @param [fromIndex] The finite safe-integer starting position; negative indexes are relative to length.
 * Defaults to `0`.
 * @returns `true` if a present value matches with `===`; otherwise `false`.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws {TypeError} If an index is not a number.
 * @throws {RangeError} If an index is not a safe integer.
 * @throws Errors from accessors or proxies propagate.
 * @example
 * A.contains([1, 2], 2);         // => true
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#containsarray-value-fromindex
 */
export const contains: typeof arrays.contains;

/**
 * Creates a shallow array copy of a selected range.
 *
 * Negative bounds are relative to the captured length and clamp to the input. Reversed ranges return `[]`.
 * Reads present positions without consulting `constructor`, `Symbol.species`, `slice` or iteration
 * protocols.
 *
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param [fromIndex] The finite safe-integer starting position; negative indexes are relative to length.
 * Defaults to `0`.
 * @param [toIndex] The finite safe-integer exclusive end boundary; negative indexes are relative to length.
 * Defaults to `array.length`.
 * @returns A new ordinary array for the half-open range, preserving holes and item references.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws {TypeError} If a range boundary is not a number.
 * @throws {RangeError} If a range boundary is not a safe integer.
 * @throws Errors from accessors or proxies propagate.
 * @example
 * A.copy([0, 1, 2, 3], 1, 3);    // => [1, 2]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#copyarray-fromindex-toindex
 */
export const copy: typeof arrays.copy;

/**
 * Counts values matching a literal target or predicate.
 *
 * An array target is one literal value. A bare function is a synchronous predicate; use `literal(fn)` to
 * match a function by identity. Literal matching uses `===` and skips holes; predicates can observe holes
 * as `undefined`. Callbacks are synchronous, are not awaited and receive `(value, originalIndex,
 * originalCollection)` with `this` bound to the original collection. The starting length is captured: later
 * value changes can be seen, but appended positions are not visited.
 *
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param target One literal or synchronous predicate. An array is literal; use `literal(fn)` for function
 * data.
 * @param [fromIndex] The finite safe-integer starting position; negative indexes are relative to length.
 * Defaults to `0`.
 * @returns The number of matching positions; `0` when there are no matches.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws {TypeError} If an index is not a number.
 * @throws {RangeError} If an index is not a safe integer.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * A.count([1, 2, 1], 1);         // => 2
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#countarray-target-fromindex
 */
export const count: typeof arrays.count;

/**
 * Counts present values by a selected key.
 *
 * Does not retain grouped items. An empty input produces an empty map; an absent lookup returns
 * `undefined`. Keys use SameValueZero: `NaN` and signed zeros match; object and function keys use identity.
 * Selectors run once per present source item. Absent positions are skipped, but inherited indexed values
 * are visited. Callbacks are synchronous, are not awaited and receive `(value, originalIndex,
 * originalCollection)` with `this` bound to the original collection. The starting length is captured: later
 * value changes can be seen, but appended positions are not visited.
 *
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param keySelector A synchronous function called with `(value, index, array)` and `this` bound to the
 * original input. Computes one key per present item.
 * @returns A new map from each key to its occurrence count, in first-key encounter order.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws {TypeError} If `keySelector` is not a function.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * [...A.countBy(['open', 'closed', 'open'], status => status)];  // => [['open', 2], ['closed', 1]]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#countbyarray-keyselector
 */
export const countBy: typeof arrays.countBy;

/**
 * Creates a multiset difference by subtracting later occurrences from the first input.
 *
 * Each later occurrence removes at most one matching occurrence. Matching uses `===`; `NaN` survives
 * subtraction. Later inputs are read before the first. Holes read as `undefined`.
 *
 * @param arrays The array-like inputs. Each length is validated before indexed values are read.
 * @returns A new dense array of surviving first-input occurrences in their original order, or `[]` with no
 * inputs.
 * @throws {TypeError} If an input is not a supported array-like value, or its observed `length` is invalid.
 * @throws Errors from accessors or proxies propagate.
 * @example
 * A.diff([1, 1, 2], [1]);        // => [1, 2]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#diffarrays
 */
export const diff: typeof arrays.diff;

/**
 * Sets every position in a selected array range to one value.
 *
 * The range is half-open and does not extend the array. Reversed ranges do nothing. The same supplied
 * reference is stored in every selected position.
 *
 * @param array The actual array to update in place.
 * @param value The literal value to write.
 * @param [fromIndex] The finite safe-integer starting position; negative indexes are relative to length.
 * Defaults to `0`.
 * @param [toIndex] The finite safe-integer exclusive end boundary; negative indexes are relative to length.
 * Defaults to `array.length`.
 * @returns The same input array, updated in place.
 * @throws {TypeError} If `array` is not an actual array, or an observed array `length` is invalid.
 * @throws {TypeError} If a range boundary is not a number.
 * @throws {RangeError} If a range boundary is not a safe integer.
 * @throws Errors from accessors or proxies propagate, as do failed writes. Earlier mutations are not rolled
 * back.
 * @example
 * A.fill([0, 1, 2], 9, -2);      // => [0, 9, 9]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#fillarray-value-fromindex-toindex
 */
export const fill: typeof arrays.fill;

/**
 * Returns present values for which a predicate produces a truthy result.
 *
 * Absent positions are skipped. A sound type guard narrows the result. Callbacks are synchronous, are not
 * awaited and receive `(value, originalIndex, originalCollection)` with `this` bound to the original
 * collection. The starting length is captured: later value changes can be seen, but appended positions are
 * not visited.
 *
 * Retained values are created as own data properties, bypassing inherited numeric setters and readonly
 * slots. Callbacks are invoked without reading their `call` property; bound functions and arrows keep their
 * normal receiver semantics.
 *
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param fn A synchronous function called with `(value, index, array)` and `this` bound to the original
 * input. Truthy results select a match.
 * @returns A new dense array of retained values in source order, with original item references.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws {TypeError} If `fn` is not a function.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * A.filter([0, 1, 2], n => n > 0);   // => [1, 2]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#filterarray-fn
 */
export const filter: typeof arrays.filter;

/**
 * Returns the first value matching a literal target or predicate.
 *
 * An array target is one literal value. A bare function is a synchronous predicate; use `literal(fn)` to
 * match a function by identity. Literal matching uses `===` and skips holes; predicates can observe holes
 * as `undefined`. Use `search` to distinguish an actual `undefined` match from no match. Callbacks are
 * synchronous, are not awaited and receive `(value, originalIndex, originalCollection)` with `this` bound
 * to the original collection. The starting length is captured: later value changes can be seen, but
 * appended positions are not visited.
 *
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param target One literal or synchronous predicate. An array is literal; use `literal(fn)` for function
 * data.
 * @param [fromIndex] The finite safe-integer starting position; negative indexes are relative to length.
 * Defaults to `0`.
 * @returns The matched value, or `undefined` when there is no match.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws {TypeError} If an index is not a number.
 * @throws {RangeError} If an index is not a safe integer.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * A.find([1, 2, 3], n => n > 1);   // => 2
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#findarray-target-fromindex
 */
export const find: typeof arrays.find;

/**
 * Returns all values matching any supplied target.
 *
 * An outer target array supplies alternatives, tested in order with short-circuit matching. Each position
 * appears at most once. Nested arrays are literal values. Empty alternatives match nothing;
 * `literal(value)` forces one data target. Literal matching skips holes; predicates can visit them as
 * `undefined`. Callbacks are synchronous, are not awaited and receive `(value, originalIndex,
 * originalCollection)` with `this` bound to the original collection. The starting length is captured: later
 * value changes can be seen, but appended positions are not visited.
 *
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param target A literal, synchronous predicate or ordered array of alternatives. Use `literal(value)` to
 * force one data target.
 * @param [fromIndex] The finite safe-integer starting position; negative indexes are relative to length.
 * Defaults to `0`.
 * @returns A new dense array of matched values in source order, or `[]` when nothing matches.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws {TypeError} If an index is not a number.
 * @throws {RangeError} If an index is not a safe integer.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * A.findAll([1, 2, 3, 1], [3, 1]);   // => [1, 3, 1]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#findallarray-target-fromindex
 */
export const findAll: typeof arrays.findAll;

/**
 * Returns the indexes of all values matching any supplied target.
 *
 * An outer target array supplies alternatives, tested in order with short-circuit matching. Each position
 * appears at most once. Nested arrays are literal values. Empty alternatives match nothing;
 * `literal(value)` forces one data target. Literal matching skips holes; predicates can visit them as
 * `undefined`. Callbacks are synchronous, are not awaited and receive `(value, originalIndex,
 * originalCollection)` with `this` bound to the original collection. The starting length is captured: later
 * value changes can be seen, but appended positions are not visited.
 *
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param target A literal, synchronous predicate or ordered array of alternatives. Use `literal(value)` to
 * force one data target.
 * @param [fromIndex] The finite safe-integer starting position; negative indexes are relative to length.
 * Defaults to `0`.
 * @returns A new dense array of matching source indexes in source order, or `[]` when nothing matches.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws {TypeError} If an index is not a number.
 * @throws {RangeError} If an index is not a safe integer.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * A.findAllIndexes([1, 2, 3, 1], [3, 1]);  // => [0, 2, 3]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#findallindexesarray-target-fromindex
 */
export const findAllIndexes: typeof arrays.findAllIndexes;

/**
 * Returns the index of the first value matching a literal target or predicate.
 *
 * An array target is one literal value. A bare function is a synchronous predicate; use `literal(fn)` to
 * match a function by identity. Literal matching uses `===` and skips holes; predicates can observe holes
 * as `undefined`. Callbacks are synchronous, are not awaited and receive `(value, originalIndex,
 * originalCollection)` with `this` bound to the original collection. The starting length is captured: later
 * value changes can be seen, but appended positions are not visited.
 *
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param target One literal or synchronous predicate. An array is literal; use `literal(fn)` for function
 * data.
 * @param [fromIndex] The finite safe-integer starting position; negative indexes are relative to length.
 * Defaults to `0`.
 * @returns The matching source index, or `-1` when there is no match.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws {TypeError} If an index is not a number.
 * @throws {RangeError} If an index is not a safe integer.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * A.findIndex([1, 2, 3], n => n > 1);  // => 1
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#findindexarray-target-fromindex
 */
export const findIndex: typeof arrays.findIndex;

/**
 * Returns the last value matching a literal target or predicate.
 *
 * An array target is one literal value. A bare function is a synchronous predicate; use `literal(fn)` to
 * match a function by identity. Literal matching uses `===` and skips holes; predicates can observe holes
 * as `undefined`. Use `searchLast` to distinguish an actual `undefined` match from no match. Callbacks are
 * synchronous, are not awaited and receive `(value, originalIndex, originalCollection)` with `this` bound
 * to the original collection. The starting length is captured: later value changes can be seen, but
 * appended positions are not visited.
 *
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param target One literal or synchronous predicate. An array is literal; use `literal(fn)` for function
 * data.
 * @param [fromIndex] The finite safe-integer starting position; negative indexes are relative to length.
 * Defaults to `array.length - 1`.
 * @returns The matched value, or `undefined` when there is no match.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws {TypeError} If an index is not a number.
 * @throws {RangeError} If an index is not a safe integer.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * A.findLast([1, 2, 3], n => n > 1);   // => 3
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#findlastarray-target-fromindex
 */
export const findLast: typeof arrays.findLast;

/**
 * Returns the index of the last value matching a literal target or predicate.
 *
 * An array target is one literal value. A bare function is a synchronous predicate; use `literal(fn)` to
 * match a function by identity. Literal matching uses `===` and skips holes; predicates can observe holes
 * as `undefined`. Callbacks are synchronous, are not awaited and receive `(value, originalIndex,
 * originalCollection)` with `this` bound to the original collection. The starting length is captured: later
 * value changes can be seen, but appended positions are not visited.
 *
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param target One literal or synchronous predicate. An array is literal; use `literal(fn)` for function
 * data.
 * @param [fromIndex] The finite safe-integer starting position; negative indexes are relative to length.
 * Defaults to `array.length - 1`.
 * @returns The matching source index, or `-1` when there is no match.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws {TypeError} If an index is not a number.
 * @throws {RangeError} If an index is not a safe integer.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * A.findLastIndex([1, 2, 3], n => n > 1);  // => 2
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#findlastindexarray-target-fromindex
 */
export const findLastIndex: typeof arrays.findLastIndex;

/**
 * Creates an array by flattening nested arrays to a selected depth.
 *
 * Only actual arrays are flattened. Holes are skipped at every visited level, including at depth `0`. The
 * root and each expanded nested array have their observable lengths validated and captured once per
 * occurrence. Values at the depth limit are retained without inspecting their lengths. Output entries are
 * own data properties, unaffected by inherited numeric setters or readonly slots. `Infinity` uses iterative
 * traversal and rejects cyclic nesting; a finite depth can leave a cycle unexpanded. Structural array-like
 * payload types may represent either records or actual arrays, so their result types include both retention
 * and expansion; broad object payloads stay unknown.
 *
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param [depth] A nonnegative safe integer or `Infinity`. Defaults to `1`.
 * @returns A new dense array of flattened values, retaining unflattened item references.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws {TypeError} If `depth` has an invalid type.
 * @throws {RangeError} If numeric `depth` is neither a nonnegative safe integer nor `Infinity`.
 * @throws {RangeError} If cyclic nesting is encountered with `depth: Infinity`.
 * @throws Errors from accessors or proxies propagate.
 * @example
 * A.flat([1, [2, [3]]]);         // => [1, 2, [3]]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#flatarray-depth--1
 */
export const flat: typeof arrays.flat;

/**
 * Visits each present value with a callback and returns the original collection.
 *
 * The library does not write to the collection, but the callback may mutate it. Absent positions are
 * skipped. Callbacks are synchronous, are not awaited and receive `(value, originalIndex,
 * originalCollection)` with `this` bound to the original collection. The starting length is captured: later
 * value changes can be seen, but appended positions are not visited.
 *
 * Callbacks are invoked without reading their `call` property; bound functions and arrows keep their normal
 * receiver semantics. Numeric-keyed array-like records preserve element inference and the original
 * collection type.
 *
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param fn A synchronous function called with `(value, index, array)` and `this` bound to the original
 * input. Its result is ignored.
 * @returns The exact original collection; callback results are ignored.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws {TypeError} If `fn` is not a function.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * const input = [1, 2];
 * const visited = [];
 * const original = A.forEach(input, value => visited.push(value));
 *
 * visited;                       // => [1, 2]
 * original === input;            // => true
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#foreacharray-fn
 */
export const forEach: typeof arrays.forEach;

/**
 * Returns the value at an own-property path in each input position.
 *
 * Preserves `null`. Source holes produce the default. Paths do not follow inherited properties. Numeric
 * keys are property names, not end-relative positions.
 *
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param propPath An own-property path: dot/bracket string, direct key or nonempty dense array of
 * string/number/symbol keys.
 * @param [defaultValue] The value to use for missing or `undefined` path values; `null` is preserved.
 * Defaults to `undefined`.
 * @returns A new dense array of path values; missing or `undefined` values use `defaultValue`, or
 * `undefined` when no default is supplied.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws {TypeError} If a path or key is unsupported or unsafe.
 * @throws {SyntaxError} If a string path is malformed.
 * @throws {RangeError} If a numeric path key or bracket index is not a safe integer.
 * @throws Errors from accessors or proxies propagate.
 * @example
 * A.getEach([{ profile: { name: 'Mia' } }, {}], 'profile.name', 'Unknown');  // => ['Mia', 'Unknown']
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#geteacharray-proppath-defaultvalue
 */
export const getEach: typeof arrays.getEach;

/**
 * Returns the index of the first strictly equal value.
 *
 * Functions and arrays are literal values. Matching uses `===`, skips absent positions and never matches
 * `NaN`.
 *
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param value The literal value to match with `===`.
 * @param [fromIndex] The finite safe-integer starting position; negative indexes are relative to length.
 * Defaults to `0`.
 * @returns The matching source index, or `-1` when no present value matches.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws {TypeError} If an index is not a number.
 * @throws {RangeError} If an index is not a safe integer.
 * @throws Errors from accessors or proxies propagate.
 * @example
 * A.indexOf([1, 2, 1], 1);       // => 0
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#indexofarray-value-fromindex
 */
export const indexOf: typeof arrays.indexOf;

/**
 * Returns the starting index of the first contiguous subarray match.
 *
 * Each indexed pair compares with `===`; holes read as `undefined`. An empty subarray matches a normalised
 * boundary, defaulting to `0`.
 *
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param subarray The contiguous sequence to match with `===`; an empty input matches a boundary.
 * @param [fromIndex] The finite safe-integer starting position; negative indexes are relative to length.
 * Defaults to `0`.
 * @returns The matching start index, or `-1` when no subsequence matches.
 * @throws {TypeError} If `array` or `subarray` is not a supported array-like value, or an observed `length`
 * is invalid.
 * @throws {TypeError} If an index is not a number.
 * @throws {RangeError} If an index is not a safe integer.
 * @throws Errors from accessors or proxies propagate.
 * @example
 * A.indexOfSub([1, 2, 3, 2], [2, 3]);  // => 1
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#indexofsubarray-subarray-fromindex
 */
export const indexOfSub: typeof arrays.indexOfSub;

/**
 * Adds individual values at a normalised array boundary.
 *
 * Negative indexes are relative to length; the boundary clamps to `[0, length]`. Each value remains data.
 *
 * Returned TypeScript aliases preserve destination alternatives and widen mutable tuples to element arrays.
 * Native array methods and explicitly widened aliases can still bypass these type constraints.
 *
 * @param array The actual array to update in place.
 * @param index The finite safe-integer insertion boundary; negative indexes are relative to length and
 * clamp to the input.
 * @param values Individual values to add; arrays and functions remain data.
 * @returns The same input array, updated in place.
 * @throws {TypeError} If `array` is not an actual array, or an observed array `length` is invalid.
 * @throws {TypeError} If an index is not a number.
 * @throws {RangeError} If an index is not a safe integer.
 * @throws {RangeError} If the resulting array would exceed the maximum array length.
 * @throws Errors from accessors or proxies propagate, as do failed writes. Earlier mutations are not rolled
 * back.
 * @example
 * A.insert([1, 3], 1, 2);        // => [1, 2, 3]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#insertarray-index-values
 */
export const insert: typeof arrays.insert;

/**
 * Adds a list of values or one non-array value at a normalised array boundary.
 *
 * An array is always a list of values. Array-source values are captured before any library shifts,
 * including hidden aliasing through proxies. Source holes become explicit `undefined`. Capacity is checked
 * before and after capture; a boundary past a getter-shrunk end is clamped. Capture errors cause no library
 * shifts, but getter side effects are not rolled back.
 *
 * Returned TypeScript aliases preserve destination alternatives and widen mutable tuples to element arrays.
 * Native array methods and explicitly widened aliases can still bypass these type constraints.
 *
 * @param array The actual array to update in place.
 * @param index The finite safe-integer insertion boundary; negative indexes are relative to length and
 * clamp to the input.
 * @param values An array of values to add, or one non-array value. An array-valued item needs an outer
 * array.
 * @returns The same input array, updated in place.
 * @throws {TypeError} If `array` is not an actual array, or an observed array `length` is invalid.
 * @throws {TypeError} If an index is not a number.
 * @throws {RangeError} If an index is not a safe integer.
 * @throws {RangeError} If the resulting array would exceed the maximum array length.
 * @throws Errors from accessors or proxies propagate, as do failed writes. Earlier mutations are not rolled
 * back.
 * @example
 * A.insertAll([1, 4], 1, [2, 3]);  // => [1, 2, 3, 4]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#insertallarray-index-values
 */
export const insertAll: typeof arrays.insertAll;

/**
 * Creates a multiset intersection using the smallest occurrence count across inputs.
 *
 * Matching uses `===`, so `NaN` never matches another input. A one-input call copies all values, including
 * `NaN`. Holes read as `undefined`.
 *
 * @param arrays The array-like inputs. Each length is validated before indexed values are read.
 * @returns A new dense array of shared occurrences in first-input order, or `[]` with no inputs.
 * @throws {TypeError} If an input is not a supported array-like value, or its observed `length` is invalid.
 * @throws Errors from accessors or proxies propagate.
 * @example
 * A.intersect([2, 1, 2], [1, 2]);  // => [2, 1]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#intersectarrays
 */
export const intersect: typeof arrays.intersect;

/**
 * Creates an iterable iterator over a positional range.
 *
 * Bounds are absolute, not end-relative. `-1` is an exclusive reverse-end sentinel. The inferred step
 * points towards the endpoint; an explicit step must be nonzero and point in that direction. Length is
 * captured at creation, values are read live, holes yield `undefined`, and completion is permanent.
 *
 * `Symbol.iterator` returns this same iterator, retaining `hasNext` and the checked completion-result type.
 * `hasNext` does not read source values. A thrown indexed read leaves that position available to retry.
 * This positional iterator owns no external resource; an early for-of exit leaves its remaining positions
 * resumable.
 *
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param [fromIndex] The absolute start (inclusive) bound; `-1` is permitted for reverse termination.
 * Defaults to `0`.
 * @param [toIndex] The absolute end (exclusive) bound; `-1` is permitted for reverse termination. Defaults
 * to `array.length`.
 * @param [step] A nonzero finite safe integer that points towards the end bound. Defaults to `1 forwards;
 * -1 backwards`.
 * @returns A new iterator with `next()`, `hasNext()` and `Symbol.iterator`; completion returns `{ value:
 * undefined, done: true }`.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws {TypeError} If a bound or `step` is not a number.
 * @throws {RangeError} If a bound or `step` is not a safe integer, a bound is outside the allowed absolute
 * range, or `step` is zero or points away from the endpoint.
 * @throws Errors from accessors or proxies propagate.
 * @example
 * [...A.iterator([10, 20, 30], 2, -1)];  // => [30, 20, 10]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#iteratorarray-fromindex-toindex-step
 */
export const iterator: typeof arrays.iterator;

/**
 * Indexes present values by a selected key and a duplicate-key policy.
 *
 * The default duplicate policy is `error`. `first` retains the first item; `last` replaces it without
 * moving the key. Empty input still validates options and returns an empty map. Duplicate errors expose
 * readonly `code`, `key`, `index` and `firstIndex`; keys are not stringified. Keys use SameValueZero: `NaN`
 * and signed zeros match; object and function keys use identity. Selectors run once per present source
 * item. Absent positions are skipped, but inherited indexed values are visited. Callbacks are synchronous,
 * are not awaited and receive `(value, originalIndex, originalCollection)` with `this` bound to the
 * original collection. The starting length is captured: later value changes can be seen, but appended
 * positions are not visited.
 *
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param keySelector A synchronous function called with `(value, index, array)` and `this` bound to the
 * original input. Computes one key per present item.
 * @param [options] Duplicate policy: `{ duplicates: 'error' | 'first' | 'last' }`. Must be a non-null,
 * non-array object. Defaults to `{ duplicates: 'error' }`.
 * @returns A new map containing the selected original item for each key, in first-key encounter order.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws {TypeError} If `keySelector` is not a function.
 * @throws {TypeError} If `options` is invalid or its duplicate policy is unsupported.
 * @throws {Error} If a duplicate key occurs under `duplicates: 'error'`; its `code` is
 * `GO_ARRAYS_DUPLICATE_KEY`.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * [...A.keyBy([{ id: 1, name: 'Mina' }, { id: 2, name: 'Tama' }], user => user.id)];   // => [[1, { id: 1, name: 'Mina' }], [2, { id: 2, name: 'Tama' }]]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#keybyarray-keyselector-options
 */
export const keyBy: typeof arrays.keyBy;

/**
 * Returns the index of the last strictly equal value.
 *
 * Functions and arrays are literal values. Matching uses `===`, skips absent positions and never matches
 * `NaN`.
 *
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param value The literal value to match with `===`.
 * @param [fromIndex] The finite safe-integer starting position; negative indexes are relative to length.
 * Defaults to `array.length - 1`.
 * @returns The matching source index, or `-1` when no present value matches.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws {TypeError} If an index is not a number.
 * @throws {RangeError} If an index is not a safe integer.
 * @throws Errors from accessors or proxies propagate.
 * @example
 * A.lastIndexOf([1, 2, 1], 1);   // => 2
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#lastindexofarray-value-fromindex
 */
export const lastIndexOf: typeof arrays.lastIndexOf;

/**
 * Returns the starting index of the last contiguous subarray match.
 *
 * Each indexed pair compares with `===`; holes read as `undefined`. An empty subarray matches a normalised
 * boundary, defaulting to `array.length`.
 *
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param subarray The contiguous sequence to match with `===`; an empty input matches a boundary.
 * @param [fromIndex] The finite safe-integer starting position; negative indexes are relative to length.
 * Defaults to `array.length for an empty subarray; otherwise array.length - 1`.
 * @returns The matching start index, or `-1` when no subsequence matches.
 * @throws {TypeError} If `array` or `subarray` is not a supported array-like value, or an observed `length`
 * is invalid.
 * @throws {TypeError} If an index is not a number.
 * @throws {RangeError} If an index is not a safe integer.
 * @throws Errors from accessors or proxies propagate.
 * @example
 * A.lastIndexOfSub(['a', 'b', 'a'], ['a', 'b']);   // => 0
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#lastindexofsubarray-subarray-fromindex
 */
export const lastIndexOfSub: typeof arrays.lastIndexOfSub;

/**
 * Creates a wrapper that treats a value as literal data in overloaded matching or replacement parameters.
 *
 * The payload is not cloned or frozen. The wrapper unwraps exactly one layer in overloaded
 * target/replacement slots; always-literal slots store or compare the wrapper itself. Compatible copies
 * share recognition within the same global realm; marker-shaped objects are not recognised wrappers.
 *
 * @param value The payload to treat as data in overloaded parameters.
 * @returns A new frozen wrapper whose readonly `value` is the original payload.
 * @example
 * A.literal('data').value;       // => 'data'
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#literalvalue
 */
export const literal: typeof arrays.literal;

/**
 * Creates an array by transforming each present value.
 *
 * Callback results are stored without awaiting them. Callbacks are synchronous, are not awaited and receive
 * `(value, originalIndex, originalCollection)` with `this` bound to the original collection. The starting
 * length is captured: later value changes can be seen, but appended positions are not visited.
 *
 * Present results are created as own data properties, bypassing inherited numeric setters and readonly
 * slots. Callbacks are invoked without reading their `call` property; bound functions and arrows keep their
 * normal receiver semantics. Numeric-keyed array-like records preserve element and callback-result
 * inference.
 *
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param fn A synchronous function called with `(value, index, array)` and `this` bound to the original
 * input. Its result becomes the mapped value.
 * @returns A new array of callback results, preserving absent positions.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws {TypeError} If `fn` is not a function.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * A.map([1, 2], n => n * 2);     // => [2, 4]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#maparray-fn
 */
export const map: typeof arrays.map;

/**
 * Moves one array position to its final destination index.
 *
 * Both positions must exist, even for empty input; negative positions are relative to the original length.
 * The destination is the final index and does not clamp. Both indexes are validated before writes. A
 * same-position move does nothing; holes are preserved.
 *
 * @param array The actual array to update in place.
 * @param fromIndex The finite safe-integer source position; negative indexes are relative to the original
 * length. Must identify an existing position.
 * @param toIndex The finite safe-integer final destination position; negative indexes are relative to the
 * original length. Must identify an existing position.
 * @returns The same input array, updated in place.
 * @throws {TypeError} If `array` is not an actual array, or an observed array `length` is invalid.
 * @throws {TypeError} If an index is not a number.
 * @throws {RangeError} If an index is not a safe integer or does not identify an existing position.
 * @throws Errors from accessors or proxies propagate, as do failed writes. Earlier mutations are not rolled
 * back.
 * @example
 * A.move(['overview', 'files', 'activity', 'settings'], 1, 3);   // => ['overview', 'activity', 'settings', 'files']
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#movearray-fromindex-toindex
 */
export const move: typeof arrays.move;

/**
 * Creates two arrays of present values: predicate matches and nonmatches.
 *
 * Calls the predicate once per present item. Truthy results select the first array; other results select
 * the second. A sound type guard narrows both results. Callbacks are synchronous, are not awaited and
 * receive `(value, originalIndex, originalCollection)` with `this` bound to the original collection. The
 * starting length is captured: later value changes can be seen, but appended positions are not visited.
 *
 * Both output groups create own data properties, bypassing inherited numeric setters and readonly slots.
 * Callbacks are invoked without reading their `call` property; bound functions and arrows keep their normal
 * receiver semantics. Numeric-keyed array-like records preserve element inference in both output groups.
 *
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param predicate A synchronous function called with `(value, index, array)` and `this` bound to the
 * original input. Truthy results select a match.
 * @returns Two new dense arrays, `[matched, unmatched]`, preserving source order and item references.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws {TypeError} If `predicate` is not a function.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * A.partition([1, 2, 3, 4], n => n % 2 === 0);   // => [[2, 4], [1, 3]]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#partitionarray-predicate
 */
export const partition: typeof arrays.partition;

/**
 * Returns values at the requested positions in request order.
 *
 * Negative indexes are relative to the original length. Duplicate requests remain duplicates. Source holes
 * read as `undefined`. The index array is unchanged; its length is captured once and each request is
 * validated. Every request creates an own result data property, including an `undefined` result.
 *
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param indexes An actual array of finite safe-integer indexes, with negative indexes relative to the
 * original length.
 * @returns A new dense array with one value per requested index; out-of-range positions produce
 * `undefined`.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws {TypeError} If `indexes` is not an actual array or a requested index is not a number.
 * @throws {RangeError} If a requested index is not a safe integer.
 * @throws Errors from accessors or proxies propagate.
 * @example
 * A.pick(['a', 'b', 'c'], [2, 0, -1]);   // => ['c', 'a', 'c']
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#pickarray-indexes
 */
export const pick: typeof arrays.pick;

/**
 * Removes the first literal or predicate match from an array.
 *
 * An array target is one literal value. Bare functions are predicates; use `literal` for function data.
 * Positions before a forward `fromIndex` remain untouched. Retained positions stay in source order and
 * retain holes where applicable. Callbacks are synchronous, are not awaited and receive `(value,
 * originalIndex, originalCollection)` with `this` bound to the original collection. The starting length is
 * captured: later value changes can be seen, but appended positions are not visited.
 *
 * @param array The actual array to update in place.
 * @param target One literal or synchronous predicate. An array is literal; use `literal(fn)` for function
 * data.
 * @param [fromIndex] The finite safe-integer starting position; negative indexes are relative to length.
 * Defaults to `0`.
 * @returns The same input array, updated in place.
 * @throws {TypeError} If `array` is not an actual array, or an observed array `length` is invalid.
 * @throws {TypeError} If an index is not a number.
 * @throws {RangeError} If an index is not a safe integer.
 * @throws Errors from callbacks, accessors or proxies propagate, as do failed writes. Earlier mutations are
 * not rolled back.
 * @example
 * A.remove([1, 2, 1], 1);        // => [2, 1]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#removearray-target-fromindex
 */
export const remove: typeof arrays.remove;

/**
 * Removes all literal or predicate matches from an array.
 *
 * An outer target array supplies alternatives; an empty list matches nothing. Bare functions are
 * predicates; use `literal` for function data. Positions before a forward `fromIndex` remain untouched.
 * Retained positions stay in source order and retain holes where applicable. Callbacks are synchronous, are
 * not awaited and receive `(value, originalIndex, originalCollection)` with `this` bound to the original
 * collection. The starting length is captured: later value changes can be seen, but appended positions are
 * not visited.
 *
 * @param array The actual array to update in place.
 * @param target A literal, synchronous predicate or ordered array of alternatives. Use `literal(value)` to
 * force one data target.
 * @param [fromIndex] The finite safe-integer starting position; negative indexes are relative to length.
 * Defaults to `0`.
 * @returns The same input array, updated in place.
 * @throws {TypeError} If `array` is not an actual array, or an observed array `length` is invalid.
 * @throws {TypeError} If an index is not a number.
 * @throws {RangeError} If an index is not a safe integer.
 * @throws Errors from callbacks, accessors or proxies propagate, as do failed writes. Earlier mutations are
 * not rolled back.
 * @example
 * A.removeAll([1, 2, 1], 1);     // => [2]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#removeallarray-target-fromindex
 */
export const removeAll: typeof arrays.removeAll;

/**
 * Removes requested positions from an array.
 *
 * Accepts an index array or variadic indexes, but not an array mixed with extra indexes. Resolves all
 * indexes against the original length and validates them before writes. Duplicate requests remove once;
 * out-of-range requests are ignored. Zero requests do nothing.
 *
 * The library does not write to a separate index array. If it aliases the destination, the shared array is
 * compacted after its requests have been read.
 *
 * @param array The actual array to update in place.
 * @param positions Finite safe-integer indexes, supplied individually or as one index array. Negative
 * indexes are relative to the original length.
 * @returns The same input array, updated in place.
 * @throws {TypeError} If `array` is not an actual array, or an observed array `length` is invalid.
 * @throws {TypeError} If an index is not a number, or an index array is mixed with extra index arguments.
 * @throws {RangeError} If an index is not a safe integer.
 * @throws Errors from accessors or proxies propagate, as do failed writes. Earlier mutations are not rolled
 * back.
 * @example
 * A.removeAt([0, 1, 2, 3], [1, 3]);  // => [0, 2]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#removeatarray-positions
 */
export const removeAt: typeof arrays.removeAt;

/**
 * Removes the last literal or predicate match from an array.
 *
 * An array target is one literal value. Bare functions are predicates; use `literal` for function data.
 * Searches backwards from the normalised `fromIndex`. Removing a match shifts later positions towards the
 * start, including positions above that starting index. Retained positions stay in source order and retain
 * holes where applicable. Callbacks are synchronous, are not awaited and receive `(value, originalIndex,
 * originalCollection)` with `this` bound to the original collection. The starting length is captured: later
 * value changes can be seen, but appended positions are not visited.
 *
 * @param array The actual array to update in place.
 * @param target One literal or synchronous predicate. An array is literal; use `literal(fn)` for function
 * data.
 * @param [fromIndex] The finite safe-integer starting position; negative indexes are relative to length.
 * Defaults to `array.length - 1`.
 * @returns The same input array, updated in place.
 * @throws {TypeError} If `array` is not an actual array, or an observed array `length` is invalid.
 * @throws {TypeError} If an index is not a number.
 * @throws {RangeError} If an index is not a safe integer.
 * @throws Errors from callbacks, accessors or proxies propagate, as do failed writes. Earlier mutations are
 * not rolled back.
 * @example
 * A.removeLast([1, 2, 1], 1);    // => [1, 2]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#removelastarray-target-fromindex
 */
export const removeLast: typeof arrays.removeLast;

/**
 * Removes a selected half-open range from an array.
 *
 * Negative bounds are relative to length and clamp to the input. A reversed range removes nothing. Removed
 * values are not returned; array subclass species hooks are not consulted for discarded results.
 *
 * @param array The actual array to update in place.
 * @param [fromIndex] The finite safe-integer starting position; negative indexes are relative to length.
 * Defaults to `0`.
 * @param [toIndex] The finite safe-integer exclusive end boundary; negative indexes are relative to length.
 * Defaults to `array.length`.
 * @returns The same input array, updated in place.
 * @throws {TypeError} If `array` is not an actual array, or an observed array `length` is invalid.
 * @throws {TypeError} If a range boundary is not a number.
 * @throws {RangeError} If a range boundary is not a safe integer.
 * @throws Errors from accessors or proxies propagate, as do failed writes. Earlier mutations are not rolled
 * back.
 * @example
 * A.removeRange([0, 1, 2, 3], 1, 3);   // => [0, 3]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#removerangearray-fromindex-toindex
 */
export const removeRange: typeof arrays.removeRange;

/**
 * Replaces the first match in an array with a value or callback result.
 *
 * An array target is one literal value. A bare replacement function is invoked for each selected match; use
 * `literal(fn)` to store function data. Matches are selected before replacements run. Callbacks receive the
 * current value and original index, and can affect later values. Removed positions are not recreated.
 * Results are stored without awaiting them; previous writes are not rolled back after an error. Callbacks
 * are synchronous, are not awaited and receive `(value, originalIndex, originalCollection)` with `this`
 * bound to the original collection. The starting length is captured: later value changes can be seen, but
 * appended positions are not visited.
 *
 * @param array The actual array to update in place.
 * @param target One literal or synchronous predicate. An array is literal; use `literal(fn)` for function
 * data.
 * @param replacement The replacement value or synchronous callback; wrap a function with `literal` to store
 * it as data.
 * @param [fromIndex] The finite safe-integer starting position; negative indexes are relative to length.
 * Defaults to `0`.
 * @returns The same input array, updated in place.
 * @throws {TypeError} If `array` is not an actual array, or an observed array `length` is invalid.
 * @throws {TypeError} If an index is not a number.
 * @throws {RangeError} If an index is not a safe integer.
 * @throws Errors from callbacks, accessors or proxies propagate, as do failed writes. Earlier mutations are
 * not rolled back.
 * @example
 * A.replace([1, 2, 1], 1, 9);    // => [9, 2, 1]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#replacearray-target-replacement-fromindex
 */
export const replace: typeof arrays.replace;

/**
 * Replaces all matches in an array with a value or callback result.
 *
 * An outer target array supplies alternatives. A bare replacement function is invoked for each selected
 * match; use `literal(fn)` to store function data. Matches are selected before replacements run. Callbacks
 * receive the current value and original index, and can affect later values. Removed positions are not
 * recreated. Results are stored without awaiting them; previous writes are not rolled back after an error.
 * Callbacks are synchronous, are not awaited and receive `(value, originalIndex, originalCollection)` with
 * `this` bound to the original collection. The starting length is captured: later value changes can be
 * seen, but appended positions are not visited.
 *
 * @param array The actual array to update in place.
 * @param target A literal, synchronous predicate or ordered array of alternatives. Use `literal(value)` to
 * force one data target.
 * @param replacement The replacement value or synchronous callback; wrap a function with `literal` to store
 * it as data.
 * @param [fromIndex] The finite safe-integer starting position; negative indexes are relative to length.
 * Defaults to `0`.
 * @returns The same input array, updated in place.
 * @throws {TypeError} If `array` is not an actual array, or an observed array `length` is invalid.
 * @throws {TypeError} If an index is not a number.
 * @throws {RangeError} If an index is not a safe integer.
 * @throws Errors from callbacks, accessors or proxies propagate, as do failed writes. Earlier mutations are
 * not rolled back.
 * @example
 * A.replaceAll([10, 20, 30], n => n >= 20, (_, index) => index);   // => [10, 1, 2]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#replaceallarray-target-replacement-fromindex
 */
export const replaceAll: typeof arrays.replaceAll;

/**
 * Replaces the last match in an array with a value or callback result.
 *
 * An array target is one literal value. A bare replacement function is invoked for each selected match; use
 * `literal(fn)` to store function data. Matches are selected before replacements run. Callbacks receive the
 * current value and original index, and can affect later values. Removed positions are not recreated.
 * Results are stored without awaiting them; previous writes are not rolled back after an error. Callbacks
 * are synchronous, are not awaited and receive `(value, originalIndex, originalCollection)` with `this`
 * bound to the original collection. The starting length is captured: later value changes can be seen, but
 * appended positions are not visited.
 *
 * @param array The actual array to update in place.
 * @param target One literal or synchronous predicate. An array is literal; use `literal(fn)` for function
 * data.
 * @param replacement The replacement value or synchronous callback; wrap a function with `literal` to store
 * it as data.
 * @param [fromIndex] The finite safe-integer starting position; negative indexes are relative to length.
 * Defaults to `array.length - 1`.
 * @returns The same input array, updated in place.
 * @throws {TypeError} If `array` is not an actual array, or an observed array `length` is invalid.
 * @throws {TypeError} If an index is not a number.
 * @throws {RangeError} If an index is not a safe integer.
 * @throws Errors from callbacks, accessors or proxies propagate, as do failed writes. Earlier mutations are
 * not rolled back.
 * @example
 * A.replaceLast([1, 2, 1], 1, 9);  // => [1, 2, 9]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#replacelastarray-target-replacement-fromindex
 */
export const replaceLast: typeof arrays.replaceLast;

/**
 * Retains only matching positions at or after a starting index.
 *
 * An outer target array supplies alternatives; an empty list matches nothing. Bare functions are
 * predicates; use `literal` for function data. The prefix before `fromIndex` is also removed. Retained
 * positions stay in source order and retain holes where applicable. Callbacks are synchronous, are not
 * awaited and receive `(value, originalIndex, originalCollection)` with `this` bound to the original
 * collection. The starting length is captured: later value changes can be seen, but appended positions are
 * not visited.
 *
 * @param array The actual array to update in place.
 * @param target A literal, synchronous predicate or ordered array of alternatives. Use `literal(value)` to
 * force one data target.
 * @param [fromIndex] The finite safe-integer starting position; negative indexes are relative to length.
 * Defaults to `0`.
 * @returns The same input array, updated in place.
 * @throws {TypeError} If `array` is not an actual array, or an observed array `length` is invalid.
 * @throws {TypeError} If an index is not a number.
 * @throws {RangeError} If an index is not a safe integer.
 * @throws Errors from callbacks, accessors or proxies propagate, as do failed writes. Earlier mutations are
 * not rolled back.
 * @example
 * A.retainAll([1, 2, 3, 4], n => n % 2 === 0, 2);  // => [4]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#retainallarray-target-fromindex
 */
export const retainAll: typeof arrays.retainAll;

/**
 * Retains only a selected half-open range of an array.
 *
 * Negative bounds are relative to length and clamp to the input. A reversed range empties the array.
 *
 * @param array The actual array to update in place.
 * @param [fromIndex] The finite safe-integer starting position; negative indexes are relative to length.
 * Defaults to `0`.
 * @param [toIndex] The finite safe-integer exclusive end boundary; negative indexes are relative to length.
 * Defaults to `array.length`.
 * @returns The same input array, updated in place.
 * @throws {TypeError} If `array` is not an actual array, or an observed array `length` is invalid.
 * @throws {TypeError} If a range boundary is not a number.
 * @throws {RangeError} If a range boundary is not a safe integer.
 * @throws Errors from accessors or proxies propagate, as do failed writes. Earlier mutations are not rolled
 * back.
 * @example
 * A.retainRange([0, 1, 2, 3], 1, 3);   // => [1, 2]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#retainrangearray-fromindex-toindex
 */
export const retainRange: typeof arrays.retainRange;

/**
 * Reverses array positions in place.
 *
 * Positional holes are preserved.
 *
 * @param array The actual array to update in place.
 * @returns The same input array, updated in place.
 * @throws {TypeError} If `array` is not an actual array, or an observed array `length` is invalid.
 * @throws Errors from accessors or proxies propagate, as do failed writes. Earlier mutations are not rolled
 * back.
 * @example
 * A.reverse([1, 2, 3]);          // => [3, 2, 1]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#reversearray
 */
export const reverse: typeof arrays.reverse;

/**
 * Returns the value and index of the first literal or predicate match.
 *
 * An array target is one literal value. A bare function is a synchronous predicate; use `literal(fn)` to
 * match a function by identity. Literal matching uses `===` and skips holes; predicates can observe holes
 * as `undefined`. A record distinguishes an actual `undefined` match from no match. Callbacks are
 * synchronous, are not awaited and receive `(value, originalIndex, originalCollection)` with `this` bound
 * to the original collection. The starting length is captured: later value changes can be seen, but
 * appended positions are not visited.
 *
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param target One literal or synchronous predicate. An array is literal; use `literal(fn)` for function
 * data.
 * @param [fromIndex] The finite safe-integer starting position; negative indexes are relative to length.
 * Defaults to `0`.
 * @returns A `{ value, index }` record for the match, or `undefined` when there is no match.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws {TypeError} If an index is not a number.
 * @throws {RangeError} If an index is not a safe integer.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * A.search(['a', 'b'], 'b');     // => { value: 'b', index: 1 }
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#searcharray-target-fromindex
 */
export const search: typeof arrays.search;

/**
 * Returns value-and-index records for all values matching any supplied target.
 *
 * An outer target array supplies alternatives, tested in order with short-circuit matching. Each position
 * appears at most once. Nested arrays are literal values. Empty alternatives match nothing;
 * `literal(value)` forces one data target. Literal matching skips holes; predicates can visit them as
 * `undefined`. Callbacks are synchronous, are not awaited and receive `(value, originalIndex,
 * originalCollection)` with `this` bound to the original collection. The starting length is captured: later
 * value changes can be seen, but appended positions are not visited.
 *
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param target A literal, synchronous predicate or ordered array of alternatives. Use `literal(value)` to
 * force one data target.
 * @param [fromIndex] The finite safe-integer starting position; negative indexes are relative to length.
 * Defaults to `0`.
 * @returns A new dense array of `{ value, index }` records in source order, or `[]` when nothing matches.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws {TypeError} If an index is not a number.
 * @throws {RangeError} If an index is not a safe integer.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * A.searchAll(['a', 'b', 'a'], 'a');   // => [{ value: 'a', index: 0 }, { value: 'a', index: 2 }]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#searchallarray-target-fromindex
 */
export const searchAll: typeof arrays.searchAll;

/**
 * Returns the value and index of the last literal or predicate match.
 *
 * An array target is one literal value. A bare function is a synchronous predicate; use `literal(fn)` to
 * match a function by identity. Literal matching uses `===` and skips holes; predicates can observe holes
 * as `undefined`. A record distinguishes an actual `undefined` match from no match. Callbacks are
 * synchronous, are not awaited and receive `(value, originalIndex, originalCollection)` with `this` bound
 * to the original collection. The starting length is captured: later value changes can be seen, but
 * appended positions are not visited.
 *
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param target One literal or synchronous predicate. An array is literal; use `literal(fn)` for function
 * data.
 * @param [fromIndex] The finite safe-integer starting position; negative indexes are relative to length.
 * Defaults to `array.length - 1`.
 * @returns A `{ value, index }` record for the match, or `undefined` when there is no match.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws {TypeError} If an index is not a number.
 * @throws {RangeError} If an index is not a safe integer.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * A.searchLast(['a', 'b', 'a'], 'a');  // => { value: 'a', index: 2 }
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#searchlastarray-target-fromindex
 */
export const searchLast: typeof arrays.searchLast;

/**
 * Sets an own-property path on each present object in an array.
 *
 * Mutates nested objects as well as returning the array. Creates missing/nullish containers as arrays for
 * canonical array-index next keys, or objects otherwise. It will not overwrite nonnull primitive
 * intermediates. Newly created containers are independent; existing objects and the supplied value
 * reference remain shared. Function values are stored, not invoked. Skips absent item positions and rejects
 * unsafe path segments and standard prototype write destinations. TypeScript preserves destination
 * alternatives in returned element arrays, and writes must fit every possible record/path variant. Known
 * primitive/function containers are rejected statically; functions at terminal paths remain data.
 *
 * Required named parent types are assumed to describe own properties. If a parent is inherited or
 * supplied by a prototype getter, assign a complete own parent before writing below it.
 *
 * @param array The actual array to update in place.
 * @param propPath An own-property path: dot/bracket string, direct key or nonempty dense array of
 * string/number/symbol keys.
 * @param value The value allowed by the selected path; known TypeScript paths constrain its type. The same
 * value or reference is assigned to every selected path.
 * @returns The same input array, updated in place.
 * @throws {TypeError} If `array` is not an actual array, or an observed array `length` is invalid.
 * @throws {TypeError} If a path, key or write destination is unsupported or unsafe.
 * @throws {SyntaxError} If a string path is malformed.
 * @throws {RangeError} If a numeric path key or bracket index is not a safe integer.
 * @throws Errors from accessors or proxies propagate, as do failed writes. Earlier mutations are not rolled
 * back.
 * @example
 * A.setEach([{}, {}], 'profile.active', true);   // => [{ profile: { active: true } }, { profile: { active: true } }]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#seteacharray-proppath-value
 */
export const setEach: typeof arrays.setEach;

/**
 * Shuffles array positions in place using Fisher–Yates swaps.
 *
 * Uses `Math.random` and preserves positional holes. The result is nondeterministic and is not suitable for
 * cryptographic selection.
 *
 * @param array The actual array to update in place.
 * @returns The same input array, updated in place.
 * @throws {TypeError} If `array` is not an actual array, or an observed array `length` is invalid.
 * @throws Errors from accessors or proxies propagate, as do failed writes. Earlier mutations are not rolled
 * back.
 * @example
 * A.shuffle([1, 2, 3]).length;   // => 3
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#shufflearray
 */
export const shuffle: typeof arrays.shuffle;

/**
 * Sorts an array in place using native array sorting rules.
 *
 * Without a comparator, native string ordering applies. A comparator orders by a negative, zero or positive
 * result. This follows native comparator-result coercion; it is distinct from `orderBy` finite-number
 * validation.
 *
 * @param array The actual array to update in place.
 * @param [compareFn] The native sort comparator; a negative/zero/positive result orders the pair. Defaults
 * to `undefined (native string ordering)`.
 * @returns The same input array, updated in place.
 * @throws {TypeError} If `array` is not an actual array, or an observed array `length` is invalid.
 * @throws {TypeError} If `compareFn` is defined but is not a function.
 * @throws Errors from callbacks, accessors or proxies propagate, as do failed writes. Earlier mutations are
 * not rolled back.
 * @example
 * A.sort([10, 2, 1], (a, b) => a - b);   // => [1, 2, 10]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#sortarray-comparefn
 */
export const sort: typeof arrays.sort;

/**
 * Converts an array-like value to a shallow array copy.
 *
 * Accepts strings and typed arrays, but does not consume arbitrary iterables. Inherited indexed values
 * become own result properties; item references are retained. Present output values are own data
 * properties, bypassing inherited setters and readonly slots.
 *
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @returns A new ordinary array containing the indexed values and preserving absent positions.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws Errors from accessors or proxies propagate.
 * @example
 * A.toArray('ab');               // => ['a', 'b']
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#toarrayarray
 */
export const toArray: typeof arrays.toArray;

/**
 * Creates a multiset union using the largest occurrence count across inputs.
 *
 * Preserves first-input order, then adds the earliest required extra occurrences from later inputs.
 * Matching uses `===`; every `NaN` occurrence is distinct. Holes read as `undefined`.
 *
 * @param arrays The array-like inputs. Each length is validated before indexed values are read.
 * @returns A new dense array with maximum multiplicities, or `[]` with no inputs.
 * @throws {TypeError} If an input is not a supported array-like value, or its observed `length` is invalid.
 * @throws {RangeError} If the result would exceed the maximum array length.
 * @throws Errors from accessors or proxies propagate.
 * @example
 * A.union([1], [1, 2, 1]);       // => [1, 1, 2]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#unionarrays
 */
export const union: typeof arrays.union;

/**
 * Returns the first occurrence of each value, using structural equality or a custom comparison function.
 *
 * Default structural comparison supports arrays, plain objects, dates and regular expressions, including
 * cycles and shared-reference topology. Other instances compare by identity. `NaN` deduplicates and signed
 * zeros match. Holes become `undefined`. A custom comparator uses runtime truthiness and is not awaited;
 * TypeScript requires a `boolean` result. This is not a general-purpose deep-equality engine.
 *
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param [equals] A synchronous comparison of `(retainedRepresentative, candidate)`. Truthy results skip
 * the candidate; TypeScript requires `boolean`.
 * @returns A new dense array of first representatives, retaining original item references.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws {TypeError} If `equals` is defined but is not a function.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * A.unique([{ id: 1 }, { id: 1 }, { id: 2 }]);   // => [{ id: 1 }, { id: 2 }]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#uniquearray-equals
 */
export const unique: typeof arrays.unique;

/**
 * Returns the first present value for each selected key.
 *
 * Keys use SameValueZero: `NaN` and signed zeros match; object and function keys use identity. Selectors
 * run once per present source item. Absent positions are skipped, but inherited indexed values are visited.
 * Callbacks are synchronous, are not awaited and receive `(value, originalIndex, originalCollection)` with
 * `this` bound to the original collection. The starting length is captured: later value changes can be
 * seen, but appended positions are not visited.
 *
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param keySelector A synchronous function called with `(value, index, array)` and `this` bound to the
 * original input. Computes one key per present item.
 * @returns A new dense array of first representatives in source order, retaining original item references.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws {TypeError} If `keySelector` is not a function.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * A.uniqueBy([{ id: 7, name: 'First' }, { id: 8 }, { id: 7, name: 'Later' }], user => user.id);  // => [{ id: 7, name: 'First' }, { id: 8 }]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#uniquebyarray-keyselector
 */
export const uniqueBy: typeof arrays.uniqueBy;

/**
 * A matched `value` and its original numeric `index`.
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#public-helper-types
 */
export type Match<T> = arrays.Match<T>;

/**
 * An iterable iterator with `hasNext()` and `next()`. Once exhausted, later `next()` calls stay done.
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#public-helper-types
 */
export type RangeIterator<T> = arrays.RangeIterator<T>;

/**
 * A string path, direct number or symbol key, or readonly key array. Runtime checks validate the path
 * syntax and contents.
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#public-helper-types
 */
export type PropertyPath = arrays.PropertyPath;

/**
 * A synchronous callback receiving a value, its index and the original collection as both argument and
 * receiver.
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#public-helper-types
 */
export type Callback<T, R = unknown, A extends ArrayLike<T> = ArrayLike<T>> = arrays.Callback<T, R, A>;

/**
 * A collection callback whose result is tested for truthiness.
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#public-helper-types
 */
export type Predicate<T, A extends ArrayLike<T> = ArrayLike<T>> = arrays.Predicate<T, A>;

/**
 * One literal value, literal wrapper or predicate for a single-target operation.
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#public-helper-types
 */
export type Target<T, A extends ArrayLike<T> = ArrayLike<T>> = arrays.Target<T, A>;

/**
 * One target or an ordered array of alternatives for an all-match operation.
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#public-helper-types
 */
export type Targets<T, A extends ArrayLike<T> = ArrayLike<T>> = arrays.Targets<T, A>;

/**
 * A pairwise comparison returning `boolean`, with no required receiver.
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#public-helper-types
 */
export type Equality<T> = arrays.Equality<T>;

/**
 * The readonly wrapper returned by `literal`, exposing its original payload as `value`. Its shape alone
 * does not establish runtime recognition.
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#public-helper-types
 */
export type Literal<T> = arrays.Literal<T>;

/**
 * The duplicate-key policy used by `keyBy`: `error`, `first` or `last`.
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#public-helper-types
 */
export type KeyByOptions = arrays.KeyByOptions;

/**
 * The error shape produced by `keyBy` under its error policy, including `code`, `key`, `index` and
 * `firstIndex`.
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#public-helper-types
 */
export type DuplicateKeyError<K = unknown> = arrays.DuplicateKeyError<K>;

/**
 * Returns present values whose selected keys are absent from a supplied key collection.
 *
 * Snapshots keys before invoking source selectors. Non-function array-like keys take precedence over
 * iteration; strings supply UTF-16 indexed values and holes are skipped. Finite iterables are consumed
 * once, including functions implementing `Symbol.iterator`; a function's `length` is arity and is not read.
 * An infinite iterable need not terminate. This is membership filtering, not multiset subtraction. Keys use
 * SameValueZero: `NaN` and signed zeros match; object and function keys use identity. Selectors run once
 * per present source item. Absent positions are skipped, but inherited indexed values are visited.
 * Callbacks are synchronous, are not awaited and receive `(value, originalIndex, originalCollection)` with
 * `this` bound to the original collection. The starting length is captured: later value changes can be
 * seen, but appended positions are not visited.
 *
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param keys Keys to snapshot before source selectors run. Iterables must be finite; non-function
 * array-like inputs take precedence.
 * @param keySelector A synchronous function called with `(value, index, array)` and `this` bound to the
 * original input. Computes one key per present item.
 * @returns A new dense array of retained values in source order, including every retained duplicate and
 * original reference.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws {TypeError} If `keys` is not a supported array-like or iterable collection, or its observed
 * array-like `length` is invalid.
 * @throws {TypeError} If `keySelector` is not a function.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * A.excludeBy([{ id: 1 }, { id: 1 }, { id: 2 }], new Set([1]), user => user.id);   // => [{ id: 2 }]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#excludebyarray-keys-keyselector
 */
export const excludeBy: typeof arrays.excludeBy;

/**
 * Groups all present values by a selected key.
 *
 * Group arrays are distinct; their items retain the original references. Empty input returns an empty map.
 * Keys use SameValueZero: `NaN` and signed zeros match; object and function keys use identity. Selectors
 * run once per present source item. Absent positions are skipped, but inherited indexed values are visited.
 * Callbacks are synchronous, are not awaited and receive `(value, originalIndex, originalCollection)` with
 * `this` bound to the original collection. The starting length is captured: later value changes can be
 * seen, but appended positions are not visited.
 *
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param keySelector A synchronous function called with `(value, index, array)` and `this` bound to the
 * original input. Computes one key per present item.
 * @returns A new map of fresh group arrays, preserving first-key encounter order and source order within
 * each group.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws {TypeError} If `keySelector` is not a function.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * [...A.groupBy(['open', 'closed', 'open'], status => status)];  // => [['open', ['open', 'open']], ['closed', ['closed']]]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#groupbyarray-keyselector
 */
export const groupBy: typeof arrays.groupBy;

/**
 * Returns present values whose selected keys are included in a supplied key collection.
 *
 * Snapshots keys before invoking source selectors. Non-function array-like keys take precedence over
 * iteration; strings supply UTF-16 indexed values and holes are skipped. Finite iterables are consumed
 * once, including functions implementing `Symbol.iterator`; a function's `length` is arity and is not read.
 * An infinite iterable need not terminate. This is membership filtering, not multiset subtraction. Keys use
 * SameValueZero: `NaN` and signed zeros match; object and function keys use identity. Selectors run once
 * per present source item. Absent positions are skipped, but inherited indexed values are visited.
 * Callbacks are synchronous, are not awaited and receive `(value, originalIndex, originalCollection)` with
 * `this` bound to the original collection. The starting length is captured: later value changes can be
 * seen, but appended positions are not visited.
 *
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param keys Keys to snapshot before source selectors run. Iterables must be finite; non-function
 * array-like inputs take precedence.
 * @param keySelector A synchronous function called with `(value, index, array)` and `this` bound to the
 * original input. Computes one key per present item.
 * @returns A new dense array of retained values in source order, including every retained duplicate and
 * original reference.
 * @throws {TypeError} If `array` is not a supported array-like value, or an observed `length` is invalid.
 * @throws {TypeError} If `keys` is not a supported array-like or iterable collection, or its observed
 * array-like `length` is invalid.
 * @throws {TypeError} If `keySelector` is not a function.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * A.includeBy([{ id: 1 }, { id: 1 }, { id: 2 }], [1], user => user.id);  // => [{ id: 1 }, { id: 1 }]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#includebyarray-keys-keyselector
 */
export const includeBy: typeof arrays.includeBy;

/**
 * Creates a stably ordered array using selector and comparison rules.
 *
 * Computes each rule key once per present item. `null`, `undefined` and numeric `NaN` share the missing-key
 * class, placed by `nulls` independently of direction. Without a comparator, nonmissing keys for each rule
 * must be one primitive kind: number, bigint, string or boolean. Custom comparators receive nonmissing keys
 * and must return finite numbers. Empty rules make a dense copy; rules are validated even for empty input.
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
export const orderBy: typeof arrays.orderBy;

/**
 * The primitive key types supported by default ordering, plus `null` and `undefined`.
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#public-helper-types
 */
export type OrderKey = arrays.OrderKey;

/**
 * A numeric comparison of nonmissing selected keys, with no required receiver. Runtime checks require a
 * finite result.
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#public-helper-types
 */
export type KeyComparator<K> = arrays.KeyComparator<K>;

/**
 * A rule with `select`, `order`, `nulls` and `compare`. Custom key types require a comparator; built-in key
 * types can use default ordering.
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#public-helper-types
 */
export type OrderRule<T, K = OrderKey, A extends ArrayLike<unknown> = ArrayLike<T>> = arrays.OrderRule<T, K, A>;

/**
 * The element type represented by an array-like collection, or `never` for an unsupported type.
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#public-helper-types
 */
export type CollectionValue<A> = arrays.CollectionValue<A>;

/**
 * A callback whose element, collection argument and receiver types come from its collection type.
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#public-helper-types
 */
export type CollectionCallback<A extends ArrayLike<unknown>, R> = arrays.CollectionCallback<A, R>;
