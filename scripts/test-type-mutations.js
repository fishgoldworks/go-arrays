'use strict';

// Compile regressions in disposable package copies; source declarations are not edited.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const { replaceMutation } = require('./lib/mutation-source');
const compiler = require.resolve('typescript/bin/tsc');

function compile(directory, exact = false, fixture = undefined) {
  const fixtureDirectory = path.join(directory, 'test', exact ? 'types-exact' : 'types');
  const fixtures = fixture
    ? [path.join(fixtureDirectory, fixture)]
    : fs
        .readdirSync(fixtureDirectory)
        .filter((file) => file.endsWith('.cts') || file.endsWith('.mts'))
        .map((file) => path.join(fixtureDirectory, file));
  const args = [
    '--noEmit',
    '--pretty',
    'false',
    '--target',
    'ES2022',
    '--module',
    'NodeNext',
    '--moduleResolution',
    'NodeNext',
    '--strict',
    '--noUncheckedIndexedAccess',
    '--skipLibCheck',
    'false',
    '--lib',
    'ES2022',
    ...(exact ? ['--exactOptionalPropertyTypes'] : []),
    ...fixtures
  ];
  const result = spawnSync(process.execPath, [compiler, ...args], {
    cwd: directory,
    encoding: 'utf8',
    timeout: 20_000
  });

  if (result.error) throw result.error;

  return result;
}

