import { setEach } from 'go-arrays';
const records: { value?: number }[] = [];

// @ts-expect-error ESM exact-optional semantics match CJS
setEach(records, 'value', undefined);
