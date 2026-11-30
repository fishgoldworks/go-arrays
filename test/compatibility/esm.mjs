import assert from 'assert';
import A, * as named from 'go-arrays';
import check from './behavior.js';
import CJS from 'go-arrays/index.js';
async function main() {
  assert.strictEqual(Object.keys(named).length, 61);
  for (const name of Object.keys(A)) {
    assert.strictEqual(named[name], A[name]);
    for (const suffix of [name, name + '.js', 'src/' + name, 'src/' + name + '.js']) {
      const leaf = await import('go-arrays/' + suffix);

      assert.strictEqual(leaf.default, A[name]);
      assert.strictEqual(leaf[name], A[name]);
    }
  }

  check(A);
  const value = [1];

  assert.strictEqual(CJS.find([value], A.literal(value)), value);
  assert.strictEqual(A.find([value], CJS.literal(value)), value);
  console.log(process.version + ': native default/named ESM and legacy subpaths consumer contracts passed');
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
