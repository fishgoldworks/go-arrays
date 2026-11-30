import A = require('go-arrays');
const rows: { top?: number; nested?: { flag?: boolean; explicit?: boolean | undefined }; tuple?: [number, string] }[] =
  [];

A.setEach(rows, 'top', 1);
// @ts-expect-error implicit optional absence is not explicit undefined assignment
A.setEach(rows, 'top', undefined);
A.setEach(rows, 'nested.flag', true);
A.setEach(rows, 'nested.explicit', undefined);
// @ts-expect-error exact optional leaf cannot be set to undefined
A.setEach(rows, ['nested', 'flag'], undefined);
// @ts-expect-error parent tuple creation must provide all required slots
A.setEach(rows, ['tuple', 0], 1);
A.setEach(rows, 'tuple', [1, 'x']);
// @ts-expect-error exact optional parent cannot be explicitly cleared
A.setEach(rows, 'tuple', undefined);
const numeric = [1, 2];

// @ts-expect-error exact options reject an explicitly undefined collision policy
A.keyBy(numeric, (x) => x, { duplicates: undefined });
// @ts-expect-error exact ordering options reject explicit undefined directions
A.orderBy(numeric, [{ select: (x) => x, order: undefined }]);
