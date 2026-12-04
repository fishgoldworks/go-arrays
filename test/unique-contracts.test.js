'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const vm = require('node:vm');
const { pathToFileURL } = require('node:url');
const { spawnSync } = require('node:child_process');
const A = globalThis[Symbol.for('go-arrays.test.esm')] || require('..');

const esmMode = process.execArgv.some((arg) => arg.includes('esm-setup.mjs'));
const root = process.env.ARRAYS_TEST_ROOT || path.resolve(__dirname, esmMode ? '../package' : '..');

function withSlot(index, descriptor, operation) {
  const old = Object.getOwnPropertyDescriptor(Array.prototype, index);

  try {
    Object.defineProperty(Array.prototype, index, { configurable: true, ...descriptor });

    return operation();
  } finally {
    if (old) Object.defineProperty(Array.prototype, index, old);
    else delete Array.prototype[index];
  }
}

function descriptor(kind, seen) {
  if (kind === 'setter') {
    return {
      set() {
        seen.writes++;
      }
    };
  }

  if (kind === 'readonly') {
    return { value: 'inherited', writable: false };
  }

  return {
    get() {
      seen.reads++;

      return 'inherited';
    }
  };
}

function own(array, index, value) {
  assert.deepEqual(Object.getOwnPropertyDescriptor(array, index), {
    value,
    writable: true,
    enumerable: true,
    configurable: true
  });
}

test('unique contracts use the selected runtime format', async () => {
  const file = path.join(root, esmMode ? 'esm/unique.mjs' : 'src/unique.js');
  const actual = esmMode ? (await import(pathToFileURL(file).href)).default : require(file);

  assert.equal(A.unique, actual);
});

for (const mode of ['primitive', 'structural', 'custom']) {
  for (const kind of ['setter', 'readonly', 'getter-only']) {
    test(`unique: ${mode} representatives bypass inherited ${kind}`, () => {
      const first = mode === 'primitive' ? 'x' : { id: 1 };
      const second = mode === 'primitive' ? 'y' : { id: 2 };
      const input = [first, second];
      const seen = { reads: 0, writes: 0 };
      let result;

      assert.doesNotThrow(() => {
        result = withSlot('0', descriptor(kind, seen), () =>
          A.unique(input, mode === 'custom' ? () => false : undefined)
        );
      });
      assert.equal(result.length, 2);
      own(result, '0', first);
      own(result, '1', second);
      assert.deepEqual(seen, { reads: 0, writes: 0 });
      assert.notEqual(result, input);
      assert.deepEqual(input, [first, second]);
    });
  }
}

for (const kind of ['setter', 'readonly', 'getter-only']) {
  test(`unique: structural candidate and pair stacks bypass inherited ${kind}`, () => {
    const first = { next: { value: 1 } };
    const duplicate = { next: { value: 1 } };
    const distinct = { next: { value: 2 } };
    const seen = { reads: 0, writes: 0 };
    let result;

    assert.doesNotThrow(() => {
      result = withSlot('1', descriptor(kind, seen), () => A.unique([first, duplicate, distinct, distinct]));
    });
    assert.equal(result.length, 2);
    own(result, '0', first);
    own(result, '1', distinct);
    assert.deepEqual(seen, { reads: 0, writes: 0 });
  });
}

test('unique: output checks inherited slots after the source getter', () => {
  const previous = Object.getOwnPropertyDescriptor(Array.prototype, '0');
  const value = { id: 1 };
  let writes = 0;
  let reads = 0;
  let result;
  const source = {
    length: 1,
    get 0() {
      reads++;
      Object.defineProperty(Array.prototype, '0', {
        configurable: true,
        set() {
          writes++;
        }
      });

      return value;
    }
  };

  try {
    result = A.unique(source);
  } finally {
    if (previous) Object.defineProperty(Array.prototype, '0', previous);
    else delete Array.prototype[0];
  }

  own(result, '0', value);
  assert.equal(reads, 1);
  assert.equal(writes, 0);
});

test('unique: custom comparator cannot intercept later result creation', () => {
  const first = { id: 1 };
  const second = { id: 2 };
  let writes = 0;
  let calls = 0;
  let result;
  const previous = Object.getOwnPropertyDescriptor(Array.prototype, '1');

  try {
    result = A.unique([first, second], () => {
      calls++;
      Object.defineProperty(Array.prototype, '1', {
        configurable: true,
        set() {
          writes++;
        }
      });

      return false;
    });
  } finally {
    if (previous) Object.defineProperty(Array.prototype, '1', previous);
    else delete Array.prototype[1];
  }

  own(result, '0', first);
  own(result, '1', second);
  assert.equal(calls, 1);
  assert.equal(writes, 0);
});

