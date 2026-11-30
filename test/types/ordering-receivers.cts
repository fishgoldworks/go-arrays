import A = require('go-arrays');
const compare: A.KeyComparator<number | null> = function (a, b) {
  const receiver: undefined = this;

  return a - b;
};

const result: number = compare(1, 2);
const saved = { compare };

saved.compare(1, 2);
function stateful(this: { direction: number }, a: number, b: number) {
  return (a - b) * this.direction;
}

// @ts-expect-error an unbound required receiver is not supplied by orderBy
const invalid: A.KeyComparator<number> = stateful;

A.orderBy([2, 1], [{ select: (x) => x, compare: stateful.bind({ direction: 1 }) }]);
// @ts-expect-error rules also reject an unbound required receiver
A.orderBy([2, 1], [{ select: (x) => x, compare: stateful }]);
