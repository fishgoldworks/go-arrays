'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const A = globalThis[Symbol.for('go-arrays.test.esm')] || require('..');

// Prototype changes exist only during the synchronous library call, never during reporting.
function withFirstSlot(descriptor, action) {
  const previous = Object.getOwnPropertyDescriptor(Array.prototype, '0');

  Object.defineProperty(Array.prototype, '0', { ...descriptor, configurable: true });
  try {
    return action();
  } finally {
    if (previous) Object.defineProperty(Array.prototype, '0', previous);
    else delete Array.prototype[0];
  }
}

test('tests exercise the selected runtime', async () => {
  const root = process.env.ARRAYS_TEST_ROOT || path.resolve(__dirname, '..', 'package');
  const esm = (await import(pathToFileURL(path.join(root, 'index.mjs')).href)).default;

  assert.equal(A.removeAt === esm.removeAt, Boolean(globalThis[Symbol.for('go-arrays.test.esm')]));
});

for (const kind of ['array', 'getter', 'revoked proxy']) {
  test(`removeAt: zero requests ignore inherited ${kind}`, () => {
    const input = [1, 2];
    const failure = new Error('a nonexistent argument was read');
    let reads = 0;
    const revocable = Proxy.revocable([], {});

    revocable.revoke();
    const descriptor =
      kind === 'getter'
        ? {
            get() {
              reads++;
              throw failure;
            }
          }
        : { value: kind === 'array' ? [0] : revocable.proxy, writable: true };
    let result;
    let error;

    try {
      result = withFirstSlot(descriptor, () => A.removeAt(input));
    } catch (caught) {
      error = caught;
    }

    assert.equal(error, undefined);
    assert.equal(reads, 0);
    assert.equal(result, input);
    assert.deepEqual(input, [1, 2]);
  });
}

test('removeAt: zero requests still validate the destination first', () => {
  for (const input of [
    null,
    { length: 0 },
    new Proxy([], {
      get() {
        return Infinity;
      }
    })
  ]) {
    assert.throws(() => A.removeAt(input), TypeError);
  }

  const input = Object.freeze([1]);

  assert.equal(A.removeAt(input), input);
});

test('removeAt: an explicitly empty index list does not read an inherited position', () => {
  const input = [1, 2];
  const requests = [];
  let reads = 0;
  let result;

  result = withFirstSlot(
    {
      get() {
        reads++;

        return [0];
      }
    },
    () => A.removeAt(input, requests)
  );
  assert.equal(result, input);
  assert.equal(reads, 0);
  assert.deepEqual(input, [1, 2]);
});

test('removeAt: a deleted unread request fails before library mutation', () => {
  const input = [0, 1, 2];
  const requests = [0, 1];

  Object.defineProperty(requests, '0', {
    get() {
      requests.length = 1;

      return 0;
    }
  });
  assert.throws(() => A.removeAt(input, requests), TypeError);
  assert.deepEqual(input, [0, 1, 2]);
  assert.equal(requests.length, 1);
});

test('removeAt: request getters resolve negative indexes against the original length', () => {
  const input = [0, 1, 2];
  const requests = [0];

  Object.defineProperty(requests, '0', {
    get() {
      input.push(3);

      return -1;
    }
  });
  assert.equal(A.removeAt(input, requests), input);
  assert.deepEqual(input, [0, 1, 3]);
});

test('removeAt: the destination may also supply the request values', () => {
  const input = [2, 0, 2, 9];

  assert.equal(A.removeAt(input, input), input);
  assert.deepEqual(input, [0, 9]);
});

