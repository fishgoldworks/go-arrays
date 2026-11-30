import A = require('go-arrays');
import indexOfSub = require('go-arrays/indexOfSub');
import lastIndexOfSub = require('go-arrays/src/lastIndexOfSub.js');

type Equal<X, Y> = (<T>() => T extends X ? 1 : 2) extends <T>() => T extends Y ? 1 : 2 ? true : false;
type Expect<T extends true> = T;

const readonlySource = [1, 2, 1] as const;
const readonlyPattern = [1] as const;
const forward = indexOfSub(readonlySource, readonlyPattern);
const reverse = lastIndexOfSub(readonlySource, readonlyPattern, -1);

type Forward = Expect<Equal<typeof forward, number>>;
type Reverse = Expect<Equal<typeof reverse, number>>;
const text = A.indexOfSub('a-b-a', 'a', 1);
const reverseText = A.lastIndexOfSub('a-b-a', 'a');

type Text = Expect<Equal<typeof text, number>>;
type ReverseText = Expect<Equal<typeof reverseText, number>>;
const typed = A.indexOfSub(new Uint8Array([1, 2]), new Uint8Array([2]));

type Typed = Expect<Equal<typeof typed, number>>;
const record: ArrayLike<number> = { 0: 1, 1: 2, length: 2 };
const indexed = A.lastIndexOfSub(record, [2]);

type Indexed = Expect<Equal<typeof indexed, number>>;
const sparse: readonly (number | undefined)[] = [undefined, 1];
const optionalValues = A.indexOfSub(sparse, [undefined]);

type OptionalValues = Expect<Equal<typeof optionalValues, number>>;
const item = { id: 1 };
const objectResult = A.lastIndexOfSub([item], [item]);

type ObjectResult = Expect<Equal<typeof objectResult, number>>;
const fn = (value: number): string => value.toFixed();
const callableData = A.indexOfSub([fn], [fn]);

type CallableData = Expect<Equal<typeof callableData, number>>;
const nested = A.indexOfSub([[1], [2]], [[2]]);

type Nested = Expect<Equal<typeof nested, number>>;

function makeSearcher(pattern: readonly number[]) {
  return (collection: ArrayLike<number>, fromIndex?: number) => indexOfSub(collection, pattern, fromIndex);
}

const searcher = makeSearcher([1]);

type Searcher = Expect<Equal<typeof searcher, (collection: ArrayLike<number>, fromIndex?: number) => number>>;
const formatted = [forward, reverse].map((index) => {
  const value: number = index;

  // @ts-expect-error returned indexes are numbers, not matched strings
  index.toUpperCase();

  return value.toFixed();
});

type Formatted = Expect<Equal<typeof formatted, string[]>>;

// @ts-expect-error wrong primary collection category
A.indexOfSub(1, [1]);
// @ts-expect-error subarrays must be array-like, not scalar targets
A.lastIndexOfSub([1], 1);
// @ts-expect-error arbitrary iterables are not implicitly array-like
A.indexOfSub([1], new Set([1]));
// @ts-expect-error these APIs do not accept predicate patterns
A.lastIndexOfSub([1], (value: number) => value === 1);
// @ts-expect-error numeric starting position is required
A.indexOfSub([1], [1], '0');
// @ts-expect-error the result is a position, not a boolean
const matched: boolean = A.lastIndexOfSub([item], [item]);
