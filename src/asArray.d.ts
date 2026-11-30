/**
 * Returns a single array unchanged or collects the supplied values into a new array.
 *
 * A single array keeps its identity, holes and readonly/tuple type. Values are not cloned. Widened array-like
 * or broad object types include the possibility of an unwrapped array.
 *
 * @param values The values to collect; one actual array is returned unchanged.
 * @returns The original array for one array argument; otherwise a new array of the arguments, or `[]`
 * when none are supplied.
 * @example
 * A.asArray(1, 2);               // => [1, 2]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#asarrayvalues
 */
import { asArray } from '../index.js';
export = asArray;