test('equality: sibling getters finish before protected pair writes', () => {
  const old = Object.getOwnPropertyDescriptor(Array.prototype, '1');
  let reads = '';
  let writes = 0;
  let result;
  const left = {
    get x() {
      reads += 'L';

      return 1;
    }
  };
  const right = {
    get x() {
      reads += 'R';
      Object.defineProperty(Array.prototype, '1', {
        configurable: true,
        set() {
          writes++;
        }
      });

      return 1;
    }
  };

  try {
    result = A.unique([left, right]);
  } finally {
    if (old) Object.defineProperty(Array.prototype, '1', old);
    else delete Array.prototype[1];
  }

  assert.equal(result.length, 1);
  assert.equal(result[0], left);
  assert.equal(reads, 'LR');
  assert.equal(writes, 0);
});

for (const prototype of [Object.prototype, null]) {
  const label = prototype === null ? 'null' : 'Object';

  test(`equality: array and ${label}-prototype record remain distinct in either order`, () => {
    const record = Object.assign(Object.create(prototype), { 0: 1 });
    const array = Object.setPrototypeOf([1], prototype);

    for (const input of [
      [record, array],
      [array, record]
    ]) {
      const result = A.unique(input);

      assert.equal(result.length, 2);
      assert.equal(result[0], input[0]);
      assert.equal(result[1], input[1]);
    }
  });
  test(`equality: altered-${label}-prototype arrays still match other arrays`, () => {
    const first = Object.setPrototypeOf([1], prototype);
    const second = Object.setPrototypeOf([1], prototype);
    const longer = Object.setPrototypeOf([1, ,], prototype);
    const result = A.unique([first, second, longer]);

    assert.equal(result.length, 2);
    assert.equal(result[0], first);
    assert.equal(result[1], longer);
  });
}

test('equality: nested array-record mismatches cannot disappear inside matching graphs', () => {
  const record = { 0: 1 };
  const array = Object.setPrototypeOf([1], Object.prototype);
  const left = { child: record };
  const right = { child: array };

  assert.equal(A.unique([left, right]).length, 2);
  assert.equal(A.unique([right, left]).length, 2);
});

test('equality: cold helper initialization preserves intrinsic RegExp flag comparisons', () => {
  // Evaluate the real selected helper and its validator in their own realm. This isolates
  // inherited fixture slots from Node's loader, runner and assertion arrays.
  const program = `
    const fs = require('node:fs');
    const vm = require('node:vm');
    const path = require('node:path');
    (async () => {
      const [root, format] = process.argv.slice(1);
      const context = vm.createContext({});
      const internal = path.join(root, format === 'esm' ? 'esm/internal' : 'src/internal');
      let equal;
      if (format === 'esm') {
        const validator = new vm.SourceTextModule(fs.readFileSync(path.join(internal, 'validate.mjs'), 'utf8'), { context });
        await validator.link(() => { throw Error('unexpected validator dependency'); });
        await validator.evaluate();
        equal = new vm.SourceTextModule(fs.readFileSync(path.join(internal, 'equal.mjs'), 'utf8'), { context });
        await equal.link(() => validator);
      } else {
        const validator = { exports: {} };
        vm.runInContext('(function(module){' + fs.readFileSync(path.join(internal, 'validate.js'), 'utf8') + '\\n})', context)(validator);
        const body = vm.runInContext('(function(require,module){' + fs.readFileSync(path.join(internal, 'equal.js'), 'utf8') + '\\n})', context);
        equal = { body, validator: validator.exports };
      }
      vm.runInContext('globalThis.writes = 0; Object.defineProperty(Array.prototype, "0", {configurable:true,set(){writes++;}})', context);
      let compare;
      try {
        if (format === 'esm') { await equal.evaluate(); compare = equal.namespace.default; }
        else { const module = { exports: {} }; equal.body(() => equal.validator, module); compare = module.exports; }
      } finally { vm.runInContext('delete Array.prototype[0]', context); }
      context.compare = compare;
      const result = vm.runInContext('[compare(/x/g, /x/g), compare(/x/g, /x/i), writes]', context);
      console.log(JSON.stringify(Array.from(result)));
    })().catch(error => { console.error(error); process.exitCode = 1; });
  `;
  const result = spawnSync(
    process.execPath,
    ['--experimental-vm-modules', '-e', program, root, esmMode ? 'esm' : 'cjs'],
    {
      encoding: 'utf8',
      timeout: 10000
    }
  );

  assert.equal(result.error, undefined);
  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(JSON.parse(result.stdout), [true, false, 0]);
});

