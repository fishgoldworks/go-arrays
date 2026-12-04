import A = require('go-arrays');
import replaceLeaf = require('go-arrays/replace');
import replaceLastLeaf = require('go-arrays/replaceLast');
import replaceAllLeaf = require('go-arrays/replaceAll');
type Equal<X, Y> = (<T>() => T extends X ? 1 : 2) extends <T>() => T extends Y ? 1 : 2 ? true : false;
type Expect<T extends true> = T;
type Destination = number[] | (number | string)[];
type State = 'open' | 'closed';
const states: State[] = ['open'];
const numbers: number[] = [1, 2];

// Preserve a union destination in callbacks and returned mutable aliases.
function replaceUnion(values: Destination) {
  // @ts-expect-error strings are not writable to every possible destination
  A.replace(values, 1, 'invalid');
  // @ts-expect-error literal wrapping cannot bypass the destination write domain
  A.replace(values, 1, A.literal('invalid'));
  // @ts-expect-error callback results must be valid for every destination alternative
  A.replace(values, 1, () => 'invalid');
  const result = A.replace(
    values,
    function (value, index, source) {
      type Value = Expect<Equal<typeof value, number | string>>;
      type Source = Expect<Equal<typeof source, Destination>>;
      type Receiver = Expect<Equal<typeof this, Destination>>;
      type Index = Expect<Equal<typeof index, number>>;
      // @ts-expect-error the predicate's collection cannot accept a string into a number[]
      source.push('invalid');
      // @ts-expect-error the predicate's receiver must retain the destination alternatives
      this.push('invalid');

      return value === 1;
    },
    function (value, index, source) {
      type Value = Expect<Equal<typeof value, number | string>>;
      type Source = Expect<Equal<typeof source, Destination>>;
      type Receiver = Expect<Equal<typeof this, Destination>>;
      type Index = Expect<Equal<typeof index, number>>;
      // @ts-expect-error the replacement callback's collection must not lose its alternatives
      source.push('invalid');
      // @ts-expect-error the replacement callback's receiver must not lose its alternatives
      this.push('invalid');
      source.push(3);

      return typeof value === 'number' ? value + index : 0;
    }
  );

  type Result = Expect<Equal<typeof result, Destination>>;
  // @ts-expect-error the returned alias must retain the destination alternatives
  result.push('invalid');
  result.push(2);

  return result;
}

type replaceFactory = Expect<Equal<ReturnType<typeof replaceUnion>, Destination>>;

// Known element domains, explicit generics and intentional heterogeneous inputs remain usable.
A.replace<number>(numbers, 1, 3);
A.replace(states, 'open', 'closed');
A.replace(
  states,
  (value: string) => value === 'open',
  () => 'closed'
);
// @ts-expect-error an invalid target cannot widen the destination
A.replace(states, 'invalid', 'closed');
// @ts-expect-error an invalid direct replacement cannot widen the destination
A.replace(states, 'open', 'invalid');
// @ts-expect-error an invalid callback result cannot widen the destination
A.replace(states, 'open', () => 'invalid');
const replaceMixed: (number | string)[] = [1];

A.replace(replaceMixed, 1, 'valid');
const replaceTuple: [number, number] = [1, 2];
const replaceTupleResult = A.replace(replaceTuple, 1, 2);

type replaceTupleType = Expect<Equal<typeof replaceTupleResult, number[]>>;

