import A = require('go-arrays');
import leaf = require('go-arrays/flat');
type Equal<X, Y> = (<T>() => T extends X ? 1 : 2) extends <T>() => T extends Y ? 1 : 2 ? true : false;
type Expect<T extends true> = T;

function arrayLikePayload(input: ArrayLike<number>) {
  const result = A.flat([input]);

  type Values = Expect<Equal<typeof result, (ArrayLike<number> | number)[]>>;
  result.map((value) => {
    // @ts-expect-error a real nested array can yield a number, not a wrapped array-like record
    value.length.toFixed();

    return typeof value === 'number' ? value.toFixed() : value.length.toFixed();
  });

  return result;
}

type ArrayLikeFactory = Expect<Equal<ReturnType<typeof arrayLikePayload>, (ArrayLike<number> | number)[]>>;
function broadPayload(input: object) {
  const result = A.flat([input]);

  type Values = Expect<Equal<typeof result, unknown[]>>;
  result.map((value) => {
    // @ts-expect-error a broad object could be an array containing a primitive
    return 'field' in value;
  });

  return result;
}

type ObjectFactory = Expect<Equal<ReturnType<typeof broadPayload>, unknown[]>>;

const readonlyInput = [[1, [2]] as const, 'end'] as const;
const defaultDepth = A.flat(readonlyInput);

type Default = Expect<Equal<typeof defaultDepth, (1 | readonly [2] | 'end')[]>>;
const defaultUndefined = A.flat(readonlyInput, undefined);

type DefaultUndefined = Expect<Equal<typeof defaultUndefined, typeof defaultDepth>>;
const zero = A.flat(readonlyInput, 0);

type Zero = Expect<Equal<typeof zero, (readonly [1, readonly [2]] | 'end')[]>>;
const two = A.flat(readonlyInput, 2);

type Two = Expect<Equal<typeof two, (1 | 2 | 'end')[]>>;
const high = A.flat(readonlyInput, 20);

type High = Expect<Equal<typeof high, (1 | 2 | 'end')[]>>;
const unsupported = A.flat(readonlyInput, 21);

type Unsupported = Expect<Equal<typeof unsupported, unknown[]>>;
const dynamic = A.flat(readonlyInput, 2 as number);

type Dynamic = Expect<Equal<typeof dynamic, unknown[]>>;
const infinite = A.flat(readonlyInput, Infinity);

type Infinite = Expect<Equal<typeof infinite, unknown[]>>;
const optional = A.flat(readonlyInput, undefined as 2 | undefined);

type Optional = Expect<Equal<typeof optional, (1 | 2 | readonly [2] | 'end')[]>>;
const union = A.flat(readonlyInput, 0 as 0 | 2);

type Union = Expect<Equal<typeof union, (readonly [1, readonly [2]] | 1 | 2 | 'end')[]>>;
const partlyUnsupported = A.flat(readonlyInput, 0 as 0 | 21);

type PartlyUnsupported = Expect<Equal<typeof partlyUnsupported, unknown[]>>;
const empty = A.flat([]);

type Empty = Expect<Equal<typeof empty, never[]>>;

const fn = (value: number) => value.toFixed();
const callable = A.flat([fn]);

type Callable = Expect<Equal<typeof callable, (typeof fn)[]>>;
callable.map((value) => {
  const result: string = value(1);

  // @ts-expect-error callable payload parameter types must not be erased
  value('invalid');

  return result;
});
const record = { id: 'record' };
const records = A.flat([record]);

type Records = Expect<Equal<typeof records, (typeof record)[]>>;
const numbers = A.flat({ 0: [1, 2], 1: [3], length: 2 });

type Numbers = Expect<Equal<typeof numbers, number[]>>;
const typedInput = new Uint8Array([1]);
const typed = A.flat([typedInput]);

type StructuralTyped = Expect<Equal<typeof typed, (typeof typedInput | number)[]>>;
// Even structural typed-array shapes may be implemented by augmented arrays;
// the type is conservative, while actual typed arrays stay values at runtime.
typed.map((value) => (typeof value === 'number' ? value.toFixed() : value.byteLength.toFixed()));
const date = new Date(0);
const dates = A.flat([date]);

type Dates = Expect<Equal<typeof dates, Date[]>>;
const text = A.flat('ab');

type Text = Expect<Equal<typeof text, string[]>>;
const unionItem = A.flat([null as ArrayLike<number> | null]);

type UnionItem = Expect<Equal<typeof unionItem, (ArrayLike<number> | number | null)[]>>;
const atLimit = A.flat([[] as ArrayLike<number>], 0);

type Unvisited = Expect<Equal<typeof atLimit, ArrayLike<number>[]>>;
function optionalPayload(input: ArrayLike<number>, depth?: 0) {
  return A.flat([input], depth);
}

type OptionalPayload = Expect<Equal<ReturnType<typeof optionalPayload>, (ArrayLike<number> | number)[]>>;
const twiceHidden = A.flat([[] as ArrayLike<readonly number[]>], 2);

type TwiceHidden = Expect<Equal<typeof twiceHidden, (ArrayLike<readonly number[]> | number)[]>>;
const symbol = Symbol('value');
const symbols = A.flat([symbol]);

type Symbols = Expect<Equal<typeof symbols, symbol[]>>;
const leafResult = leaf([[] as ArrayLike<number>]);

type LeafResult = Expect<Equal<typeof leafResult, (ArrayLike<number> | number)[]>>;
// @ts-expect-error scalar input is not array-like
A.flat(1);
// @ts-expect-error null input is not supported
A.flat(null);
// @ts-expect-error depths do not coerce strings
A.flat([], '1');
// @ts-expect-error bigints are not depths
A.flat([], 1n);
// @ts-expect-error runtime depth can leave unflattened nested values
const assumeNumbers: number[] = optional;

export { arrayLikePayload, broadPayload, optionalPayload };