test('unique: custom comparison receives exactly two values and an undefined receiver', () => {
  const first = { id: 1 };
  const second = { id: 2 };
  const calls = [];
  const output = A.unique([first, second, first], function (left, right) {
    calls.push({ receiver: this, left, right, count: arguments.length });

    return left.id === right.id;
  });

  assert.deepEqual(output, [first, second]);
  assert.deepEqual(calls, [
    { receiver: undefined, left: first, right: second, count: 2 },
    { receiver: undefined, left: first, right: first, count: 2 }
  ]);
});
for (const kind of ['shadowed call', 'null prototype', 'callable Proxy', 'bound']) {
  test(`unique: ${kind} comparators use the callable itself`, () => {
    let compare = function (a, b) {
      return a === b;
    };

    if (kind === 'shadowed call')
      Object.defineProperty(compare, 'call', {
        get() {
          return assert.fail('call property read');
        }
      });
    if (kind === 'null prototype') Object.setPrototypeOf(compare, null);
    if (kind === 'callable Proxy')
      compare = new Proxy(compare, {
        get() {
          assert.fail('callback property read');
        }
      });
    if (kind === 'bound')
      compare = function (a, b) {
        assert.equal(this.enabled, true);

        return a === b;
      }.bind({ enabled: true });
    assert.deepEqual(A.unique([1, 1, 2], compare), [1, 2]);
  });
}

test('unique: comparator errors propagate unchanged without mutating input', () => {
  for (const failure of [undefined, null, false, 0, 'error', new Error('comparator')]) {
    const source = [1, 2];
    let caught = false;

    try {
      A.unique(source, () => {
        throw failure;
      });
    } catch (error) {
      caught = true;
      assert.equal(error, failure);
    }

    assert.equal(caught, true);
    assert.deepEqual(source, [1, 2]);
  }
});
test('unique: truthy thenables are not awaited or inspected', () => {
  const result = A.unique([1, 2], () => ({
    get then() {
      return assert.fail('then read');
    }
  }));

  assert.deepEqual(result, [1]);
});
test('unique: source length is fixed while future values remain live', () => {
  const input = [1, 2, 3];
  let reads = 0;
  const source = new Proxy(input, {
    get(target, key, receiver) {
      if (key === 'length') {
        reads++;

        return target.length;
      }

      return Reflect.get(target, key, receiver);
    }
  });
  const pairs = [];
  const result = A.unique(source, (a, b) => {
    pairs.push([a, b]);
    if (b === 2) {
      delete input[2];
      input.push(4);
    }

    return a === b;
  });

  assert.deepEqual(result, [1, 2, undefined]);
  assert.deepEqual(pairs, [
    [1, 2],
    [1, undefined],
    [2, undefined]
  ]);
  assert.equal(reads, 1);
});
test('unique: source virtual positions are read directly without has or iterator lookup', () => {
  const trace = [];
  const source = new Proxy(
    { length: 3 },
    {
      get(_target, key) {
        trace.push(String(key));
        if (key === 'length') {
          return 3;
        }

        if (key === '0' || key === '1') {
          return undefined;
        }

        if (key === '2') {
          return 'last';
        }

        assert.fail('unexpected property');
      },
      has() {
        assert.fail('presence read');
      }
    }
  );

  assert.deepEqual(A.unique(source), [undefined, 'last']);
  assert.deepEqual(trace, ['length', '0', '1', '2']);
});
test('equality: dates use intrinsic time while enumerable decorations still participate', () => {
  const first = new Date(123);
  const second = new Date(123);

  Object.defineProperty(first, 'getTime', {
    get() {
      return assert.fail('shadowed time accessor');
    }
  });
  assert.equal(A.unique([first, second]).length, 1);
  Object.defineProperty(first, 'note', { enumerable: true, value: 'x' });
  assert.equal(A.unique([first, second]).length, 2);
});
test('equality: RegExp flags are intrinsic even when individual flags are shadowed', () => {
  const left = /x/g;
  const right = /x/g;

  for (const key of ['global', 'ignoreCase', 'multiline', 'dotAll', 'unicode', 'sticky', 'hasIndices', 'unicodeSets']) {
    Object.defineProperty(left, key, {
      get() {
        return assert.fail(`shadowed ${key}`);
      }
    });
  }

  assert.equal(A.unique([left, right]).length, 1);
  assert.equal(A.unique([left, /x/i]).length, 2);
});
test('equality: foreign records dates and regexps remain opaque but foreign arrays are structural', () => {
  for (const expression of ['({x:1})', 'new Date(1)', '/x/g']) {
    const values = vm.runInNewContext(`[${expression}, ${expression}]`);

    assert.equal(A.unique([values[0], values[1], values[0]]).length, 2);
  }

  const arrays = vm.runInNewContext('[[1], [1]]');

  assert.equal(A.unique(arrays).length, 1);
  assert.equal(A.unique([arrays[0], [1]]).length, 2);
});
test('equality: Date and RegExp subclasses retain identity-only comparison', () => {
  class D extends Date {}
  class R extends RegExp {}
  for (const make of [() => new D(1), () => new R('x', 'g')]) {
    const first = make();
    const second = make();

    assert.deepEqual(A.unique([first, second, first]), [first, second]);
  }
});
test('unique: empty input validates comparator without invoking it', () => {
  let calls = 0;

  assert.deepEqual(
    A.unique([], () => {
      calls++;

      return true;
    }),
    []
  );
  assert.equal(calls, 0);
  assert.throws(() => A.unique([], null), TypeError);
});

