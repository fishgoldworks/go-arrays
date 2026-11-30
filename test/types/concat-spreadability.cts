import A = require('go-arrays');
type Equal<X, Y> = (<T>() => T extends X ? 1 : 2) extends <T>() => T extends Y ? 1 : 2 ? true : false;
type Assert<T extends true> = T;

const nonSpread = Object.assign([2], { [Symbol.isConcatSpreadable]: false as const });
const nested = A.concat([1], nonSpread);

type _Nested = Assert<Equal<typeof nested, (number | typeof nonSpread)[]>>;

const spreadable = { 0: 'x', length: 1, [Symbol.isConcatSpreadable]: true as const };
const mixed = A.concat([1], spreadable);

type _Mixed = Assert<Equal<typeof mixed, (number | string)[]>>;

const ordinary = A.concat([1], [2, 3]);

type _Ordinary = Assert<Equal<typeof ordinary, number[]>>;