require('./test-types');
const mutations = [
  [
    'concat hides structural default expansion',
    'index.d.ts',
    'type DefaultConcatValue<V> = BulkInputValue<V>;',
    'type DefaultConcatValue<V> = V extends readonly (infer E)[] ? E : V;',
    false,
    /Unused '@ts-expect-error'|does not satisfy the constraint 'true'|No overload matches this call|not assignable/
  ],
  [
    'path creation ignores open symbol and template indexes',
    'src/internal/path-types.d.ts',
    'type MayBeAbsent<T, K extends PropertyKey> = [ResolvedKey<NamedProperties<T>, K>] extends [never] ? true : false;',
    "type MayBeAbsent<T, K extends PropertyKey> = T extends readonly unknown[] ? number extends T['length'] ? K extends number | `${number}` ? true : false : false : string extends keyof T ? true : number extends keyof T ? K extends number | `${number}` ? true : false : false;",
    false,
    /Unused '@ts-expect-error'|does not satisfy the constraint 'true'|No overload matches this call|not assignable/
  ],
  [
    'queries erase concrete collection receivers',
    'index.d.ts',
    'type Source<A> = Extract<A, ArrayLike<Arrays.CollectionValue<A>>>;',
    'type Source<A> = ArrayLike<Arrays.CollectionValue<A>>;',
    false,
    /Unused '@ts-expect-error'|does not satisfy the constraint 'true'|No overload matches this call|not assignable/
  ],
  [
    'find loses concrete guard narrowing',
    'index.d.ts',
    'function find<T, S extends CollectionValue<A>, A extends ArrayLike<T> = ArrayLike<T>>(\n    array: NonCallableCollection<A>,\n    target: (this: A, value: CollectionValue<A>, index: number, array: A) => value is S,\n    fromIndex?: number\n  ): S | undefined;',
    'function find<T, S extends CollectionValue<A>, A extends ArrayLike<T> = ArrayLike<T>>(\n    array: NonCallableCollection<A>,\n    target: (this: A, value: CollectionValue<A>, index: number, array: A) => value is S,\n    fromIndex?: number\n  ): CollectionValue<A> | undefined;',
    false,
    /Unused '@ts-expect-error'|does not satisfy the constraint 'true'|No overload matches this call|not assignable/
  ],
  [
    'CheckedTargets accepts incompatible inferred predicates',
    'index.d.ts',
    'type CheckedTargets<T, A extends ArrayLike<T>, R> = R &\n  (\n    | TargetPrimitive\n    | readonly TargetPrimitive[]\n    | ([Arrays.Targets<T, A>] extends [R]\n        ? unknown\n        : [Exclude<Extract<R extends readonly unknown[] ? R[number] : R, Function>, Arrays.Literal<unknown>>] extends [\n              Arrays.Predicate<T, A>\n            ]\n          ? unknown\n          : never)\n  );',
    'type CheckedTargets<T, A extends ArrayLike<T>, R> = R;',
    false,
    /Unused '@ts-expect-error'/
  ],

  [
    'CheckedTarget accepts incompatible inferred predicates',
    'index.d.ts',
    'type CheckedTarget<T, A extends ArrayLike<T>, R> = R &\n  (\n    | TargetPrimitive\n    | ([Arrays.Target<T, A>] extends [R]\n        ? unknown\n        : [Exclude<Extract<R, Function>, Arrays.Literal<unknown>>] extends [Arrays.Predicate<T, A>]\n          ? unknown\n          : never)\n  );',
    'type CheckedTarget<T, A extends ArrayLike<T>, R> = R;',
    false,
    /Unused '@ts-expect-error'/
  ],

  [
    'equality accepts a required callback receiver',
    'index.d.ts',
    'type Equality<T> = { (a: T, b: T): boolean; (this: undefined, a: T, b: T): boolean; };',
    'type Equality<T> = (a: T, b: T) => boolean;',
    false,
    /Unused '@ts-expect-error'|does not satisfy the constraint 'true'/
  ],
  [
    'append result merges destination alternatives',
    'index.d.ts',
    'function append<T, A extends T[] = T[]>(array: A, ...values: NoInfer<MutationValue<A>>[]): RemovalResult<A>;',
    'function append<T, A extends T[] = T[]>(array: A, ...values: NoInfer<MutationValue<A>>[]): A[number][];',
    false,
    /Unused '@ts-expect-error'|does not satisfy the constraint 'true'/
  ],
  [
    'insert result merges destination alternatives',
    'index.d.ts',
    'function insert<T, A extends T[] = T[]>(array: A, index: number, ...values: NoInfer<MutationValue<A>>[]): RemovalResult<A>;',
    'function insert<T, A extends T[] = T[]>(array: A, index: number, ...values: NoInfer<MutationValue<A>>[]): A[number][];',
    false,
    /Unused '@ts-expect-error'|does not satisfy the constraint 'true'/
  ],
  [
    'bulk append list result merges destination alternatives',
    'index.d.ts',
    'function appendAll<A extends unknown[]>(array: A, values: readonly NoInfer<MutationValue<A>>[]): RemovalResult<A>;',
    'function appendAll<A extends unknown[]>(array: A, values: readonly NoInfer<MutationValue<A>>[]): A[number][];',
    false,
    /Unused '@ts-expect-error'|does not satisfy the constraint 'true'/
  ],
  [
    'bulk append scalar result merges destination alternatives',
    'index.d.ts',
    'function appendAll<A extends unknown[], V extends NoInfer<BulkValues<MutationValue<A>>> = BulkValues<MutationValue<A>>>(array: A, values: CheckedBulkValue<A, V>): RemovalResult<A>;',
    'function appendAll<A extends unknown[], V extends NoInfer<BulkValues<MutationValue<A>>> = BulkValues<MutationValue<A>>>(array: A, values: CheckedBulkValue<A, V>): A[number][];',
    false,
    /Unused '@ts-expect-error'|does not satisfy the constraint 'true'/
  ],
  [
    'bulk insert list result merges destination alternatives',
    'index.d.ts',
    'function insertAll<A extends unknown[]>(array: A, index: number, values: readonly NoInfer<MutationValue<A>>[]): RemovalResult<A>;',
    'function insertAll<A extends unknown[]>(array: A, index: number, values: readonly NoInfer<MutationValue<A>>[]): A[number][];',
    false,
    /Unused '@ts-expect-error'|does not satisfy the constraint 'true'/
  ],
  [
    'bulk insert scalar result merges destination alternatives',
    'index.d.ts',
    'function insertAll<A extends unknown[], V extends NoInfer<BulkValues<MutationValue<A>>> = BulkValues<MutationValue<A>>>(array: A, index: number, values: CheckedBulkValue<A, V>): RemovalResult<A>;',
    'function insertAll<A extends unknown[], V extends NoInfer<BulkValues<MutationValue<A>>> = BulkValues<MutationValue<A>>>(array: A, index: number, values: CheckedBulkValue<A, V>): A[number][];',
    false,
    /Unused '@ts-expect-error'|does not satisfy the constraint 'true'/
  ],
  [
    'fill merges destination write domains',
    'index.d.ts',
    'function fill<T, A extends T[] = T[]>(array: A, value: NoInfer<MutationValue<A>>, fromIndex?: number, toIndex?: number): RemovalResult<A>;',
    'function fill<T, A extends T[] = T[]>(array: A, value: NoInfer<A[number]>, fromIndex?: number, toIndex?: number): RemovalResult<A>;',
    false,
    /Unused '@ts-expect-error'|does not satisfy the constraint 'true'/
  ],
  [
    'reordering collapses destination alternatives',
    'index.d.ts',
    'function reverse<T, A extends T[] = T[]>(array: A): RemovalResult<A>;',
    'function reverse<T, A extends T[] = T[]>(array: A): A[number][];',
    false,
    /Unused '@ts-expect-error'|does not satisfy the constraint 'true'/
  ],
  [
    'sort accepts required unbound receivers',
    'index.d.ts',
    'function sort<T, A extends T[] = T[]>(array: A, compareFn?: { (a: NoInfer<A[number]>, b: NoInfer<A[number]>): number; (this: undefined, a: NoInfer<A[number]>, b: NoInfer<A[number]>): number; }): RemovalResult<A>;',
    'function sort<T, A extends T[] = T[]>(array: A, compareFn?: (a: NoInfer<A[number]>, b: NoInfer<A[number]>) => number): RemovalResult<A>;',
    false,
    /Unused '@ts-expect-error'|does not satisfy the constraint 'true'/
  ],
  [
    'broad data types hide incompatible callbacks',
    'index.d.ts',
    'type CheckedReplacement<T, A extends T[], R> = R &  ([ReplacementValue<R>] extends [MutationValue<A>] ? unknown : never) &  ([Exclude<Extract<R, Function>, Arrays.Literal<unknown>>] extends [   Arrays.Callback<T, MutationValue<A>, RemovalResult<A>>  ] ? unknown : never);',
    'type CheckedReplacement<T, A extends T[], R> = R;',
    false,
    /Unused '@ts-expect-error'/
  ],
  [
    'replacements merge writable element domains',
    'index.d.ts',
    'type Replacement<T, A extends T[]> = | DirectReplacement<MutationValue<A>> | Arrays.Literal<MutationValue<A>> | Arrays.Callback<T, MutationValue<A>, RemovalResult<A>>;',
    'type Replacement<T, A extends T[]> = DirectReplacement<T> | Arrays.Literal<T> | Arrays.Callback<T, T, RemovalResult<A>>;',
    false,
    /Unused '@ts-expect-error'|does not satisfy the constraint 'true'/
  ],
  [
    'replacement callbacks lose destination alternatives',
    'index.d.ts',
    'type Replacement<T, A extends T[]> = | DirectReplacement<MutationValue<A>> | Arrays.Literal<MutationValue<A>> | Arrays.Callback<T, MutationValue<A>, RemovalResult<A>>;',
    'type Replacement<T, A extends T[]> = | DirectReplacement<MutationValue<A>> | Arrays.Literal<MutationValue<A>> | Arrays.Callback<T, MutationValue<A>, T[]>;',
    false,
    /Unused '@ts-expect-error'|does not satisfy the constraint 'true'/
  ],
  [
    'replacement results lose destination alternatives',
    'index.d.ts',
    'function replaceAll<\n    T,\n    A extends T[] = T[],\n    R extends NoInfer<Replacement<T, A>> = Replacement<T, A>,\n    const Q extends NoInfer<Targets<T, RemovalResult<A>>> = Targets<T, RemovalResult<A>>\n  >(\n    array: A & T[],\n    target: CheckedTargets<T, RemovalResult<A>, Q>,\n    replacement: CheckedReplacement<T, A, R>,\n    fromIndex?: number\n  ): RemovalResult<A>;',
    'function replaceAll<T, A extends T[] = T[], R extends NoInfer<Replacement<T, A>> = Replacement<T, A>>(array: A & T[], target: NoInfer<Targets<T, RemovalResult<A>>>, replacement: CheckedReplacement<T, A, R>, fromIndex?: number): T[];',
    false,
    /Unused '@ts-expect-error'|does not satisfy the constraint 'true'/
  ],
  [
    'replacement callbacks promise stale tuple positions',
    'index.d.ts',
    'type Replacement<T, A extends T[]> = | DirectReplacement<MutationValue<A>> | Arrays.Literal<MutationValue<A>> | Arrays.Callback<T, MutationValue<A>, RemovalResult<A>>;',
    'type Replacement<T, A extends T[]> = | DirectReplacement<MutationValue<A>> | Arrays.Literal<MutationValue<A>> | Arrays.Callback<T, MutationValue<A>, A>;',
    false,
    /Unused '@ts-expect-error'|does not satisfy the constraint 'true'/
  ],
  [
    'removal targets widen inference',
    'index.d.ts',
    'function remove<T, A extends T[] = T[], const R extends NoInfer<Target<T, A>> = Target<T, A>>(\n    array: A & T[],\n    target: CheckedTarget<T, A, R>,\n    fromIndex?: number\n  ): RemovalResult<A>;',
    'function remove<T, A extends T[] = T[]>(\n    array: A & T[],\n    target: Target<T, A>,\n    fromIndex?: number\n  ): RemovalResult<A>;',
    false,
    /Unused '@ts-expect-error'|does not satisfy the constraint 'true'/
  ],
  [
    'removal callbacks lose destination alternatives',
    'index.d.ts',
    'function removeAll<T, A extends T[] = T[], const R extends NoInfer<Targets<T, A>> = Targets<T, A>>(\n    array: A & T[],\n    target: CheckedTargets<T, A, R>,\n    fromIndex?: number\n  ): RemovalResult<A>;',
    'function removeAll<T, A extends T[] = T[]>(\n    array: A & T[],\n    target: NoInfer<Targets<T, T[]>>,\n    fromIndex?: number\n  ): RemovalResult<A>;',
    false,
    /Unused '@ts-expect-error'|does not satisfy the constraint 'true'/
  ],
  [
    'removal results collapse destination alternatives',
    'index.d.ts',
    'type RemovalResult<A extends unknown[]> = A extends unknown ? A[number][] : never;',
    'type RemovalResult<A extends unknown[]> = A[number][];',
    false,
    /Unused '@ts-expect-error'|does not satisfy the constraint 'true'/
  ],
  [
    'mutation values use the union instead of the common domain',
    'index.d.ts',
    'type MutationValue<A extends unknown[]> = (A extends unknown ? (value: A[number]) => void : never) extends (\n  value: infer T\n) => void\n  ? T\n  : never;',
    'type MutationValue<A extends unknown[]> = A[number];',
    false,
    /Unused '@ts-expect-error'/
  ],
  [
    'bulk input loses structural array expansion',
    'index.d.ts',
    'type BulkInputValue<V> = V extends Function\n  ? V\n  : V extends readonly (infer T)[]\n    ? T\n    : V extends ArrayLike<infer T>\n      ? V | T\n      : readonly unknown[] extends V\n        ? unknown\n        : V;',
    'type BulkInputValue<V> = V extends Function\n  ? V\n  : V extends readonly (infer T)[]\n    ? T\n    : V extends ArrayLike<infer T>\n      ? V\n      : readonly unknown[] extends V\n        ? unknown\n        : V;',
    false,
    /Unused '@ts-expect-error'/
  ],
  [
    'bulk input promises broad objects are atomic',
    'index.d.ts',
    'type BulkInputValue<V> = V extends Function\n  ? V\n  : V extends readonly (infer T)[]\n    ? T\n    : V extends ArrayLike<infer T>\n      ? V | T\n      : readonly unknown[] extends V\n        ? unknown\n        : V;',
    'type BulkInputValue<V> = V extends Function\n  ? V\n  : V extends readonly (infer T)[]\n    ? T\n    : V extends ArrayLike<infer T>\n      ? V | T\n      : readonly unknown[] extends V\n        ? V\n        : V;',
    false,
    /Unused '@ts-expect-error'/
  ],
  [
    'flat hides structurally array-like payload expansion',
    'src/internal/flat-types.d.ts',
    'T | FlatValue<Value, Previous[D]>',
    'T',
    false,
    /Unused '@ts-expect-error'|does not satisfy the constraint 'true'/
  ],
  [
    'flat promises broad object payloads stay objects',
    'src/internal/flat-types.d.ts',
    'export type FlatValue<T, D extends number> = D extends Depth\n  ? D extends 0\n    ? T\n    : T extends readonly (infer Value)[]\n      ? FlatValue<Value, Previous[D]>\n      : T extends object\n        ? T extends ArrayLike<infer Value>\n          ? T | FlatValue<Value, Previous[D]>\n          : readonly unknown[] extends T\n            ? unknown\n            : T\n        : T\n  : unknown;',
    'export type FlatValue<T, D extends number> = D extends Depth\n  ? D extends 0\n    ? T\n    : T extends readonly (infer Value)[]\n      ? FlatValue<Value, Previous[D]>\n      : T extends object\n        ? T extends ArrayLike<infer Value>\n          ? T | FlatValue<Value, Previous[D]>\n          : readonly unknown[] extends T\n            ? object\n            : T\n        : T\n  : unknown;',
    false,
    /Unused '@ts-expect-error'|does not satisfy the constraint 'true'/
  ],
  [
    'map loses numeric-keyed record inference',
    'index.d.ts',
    'function map<A extends ArrayLike<unknown>, R>(array: NonCallableCollection<A>, fn: CollectionCallback<A, R>): R[];',
    'function map<A extends ArrayLike<unknown>, R>(array: NonCallableCollection<A>, fn: Callback<A[number], R, A>): R[];',
    false,
    /does not satisfy the constraint 'true'|Type 'unknown'|Unused '@ts-expect-error'|No overload matches/
  ],
  [
    'forEach loses numeric-keyed record inference',
    'index.d.ts',
    'function forEach<A extends ArrayLike<unknown>>(array: NonCallableCollection<A>, fn: CollectionCallback<A, unknown>): A;',
    'function forEach<A extends ArrayLike<unknown>>(array: NonCallableCollection<A>, fn: Callback<A[number], unknown, A>): A;',
    false,
    /does not satisfy the constraint 'true'|Type 'unknown'|Unused '@ts-expect-error'|No overload matches/
  ],
  [
    'partition loses numeric-keyed record inference',
    'index.d.ts',
    'function partition<A extends ArrayLike<unknown>>(array: NonCallableCollection<A>, predicate: CollectionCallback<A, unknown>): [CollectionValue<A>[], CollectionValue<A>[]];',
    'function partition<A extends ArrayLike<unknown>>(array: NonCallableCollection<A>, predicate: Predicate<A[number], A>): [A[number][], A[number][]];',
    false,
    /does not satisfy the constraint 'true'|Type 'unknown'|Unused '@ts-expect-error'|No overload matches/
  ],
  [
    'iterable protocol loses the precise self type',
    'index.d.ts',
    '[Symbol.iterator](): RangeIterator<T>;',
    '',
    false,
    /does not satisfy the constraint 'true'|Type 'unknown'|Unused '@ts-expect-error'|No overload matches/
  ],
  [
    'literal wrapper value becomes writable',
    'index.d.ts',
    'interface Literal<T> { readonly __go_arrays_literal_v1__: true; readonly value: T; }',
    'interface Literal<T> { readonly __go_arrays_literal_v1__: true; value: T; }',
    false,
    /Unused '@ts-expect-error'/
  ],
  [
    'literal freezes the payload type',
    'index.d.ts',
    'function literal<T>(value: T): Literal<T>;',
    'function literal<T>(value: T): Literal<Readonly<T>>;',
    false,
    /read-only property|does not satisfy the constraint 'true'/
  ],
  [
    'concat ignores optional flags',
    'index.d.ts',
    'type ConcatValue<V> = V extends object\n  ? typeof Symbol.isConcatSpreadable extends keyof V\n    ? ConcatFlagValue<V, V[typeof Symbol.isConcatSpreadable]>\n    : DefaultConcatValue<V>\n  : V;',
    'type ConcatValue<V> = V extends object\n  ? V extends { readonly [Symbol.isConcatSpreadable]: unknown }\n    ? ConcatFlagValue<V, V[typeof Symbol.isConcatSpreadable]>\n    : DefaultConcatValue<V>\n  : V;',
    false,
    /Unused '@ts-expect-error'|does not satisfy the constraint 'true'/
  ],
  [
    'concat ignores nonboolean spreading',
    'index.d.ts',
    "type ConcatFlagValue<V, S> = S extends undefined\n  ? DefaultConcatValue<V>\n  : S extends true\n    ? SpreadConcatValue<V>\n    : S extends false | null | 0 | 0n | ''\n      ? V\n      : V | SpreadConcatValue<V>;",
    "type ConcatFlagValue<V, S> = S extends undefined\n  ? DefaultConcatValue<V>\n  : S extends true\n    ? SpreadConcatValue<V>\n    : S extends false | null | 0 | 0n | ''\n      ? V\n      : V;",
    false,
    /Unused '@ts-expect-error'|does not satisfy the constraint 'true'/
  ],
  [
    'asArray hides structural arrays',
    'src/internal/conversion-types.d.ts',
    'StructuralArray<Exclude<Extract<T, object>, readonly unknown[]>>',
    'never',
    false,
    /Unused '@ts-expect-error'|does not satisfy the constraint 'true'/
  ],
  [
    'append widens destination',
    'index.d.ts',
    'function append<T, A extends T[] = T[]>(array: A, ...values: NoInfer<MutationValue<A>>[]): RemovalResult<A>;',
    'function append<T>(array: T[], ...values: T[]): T[];',
    false,
    /Unused '@ts-expect-error'/
  ],
  [
    'bulk append widens destination',
    'index.d.ts',
    'function appendAll<A extends unknown[]>(array: A, values: readonly NoInfer<MutationValue<A>>[]): RemovalResult<A>;',
    'function appendAll<T>(array: T[], values: T | readonly T[]): T[];',
    false,
    /Unused '@ts-expect-error'/
  ],
  [
    'replace widens destination',
    'index.d.ts',
    'function replace<\n    T,\n    A extends T[] = T[],\n    R extends NoInfer<Replacement<T, A>> = Replacement<T, A>,\n    const Q extends NoInfer<Target<T, RemovalResult<A>>> = Target<T, RemovalResult<A>>\n  >(\n    array: A & T[],\n    target: CheckedTarget<T, RemovalResult<A>, Q>,\n    replacement: CheckedReplacement<T, A, R>,\n    fromIndex?: number\n  ): RemovalResult<A>;',
    'function replace<T>(array: T[], target: Target<T, T[]>, replacement: T | Literal<T> | Callback<T, T, T[]>, fromIndex?: number): T[];',
    false,
    /Unused '@ts-expect-error'/
  ],
  [
    'optional depth loses default case',
    'index.d.ts',
    'function flat<T, D extends number | undefined, A extends ArrayLike<T> = ArrayLike<T>>(\n    array: ArrayLike<T> & NonCallableCollection<A>,\n    depth: D\n  ): FlatValue<T, D extends undefined ? 1 : Exclude<D, undefined>>[];',
    'function flat<T, D extends number | undefined, A extends ArrayLike<T> = ArrayLike<T>>(\n    array: ArrayLike<T> & NonCallableCollection<A>,\n    depth: D\n  ): FlatValue<T, Exclude<D, undefined>>[];',
    false,
    /does not satisfy the constraint 'true'/
  ],
  [
    'parent creation is unchecked',
    'src/internal/path-types.d.ts',
    'CreationSafe<T, Keys, CanBeAbsent> extends false ? ValueCase<never> :',
    '',
    false,
    /Unused '@ts-expect-error'/
  ],
  [
    'exact optional write types ignored',
    'src/internal/path-types.d.ts',
    'type ExactOptional = { value: undefined } extends { value?: never } ? false : true;',
    'type ExactOptional = false;',
    true,
    /Unused '@ts-expect-error'/
  ],
  [
    'partition loses negative narrowing',
    'index.d.ts',
    'function partition<T, S extends CollectionValue<A>, A extends ArrayLike<T> = ArrayLike<T>>(\n    array: NonCallableCollection<A>,\n    predicate: (this: A, value: CollectionValue<A>, index: number, array: A) => value is S\n  ): [S[], Exclude<CollectionValue<A>, S>[]];',
    'function partition<T, S extends CollectionValue<A>, A extends ArrayLike<T> = ArrayLike<T>>(\n    array: NonCallableCollection<A>,\n    predicate: (this: A, value: CollectionValue<A>, index: number, array: A) => value is S\n  ): [S[], CollectionValue<A>[]];',
    false,
    /does not satisfy the constraint 'true'/
  ],
  [
    'ESM callback alias is absent',
    'index.d.mts',
    'export type Callback<T, R = unknown, A extends ArrayLike<T> = ArrayLike<T>> = arrays.Callback<T, R, A>;',
    '',
    false,
    /no exported member 'Callback'/
  ],
  [
    'fill widens destination',
    'index.d.ts',
    'function fill<T, A extends T[] = T[]>(array: A, value: NoInfer<MutationValue<A>>, fromIndex?: number, toIndex?: number): RemovalResult<A>;',
    'function fill<T>(array: T[], value: T, fromIndex?: number, toIndex?: number): T[];',
    false,
    /Unused '@ts-expect-error'/
  ],
  [
    'bulk insert widens destination',
    'index.d.ts',
    'function insertAll<A extends unknown[]>(array: A, index: number, values: readonly NoInfer<MutationValue<A>>[]): RemovalResult<A>;',
    'function insertAll<T>(array: T[], index: number, values: T | readonly T[]): T[];',
    false,
    /Unused '@ts-expect-error'/
  ],
  [
    'pick claims absent positions are present',
    'index.d.ts',
    'function pick<T, A extends ArrayLike<T> = ArrayLike<T>>(array: ArrayLike<T> & NonCallableCollection<A>, indexes: readonly number[]): (T | undefined)[];',
    'function pick<T, A extends ArrayLike<T> = ArrayLike<T>>(array: ArrayLike<T> & NonCallableCollection<A>, indexes: readonly number[]): T[];',
    false,
    /does not satisfy the constraint 'true'|Unused '@ts-expect-error'/
  ],
  [
    'equality accepts nonboolean results',
    'index.d.ts',
    'type Equality<T> = { (a: T, b: T): boolean; (this: undefined, a: T, b: T): boolean; };',
    'type Equality<T> = { (a: T, b: T): unknown; (this: undefined, a: T, b: T): unknown; };',
    false,
    /Unused '@ts-expect-error'/
  ],
  [
    'duplicate diagnostic index is writable',
    'index.d.ts',
    "interface DuplicateKeyError<K = unknown> extends Error {\n    readonly code: 'GO_ARRAYS_DUPLICATE_KEY';\n    readonly key: K;\n    readonly index: number;\n    readonly firstIndex: number;\n  }",
    "interface DuplicateKeyError<K = unknown> extends Error {\n    readonly code: 'GO_ARRAYS_DUPLICATE_KEY';\n    readonly key: K;\n    index: number;\n    readonly firstIndex: number;\n  }",
    false,
    /Unused '@ts-expect-error'/
  ],
  [
    'getEach hides absent own properties',
    'index.d.ts',
    'function getEach<T, const P extends PropertyPath, A extends ArrayLike<T> = ArrayLike<T>>(\n    array: NonCallableCollection<A>,\n    propPath: P\n  ): (GetPathValue<CollectionValue<A>, P> | undefined)[];',
    'function getEach<T, const P extends PropertyPath, A extends ArrayLike<T> = ArrayLike<T>>(\n    array: NonCallableCollection<A>,\n    propPath: P\n  ): GetPathValue<CollectionValue<A>, P>[];',
    false,
    /does not satisfy the constraint 'true'|Unused '@ts-expect-error'/
  ],
  [
    'asArray loses union unwrapping',
    'index.d.ts',
    'function asArray<T>(value: T): AsArrayValue<T>;',
    'function asArray<T>(value: T): T[];',
    false,
    /Unused '@ts-expect-error'|does not satisfy the constraint 'true'/
  ],
  [
    'asArray loses variable-spread unwrapping',
    'index.d.ts',
    'function asArray<T extends unknown[]>(...values: T): AsArrayArguments<T>;',
    'function asArray<T extends unknown[]>(...values: T): T;',
    false,
    /Unused '@ts-expect-error'|does not satisfy the constraint 'true'/
  ],
  [
    'path creation confuses numeric keys and array indexes',
    'src/internal/array-index-types.d.ts',
    'export type IsArrayIndex<K extends PropertyKey> = K extends string | number ? IndexString<`${K}`> : false;',
    'export type IsArrayIndex<K extends PropertyKey> = K extends number | `${number}` ? true : false;',
    false,
    /Unused '@ts-expect-error'/
  ],
  [
    'path creation ignores actual array shape',
    'src/internal/path-types.d.ts',
    'CreatedShape<T, K> extends T ? CanCreate<NonNullable<T[number]>, Rest>',
    'true extends true ? CanCreate<NonNullable<T[number]>, Rest>',
    false,
    /Unused '@ts-expect-error'/
  ],
  [
    'path creation treats union keys as simultaneous writes',
    'src/internal/path-types.d.ts',
    "type CanCreate<T, Keys extends readonly PropertyKey[]> = unknown extends T\n  ? true\n  : T extends MissingPath\n    ? true\n    : Keys extends readonly []\n      ? true\n      : Keys extends readonly [infer K extends PropertyKey, ...infer Rest extends PropertyKey[]]\n        ? K extends PropertyKey\n          ? T extends readonly unknown[]\n            ? number extends T['length']\n              ? IsArrayIndex<K> extends true\n                ? CreatedShape<T, K> extends T\n                  ? CanCreate<NonNullable<T[number]>, Rest>\n                  : false\n                : false\n              : false\n            : T extends object\n              ? CreatedShape<T, K> extends T\n                ? CanCreate<NonNullable<At<T, K>>, Rest>\n                : false\n              : false\n          : false\n        : false;",
    "type CanCreate<T, Keys extends readonly PropertyKey[]> = unknown extends T\n  ? true\n  : T extends MissingPath\n    ? true\n    : Keys extends readonly []\n      ? true\n      : Keys extends readonly [infer K extends PropertyKey, ...infer Rest extends PropertyKey[]]\n        ? [K] extends [PropertyKey]\n          ? T extends readonly unknown[]\n            ? number extends T['length']\n              ? IsArrayIndex<K> extends true\n                ? CreatedShape<T, K> extends T\n                  ? CanCreate<NonNullable<T[number]>, Rest>\n                  : false\n                : false\n              : false\n            : T extends object\n              ? CreatedShape<T, K> extends T\n                ? CanCreate<NonNullable<At<T, K>>, Rest>\n                : false\n              : false\n          : false\n        : false;",
    false,
    /Unused '@ts-expect-error'/
  ],
  [
    'concat ignores nonspreadable array results',
    'index.d.ts',
    'function concat<A extends ArrayLike<unknown>, const V extends readonly unknown[]>(array: NonCallableCollection<A>, ...values: V): (CollectionValue<A> | ConcatValue<V[number]>)[];',
    'function concat<A extends ArrayLike<unknown>, const V extends readonly unknown[]>(array: NonCallableCollection<A>, ...values: V): (CollectionValue<A> | DefaultConcatValue<V[number]>)[];',
    false,
    /does not satisfy the constraint 'true'|not assignable to parameter/
  ],
  [
    'bulk operations accept ambiguous array-valued scalars',
    'index.d.ts',
    'function appendAll<A extends unknown[], V extends NoInfer<BulkValues<MutationValue<A>>> = BulkValues<MutationValue<A>>>(array: A, values: CheckedBulkValue<A, V>): RemovalResult<A>;',
    'function appendAll<A extends unknown[]>(array: A, values: A[number] | readonly A[number][]): A[number][];',
    false,
    /Unused '@ts-expect-error'/
  ],
  [
    'callable replacement data executes accidentally',
    'index.d.ts',
    'function replaceAll<\n    T,\n    A extends T[] = T[],\n    R extends NoInfer<Replacement<T, A>> = Replacement<T, A>,\n    const Q extends NoInfer<Targets<T, RemovalResult<A>>> = Targets<T, RemovalResult<A>>\n  >(\n    array: A & T[],\n    target: CheckedTargets<T, RemovalResult<A>, Q>,\n    replacement: CheckedReplacement<T, A, R>,\n    fromIndex?: number\n  ): RemovalResult<A>;',
    'function replaceAll<T, A extends T[] = T[], R extends NoInfer<Replacement<T, A>> = Replacement<T, A>>(array: A & T[], target: NoInfer<Targets<T, RemovalResult<A>>>, replacement: NoInfer<T | Literal<T> | Callback<T, T, RemovalResult<A>>>, fromIndex?: number): RemovalResult<A>;',
    false,
    /Unused '@ts-expect-error'/
  ],
  [
    'multi-target APIs accept array-valued data without literal wrapping',
    'index.d.ts',
    'type Targets<T, A extends ArrayLike<T> = ArrayLike<T>> = Exclude<Target<T, A>, readonly unknown[]> | readonly Target<T, A>[];',
    'type Targets<T, A extends ArrayLike<T> = ArrayLike<T>> = Target<T, A> | readonly Target<T, A>[];',
    false,
    /Unused '@ts-expect-error'/
  ]
];