// Preserve a union destination in callbacks and returned mutable aliases.
function replaceLastUnion(values: Destination) {
  // @ts-expect-error strings are not writable to every possible destination
  A.replaceLast(values, 1, 'invalid');
  // @ts-expect-error literal wrapping cannot bypass the destination write domain
  A.replaceLast(values, 1, A.literal('invalid'));
  // @ts-expect-error callback results must be valid for every destination alternative
  A.replaceLast(values, 1, () => 'invalid');
  const result = A.replaceLast(
    values,
    function (value, index, source) {
      type Value = Expect<Equal<typeof value, number | string>>;
      type Source = Expect<Equal<typeof source, Destination>>;
      type Receiver = Expect<Equal<typeof this, Destination>>;
      type Index = Expect<Equal<typeof index, number>>;
      // @ts-expect-error the predicate's collection cannot accept a string into a number[]
      source.push('invalid');
      // @ts-expect-error the predicate's receiver must retain the destination alternatives
      this.push('invalid');

      return value === 1;
    },
    function (value, index, source) {
      type Value = Expect<Equal<typeof value, number | string>>;
      type Source = Expect<Equal<typeof source, Destination>>;
      type Receiver = Expect<Equal<typeof this, Destination>>;
      type Index = Expect<Equal<typeof index, number>>;
      // @ts-expect-error the replacement callback's collection must not lose its alternatives
      source.push('invalid');
      // @ts-expect-error the replacement callback's receiver must not lose its alternatives
      this.push('invalid');
      source.push(3);

      return typeof value === 'number' ? value + index : 0;
    }
  );

  type Result = Expect<Equal<typeof result, Destination>>;
  // @ts-expect-error the returned alias must retain the destination alternatives
  result.push('invalid');
  result.push(2);

  return result;
}

type replaceLastFactory = Expect<Equal<ReturnType<typeof replaceLastUnion>, Destination>>;

// Known element domains, explicit generics and intentional heterogeneous inputs remain usable.
A.replaceLast<number>(numbers, 1, 3);
A.replaceLast(states, 'open', 'closed');
A.replaceLast(
  states,
  (value: string) => value === 'open',
  () => 'closed'
);
// @ts-expect-error an invalid target cannot widen the destination
A.replaceLast(states, 'invalid', 'closed');
// @ts-expect-error an invalid direct replacement cannot widen the destination
A.replaceLast(states, 'open', 'invalid');
// @ts-expect-error an invalid callback result cannot widen the destination
A.replaceLast(states, 'open', () => 'invalid');
const replaceLastMixed: (number | string)[] = [1];

A.replaceLast(replaceLastMixed, 1, 'valid');
const replaceLastTuple: [number, number] = [1, 2];
const replaceLastTupleResult = A.replaceLast(replaceLastTuple, 1, 2);

type replaceLastTupleType = Expect<Equal<typeof replaceLastTupleResult, number[]>>;

// Preserve a union destination in callbacks and returned mutable aliases.
function replaceAllUnion(values: Destination) {
  // @ts-expect-error strings are not writable to every possible destination
  A.replaceAll(values, 1, 'invalid');
  // @ts-expect-error literal wrapping cannot bypass the destination write domain
  A.replaceAll(values, 1, A.literal('invalid'));
  // @ts-expect-error callback results must be valid for every destination alternative
  A.replaceAll(values, 1, () => 'invalid');
  const result = A.replaceAll(
    values,
    function (value, index, source) {
      type Value = Expect<Equal<typeof value, number | string>>;
      type Source = Expect<Equal<typeof source, Destination>>;
      type Receiver = Expect<Equal<typeof this, Destination>>;
      type Index = Expect<Equal<typeof index, number>>;
      // @ts-expect-error the predicate's collection cannot accept a string into a number[]
      source.push('invalid');
      // @ts-expect-error the predicate's receiver must retain the destination alternatives
      this.push('invalid');

      return value === 1;
    },
    function (value, index, source) {
      type Value = Expect<Equal<typeof value, number | string>>;
      type Source = Expect<Equal<typeof source, Destination>>;
      type Receiver = Expect<Equal<typeof this, Destination>>;
      type Index = Expect<Equal<typeof index, number>>;
      // @ts-expect-error the replacement callback's collection must not lose its alternatives
      source.push('invalid');
      // @ts-expect-error the replacement callback's receiver must not lose its alternatives
      this.push('invalid');
      source.push(3);

      return typeof value === 'number' ? value + index : 0;
    }
  );

  type Result = Expect<Equal<typeof result, Destination>>;
  // @ts-expect-error the returned alias must retain the destination alternatives
  result.push('invalid');
  result.push(2);

  return result;
}

