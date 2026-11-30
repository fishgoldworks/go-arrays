import A = require('go-arrays');
const objects: object[] = [{ id: 1 }];
const numberPredicate = (value: number) => value.toFixed();
const receiverPredicate = function (this: { required: string }, value: object) {
  return this.required.toUpperCase();
};

// @ts-expect-error bare callable target must accept the actual source element type
A.find(objects, numberPredicate);
// @ts-expect-error bare callable target must accept the actual source receiver
A.findLast(objects, receiverPredicate);
// @ts-expect-error callback mismatch must not escape through broad object data
A.findIndex(objects, numberPredicate);
// @ts-expect-error callback mismatch must not escape through broad object data
A.findLastIndex(objects, numberPredicate);
// @ts-expect-error callback mismatch must not escape through broad object data
A.findAll(objects, numberPredicate);
// @ts-expect-error callbacks within alternative lists must be checked
A.findAllIndexes(objects, [numberPredicate]);
// @ts-expect-error callback mismatch must not escape through broad object data
A.count(objects, numberPredicate);
// @ts-expect-error callback mismatch must not escape through broad object data
A.search(objects, numberPredicate);
// @ts-expect-error callback mismatch must not escape through broad object data
A.searchLast(objects, numberPredicate);
// @ts-expect-error callbacks within alternative lists must be checked
A.searchAll(objects, [numberPredicate]);
// @ts-expect-error callback mismatch must not escape through broad object data
A.remove(objects, numberPredicate);
// @ts-expect-error callback mismatch must not escape through broad object data
A.removeLast(objects, numberPredicate);
// @ts-expect-error callbacks within alternative lists must be checked
A.removeAll(objects, [numberPredicate]);
// @ts-expect-error callbacks within alternative lists must be checked
A.retainAll(objects, [numberPredicate]);
// @ts-expect-error target callback checking is independent of replacement checking
A.replace(objects, numberPredicate, {});
// @ts-expect-error target callback checking is independent of replacement checking
A.replaceLast(objects, numberPredicate, {});
// @ts-expect-error target callbacks within alternative lists must be checked
A.replaceAll(objects, [numberPredicate], {});
A.find(objects, A.literal(numberPredicate));
A.findAll(objects, [A.literal(numberPredicate)]);
A.replace(objects, A.literal(numberPredicate), {});
A.find(objects, (value: object) => value === objects[0]);
A.find(objects, function (this: ArrayLike<object>, value: object) {
  return this.length > 0;
});
// @ts-expect-error concrete callable in a mixed alternatives list remains a predicate
A.removeAll(objects, [{}, numberPredicate]);
// @ts-expect-error known object data beside a callable must not erase its invocation contract
A.retainAll(objects, [objects[0]!, numberPredicate]);
// @ts-expect-error query receivers must be checked in mixed lists
A.findAll(objects, [{}, receiverPredicate]);
// @ts-expect-error inline receivers must not escape through object-data targets
A.find(objects, function (this: { missing: string }, value: object) {
  return this.missing.toUpperCase();
});
// @ts-expect-error inline typed callbacks must be checked during mutation
A.remove(objects, (value: number) => value.toFixed());
declare const targetUnion: typeof numberPredicate | A.Literal<object>;
// @ts-expect-error a union retaining a callable constituent still checks its parameters
A.remove(objects, targetUnion);
// @ts-expect-error alternative lists retain callable/literal unions
A.removeAll(objects, [targetUnion]);
const handler = (value: number) => value.toFixed();
const handlers = [handler];
const annotatedHandler: A.Target<typeof handler, typeof handlers> = handler;

// @ts-expect-error unwrapped function data is invoked and cannot accept the actual function element
A.remove(handlers, handler);
// @ts-expect-error annotated function data retains its known callable type at the call site
A.remove(handlers, annotatedHandler);
A.remove(handlers, A.literal(handler));
