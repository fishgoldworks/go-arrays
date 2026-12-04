'use strict';

// Targeted mutation checks prove that regressions fail for the relevant assertion,
// not merely because a module is missing or has invalid syntax. Source is never edited.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { spawn, spawnSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const { replaceMutation } = require('./lib/mutation-source');
const { testEnvironment } = require('./run-node-tests');
const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'go-arrays-mutations-'));
const mutations = [
  [
    'equality rejects NaN RegExp lastIndex',
    'src/internal/equal.js',
    '!sameValueZero(a.lastIndex, b.lastIndex)',
    'a.lastIndex !== b.lastIndex',
    'equality: RegExp NaN lastIndex deduplicates repeated and equivalent expressions',
    'unique-contracts.test.js'
  ],
  [
    'path snapshots accept unrelated inherited tokens',
    'src/internal/path.js',
    'if (!own(keys, i))',
    'if (!(i in keys))',
    'paths: setEach rejects a sparse key snapshot despite null prototype',
    'path-boundaries.test.js'
  ],
  [
    'C01 ignores supported but unreadable RegExp flags',
    'src/internal/equal.js',
    'regexpFlagsReadable = false;',
    'regexpFlagsReadable = true;',
    'fresh cjs leaf preserves regex distinctions without hasIndices',
    'capability-boundaries.test.js'
  ],
  [
    'unique results invoke inherited writes',
    'src/unique.js',
    'if (index in array) {',
    'if (false) {',
    'unique: primitive representatives bypass inherited readonly',
    'unique-contracts.test.js'
  ],
  [
    'unique candidate list invokes inherited writes',
    'src/unique.js',
    'if (equals === undefined) appendOwn(objects, value);',
    'if (equals === undefined) objects.push(value);',
    'unique: structural candidate and pair stacks bypass inherited setter',
    'unique-contracts.test.js'
  ],
  [
    'equality stack invokes inherited writes',
    'src/internal/equal.js',
    'if (index in array) {',
    'if (false) {',
    'unique: structural candidate and pair stacks bypass inherited readonly',
    'unique-contracts.test.js'
  ],
  [
    'equality flag table invokes inherited writes',
    'src/internal/equal.js',
    'if (descriptor && descriptor.get) appendOwn(getters, [descriptor.get, flag]);',
    'if (descriptor && descriptor.get) getters.push([descriptor.get, flag]);',
    'equality: cold helper initialization preserves intrinsic RegExp flag comparisons',
    'unique-contracts.test.js'
  ],
  [
    'equality forgets symmetric array identity',
    'src/internal/equal.js',
    'if (array !== Array.isArray(b)) { return false; }',
    '',
    'equality: the real Array prototype cannot equal an ordinary empty record',
    'unique-contracts.test.js'
  ],
  [
    'multiset snapshots invoke inherited writes',
    'src/internal/multiset.js',
    'if (index in array) {',
    'if (false) {',
    'union: single-input output bypasses inherited setter',
    'multiset-contracts.test.js'
  ],
  [
    'union extra values bypass protected output',
    'src/union.js',
    'maximum.set(value, present + 1);\n        appendValue(result, value);',
    'maximum.set(value, present + 1);\n        result.push(value);',
    'union: extra extra output bypasses inherited readonly',
    'multiset-contracts.test.js'
  ],
  [
    'union NaN bypasses protected output',
    'src/union.js',
    'if (value !== value) {\n        appendValue(result, value);',
    'if (value !== value) {\n        result.push(value);',
    'union: extra NaN output bypasses inherited setter',
    'multiset-contracts.test.js'
  ],
  [
    'intersection bypasses protected output',
    'src/intersect.js',
    'appendValue(result, value);',
    'result.push(value);',
    'intersect: final output bypasses a late inherited setter',
    'multiset-contracts.test.js'
  ],
  [
    'difference bypasses protected output',
    'src/diff.js',
    'else appendValue(result, value);',
    'else result.push(value);',
    'diff: single-input output bypasses inherited setter',
    'multiset-contracts.test.js'
  ],
  [
    'move rereads its captured source',
    'src/move.js',
    'const value = present ? array[from] : undefined;',
    'const value = present ? (array[from], array[from]) : undefined;',
    'move 0 to 2: captures the source then shifts adjacent live positions in order',
    'reordering-contracts.test.js'
  ],
  [
    'native sort binds an unexpected receiver',
    'src/sort.js',
    'return Array.prototype.sort.call(array, compareFn);',
    'return Array.prototype.sort.call(array, compareFn && compareFn.bind(array));',
    'sort: native invocation accepts a shadowed call',
    'reordering-contracts.test.js'
  ],
  [
    'shuffle excludes a valid endpoint draw',
    'src/shuffle.js',
    'Math.floor(Math.random() * (i + 1))',
    'Math.floor(Math.random() * i)',
    'shuffle: every finite draw path maps uniquely to a permutation through length five',
    'reordering-contracts.test.js'
  ],
  [
    'replacement consults a caller-owned call property',
    'src/internal/replacement.js',
    'Reflect.apply(replacement, array, [current, index, array])',
    'replacement.call(array, current, index, array)',
    'replace: invokes replacement with throwing call getter',
    'replacement-contracts.test.js'
  ],
  [
    'replacement loses its original receiver',
    'src/internal/replacement.js',
    'Reflect.apply(replacement, array, [current, index, array])',
    'Reflect.apply(replacement, undefined, [current, index, array])',
    'replaceLast: invokes replacement with shadowed call',
    'replacement-contracts.test.js'
  ],
  [
    'replacement swaps current value and original index',
    'src/internal/replacement.js',
    'Reflect.apply(replacement, array, [current, index, array])',
    'Reflect.apply(replacement, array, [index, current, array])',
    'replaceAll: invokes replacement with shadowed call',
    'replacement-contracts.test.js'
  ],
  [
    'removeAt reads a nonexistent request',
    'src/removeAt.js',
    'if (positions.length === 0) { return array; }',
    '',
    'removeAt: zero requests ignore inherited array',
    'removal-retention-contracts.test.js'
  ],
  [
    'removeAt skips destination validation with no requests',
    'src/removeAt.js',
    'const length = mutableArray(array);\n  if (positions.length === 0) { return array; }',
    'if (positions.length === 0) { return array; }\n  const length = mutableArray(array);',
    'removeAt: zero requests still validate the destination first',
    'removal-retention-contracts.test.js'
  ],
  [
    'insertion snapshot loses own data properties',
    'src/insertAll.js',
    'if (i in items) {',
    'if (false) {',
    'insertAll: snapshot slot 0 bypasses inherited setter',
    'append-insert-contracts.test.js'
  ],
  [
    'insertion snapshot rereads an input accessor',
    'src/insertAll.js',
    'const value = values[i];',
    'const value = values[i]; values[i];',
    'insertAll: inherited input accessors are read once, not replayed from the snapshot',
    'append-insert-contracts.test.js'
  ],
  [
    'flat loses own output creation',
    'src/flat.js',
    'if (index in array) {',
    'if (false) {',
    'flat depth 0: creates own output over inherited setter',
    'flattening-contracts.test.js'
  ],
  [
    'flat loses own traversal frames',
    'src/flat.js',
    "appendOwn(stack, { source: value, length: arrayLike(value, 'nested array'), index: 0, depth: frame.depth - 1 });",
    "stack.push({ source: value, length: arrayLike(value, 'nested array'), index: 0, depth: frame.depth - 1 });",
    'flat depth Infinity: nested traversal frames bypass inherited setter',
    'flattening-contracts.test.js'
  ],
  [
    'flat shallow child length is unchecked',
    'src/flat.js',
    "const size = arrayLike(value, 'nested array');",
    'const size = value.length;',
    'flat depth 1: rejects malformed nested lengths before indexed access',
    'flattening-contracts.test.js'
  ],
  [
    'flat deep child length is unchecked',
    'src/flat.js',
    "length: arrayLike(value, 'nested array'), index: 0",
    'length: value.length, index: 0',
    'flat depth 2: rejects malformed nested lengths before indexed access',
    'flattening-contracts.test.js'
  ],
  [
    'matching consults a caller-owned call property',
    'src/internal/matching.js',
    'Reflect.apply(target, array, [value, index, array])',
    'target.call(array, value, index, array)',
    'find: invokes a predicate with a shadowed call property',
    'query-invocation.test.js'
  ],
  [
    'matching loses the original collection receiver',
    'src/internal/matching.js',
    'Reflect.apply(target, array, [value, index, array])',
    'Reflect.apply(target, undefined, [value, index, array])',
    'count: invokes a predicate with a shadowed call property',
    'query-invocation.test.js'
  ],
  [
    'matching swaps predicate value and index',
    'src/internal/matching.js',
    'Reflect.apply(target, array, [value, index, array])',
    'Reflect.apply(target, array, [index, value, array])',
    'searchAll: invokes a predicate with a shadowed call property',
    'query-invocation.test.js'
  ],
  [
    'map loses own output creation',
    'src/map.js',
    'if (i in result) {',
    'if (false) {',
    'map: result slots bypass inherited setter',
    'traversal-contracts.test.js'
  ],
  [
    'filter loses own output creation',
    'src/filter.js',
    'if (index in result) {',
    'if (false) {',
    'filter: result slots bypass inherited setter',
    'traversal-contracts.test.js'
  ],
  [
    'partition loses own output creation',
    'src/partition.js',
    'if (index in result) {',
    'if (false) {',
    'partition: result slots bypass inherited setter',
    'traversal-contracts.test.js'
  ],
  [
    'map consults a callback property',
    'src/map.js',
    'Reflect.apply(fn, array, [value, i, array])',
    'fn.call(array, value, i, array)',
    'map: invokes a callback with a shadowed call property',
    'traversal-contracts.test.js'
  ],
  [
    'filter consults a callback property',
    'src/filter.js',
    'Reflect.apply(fn, array, [value, i, array])',
    'fn.call(array, value, i, array)',
    'filter: invokes a callback with a shadowed call property',
    'traversal-contracts.test.js'
  ],
  [
    'forEach consults a callback property',
    'src/forEach.js',
    'Reflect.apply(fn, array, [value, i, array])',
    'fn.call(array, value, i, array)',
    'forEach: invokes a callback with a shadowed call property',
    'traversal-contracts.test.js'
  ],
  [
    'partition consults a callback property',
    'src/partition.js',
    'Reflect.apply(predicate, array, [value, i, array])',
    'predicate.call(array, value, i, array)',
    'partition: invokes a callback with a shadowed call property',
    'traversal-contracts.test.js'
  ],
  [
    'indexOfSub reverses observable pair evaluation order',
    'src/indexOfSub.js',
    'array[i + j] === subarray[j]',
    'subarray[j] === array[i + j]',
    'indexOfSub: reads each length once and each compared source value before the pattern',
    'subarray-contracts.test.js'
  ],
  [
    'indexOfSub follows the changing pattern length',
    'src/indexOfSub.js',
    'while (j < size && array[i + j] === subarray[j]) j++;',
    'while (j < subarray.length && array[i + j] === subarray[j]) j++;',
    'indexOfSub: retains the captured pattern size when a getter deletes the tail',
    'subarray-contracts.test.js'
  ],
  [
    'lastIndexOfSub reverses observable pair evaluation order',
    'src/lastIndexOfSub.js',
    'array[i + j] === subarray[j]',
    'subarray[j] === array[i + j]',
    'lastIndexOfSub: reads each length once and each compared source value before the pattern',
    'subarray-contracts.test.js'
  ],
  [
    'lastIndexOfSub follows the changing pattern length',
    'src/lastIndexOfSub.js',
    'while (j < size && array[i + j] === subarray[j]) j++;',
    'while (j < subarray.length && array[i + j] === subarray[j]) j++;',
    'lastIndexOfSub: retains the captured pattern size when a getter deletes the tail',
    'subarray-contracts.test.js'
  ],
  [
    'forward search examines impossible candidates',
    'src/indexOfSub.js',
    'const last = length - size;',
    'const last = length;',
    'indexOfSub: impossible and empty patterns perform no indexed reads',
    'subarray-contracts.test.js'
  ],
  [
    'collection fails to create an own output slot',
    'src/internal/matching.js',
    'if (index in result) {',
    'if (false) {',
    'findAll: compiled collection owns output slots despite inherited descriptors',
    'query-contracts.test.js'
  ],
  [
    'inherited predicate is ignored for absent source values',
    'src/internal/matching.js',
    "if (i in alternatives && typeof alternatives[i] === 'function') { return true; }",
    "if (i in alternatives && typeof alternatives[i] === 'function') { return false; }",
    'findAll: late inherited predicates observe absent Proxy values',
    'query-contracts.test.js'
  ],
  [
    'absent source is read without a current predicate',
    'src/internal/matching.js',
    "function hasPredicate(alternatives) { for (let i = 0; i < alternatives.length; i++) { if (i in alternatives && typeof alternatives[i] === 'function') { return true; } } return false; }",
    'function hasPredicate(alternatives) { return true; }',
    'findAll: removed inherited predicates do not force absent reads',
    'query-contracts.test.js'
  ],
  [
    'public search leaks private presence metadata',
    'src/internal/matching.js',
    'return result === undefined ? undefined : { value: result.value, index: result.index };',
    'return result;',
    'search: an explicit undefined or predicate-matched hole is a record, not a miss',
    'query-contracts.test.js'
  ],
  [
    'registry reads shadowed has method',
    'src/internal/literal.js',
    'const has = WeakMap.prototype.has;',
    'const has = wrappers.has;',
    'registry: compatible maps ignore shadowed methods',
    'literal-membership-contracts.test.js'
  ],
  [
    'registry discards existing entries',
    'src/internal/literal.js',
    'wrappers = descriptor.value;',
    'wrappers = new WeakMap();',
    'registry: compatible maps ignore shadowed methods',
    'literal-membership-contracts.test.js'
  ],
  [
    'indexOf reads absent proxy positions',
    'src/indexOf.js',
    'if (i in source && source[i] === value)',
    'if (source[i] === value)',
    'membership: indexOf observes presence before value and stops at the match',
    'literal-membership-contracts.test.js'
  ],
  [
    'lastIndexOf reads absent proxy positions',
    'src/lastIndexOf.js',
    'if (i in source && source[i] === value)',
    'if (source[i] === value)',
    'membership: lastIndexOf observes presence before value and stops at the match',
    'literal-membership-contracts.test.js'
  ],
  [
    'indexOf coerces literal values',
    'src/indexOf.js',
    'source[i] === value',
    'source[i] == value',
    'membership: indexOf agrees with the native strict-membership reference',
    'literal-membership-contracts.test.js'
  ],
  [
    'lastIndexOf coerces literal values',
    'src/lastIndexOf.js',
    'source[i] === value',
    'source[i] == value',
    'membership: lastIndexOf agrees with the native strict-membership reference',
    'literal-membership-contracts.test.js'
  ],
  [
    'compiled matching loses the captured presence state',
    'src/internal/matching.js',
    '{ value, index: i, present: true }',
    '{ value, index: i, present: false }',
    'matching: compiled alternatives preserve a deleted match presence state',
    'query-contracts.test.js'
  ],
  [
    'membership rejects callable iterables',
    'src/internal/membership.js',
    "type !== 'object' && type !== 'function' && type !== 'string'",
    "type !== 'object' && type !== 'string'",
    'includeBy: callable iterable keys ignore arity and read the iterator once',
    'keyed-membership.test.js'
  ],
  [
    'membership mistakes function arity for key length',
    'src/internal/membership.js',
    "type === 'string' || (type !== 'function' && 'length' in keys)",
    "type === 'string' || 'length' in keys",
    'includeBy: callable iterable keys ignore arity and read the iterator once',
    'keyed-membership.test.js'
  ],
  [
    'toArray loses own output slots',
    'src/toArray.js',
    'if (i in result)',
    'if (false)',
    'toArray: materializes own result slots despite inherited setter',
    'conversion-contracts.test.js'
  ],
  [
    'pick loses own output slots',
    'src/pick.js',
    'if (i in result)',
    'if (false)',
    'pick: materializes own result slots despite inherited setter',
    'conversion-contracts.test.js'
  ],
  [
    'chunk loses own batch slots',
    'src/chunk.js',
    'if (i in batch)',
    'if (false)',
    'chunk: materializes own result slots despite inherited setter',
    'conversion-contracts.test.js'
  ],
  [
    'chunk loses outer batch entries',
    'src/chunk.js',
    'if (outputIndex in result)',
    'if (false)',
    'chunk: materializes own result slots despite inherited setter',
    'conversion-contracts.test.js'
  ],
  [
    'maximum legal capacity rejected',
    'src/internal/validate.js',
    'if (added > MAX_LENGTH - length)',
    'if (added >= MAX_LENGTH - length)',
    'shared primitives: append accepts the final legal array slot',
    'shared-primitives.test.js'
  ],
  [
    'forward bounds truncate indexes to signed 32 bits',
    'src/internal/bounds.js',
    'Math.min(index, length)',
    'Math.min(index | 0, length)',
    'shared primitives: forward boundaries preserve indexes above signed 32-bit range',
    'shared-primitives.test.js'
  ],
  [
    'reverse bounds truncate indexes to signed 32 bits',
    'src/internal/bounds.js',
    'Math.min(index, length - 1)',
    'Math.min(index | 0, length - 1)',
    'shared primitives: reverse boundaries preserve indexes above signed 32-bit range',
    'shared-primitives.test.js'
  ],
  [
    'missing public function',
    'index.js',
    "exports.append = require('./src/append');",
    'exports.append = undefined;',
    'package root exposes all 60 functions without globals'
  ],
  [
    'lexicographic deletion order',
    'src/removeAt.js',
    'return selected.size === 0 ? array : compact(array, selected, false);',
    'const ordered = [...selected].sort(); for (let i = ordered.length - 1; i >= 0; i--) array.splice(ordered[i], 1); return array;',
    'removeAt sorts numerically and leaves caller indexes untouched'
  ],
  [
    'empty retention no-op',
    'src/retainAll.js',
    'return compactSorted(array, selected, true);',
    'return selected.length === 0 ? array : compactSorted(array, selected, true);',
    'retainAll handles [] from 3 elements'
  ],
  [
    'self-append runaway',
    'src/appendAll.js',
    'i < count',
    'i < items.length',
    'appendAll supports self-aliasing without unbounded growth'
  ],
  [
    'unclamped reverse start',
    'src/internal/bounds.js',
    'Math.min(index, length - 1)',
    'index',
    'findLastIndex clamps a high starting index'
  ],
  [
    'incomplete final subarray stops backwards search',
    'src/lastIndexOfSub.js',
    'let i = Math.min(start, last); i >= 0;',
    'let i = start; i >= 0 && i <= last;',
    'lastIndexOfSub continues before an incomplete final candidate'
  ],
  [
    'wrong searchLast shape',
    'src/searchLast.js',
    'return result;',
    'return result && result.value;',
    'searchLast returns a value/index record'
  ],
  [
    'wrong replacement index',
    'src/internal/replacement.js',
    'Reflect.apply(replacement, array, [current, index, array])',
    'Reflect.apply(replacement, array, [current, 0, array])',
    'replaceAll callback receives the original source index'
  ],
  [
    'array target unwrapped by count',
    'src/count.js',
    'matches(target, value, i, array, present)',
    'matches(Array.isArray(target) ? target[0] : target, value, i, array, present)',
    'count treats an array target as a literal array'
  ],
  ['zero-step iterator accepted', 'src/iterator.js', 'stride === 0 || ', '', 'iterator rejects a zero step'],
  [
    'flatten arbitrary length-bearing data',
    'src/flat.js',
    'if (Array.isArray(value)) {',
    "if (value != null && (typeof value === 'object' || typeof value === 'function') && value.length >= 0) {",
    'flat preserves non-array records and functions'
  ],
  [
    'literal-true-only filtering',
    'src/filter.js',
    'if (Reflect.apply(fn, array, [value, i, array]))',
    'if (Reflect.apply(fn, array, [value, i, array]) === true)',
    'filter accepts truthy predicate results'
  ],
  [
    'uniqueBy fails to deduplicate',
    'src/uniqueBy.js',
    'if (!seen.has(key))',
    'if (true)',
    'uniqueBy keeps only the first occurrence of each key'
  ],
  [
    'chunk densifies holes',
    'src/chunk.js',
    'if (!(start + i in source)) continue;',
    '',
    'chunk preserves holes instead of replacing them with undefined'
  ],
  [
    'partition requires literal true',
    'src/partition.js',
    'Reflect.apply(predicate, array, [value, i, array]) ?',
    'Reflect.apply(predicate, array, [value, i, array]) === true ?',
    'partition accepts truthy predicate results'
  ],
  [
    'countBy resets duplicate counts',
    'src/countBy.js',
    '(result.get(key) || 0) + 1',
    '1',
    'countBy accumulates counts instead of resetting them'
  ],
  [
    'keyBy silently overwrites duplicates',
    'src/keyBy.js',
    "configured === undefined ? 'error' : configured",
    "configured === undefined ? 'last' : configured",
    'keyBy rejects duplicate keys by default'
  ],
  [
    'move uses insertion-boundary indexing',
    'src/move.js',
    'length + toIndex : toIndex;',
    'length + toIndex : toIndex - (from < toIndex ? 1 : 0);',
    'move destination is the final index rather than a splice boundary'
  ],
  [
    'literal matches absent undefined slots',
    'src/internal/matching.js',
    'return present && value === unwrap(target);',
    'return value === unwrap(target);',
    'literal undefined matches present slots only'
  ],
  [
    'groupBy drops duplicate group members',
    'src/groupBy.js',
    'if (group) {\n      const index = group.length;\n      if (index in group)\n        Object.defineProperty(group, index, { value, writable: true, enumerable: true, configurable: true });\n      else group[index] = value;\n    }',
    'if (group) {}',
    'groupBy preserves every duplicate occurrence in a group'
  ],
  [
    'excludeBy includes instead of excluding',
    'src/excludeBy.js',
    'keySelector, false)',
    'keySelector, true)',
    'excludeBy removes every matching key rather than a single occurrence'
  ],
  [
    'includeBy excludes instead of including',
    'src/includeBy.js',
    'keySelector, true)',
    'keySelector, false)',
    'includeBy preserves every included duplicate'
  ],
  [
    'membership uses a live Set',
    'src/internal/membership.js',
    'return new Set(keys);',
    'return keys instanceof Set ? keys : new Set(keys);',
    'membership snapshots a supplied Set before callback mutations'
  ],
  [
    'orderBy ignores descending direction',
    'src/orderBy.js',
    "order === 'desc' ? -1 : 1",
    '1',
    'orderBy honors independent ascending and descending rules'
  ],
  [
    'orderBy evaluates selectors twice',
    'src/orderBy.js',
    'const key = Reflect.apply(rule.select, array, [value, i, array]);',
    'const key = (Reflect.apply(rule.select, array, [value, i, array]), Reflect.apply(rule.select, array, [value, i, array]));',
    'orderBy computes each selector key once per item'
  ],
  [
    'orderBy reverses missing placement for descending',
    'src/orderBy.js',
    'return leftMissing === rule.missingFirst ? -1 : 1;',
    'return (leftMissing === rule.missingFirst ? -1 : 1) * rule.direction;',
    'orderBy missing placement is independent of descending direction'
  ],
  [
    'keyBy reports the duplicate as first occurrence',
    'src/keyBy.js',
    'value: firstIndexes.get(key)',
    'value: i',
    'keyBy duplicate errors expose the original first index'
  ],
  [
    'negative zero leaks from forward bounds',
    'src/internal/bounds.js',
    'if (index === 0) index = 0; return index < 0 ? Math.max(length + index, 0)',
    'return index < 0 ? Math.max(length + index, 0)',
    'search matrix: indexOf handles every boundary class',
    'scenarios-search.test.js'
  ],
  [
    'negative zero leaks from reverse bounds',
    'src/internal/bounds.js',
    'if (index === 0) index = 0;\n  return index < 0 ? Math.max(length + index, -1)',
    'return index < 0 ? Math.max(length + index, -1)',
    'search matrix: lastIndexOf handles every boundary class',
    'scenarios-search.test.js'
  ],
  [
    'array lengths are coerced',
    'src/internal/validate.js',
    'const length = value.length;',
    'const length = Number(value.length);',
    'input matrix: map rejects invalid lengths without coercion',
    'scenarios-inputs.test.js'
  ],
  [
    'map traverses a live length',
    'src/map.js',
    'i < length',
    'i < array.length',
    'callback lifecycle: map observes filled holes and skips deleted future slots',
    'scenarios-callbacks.test.js'
  ],
  [
    'map visits holes',
    'src/map.js',
    'if (!(i in source)) continue;',
    '',
    'callback lifecycle: map observes filled holes and skips deleted future slots',
    'scenarios-callbacks.test.js'
  ],
  [
    'search alternatives are not snapshotted',
    'src/internal/matching.js',
    'alternatives = toArray(target);',
    'alternatives = target;',
    'alternatives: findAll snapshots outer list and short circuits by supplied order',
    'scenarios-search.test.js'
  ],
  [
    'collect rereads value after matching',
    'src/internal/matching.js',
    "mode === 'value' ? value : mode === 'state' ? { value, index: i, present }",
    "mode === 'value' ? array[i] : mode === 'state' ? { value, index: i, present }",
    'predicate matrix: findAll captures a value before its getter deletes the slot',
    'scenarios-search.test.js'
  ],
  [
    'forward search fails to exit immediately',
    'src/internal/matching.js',
    'if (test(value, i, array, present)) { return { value, index: i, present }; }',
    'if (test(value, i, array, present)) continue;',
    'search early exit: findIndex does not read past its first match',
    'scenarios-search.test.js'
  ],
  [
    'iterator advances before a failed read',
    'src/iterator.js',
    'const value = array[cursor];\n      cursor += stride;',
    'const value = array[(cursor += stride) - stride];',
    'iterator: a thrown element getter does not advance the cursor',
    'scenarios-values.test.js'
  ],
  [
    'equality ignores RegExp lastIndex',
    'src/internal/equal.js',
    ' || !sameValueZero(a.lastIndex, b.lastIndex)',
    '',
    'structural equality: RegExp source flags lastIndex and own properties all participate',
    'scenarios-values.test.js'
  ],
  [
    'equality includes nonenumerable properties',
    'src/internal/equal.js',
    'Reflect.ownKeys(a).filter((key) => enumerable(a, key))',
    'Reflect.ownKeys(a)',
    'structural equality: only enumerable own properties contribute and key order is irrelevant',
    'scenarios-values.test.js'
  ],
  [
    'equality ignores graph alias topology',
    'src/internal/equal.js',
    'if (leftToRight.get(a) !== b || rightToLeft.get(b) !== a) { return false; }',
    '',
    'structural equality: mutual cycles and shared-reference direction are preserved',
    'scenarios-values.test.js'
  ],
  [
    'path default erases null and false values',
    'src/internal/path.js',
    'return value === undefined ? defaultValue : value;',
    'return value ? value : defaultValue;',
    'path values distinguish absent, undefined, null, false, zero and empty string',
    'scenarios-paths.test.js'
  ],
  [
    'path read traverses inherited accessors',
    'src/internal/path.js',
    '!own(Object(value), key)',
    '!(key in Object(value))',
    'getEach reads each own accessor once and does not evaluate inherited accessors',
    'scenarios-paths.test.js'
  ],
  [
    'path traversal reuses inherited containers',
    'src/internal/path.js',
    'let next = own(current, key) ? current[key] : undefined;',
    'let next = current[key];',
    'setEach never traverses inherited getters or reuses inherited object references',
    'scenarios-paths.test.js'
  ],
  [
    'setEach walks appended rows',
    'src/setEach.js',
    'i < length',
    'i < array.length',
    'setEach skips holes, snapshots row count and uses the same assigned object reference',
    'scenarios-paths.test.js'
  ],
  [
    'ordering invokes later comparator despite first difference',
    'src/orderBy.js',
    'if (result !== 0) { return (result < 0 ? -1 : 1) * rule.direction; }',
    'if (result !== 0) continue;',
    'ordering stops evaluating later comparison rules once an earlier one differs',
    'scenarios-keyed-ordering.test.js'
  ],
  [
    'ordering truncates small comparison results',
    'src/orderBy.js',
    'if (result !== 0) { return (result < 0 ? -1 : 1) * rule.direction; }',
    'if (Math.trunc(result) !== 0) { return (result < 0 ? -1 : 1) * rule.direction; }',
    'ordering accepts very small and large finite comparator results by sign',
    'scenarios-keyed-ordering.test.js'
  ],
  [
    'empty membership short circuits selectors',
    'src/internal/membership.js',
    'const selected = snapshotKeys(keys);',
    'const selected = snapshotKeys(keys); if (selected.size === 0) return [];',
    'membership interactions: includeBy empty membership still evaluates every source selector',
    'scenarios-keyed-ordering.test.js'
  ],
  [
    'key diagnostics are writable',
    'src/keyBy.js',
    "code: { value: 'GO_ARRAYS_DUPLICATE_KEY', enumerable: true }",
    "code: { value: 'GO_ARRAYS_DUPLICATE_KEY', enumerable: true, writable: true }",
    'keyBy collision diagnostics are readonly and stop before later selectors',
    'scenarios-keyed-ordering.test.js'
  ],
  [
    'appendAll densifies original holes',
    'src/appendAll.js',
    'const length = mutableArray(array);',
    'const length = mutableArray(array); for (let j = 0; j < length; j++) if (!(j in array)) array[j] = undefined;',
    'aliasing: appendAll preserves original holes but materializes inserted values',
    'scenarios-mutation.test.js'
  ],
  [
    'getEach skips missing rows instead of filling defaults',
    'src/getEach.js',
    'const value = get(array[i], keys, defaultValue);',
    'if (!(i in array)) continue; const value = get(array[i], keys, defaultValue);',
    'getEach densifies missing rows with the same literal fallback without invoking it',
    'scenarios-paths.test.js'
  ],
  [
    'retention loses selected sparse positions',
    'src/internal/mutation.js',
    'if (selected.has(read) !== retain) continue;',
    'if (selected.has(read) !== retain || !(read in array)) continue;',
    'finite model: removeAt agrees with original-position selection for all short sparse arrays and every removal subset',
    'scenarios-models.test.js'
  ],
  [
    'compiled alternatives match NaN',
    'src/internal/matching.js',
    'if (value === value) values.add(value);',
    'values.add(value);',
    'performance contracts: findAll compiled primitives preserve NaN holes and output mode',
    'performance-contracts.test.js'
  ],
  [
    'compiled alternatives match holes',
    'src/internal/matching.js',
    'if (!present) continue;\n    const value = source[i];',
    'const value = source[i];',
    'performance contracts: findAll compiled primitives preserve NaN holes and output mode',
    'performance-contracts.test.js'
  ],
  [
    'compiled alternatives swallow callbacks',
    'src/internal/matching.js',
    "typeof value === 'function' || (value !== null && typeof value === 'object')",
    "value !== null && typeof value === 'object'",
    'performance contracts: large targets retain predicate short-circuit and argument order',
    'performance-contracts.test.js'
  ],
  [
    'compiled alternatives treat wrappers as raw keys',
    'src/internal/matching.js',
    "typeof value === 'function' || (value !== null && typeof value === 'object')",
    "typeof value === 'function'",
    'performance contracts: wrapped arrays/functions in alternatives remain literal',
    'performance-contracts.test.js'
  ],
  [
    'ordered compaction reads beyond index list',
    'src/internal/mutation.js',
    'cursor < indexes.length && indexes[cursor] === read',
    'indexes[cursor] === read',
    'performance contracts: exhausted selection ignores inherited index-array slots',
    'performance-contracts.test.js'
  ],
  [
    'shallow flatten uses a live nested length',
    'src/flat.js',
    'j < size',
    'j < value.length',
    'performance contracts: flat depth 1 snapshots nested lengths and reads once',
    'performance-contracts.test.js'
  ],
  [
    'lazy equality forgets root graph identity',
    'src/internal/equal.js',
    'leftToRight.set(left, right);',
    '',
    'performance contracts: unique distinguishes root/descendant alias topology',
    'performance-contracts.test.js'
  ],
  [
    'flat equality stack reverses property reads',
    'src/internal/equal.js',
    'const leftValue = a[key];\n      const rightValue = b[key];',
    'const rightValue = b[key];\n      const leftValue = a[key];',
    'performance contracts: unique reads all sibling values before nested comparisons',
    'performance-contracts.test.js'
  ],
  [
    'union re-reads later inputs',
    'src/union.js',
    'const value = values[i];',
    'const value = source.array[i];',
    'audit: union snapshots later inputs as well as the first',
    'accessor-aliasing.test.js'
  ],
  [
    'intersection re-reads its first input',
    'src/intersect.js',
    'const value = values[i];',
    'const value = sources[0].array[i];',
    'audit: intersect snapshots first input before later input getters mutate it',
    'accessor-aliasing.test.js'
  ],
  [
    'multiset snapshot loses captured values',
    'src/internal/multiset.js',
    'if (values !== undefined) writeValue(values, i, value);',
    '',
    'audit: union retains a fresh getter-produced object with one input',
    'accessor-aliasing.test.js'
  ],
  [
    'insertAll reads an aliased proxy live',
    'src/insertAll.js',
    'return insertValues(array, start, items);',
    'return insertValues(array, start, Array.isArray(values) ? values : items);',
    'audit: insertAll snapshots source-proxy alias at 1',
    'accessor-aliasing.test.js'
  ],
  [
    'insertAll snapshots before checking overflow',
    'src/insertAll.js',
    'capacity(length, count);',
    '',
    'audit: insertAll validates self-alias capacity before inspecting billions of positions',
    'accessor-aliasing.test.js'
  ],
  [
    'insertion uses a stale out-of-range boundary',
    'src/internal/mutation.js',
    'index = Math.min(index, length);',
    '',
    'audit: insertAll clamps a captured boundary after a source getter shrinks the destination',
    'accessor-aliasing.test.js'
  ],
  [
    'copy delegates to custom species',
    'src/copy.js',
    'const count = Math.max(end - start, 0);',
    'return Array.prototype.slice.call(array, start, end); const count = Math.max(end - start, 0);',
    'copy/pick: copy returns an ordinary array even with non-array species',
    'copy-pick.test.js'
  ],
  [
    'copy reads source length twice',
    'src/copy.js',
    'const source = Object(array);',
    'const source = Object(array); void source.length;',
    'copy/pick: copy validates and captures length only once',
    'copy-pick.test.js'
  ],
  [
    'copy densifies source holes',
    'src/copy.js',
    'if (!(index in source)) continue;',
    '',
    'copy/pick: copy keeps holes but materializes inherited selected values',
    'copy-pick.test.js'
  ],
  [
    'copy invokes inherited result setters',
    'src/copy.js',
    'if (offset in result)',
    'if (false)',
    'copy/pick: copy defines own result slots instead of invoking inherited setters',
    'copy-pick.test.js'
  ],
  [
    'pick follows an expanding request list',
    'src/pick.js',
    'i < count',
    'i < indexes.length',
    'copy/pick: pick stops at the initial request count when source getters append requests',
    'copy-pick.test.js'
  ],
  [
    'removeAt follows an expanding request list',
    'src/removeAt.js',
    'i < count',
    'i < indexes.length',
    'removal: removeAt snapshots an array-form request count before reading requests',
    'removal-species.test.js'
  ],
  [
    'pick trusts an invalid proxy request length',
    'src/pick.js',
    "const count = arrayLike(indexes, 'indexes');",
    'const count = indexes.length;',
    'removal: index-list consumers validate a proxied request length before reading positions',
    'removal-species.test.js'
  ],
  [
    'removeAt trusts an invalid proxy request length',
    'src/removeAt.js',
    "const count = arrayLike(indexes, 'indexes');",
    'const count = indexes.length;',
    'removal: index-list consumers validate a proxied request length before reading positions',
    'removal-species.test.js'
  ],
  [
    'remove consults array species',
    'src/remove.js',
    'removeSpan(array, index, index + 1, length);',
    'Array.prototype.splice.call(array, index, 1);',
    'removal: removal mutators bypass array-subclass species when no result array is exposed',
    'removal-species.test.js'
  ],
  [
    'removeLast consults array species',
    'src/removeLast.js',
    'removeSpan(array, index, index + 1, length);',
    'Array.prototype.splice.call(array, index, 1);',
    'removal: removal mutators bypass array-subclass species when no result array is exposed',
    'removal-species.test.js'
  ],
  [
    'removeRange consults array species',
    'src/removeRange.js',
    'return removeSpan(array, start, end, length);',
    'Array.prototype.splice.call(array, start, Math.max(end - start, 0)); return array;',
    'removal: removal mutators bypass array-subclass species when no result array is exposed',
    'removal-species.test.js'
  ],
  [
    'literal search reads absent proxy positions',
    'src/internal/matching.js',
    'const value = present || readsAbsent ? source[i] : undefined; if (test(value, i, array, present)) { return',
    'const value = source[i]; if (test(value, i, array, present)) { return',
    'matching/equality: literal searches skip absent proxy positions without reading them',
    'matching-regexp.test.js'
  ],
  [
    'compiled literal search reads absent proxy positions',
    'src/internal/matching.js',
    'if (!present) continue;\n    const value = source[i];',
    'const value = source[i];',
    'performance contracts: compiled literal matcher skips absent positions and reads present values once',
    'performance-contracts.test.js'
  ],
  [
    'count reads absent proxy positions for literal targets',
    'src/count.js',
    'const value = present || readsAbsent ? source[i] : undefined;',
    'const value = source[i];',
    'matching/equality: literal searches skip absent proxy positions without reading them',
    'matching-regexp.test.js'
  ],
  [
    'RegExp equality trusts shadowable source and flags properties',
    'src/internal/equal.js',
    'if (regexpSource.call(a) !== regexpSource.call(b) || regexpFlags(a) !== regexpFlags(b) || !sameValueZero(a.lastIndex, b.lastIndex)) { return false; }',
    'if (a.source !== b.source || a.flags !== b.flags || !sameValueZero(a.lastIndex, b.lastIndex)) { return false; }',
    'matching/equality: RegExp equality uses intrinsic source and flags rather than shadowing properties',
    'matching-regexp.test.js'
  ],
  [
    'replacement recreates positions removed after matching',
    'src/internal/replacement.js',
    'if (presentAtMatch && !(index in array)) { return; }',
    '',
    'replaceAll does not recreate a later matched position deleted by an earlier replacement callback',
    'replacement-shuffle.test.js'
  ],
  [
    'replacement recreates its position after callback deletion',
    'src/internal/replacement.js',
    'if (presentBeforeCallback && !(index in array)) { return; }',
    '',
    'replace and replaceLast do not recreate a matched position deleted by the replacement callback',
    'replacement-shuffle.test.js'
  ],
  [
    'shuffle reads absent source slots',
    'src/shuffle.js',
    'const valueI = presentI ? array[i] : undefined;',
    'const valueI = array[i];',
    'shuffle does not read an absent source position when moving a value into it',
    'replacement-shuffle.test.js'
  ],
  [
    'shuffle reads absent destination slots',
    'src/shuffle.js',
    'const valueJ = presentJ ? array[j] : undefined;',
    'const valueJ = array[j];',
    'shuffle does not read an absent destination position when moving a value out of it',
    'replacement-shuffle.test.js'
  ],

  [
    'mutable array accepts an invalid Proxy length',
    'src/internal/validate.js',
    'return arrayLike(value);',
    'return value.length;',
    'observable boundaries: append validates proxied target length before observation or writes',
    'observable-boundaries.test.js'
  ],
  [
    'appendAll trusts a proxied source length',
    'src/appendAll.js',
    "const count = arrayLike(items, 'values');",
    'const count = items.length;',
    'observable boundaries: appendAll validates a proxied source length before reading or writing',
    'observable-boundaries.test.js'
  ],
  [
    'insertion trusts a post-getter length',
    'src/internal/mutation.js',
    'const length = arrayLike(array); capacity(length, count);',
    'const length = array.length; capacity(length, count);',
    'observable boundaries: insertAll revalidates destination length after source getters',
    'observable-boundaries.test.js'
  ],
  [
    'compaction trusts a post-index length',
    'src/internal/mutation.js',
    'function compact(array, selected, retain) {\n  const length = arrayLike(array);',
    'function compact(array, selected, retain) {\n  const length = array.length;',
    'observable boundaries: removeAt revalidates destination length after index getters',
    'observable-boundaries.test.js'
  ],
  [
    'sorted compaction trusts a post-matching length',
    'src/internal/mutation.js',
    'const length = arrayLike(array);\n  let write = 0;\n  let cursor = 0;',
    'const length = array.length;\n  let write = 0;\n  let cursor = 0;',
    'observable boundaries: removeAll revalidates destination length after matching',
    'observable-boundaries.test.js'
  ],
  [
    'remove trusts a post-matching length',
    'src/remove.js',
    'const length = arrayLike(array);',
    'const length = array.length;',
    'observable boundaries: remove revalidates destination length after matching',
    'observable-boundaries.test.js'
  ],
  [
    'removeLast trusts a post-matching length',
    'src/removeLast.js',
    'const length = arrayLike(array);',
    'const length = array.length;',
    'observable boundaries: removeLast revalidates destination length after matching',
    'observable-boundaries.test.js'
  ],
  [
    'replacement trusts a length before callback',
    'src/internal/replacement.js',
    'if (index < 0 || index >= arrayLike(array)) { return; }',
    'if (index < 0 || index >= array.length) { return; }',
    'observable boundaries: replace revalidates destination length before replacement',
    'observable-boundaries.test.js'
  ],
  [
    'replacement trusts a length after callback',
    'src/internal/replacement.js',
    'if (index >= arrayLike(array)) { return; }',
    'if (index >= array.length) { return; }',
    'observable boundaries: replace revalidates destination length after replacement callback',
    'observable-boundaries.test.js'
  ],
  [
    'orderBy trusts an invalid rule-list length',
    'src/orderBy.js',
    "const length = arrayLike(rules, 'rules');",
    'const length = rules.length;',
    'observable boundaries: orderBy validates the rule-list length before allocation or observation',
    'observable-boundaries.test.js'
  ],
  [
    'path accepts an empty captured snapshot',
    'src/internal/path.js',
    "    if (keys.length === 0) throw new TypeError('a property path cannot be empty');\n",
    '',
    'observable boundaries: getEach rejects an empty snapshot before traversing rows',
    'observable-boundaries.test.js'
  ],
  [
    'path reads its caller-owned length twice',
    'src/internal/path.js',
    '    keys = toArray(path);',
    "    if (path.length === 0) throw new TypeError('a property path cannot be empty');\n    keys = toArray(path);",
    'observable boundaries: setEach snapshots a nonempty path length exactly once',
    'observable-boundaries.test.js'
  ]
];