type replaceAllFactory = Expect<Equal<ReturnType<typeof replaceAllUnion>, Destination>>;

// Known element domains, explicit generics and intentional heterogeneous inputs remain usable.
A.replaceAll<number>(numbers, 1, 3);
A.replaceAll(states, 'open', 'closed');
A.replaceAll(
  states,
  (value: string) => value === 'open',
  () => 'closed'
);
// @ts-expect-error an invalid target cannot widen the destination
A.replaceAll(states, 'invalid', 'closed');
// @ts-expect-error an invalid direct replacement cannot widen the destination
A.replaceAll(states, 'open', 'invalid');
// @ts-expect-error an invalid callback result cannot widen the destination
A.replaceAll(states, 'open', () => 'invalid');
const replaceAllMixed: (number | string)[] = [1];

A.replaceAll(replaceAllMixed, 1, 'valid');
const replaceAllTuple: [number, number] = [1, 2];
const replaceAllTupleResult = A.replaceAll(replaceAllTuple, 1, 2);

type replaceAllTupleType = Expect<Equal<typeof replaceAllTupleResult, number[]>>;

const oldHandler = (value: number) => String(value);
const newHandler = (value: number) => String(value + 1);
const handlers: Array<(value: number) => string> = [oldHandler];

A.replace(handlers, A.literal(oldHandler), A.literal(newHandler));
A.replaceLast(handlers, A.literal(oldHandler), () => newHandler);
A.replaceAll(handlers, [A.literal(oldHandler)], function (value, index, source) {
  type Value = Expect<Equal<typeof value, (value: number) => string>>;
  type Input = Expect<Equal<typeof source, typeof handlers>>;

  return (argument: number) => value(argument + index);
});
// @ts-expect-error a bare handler executes rather than being stored
A.replace(handlers, A.literal(oldHandler), newHandler);
// @ts-expect-error a replacement must return a value from the handler domain
A.replaceLast(handlers, A.literal(oldHandler), () => 2);
const rows: number[][] = [[1]];

A.replace(rows, rows[0]!, [2]);
A.replaceAll(rows, A.literal(rows[0]!), [2]);
A.replaceAll(rows, [rows[0]!], () => [3]);
// @ts-expect-error all-match array data must use literal or an outer alternatives list
A.replaceAll(rows, rows[0]!, [2]);
const readonlyNumbers: readonly number[] = [1];

// @ts-expect-error replacements require a mutable array
A.replace(readonlyNumbers, 1, 2);
// @ts-expect-error malformed starting index is rejected statically
A.replaceAll(numbers, 1, 2, '1');
const optionalValues: (number | undefined)[] = [, 1];

A.replaceAll(
  optionalValues,
  (value) => value === undefined,
  (value) => value ?? 0
);
const objectValue = { id: 2 };
const objects: { id: number }[] = [{ id: 1 }];

A.replace(objects, () => true, objectValue);
A.replace(
  objects,
  () => true,
  (value) => ({ id: value.id + 1 })
);
const promises: Promise<number>[] = [];

A.replaceAll(
  promises,
  () => true,
  async () => 1
);
A.replaceAll(
  numbers,
  () => true,
  // @ts-expect-error a promise is stored, so a number destination must reject it
  async () => 1
);
const replaceLeafResult = replaceLeaf(numbers, 1, 2);
const replaceLastLeafResult = replaceLastLeaf(numbers, 1, 2);
const replaceAllLeafResult = replaceAllLeaf(numbers, 1, 2);

type Leaf1 = Expect<Equal<typeof replaceLeafResult, number[]>>;
type Leaf2 = Expect<Equal<typeof replaceLastLeafResult, number[]>>;
type Leaf3 = Expect<Equal<typeof replaceAllLeafResult, number[]>>;
function genericWriter<T>(values: T[], target: T, replacement: A.Literal<T>) {
  // An unconstrained generic target can be callable; this helper means literal data.
  return A.replace(values, A.literal(target), replacement);
}

const stateWriter: (values: State[], target: State, replacement: A.Literal<State>) => State[] = genericWriter;

stateWriter(states, 'open', A.literal('closed'));