for (const name of ['removeAll', 'retainAll']) {
  test(`${name}: matching snapshots positions but compaction reads current values`, () => {
    const input = [0, 1, 2];
    let calls = 0;
    const result = A[name](input, (value, index) => {
      calls++;
      if (index === 2) input[1] = 'changed';

      return name === 'removeAll' ? index === 0 : index === 1;
    });

    assert.equal(result, input);
    assert.equal(calls, 3);
    assert.deepEqual(input, name === 'removeAll' ? ['changed', 2] : ['changed']);
  });
  test(`${name}: appended positions are outside matching but follow the retention policy`, () => {
    const input = [0, 1];
    const visited = [];

    A[name](input, (value, index) => {
      visited.push(index);
      if (index === 0) input.push(2);

      return index === 0;
    });
    assert.deepEqual(visited, [0, 1]);
    assert.deepEqual(input, name === 'removeAll' ? [1, 2] : [0]);
  });
  test(`${name}: selected positions deleted during matching remain positional`, () => {
    const input = [0, 1, 2];

    A[name](input, (value, index) => {
      if (index === 2) delete input[1];

      return index === 1;
    });
    assert.deepEqual(input, name === 'removeAll' ? [0, 2] : new Array(1));
  });
}

for (const name of ['remove', 'removeLast']) {
  test(`${name}: deleting the matched property still removes its position`, () => {
    const input = [1, 2, 3];

    assert.equal(
      A[name](input, (value, index) => {
        if (value !== 2) {
          return false;
        }

        delete input[index];

        return true;
      }),
      input
    );
    assert.deepEqual(input, [1, 3]);
  });
}

const removeFirst = {
  remove: (input) => A.remove(input, 0),
  removeLast: (input) => A.removeLast(input, 0),
  removeAll: (input) => A.removeAll(input, 0),
  removeAt: (input) => A.removeAt(input, [0]),
  removeRange: (input) => A.removeRange(input, 0, 1),
  retainAll: (input) => A.retainAll(input, (value) => value > 0),
  retainRange: (input) => A.retainRange(input, 1)
};

for (const [name, invoke] of Object.entries(removeFirst)) {
  test(`${name}: ordinary destination setters are retained`, () => {
    const input = [0, 1, 2];
    let first = 0;
    let writes = 0;

    Object.defineProperty(input, '0', {
      get() {
        return first;
      },
      set(value) {
        writes++;
        first = value;
      }
    });
    assert.equal(invoke(input), input);
    assert.equal(writes, 1);
    assert.deepEqual(Array.from(input), [1, 2]);
  });
}

test('compaction: failed writes preserve already-completed writes without rollback', () => {
  for (const invoke of Object.values(removeFirst)) {
    const input = [0, 1, 2];

    Object.defineProperty(input, '1', { writable: false });
    assert.throws(() => invoke(input), TypeError);
    assert.deepEqual(input, [1, 1, 2]);
    assert.equal(Object.getOwnPropertyDescriptor(input, '1').writable, false);
  }
});

test('retainAll: the prefix is discarded even if every visited value matches', () => {
  const input = [0, 1, 2, 3];
  const visited = [];

  assert.equal(
    A.retainAll(
      input,
      (value, index) => {
        visited.push(index);

        return true;
      },
      2
    ),
    input
  );
  assert.deepEqual(visited, [2, 3]);
  assert.deepEqual(input, [2, 3]);
});

// Q06 is a retained native-delegation limitation, not a single-snapshot guarantee.
test('Q06: range removal retains documented native length-read behavior', () => {
  class Values extends Array {}
  for (const [backing, expected] of [
    [[1, 2, 3], []],
    [new Values(1, 2, 3), [1, 2]]
  ]) {
    let reads = 0;
    const input = new Proxy(backing, {
      get(target, key, receiver) {
        if (key === 'length') {
          return ++reads === 1 ? 3 : 0;
        }

        return Reflect.get(target, key, receiver);
      }
    });

    assert.equal(A.removeRange(input, 1, 2), input);
    assert.equal(reads, 2);
    assert.deepEqual(Array.from(backing), expected);
  }
});

test('Q06: range retention preserves native rereads rather than promising a single snapshot', () => {
  let reads = 0;
  const backing = [1, 2, 3];
  const input = new Proxy(backing, {
    get(target, key, receiver) {
      if (key === 'length') {
        return ++reads === 1 ? 3 : 0;
      }

      return Reflect.get(target, key, receiver);
    }
  });

  assert.equal(A.retainRange(input, 1, 2), input);
  assert.equal(reads, 3);
  assert.deepEqual(backing, [1]);
});
