import A = require('go-arrays');
const records: { value?: number; explicit?: number | undefined; parent?: { age: number; name: string } }[] = [];

A.setEach(records, 'value', 2);
A.setEach(records, 'explicit', undefined);
// @ts-expect-error exact optional properties do not allow an explicit undefined write
A.setEach(records, 'value', undefined);
// @ts-expect-error parent creation remains checked with exact optional properties
A.setEach(records, 'parent.age', 2);
A.setEach(records, 'parent', { age: 2, name: 'Mina' });
// @ts-expect-error exact-optional parent cannot be explicitly cleared with undefined
A.setEach(records, 'parent', undefined);