// In-place callbacks must not promise tuple positions after earlier writes.
const replaceLiteralTuple: [1, 2] = [1, 2];

A.replace(
  replaceLiteralTuple,
  function (value, index, source) {
    type TupleSource = Expect<Equal<typeof source, (1 | 2)[]>>;
    type TupleReceiver = Expect<Equal<typeof this, (1 | 2)[]>>;
    // @ts-expect-error tuple position identity is not guaranteed during a mutating traversal
    const first: 1 = source[0];

    return true;
  },
  function (value, index, source) {
    type TupleSource = Expect<Equal<typeof source, (1 | 2)[]>>;
    type TupleReceiver = Expect<Equal<typeof this, (1 | 2)[]>>;
    // @ts-expect-error prior callbacks can replace or delete the first position
    const first: 1 = source[0];

    return 2;
  }
);

// In-place callbacks must not promise tuple positions after earlier writes.
const replaceLastLiteralTuple: [1, 2] = [1, 2];

A.replaceLast(
  replaceLastLiteralTuple,
  function (value, index, source) {
    type TupleSource = Expect<Equal<typeof source, (1 | 2)[]>>;
    type TupleReceiver = Expect<Equal<typeof this, (1 | 2)[]>>;
    // @ts-expect-error tuple position identity is not guaranteed during a mutating traversal
    const first: 1 = source[0];

    return true;
  },
  function (value, index, source) {
    type TupleSource = Expect<Equal<typeof source, (1 | 2)[]>>;
    type TupleReceiver = Expect<Equal<typeof this, (1 | 2)[]>>;
    // @ts-expect-error prior callbacks can replace or delete the first position
    const first: 1 = source[0];

    return 2;
  }
);

// In-place callbacks must not promise tuple positions after earlier writes.
const replaceAllLiteralTuple: [1, 2] = [1, 2];

A.replaceAll(
  replaceAllLiteralTuple,
  function (value, index, source) {
    type TupleSource = Expect<Equal<typeof source, (1 | 2)[]>>;
    type TupleReceiver = Expect<Equal<typeof this, (1 | 2)[]>>;
    // @ts-expect-error tuple position identity is not guaranteed during a mutating traversal
    const first: 1 = source[0];

    return true;
  },
  function (value, index, source) {
    type TupleSource = Expect<Equal<typeof source, (1 | 2)[]>>;
    type TupleReceiver = Expect<Equal<typeof this, (1 | 2)[]>>;
    // @ts-expect-error prior callbacks can replace or delete the first position
    const first: 1 = source[0];

    return 2;
  }
);

// Broad data domains must not hide an incompatible callable replacement result.
const broadObjects: object[] = [{}];

A.replace(
  broadObjects,
  () => true,
  // @ts-expect-error a callable executes; its numeric result cannot be stored in object[]
  () => 42
);
A.replace(
  broadObjects,
  () => true,
  // @ts-expect-error void is not an object replacement result
  () => {}
);
A.replace(
  broadObjects,
  () => true,
  function (value, index, source) {
    type Input = Expect<Equal<typeof value, object>>;
    type Source = Expect<Equal<typeof source, object[]>>;
    type Receiver = Expect<Equal<typeof this, object[]>>;

    return { previous: value, index };
  }
);
A.replace(
  broadObjects,
  () => true,
  A.literal(() => 42)
);
A.replace(broadObjects, () => true, { call: 'ordinary data', id: 3 });

A.replaceLast(
  broadObjects,
  () => true,
  // @ts-expect-error a callable executes; its numeric result cannot be stored in object[]
  () => 42
);
A.replaceLast(
  broadObjects,
  () => true,
  // @ts-expect-error void is not an object replacement result
  () => {}
);
A.replaceLast(
  broadObjects,
  () => true,
  function (value, index, source) {
    type Input = Expect<Equal<typeof value, object>>;
    type Source = Expect<Equal<typeof source, object[]>>;
    type Receiver = Expect<Equal<typeof this, object[]>>;

    return { previous: value, index };
  }
);
A.replaceLast(
  broadObjects,
  () => true,
  A.literal(() => 42)
);
A.replaceLast(broadObjects, () => true, { call: 'ordinary data', id: 3 });