const fixturesByMutation = new Map([
  ['concat hides structural default expansion', 'concat-spreadability.cts'],
  ['path creation ignores open symbol and template indexes', 'path-creation.cts'],
  ['queries erase concrete collection receivers', 'query-contracts.cts'],
  ['find loses concrete guard narrowing', 'query-contracts.cts'],
  ['CheckedTargets accepts incompatible inferred predicates', 'target-callables.cts'],
  ['CheckedTarget accepts incompatible inferred predicates', 'target-callables.cts'],
  ['equality accepts a required callback receiver', 'unique-contracts.cts'],
  ['append result merges destination alternatives', 'growth-return-aliases.cts'],
  ['insert result merges destination alternatives', 'growth-return-aliases.cts'],
  ['bulk append list result merges destination alternatives', 'growth-return-aliases.cts'],
  ['bulk append scalar result merges destination alternatives', 'growth-return-aliases.cts'],
  ['bulk insert list result merges destination alternatives', 'growth-return-aliases.cts'],
  ['bulk insert scalar result merges destination alternatives', 'growth-return-aliases.cts'],
  ['fill merges destination write domains', 'reordering-contracts.cts'],
  ['reordering collapses destination alternatives', 'reordering-contracts.cts'],
  ['sort accepts required unbound receivers', 'reordering-contracts.cts'],
  ['broad data types hide incompatible callbacks', 'replacement-contracts.cts'],
  ['replacement callbacks promise stale tuple positions', 'replacement-contracts.cts'],
  ['replacement results lose destination alternatives', 'replacement-contracts.cts'],
  ['replacement callbacks lose destination alternatives', 'replacement-contracts.cts'],
  ['replacements merge writable element domains', 'replacement-contracts.cts'],
  ['removal targets widen inference', 'removal-retention-contracts.cts'],
  ['removal callbacks lose destination alternatives', 'removal-retention-contracts.cts'],
  ['removal results collapse destination alternatives', 'removal-retention-contracts.cts'],
  ['mutation values use the union instead of the common domain', 'append-insert-contracts.cts'],
  ['bulk input loses structural array expansion', 'append-insert-contracts.cts'],
  ['bulk input promises broad objects are atomic', 'append-insert-contracts.cts'],
  ['flat hides structurally array-like payload expansion', 'flattening-contracts.cts'],
  ['flat promises broad object payloads stay objects', 'flattening-contracts.cts'],
  ['map loses numeric-keyed record inference', 'traversal-contracts.cts'],
  ['forEach loses numeric-keyed record inference', 'traversal-contracts.cts'],
  ['partition loses numeric-keyed record inference', 'traversal-contracts.cts'],
  ['iterable protocol loses the precise self type', 'traversal-contracts.cts'],

  ['literal wrapper value becomes writable', 'literal-membership.cts'],
  ['literal freezes the payload type', 'literal-membership.cts'],
  ['asArray hides structural arrays', 'conversion-contracts.cts'],
  ['concat ignores nonboolean spreading', 'conversion-contracts.cts'],
  ['concat ignores optional flags', 'conversion-contracts.cts'],
  ['append widens destination', 'inference-contracts.cts'],
  ['bulk append widens destination', 'inference-contracts.cts'],
  ['replace widens destination', 'inference-contracts.cts'],
  ['optional depth loses default case', 'inference-contracts.cts'],
  ['parent creation is unchecked', 'inference-contracts.cts'],
  ['exact optional write types ignored', 'exact.cts'],
  ['partition loses negative narrowing', 'inference-contracts.cts'],
  ['ESM callback alias is absent', 'inference-contracts.mts'],
  ['fill widens destination', 'inference-contracts.cts'],
  ['bulk insert widens destination', 'inference-contracts.cts'],
  ['pick claims absent positions are present', 'scenarios.cts'],
  ['equality accepts nonboolean results', 'scenarios.cts'],
  ['duplicate diagnostic index is writable', 'keyed-order.cts'],
  ['getEach hides absent own properties', 'api.cts'],
  ['asArray loses union unwrapping', 'conversion-unions.cts'],
  ['asArray loses variable-spread unwrapping', 'conversion-unions.cts'],
  ['path creation confuses numeric keys and array indexes', 'path-creation.cts'],
  ['path creation ignores actual array shape', 'path-creation.cts'],
  ['path creation treats union keys as simultaneous writes', 'path-creation.cts'],
  ['concat ignores nonspreadable array results', 'concat-spreadability.cts'],
  ['bulk operations accept ambiguous array-valued scalars', 'ambiguous-values.cts'],
  ['callable replacement data executes accidentally', 'ambiguous-values.cts'],
  ['multi-target APIs accept array-valued data without literal wrapping', 'array-targets.cts']
]);