test('equality: bounded two-node graphs agree with a recursive bijection reference', () => {
  function makeGraph(label0, label1, edge0, edge1) {
    const nodes = [{ label: label0 }, { label: label1 }];

    if (edge0 < 2) nodes[0].next = nodes[edge0];
    if (edge1 < 2) nodes[1].next = nodes[edge1];

    return nodes[0];
  }

  function reference(left, right, forward = new Map(), reverse = new Map()) {
    if (typeof left !== 'object' || left === null || typeof right !== 'object' || right === null) {
      return Object.is(left, right);
    }

    if (forward.has(left) || reverse.has(right)) {
      return forward.get(left) === right && reverse.get(right) === left;
    }

    forward.set(left, right);
    reverse.set(right, left);
    const leftKeys = Object.keys(left);
    const rightKeys = Object.keys(right);

    return (
      leftKeys.length === rightKeys.length &&
      leftKeys.every((key) => Object.hasOwn(right, key) && reference(left[key], right[key], forward, reverse))
    );
  }

  const graphs = [];

  for (let first = 0; first < 2; first++) {
    for (let second = 0; second < 2; second++) {
      for (let edge0 = 0; edge0 < 3; edge0++) {
        for (let edge1 = 0; edge1 < 3; edge1++) graphs.push(makeGraph(first, second, edge0, edge1));
      }
    }
  }

  let pairs = 0;

  for (const left of graphs) {
    for (const right of graphs) {
      const expected = reference(left, right);
      const result = A.unique([left, right]);

      assert.equal(result.length, expected ? 1 : 2);
      assert.equal(result[0], left);
      if (!expected) assert.equal(result[1], right);
      pairs++;
    }
  }

  assert.equal(pairs, 1296);
});

test('equality: the real Array prototype cannot equal an ordinary empty record', () => {
  const record = {};

  assert.equal(Array.isArray(Array.prototype), true);
  const result = A.unique([record, Array.prototype]);

  assert.equal(result.length, 2);
  assert.equal(result[0], record);
  assert.equal(result[1], Array.prototype);
  assert.equal(A.unique([Array.prototype, record]).length, 2);
});

test('equality: RegExp NaN lastIndex deduplicates repeated and equivalent expressions', () => {
  const first = /item/g;
  const equivalent = /item/g;
  const finite = /item/g;

  first.lastIndex = NaN;
  equivalent.lastIndex = NaN;
  finite.lastIndex = 1;
  const result = A.unique([first, first, equivalent, finite]);

  assert.deepEqual(result, [first, finite]);
  assert.equal(result[0], first);
  assert.equal(result[1], finite);
  assert.ok(Number.isNaN(first.lastIndex));
});

test('equality: RegExp lastIndex values retain strict identity without coercion', () => {
  const shared = {
    valueOf() {
      return assert.fail('lastIndex coerced');
    }
  };
  const symbol = Symbol('index');
  const differentSymbol = Symbol('index');

  for (const [leftValue, rightValue, matches] of [
    [-0, 0, true],
    [Infinity, Infinity, true],
    [1, '1', false],
    [shared, shared, true],
    [shared, {}, false],
    [{}, {}, false],
    [symbol, symbol, true],
    [symbol, differentSymbol, false],
    [undefined, undefined, true]
  ]) {
    const left = /item/g;
    const right = /item/g;

    left.lastIndex = leftValue;
    right.lastIndex = rightValue;
    const result = A.unique([left, right]);

    assert.equal(result.length, matches ? 1 : 2);
    assert.equal(result[0], left);
    if (!matches) assert.equal(result[1], right);
  }
});
