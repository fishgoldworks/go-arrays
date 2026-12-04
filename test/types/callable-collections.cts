import A = require('go-arrays');
import directToArray = require('go-arrays/toArray');

const callable = Object.assign((value: number) => value, [7, 8]);
const constructable = Object.assign(class Example {}, [7, 8]);

// eslint-disable-next-line @typescript-eslint/no-unsafe-function-type -- Exercise the built-in Function interface.
declare const broadCallable: Function & ArrayLike<number>;
declare const union: (ArrayLike<number> & { tag: 'plain' }) | typeof callable;
const plain = { 0: 7, length: 1, call: 'metadata', apply: 'metadata', bind: 'metadata' } as const;
const converted: number[] = A.toArray(plain);
const mapped: number[] = A.map(plain, (value, _index, source) => source.call.length + value);
const laterArgument: (number | typeof callable)[] = A.concat([1], callable);

void [converted, mapped, laterArgument];

// @ts-expect-error Known callables cannot supply the source collection.
A.toArray(callable);
// @ts-expect-error A construct-only function still has runtime's function kind.
A.copy(constructable);
// @ts-expect-error Broad Function must be rejected even without a TS call signature.
A.pick(broadCallable, [0]);
// @ts-expect-error An invalid union branch must not widen to an accepted collection.
A.indexOf(union, 7);
// @ts-expect-error The initial concat argument is a source collection.
A.concat(callable);
// @ts-expect-error Native-style searching requires a non-callable collection.
A.contains(callable, 7);
// @ts-expect-error A subsequence is also a source collection.
A.indexOfSub([7], callable);
// @ts-expect-error A predicate overload cannot accept a callable source either.
A.find(callable, (value: number): value is 7 => value === 7);
// @ts-expect-error Literal search must reject callable sources too.
A.search(callable, 7);
// @ts-expect-error Collections are never callable, even when the callback is valid.
A.map(callable, (value: number) => value + 1);
// @ts-expect-error Mixed multiset inputs cannot contain a callable.
A.union([1], callable);
// @ts-expect-error Selectors do not make a callable an eligible source.
A.groupBy(callable, (value: number) => value);
// @ts-expect-error Flat positional traversal requires a non-callable collection.
A.flat(callable, 1);
// @ts-expect-error A leaf import has the same guard as the root.
directToArray(callable);
