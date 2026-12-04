'use strict';

// Shared behavior contract runs inside each loader/browser realm.
function checkBrowserContract(api, document) {
  function check(actual, expected) {
    if (JSON.stringify(actual) !== JSON.stringify(expected))
      throw Error('Unexpected result: ' + JSON.stringify({ actual, expected }));
  }

  check(api.unique([1, 2, 1, NaN, NaN]).length, 3);
  check(api.chunk([1, 2, 3], 2), [[1, 2], [3]]);
  const iterableKeys = Object.assign(function () {}, {
    *[Symbol.iterator]() {
      yield 1;
    }
  });

  check(
    api.includeBy([1, 2], iterableKeys, (value) => value),
    [1]
  );
  check(
    api.excludeBy([1, 2], iterableKeys, (value) => value),
    [2]
  );

  const expression = /item/g;
  const equivalent = /item/g;

  expression.lastIndex = NaN;
  equivalent.lastIndex = NaN;
  check(api.unique([expression, expression, equivalent]).length, 1);
  const sparsePath = Object.setPrototypeOf(new Array(1), null);
  const pathRows = [{ x: 1 }];
  const oldSlot = Object.getOwnPropertyDescriptor(Array.prototype, '0');
  let readRejected = false;
  let writeRejected = false;

  Object.defineProperty(Array.prototype, '0', { value: 'x', writable: true, configurable: true });
  try {
    try {
      api.getEach(pathRows, sparsePath);
    } catch (error) {
      readRejected = error instanceof TypeError;
    }

    try {
      api.setEach(pathRows, sparsePath, 2);
    } catch (error) {
      writeRejected = error instanceof TypeError;
    }
  } finally {
    if (oldSlot) Object.defineProperty(Array.prototype, '0', oldSlot);
    else delete Array.prototype[0];
  }

  check(readRejected, true);
  check(writeRejected && pathRows[0].x === 1, true);

  const input = [1, 2, 3];

  check(
    api.map(input, (x) => x * 2),
    [2, 4, 6]
  );
  check(input, [1, 2, 3]);
  const rows = [{ id: 2 }, { id: 1 }];

  check(
    api.orderBy(rows, [{ select: (x) => x.id }]).map((x) => x.id),
    [1, 2]
  );
  check(api.contains([1, 2], 2), true);

  const data = () => {
    throw Error('literal function must not execute');
  };

  const wrapped = api.literal(data);

  if (api.find([data], wrapped) !== data || !Object.isFrozen(wrapped)) throw Error('literal identity');
  let reads = 0;
  const record = {
    get value() {
      reads++;

      return 3;
    }
  };

  check(
    api.map([record], (item) => item.value),
    [3]
  );
  check(reads, 1);
  if (typeof document !== 'undefined') {
    let error;

    try {
      api.toArray(document.all);
    } catch (caught) {
      error = caught;
    }

    if (!error || error.name !== 'TypeError') throw Error('HTMLDDA collection accepted');
    if (api.find([document.all], api.literal(document.all)) !== document.all) throw Error('HTMLDDA literal lost');
  }

  return true;
}

checkBrowserContract.example = [[1, 2], [3]];
module.exports = checkBrowserContract;