function execute(directory, title, testFile = 'regressions.test.js') {
  const escaped = title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  return new Promise((resolve, reject) => {
    const child = spawn(
      process.execPath,
      [
        '--test',
        '--test-timeout=20000',
        '--test-reporter=' + pathToFileURL(path.join(__dirname, 'lib/mutation-reporter.js')).href,
        `--test-name-pattern=^${escaped}$`,
        path.join(directory, 'test', testFile)
      ],
      {
        env: testEnvironment({ ...process.env, ARRAYS_TEST_ROOT: directory }),
        stdio: ['ignore', 'pipe', 'pipe']
      }
    );
    let stdout = '';
    let stderr = '';
    // The native timeout terminates the isolated test worker; this is a supervisor fallback.
    const timer = setTimeout(() => child.kill('SIGKILL'), 22_000);

    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk) => {
      stdout += chunk;
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk;
    });
    child.on('error', (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.on('close', (status, signal) => {
      clearTimeout(timer);
      if (signal) {
        return reject(new Error(`Mutation test terminated by ${signal}: ${title}`));
      }

      resolve({ status, stdout, stderr });
    });
  });
}

function prepareMutation(i) {
  const [label, relative, original, replacement, title, testFile = 'regressions.test.js'] = mutations[i];
  const copy = path.join(temporary, String(i));

  fs.mkdirSync(copy);
  fs.mkdirSync(path.join(copy, 'test'));
  fs.copyFileSync(path.join(root, 'test', testFile), path.join(copy, 'test', testFile));
  fs.cpSync(path.join(root, 'src'), path.join(copy, 'src'), { recursive: true });
  for (const name of ['index.js', 'package.json']) fs.copyFileSync(path.join(root, name), path.join(copy, name));
  const file = path.join(copy, relative);
  const source = fs.readFileSync(file, 'utf8');
  const changed = replaceMutation(source, original, replacement, label);

  return { label, title, testFile, copy, file, changed };
}