A.replaceAll(
  broadObjects,
  () => true,
  // @ts-expect-error a callable executes; its numeric result cannot be stored in object[]
  () => 42
);
A.replaceAll(
  broadObjects,
  () => true,
  // @ts-expect-error void is not an object replacement result
  () => {}
);
A.replaceAll(
  broadObjects,
  () => true,
  function (value, index, source) {
    type Input = Expect<Equal<typeof value, object>>;
    type Source = Expect<Equal<typeof source, object[]>>;
    type Receiver = Expect<Equal<typeof this, object[]>>;

    return { previous: value, index };
  }
);
A.replaceAll(
  broadObjects,
  () => true,
  A.literal(() => 42)
);
A.replaceAll(broadObjects, () => true, { call: 'ordinary data', id: 3 });

// An ordinary weak record also structurally accepts functions, but results must match its shape.
const weakRecords: { id?: number }[] = [{}];
const incompatibleCallback = Object.assign(() => 'wrong', { id: 1 });

// @ts-expect-error the function object's id does not describe the result it inserts
A.replaceAll(weakRecords, () => true, incompatibleCallback);
const compatibleCallback = Object.assign(() => ({ id: 2 }), { id: 1 });

A.replaceAll(weakRecords, () => true, compatibleCallback);
A.replaceAll(weakRecords, () => true, A.literal(incompatibleCallback));

// Validate the callable's entire invocation signature, not only its result.
A.replaceAll(
  broadObjects,
  () => true,
  // @ts-expect-error object-valued input is not a string callback argument
  (value: string) => ({ upper: value.toUpperCase() })
);
A.replace(
  broadObjects,
  () => true,
  // @ts-expect-error the original index is numeric
  (value: object, index: string) => ({ value, index })
);
A.replaceLast(
  broadObjects,
  () => true,
  // @ts-expect-error the callback receives the original object array, not a string array
  (value: object, index: number, source: string[]) => ({ value, index, source })
);
A.replace(
  broadObjects,
  () => true,
  // @ts-expect-error the callback receiver is the original collection
  function (this: { required: string }) {
    return {};
  }
);
class NotCallable {
  id = 1;
}
// @ts-expect-error a bare class constructor cannot be called as a replacement callback
A.replace(broadObjects, () => true, NotCallable);
A.replace(broadObjects, () => true, A.literal(NotCallable));
function rejectUnion(value: { id: number } | (() => number)) {
  // @ts-expect-error every represented alternative must be safe under runtime interpretation
  A.replace(broadObjects, () => true, value);
}

const widerArgument = (value: unknown) => ({ original: value });

A.replace(broadObjects, () => true, widerArgument);

// Generic and overloaded callbacks are checked for the actual invocation domain.
function identityReplacement<T>(value: T): T {
  return value;
}

function overloadedReplacement(value: number): number;
function overloadedReplacement(value: string): string;
function overloadedReplacement(value: number | string) {
  return value;
}

A.replace(numbers, 1, identityReplacement);
A.replaceLast(numbers, 1, identityReplacement);
A.replaceAll(numbers, 1, identityReplacement);
A.replace(numbers, 1, overloadedReplacement);
A.replaceLast(numbers, 1, overloadedReplacement);
A.replaceAll(numbers, 1, overloadedReplacement);
replaceLeaf(numbers, 1, identityReplacement);
replaceLastLeaf(numbers, 1, identityReplacement);
replaceAllLeaf(numbers, 1, identityReplacement);
replaceLeaf(numbers, 1, overloadedReplacement);
replaceLastLeaf(numbers, 1, overloadedReplacement);
replaceAllLeaf(numbers, 1, overloadedReplacement);
A.replace(broadObjects, () => true, identityReplacement);
declare const unionObjects: object[] | (object | string)[];
// @ts-expect-error identity can return a string that is not writable to every alternative
A.replace(unionObjects, () => true, identityReplacement);
