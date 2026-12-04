import A = require('go-arrays');
import fillLeaf = require('go-arrays/fill');
import sortLeaf = require('go-arrays/src/sort.js');
type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false;
type Expect<T extends true> = T;
type Domain = number[] | (number | string)[];
type State = 'open' | 'closed';
declare const numbers: number[];
const readonlyNumbers = [1, 2] as const;

declare const states: State[];
declare const union: Domain;
declare const disjoint: number[] | string[];

// A destination union describes one unknown array, not permission to merge its domains.
// @ts-expect-error strings are not writable to every possible destination
A.fill(union, 'unsafe');
// @ts-expect-error neither primitive belongs to both disjoint element domains
A.fill(disjoint, 1);
// @ts-expect-error fill must not infer from its replacement value
A.fill(states, 'invalid');

const fillUnion = A.fill(union, 1);

type fillAlternatives = Expect<Equal<typeof fillUnion, Domain>>;
// @ts-expect-error the returned alias could still be a number[]
fillUnion.push('unsafe');
fillUnion.push(1);
const fillOrdinary = A.fill(numbers, 1);

type fillNumberArray = Expect<Equal<typeof fillOrdinary, number[]>>;
A.fill<number>(numbers, 1);

const reverseUnion = A.reverse(union);

type reverseAlternatives = Expect<Equal<typeof reverseUnion, Domain>>;
// @ts-expect-error the returned alias could still be a number[]
reverseUnion.push('unsafe');
reverseUnion.push(1);
const reverseOrdinary = A.reverse(numbers);

type reverseNumberArray = Expect<Equal<typeof reverseOrdinary, number[]>>;
A.reverse<number>(numbers);

const sortUnion = A.sort(union);

type sortAlternatives = Expect<Equal<typeof sortUnion, Domain>>;
// @ts-expect-error the returned alias could still be a number[]
sortUnion.push('unsafe');
sortUnion.push(1);
const sortOrdinary = A.sort(numbers);

type sortNumberArray = Expect<Equal<typeof sortOrdinary, number[]>>;
A.sort<number>(numbers);

const moveUnion = A.move(union, 0, 1);

type moveAlternatives = Expect<Equal<typeof moveUnion, Domain>>;
// @ts-expect-error the returned alias could still be a number[]
moveUnion.push('unsafe');
moveUnion.push(1);
const moveOrdinary = A.move(numbers, 0, 1);

type moveNumberArray = Expect<Equal<typeof moveOrdinary, number[]>>;
A.move<number>(numbers, 0, 1);

const shuffleUnion = A.shuffle(union);

type shuffleAlternatives = Expect<Equal<typeof shuffleUnion, Domain>>;
// @ts-expect-error the returned alias could still be a number[]
shuffleUnion.push('unsafe');
shuffleUnion.push(1);
const shuffleOrdinary = A.shuffle(numbers);

type shuffleNumberArray = Expect<Equal<typeof shuffleOrdinary, number[]>>;
A.shuffle<number>(numbers);

// Reordering is permitted even when no value is writable to both alternatives.
const disjointReversed = A.reverse(disjoint);
const disjointSorted = A.sort(disjoint, (left, right) => {
  type Left = Expect<Equal<typeof left, number | string>>;
  type Right = Expect<Equal<typeof right, number | string>>;

  return String(left).localeCompare(String(right));
});
const disjointMoved = A.move(disjoint, 0, 1);
const disjointShuffled = A.shuffle(disjoint);

type DisjointReverse = Expect<Equal<typeof disjointReversed, number[] | string[]>>;
type DisjointSort = Expect<Equal<typeof disjointSorted, number[] | string[]>>;
type DisjointMove = Expect<Equal<typeof disjointMoved, number[] | string[]>>;
type DisjointShuffle = Expect<Equal<typeof disjointShuffled, number[] | string[]>>;
// @ts-expect-error a write must be accepted by both alternatives
disjointSorted.push('unsafe');

// The comparator reads the destination element domain but cannot widen it.
const unionSorted = A.sort(union, function (left, right) {
  type Left = Expect<Equal<typeof left, number | string>>;
  type Right = Expect<Equal<typeof right, number | string>>;
  type Receiver = Expect<Equal<typeof this, undefined>>;
  // @ts-expect-error native sort does not bind its array to the comparator
  this.push(1);

  return String(left).localeCompare(String(right));
});

type UnionSort = Expect<Equal<typeof unionSorted, Domain>>;
const stateSorted = A.sort(states, (left: string, right: string) => left.localeCompare(right));

type StateSort = Expect<Equal<typeof stateSorted, State[]>>;
// @ts-expect-error an annotation wider than the source cannot widen the returned alias
stateSorted.push('invalid');
// @ts-expect-error a comparator must handle all elements that may be passed
A.sort(union, (left: number, right: number) => left - right);

// Required receivers are incompatible with the native undefined receiver.
// @ts-expect-error native comparator calls do not supply this object
A.sort(numbers, function (this: { factor: number }, left, right) {
  return (left - right) * this.factor;
});
// @ts-expect-error native comparator calls do not supply an array receiver
A.sort(numbers, function (this: number[], left, right) {
  return left - right + this.length;
});
// @ts-expect-error native comparator calls do not supply null
A.sort(numbers, function (this: null, left, right) {
  return left - right;
});
A.sort(numbers, function (this: undefined, left, right) {
  return left - right;
});
A.sort(numbers, function (this: void, left, right) {
  return left - right;
});
A.sort(numbers, function (this: unknown, left, right) {
  return left - right;
});
const comparator = function (this: { factor: number }, left: number, right: number) {
  return (left - right) * this.factor;
}.bind({ factor: -1 });

