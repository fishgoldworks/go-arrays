/**
 * Returns the first representative of each structurally equal value or custom equivalence class.
 *
 * Default structural comparison supports arrays, plain objects, dates and regular expressions,
 * including cycles and shared-reference topology. Other instances compare by identity. `NaN`
 * deduplicates and signed zeros match. Holes become `undefined`. A custom comparator uses runtime
 * truthiness and is not awaited; TypeScript requires a boolean result. This is not a general-purpose
 * deep-equality engine.
 *
 * Arrays and nonarrays are distinct even with the same prototype. Supported graph traversal and
 * representative lists create own entries, bypassing inherited numeric setters and readonly slots.
 * Comparators receive `(retainedRepresentative, candidate)` with an undefined receiver (bound functions
 * retain their bound receiver). A comparator requiring object state must be bound or use a closure.
 *
 * If a supported RegExp flag has no intrinsic getter at import time, regular expressions compare
 * by identity. Flags unsupported by the engine do not prevent structural comparison.
 *
 * @param array The non-function array-like input, with an integer length from `0` through `2^32 - 1`.
 * @param [equals] A pairwise equivalence comparator. JavaScript accepts truthy results; TypeScript
 * requires `boolean`. Defaults to `undefined (scoped structural comparison)`.
 * @returns A new dense array of first representatives, retaining original item references.
 * @throws {TypeError} When an invalid array-like input or invalid observable length.
 * @throws {TypeError} When an invalid callback or rule configuration.
 * @throws Errors from callbacks, accessors or proxies propagate.
 * @example
 * A.unique([{ id: 1 }, { id: 1 }, { id: 2 }]);   // => [{ id: 1 }, { id: 2 }]
 * @see https://github.com/fishgoldworks/go-arrays/blob/master/docs/API.md#uniquearray-equals
 */
import { unique } from '../index.js';
export = unique;
