'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const A = globalThis[Symbol.for('go-arrays.test.esm')] || require('..');

for (const kind of ['setter', 'readonly', 'getter']) {
  for (const operation of ['read', 'parse-dot', 'parse-bracket']) {
    test('path ' + operation + ' creates own slots over inherited ' + kind, () => {
      const rows = [{ value: 7 }],
        explicit = ['value'];
      const previous = Object.getOwnPropertyDescriptor(Array.prototype, '0');
      let intercepted = 0,
        result,
        error;
      const descriptor =
        kind === 'setter'
          ? {
              set() {
                intercepted++;
              }
            }
          : kind === 'getter'
            ? {
                get() {
                  intercepted++;

                  return '__proto__';
                }
              }
            : { value: '__proto__', writable: false };

      Object.defineProperty(Array.prototype, '0', { ...descriptor, configurable: true });
      try {
        result =
          operation === 'read'
            ? A.getEach(rows, explicit)
            : A.setEach(rows, operation === 'parse-dot' ? 'child.value' : '[0].value', 9);
      } catch (caught) {
        error = caught;
      } finally {
        if (previous) Object.defineProperty(Array.prototype, '0', previous);
        else delete Array.prototype[0];
      }

      assert.equal(error, undefined);
      assert.equal(intercepted, 0);
      if (operation === 'read') {
        assert.deepEqual(result, [7]);
        assert.deepEqual(Object.getOwnPropertyDescriptor(result, '0'), {
          value: 7,
          writable: true,
          enumerable: true,
          configurable: true
        });
      } else {
        assert.equal(result, rows);
        assert.equal(rows[0][operation === 'parse-dot' ? 'child' : '0'].value, 9);
      }
    });
  }
}

test('paths preserve null-prototype records and canonical boundary keys', () => {
  const row = Object.create(null);

  A.setEach([row], ['items', '4294967294'], 3);
  assert.ok(Array.isArray(row.items));
  assert.equal(row.items.length, 4294967295);
  assert.deepEqual(A.getEach([row], ['items', '4294967294']), [3]);
  A.setEach([row], ['record', '4294967295'], 4);
  assert.equal(Array.isArray(row.record), false);
  assert.deepEqual(A.getEach([row], ['record', '4294967295']), [4]);
});