A.sort(numbers, comparator);
A.sort(numbers, undefined);
// @ts-expect-error asynchronous results are outside the comparator signature
A.sort(numbers, async (left, right) => left - right);
// @ts-expect-error native numeric-comparator typing is not broadened to arbitrary results
A.sort(numbers, () => '0');

// Returned tuples cannot promise their old positional types after mutation.
declare const tuple: [number, string];
const filledTuple = A.fill(tuple, 1);
const reversedTuple = A.reverse(tuple);
const sortedTuple = A.sort(tuple, (left, right) => {
  type Left = Expect<Equal<typeof left, number | string>>;
  type Right = Expect<Equal<typeof right, number | string>>;

  return String(left).localeCompare(String(right));
});
const movedTuple = A.move(tuple, 0, 1);
const shuffledTuple = A.shuffle(tuple);

type FilledTuple = Expect<Equal<typeof filledTuple, (number | string)[]>>;
type ReversedTuple = Expect<Equal<typeof reversedTuple, (number | string)[]>>;
type SortedTuple = Expect<Equal<typeof sortedTuple, (number | string)[]>>;
type MovedTuple = Expect<Equal<typeof movedTuple, (number | string)[]>>;
type ShuffledTuple = Expect<Equal<typeof shuffledTuple, (number | string)[]>>;

// Wrappers preserve useful generic signatures; no forced casts at normal call sites.
function filler<T>(input: T[]) {
  return (value: T) => A.fill(input, value);
}

function sorter<T>(input: T[]) {
  return (compare?: (this: undefined, left: T, right: T) => number) => A.sort(input, compare);
}

function reverser<T>(input: T[]) {
  return () => A.reverse(input);
}

function mover<T>(input: T[]) {
  return (from: number, to: number) => A.move(input, from, to);
}

function shuffler<T>(input: T[]) {
  return () => A.shuffle(input);
}

const fillNumber = filler(numbers);
const sortNumber = sorter(numbers);
const reverseNumber = reverser(numbers);
const moveNumber = mover(numbers);
const shuffleNumber = shuffler(numbers);

type FillFactory = Expect<Equal<typeof fillNumber, (value: number) => number[]>>;
type SortFactory = Expect<
  Equal<typeof sortNumber, (compare?: (this: undefined, left: number, right: number) => number) => number[]>
>;
type ReverseFactory = Expect<Equal<typeof reverseNumber, () => number[]>>;
type MoveFactory = Expect<Equal<typeof moveNumber, (from: number, to: number) => number[]>>;
type ShuffleFactory = Expect<Equal<typeof shuffleNumber, () => number[]>>;

// Callable fill values are data, unlike replacement callbacks.
const fn = (value: number) => value + 1;
const functions = [fn];
const filledFunctions = A.fill(functions, fn);

type Functions = Expect<Equal<typeof filledFunctions, ((value: number) => number)[]>>;
const nested = [[1]];
const filledNested = A.fill(nested, [2]);

type Nested = Expect<Equal<typeof filledNested, number[][]>>;
const mixed: (number | string)[] = [1];

A.fill(mixed, 'valid').push(2);
const records = [{ rank: 1 }];

A.sort(records, (left, right) => {
  type Left = Expect<Equal<typeof left, { rank: number }>>;

  return left.rank - right.rank;
});
const empty = A.reverse([]);

type Empty = Expect<Equal<typeof empty, never[]>>;
const leafFill = fillLeaf(union, 1);
const leafSort = sortLeaf(union);

type LeafFill = Expect<Equal<typeof leafFill, Domain>>;
type LeafSort = Expect<Equal<typeof leafSort, Domain>>;

// @ts-expect-error fill requires a mutable actual array
A.fill(readonlyNumbers, 1);
// @ts-expect-error fill does not mutate typed arrays
A.fill(new Uint8Array([1, 2]), 1);

// @ts-expect-error reverse requires a mutable actual array
A.reverse(readonlyNumbers);
// @ts-expect-error reverse does not mutate typed arrays
A.reverse(new Uint8Array([1, 2]));

// @ts-expect-error sort requires a mutable actual array
A.sort(readonlyNumbers);
// @ts-expect-error sort does not mutate typed arrays
A.sort(new Uint8Array([1, 2]));

// @ts-expect-error move requires a mutable actual array
A.move(readonlyNumbers, 0, 1);
// @ts-expect-error move does not mutate typed arrays
A.move(new Uint8Array([1, 2]), 0, 1);

// @ts-expect-error shuffle requires a mutable actual array
A.shuffle(readonlyNumbers);
// @ts-expect-error shuffle does not mutate typed arrays
A.shuffle(new Uint8Array([1, 2]));

// @ts-expect-error numeric boundaries are required
A.fill(numbers, 1, '0');
// @ts-expect-error both move positions are required
A.move(numbers, 0);

// Saved public comparator types remain directly callable and usable as properties.
type SavedComparator = NonNullable<Parameters<typeof A.sort<number>>[1]>;
const savedComparator: SavedComparator = (left, right) => left - right;
const compared: number = savedComparator(1, 2);
const comparatorHolder = { compare: savedComparator };
const comparedProperty: number = comparatorHolder.compare(1, 2);

A.sort(numbers, savedComparator);
sortLeaf(numbers, savedComparator);