const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'go-arrays-type-mutations-'));

try {
  const pristine = new Set();

  for (let index = 0; index < mutations.length; index++) {
    const [label, relative, original, replacement, exact, diagnostic] = mutations[index];
    const directory = path.join(temporary, String(index));

    fs.mkdirSync(directory);
    for (const folder of ['src', 'esm'])
      fs.cpSync(path.join(root, 'package', folder), path.join(directory, folder), { recursive: true });
    for (const file of ['index.js', 'index.mjs', 'index.d.ts', 'index.d.mts', 'package.json'])
      fs.copyFileSync(path.join(root, 'package', file), path.join(directory, file));
    for (const folder of ['types', 'types-exact'])
      fs.cpSync(path.join(root, 'test', folder), path.join(directory, 'test', folder), { recursive: true });
    const file = path.join(directory, relative);
    const source = fs.readFileSync(file, 'utf8');

    const fixture = fixturesByMutation.get(label);

    assert.ok(fixture, `Missing fixture mapping: ${label}`);
    const key = Boolean(exact) + ':' + fixture;

    if (!pristine.has(key)) {
      const baseline = compile(directory, exact, fixture);

      assert.equal(baseline.status, 0, label + ': pristine fixture failed\n' + baseline.stdout + baseline.stderr);
      pristine.add(key);
    }

    fs.writeFileSync(file, replaceMutation(source, original, replacement, label));
    const result = compile(directory, exact, fixture);
    const expectedFile = path.join(directory, 'test', exact ? 'types-exact' : 'types', fixture);

    assert.equal(result.status, 2, `${label}\n${result.stdout}\n${result.stderr}`);
    const headers = result.stdout
      .trimEnd()
      .split(/\r?\n/)
      .filter((line) => !/^\s/.test(line));

    assert.ok(
      result.stderr === '' &&
        headers.length &&
        headers.every((line) => {
          const location = /^(.+)\(\d+,\d+\): error TS\d+: /.exec(line);

          return location && path.resolve(directory, location[1]) === expectedFile;
        }),
      label + ': not caught by expected contract diagnostic in ' + expectedFile + '\n' + result.stdout + result.stderr
    );
    assert.match(result.stdout, diagnostic, `${label}: not caught by expected contract diagnostic`);
    assert.ok(
      !/Cannot find module|Could not find a declaration file/.test(result.stdout),
      `${label}: missing dependency instead of a contract failure`
    );
    console.log(`Caught type regression: ${label}`);
  }

  console.log('Verified ' + pristine.size + ' pristine type fixtures with mutation compiler options.');
  console.log(`All ${mutations.length} targeted type mutations were caught.`);
} finally {
  fs.rmSync(temporary, { recursive: true, force: true });
}
