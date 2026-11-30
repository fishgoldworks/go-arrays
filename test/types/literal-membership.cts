import A = require('go-arrays');
import literal = require('go-arrays/literal');
import contains = require('go-arrays/contains.js');
import indexOf = require('go-arrays/src/indexOf');
import lastIndexOf = require('go-arrays/src/lastIndexOf.js');

type Equal<X, Y> = (<T>() => T extends X ? 1 : 2) extends <T>() => T extends Y ? 1 : 2 ? true : false;
type Expect<T extends true> = T;

const numberWrapper = literal(7);
const textWrapper = literal('ready');
const booleanWrapper = literal(false);
const bigintWrapper = literal(7n);
const symbol = Symbol('data');
const symbolWrapper = literal(symbol);
const nullWrapper = literal(null);
const undefinedWrapper = literal(undefined);

type NumberLiteral = Expect<Equal<typeof numberWrapper, A.Literal<7>>>;
type StringLiteral = Expect<Equal<typeof textWrapper, A.Literal<'ready'>>>;
type BooleanLiteral = Expect<Equal<typeof booleanWrapper, A.Literal<false>>>;
type BigintLiteral = Expect<Equal<typeof bigintWrapper, A.Literal<7n>>>;
type SymbolLiteral = Expect<Equal<typeof symbolWrapper, A.Literal<typeof symbol>>>;
type NullLiteral = Expect<Equal<typeof nullWrapper, A.Literal<null>>>;
type UndefinedLiteral = Expect<Equal<typeof undefinedWrapper, A.Literal<undefined>>>;

const record = literal({ count: 1 });

record.value.count++;
type MutableRecord = Expect<Equal<typeof record.value, { count: number }>>;
const tuple = literal([1, 'ready'] as const);

type ReadonlyPayload = Expect<Equal<typeof tuple.value, readonly [1, 'ready']>>;
const nested = A.literal(numberWrapper);

type OneLayer = Expect<Equal<typeof nested.value, typeof numberWrapper>>;
function wrap<T>(value: T) {
  return literal(value);
}

type Factory = Expect<Equal<typeof wrap, <T>(value: T) => A.Literal<T>>>;

function handler(value: number): string {
  const actual: number = value;

  return actual.toFixed();
}

const callable = literal(handler);
const result = callable.value(7);

type CallResult = Expect<Equal<typeof result, string>>;
type CallbackPreserved = Expect<Equal<typeof callable.value, typeof handler>>;
// @ts-expect-error wrapped callable data retains its input parameter type
callable.value('wrong');
// @ts-expect-error payload mutability does not make the wrapper slot writable
record.value = { count: 2 };
// @ts-expect-error tuple payload remains readonly
tuple.value.push(1);
// @ts-expect-error the interoperability marker is readonly
numberWrapper.__go_arrays_literal_v1__ = true;
// @ts-expect-error required wrapper argument may be undefined, but cannot be omitted
literal();

const values: readonly (number | undefined)[] = [1, undefined];
const has = contains(values, undefined);
const first = indexOf(values, 1, -1);
const last = lastIndexOf(new Uint8Array([1]), 1);

type ContainsResult = Expect<Equal<typeof has, boolean>>;
type FirstIndex = Expect<Equal<typeof first, number>>;
type LastIndex = Expect<Equal<typeof last, number>>;
contains([handler], handler);
indexOf([callable], callable);
lastIndexOf([tuple], tuple);
// @ts-expect-error direct membership does not accept a predicate instead of a number
contains([1, 2], (value: number) => value > 0);
// @ts-expect-error direct index parameter is numeric
indexOf(values, 1, '1');
// @ts-expect-error direct reverse index parameter is numeric
lastIndexOf(values, 1, null);
