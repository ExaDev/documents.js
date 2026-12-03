/** Appends each of `values` to `target` in order, one push per value. Never a spread: a spread passes every value as its own call argument, and an engine bounds how many arguments a call takes, so a long enough list would throw RangeError: Maximum call stack size exceeded. */
export function appendAll<T>(
  target: Readonly<{ push: (value: T) => unknown }>,
  values: Readonly<Iterable<T>>,
): void {
  for (const value of values) target.push(value);
}
