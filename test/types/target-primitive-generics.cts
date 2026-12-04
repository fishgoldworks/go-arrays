import A = require('go-arrays');

function primitiveTarget<T extends string | number | boolean | bigint | symbol | null | undefined>(
  input: T[],
  target: T
) {
  A.find(input, target);
  A.findLast(input, target);
  A.findIndex(input, target);
  A.findLastIndex(input, target);
  A.count(input, target);
  A.search(input, target);
  A.searchLast(input, target);
  A.remove(input, target);
  A.removeLast(input, target);
  A.findAll(input, [target]);
  A.findAllIndexes(input, [target]);
  A.searchAll(input, [target]);
  A.removeAll(input, [target]);
  A.retainAll(input, [target]);
  A.replace(input, target, A.literal(target));
  A.replaceLast(input, target, A.literal(target));
  A.replaceAll(input, [target], A.literal(target));
}

function numberTarget<T extends number>(input: T[], target: T) {
  A.find(input, target);
  A.count(input, target);
  A.remove(input, target);
  A.findAll(input, [target]);
  A.removeAll(input, [target]);
}

function stringTarget<T extends string>(input: T[], target: T) {
  A.find(input, target);
  A.count(input, target);
  A.remove(input, target);
  A.findAll(input, [target]);
  A.removeAll(input, [target]);
}