function checkResult(result, copy, title, testFile, mutated) {
  const events = result.stdout
    .trim()
    .split('\n')
    .filter(Boolean)
    .map((line) => JSON.parse(line));
  const summaries = events.filter((event) => event.type === 'test:summary' && event.file === undefined);
  const tests = events.filter((event) => event.type === 'test:pass' || event.type === 'test:fail');
  const counts = summaries.length === 1 ? summaries[0].counts : undefined;
  const selected = tests.length === 1 ? tests[0] : undefined;
  const expectedFile = path.resolve(copy, 'test', testFile);

  return (
    result.status === (mutated ? 1 : 0) &&
    counts &&
    counts.tests === 1 &&
    counts.passed === (mutated ? 0 : 1) &&
    counts.failed === (mutated ? 1 : 0) &&
    counts.cancelled === 0 &&
    counts.skipped === 0 &&
    counts.todo === 0 &&
    selected &&
    selected.name === title &&
    selected.file === expectedFile &&
    selected.nesting === 0 &&
    !selected.skip &&
    !selected.todo &&
    selected.type === (mutated ? 'test:fail' : 'test:pass') &&
    (!mutated || (selected.failureType === 'testCodeFailure' && selected.causeCode === 'ERR_ASSERTION'))
  );
}

async function checkMutation(i) {
  const { label, title, testFile, copy, file, changed } = prepareMutation(i);
  const baseline = await execute(copy, title, testFile);

  if (!checkResult(baseline, copy, title, testFile, false)) {
    throw new Error(
      `Pristine selected test did not pass exactly once: ${label}\n${baseline.stdout}\n${baseline.stderr}`
    );
  }

  fs.writeFileSync(file, changed);
  const syntax = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8', timeout: 20_000 });

  if (syntax.error) throw syntax.error;
  if (syntax.status !== 0) throw new Error(`Invalid mutation syntax: ${label}\n${syntax.stderr}`);
  const result = await execute(copy, title, testFile);

  if (!checkResult(result, copy, title, testFile, true)) {
    throw new Error(`Mutation not caught by the intended assertion: ${label}\n${result.stdout}\n${result.stderr}`);
  }

  console.log(`Caught: ${label}`);
}

async function main() {
  const concurrency = Math.min(
    4,
    typeof os.availableParallelism === 'function' ? os.availableParallelism() : os.cpus().length
  );
  let next = 0;
  let failed = false;

  async function worker() {
    while (!failed) {
      const i = next++;

      if (i >= mutations.length) {
        return;
      }

      try {
        await checkMutation(i);
      } catch (error) {
        failed = true;
        throw error;
      }
    }
  }

  // Do not remove workspaces while another started worker is still reading them.
  const results = await Promise.allSettled(Array.from({ length: Math.max(1, concurrency) }, () => worker()));
  const failures = results.filter((result) => result.status === 'rejected');

  if (failures.length)
    throw new AggregateError(
      failures.map((result) => result.reason),
      'Mutation verification failed'
    );
  console.log(`All ${mutations.length} targeted mutations were caught by regression assertions.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => {
    fs.rmSync(temporary, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
  });
