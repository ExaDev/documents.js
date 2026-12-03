/** The least and greatest of `values`: Infinity and -Infinity for an empty list, as Math.min() and Math.max() give. Folded rather than spread into Math.min/Math.max, whose argument count an engine bounds, so a list of any length is measured. */
export function extentOf(values: readonly number[]): {
  readonly least: number;
  readonly greatest: number;
} {
  let least = Infinity;
  let greatest = -Infinity;
  for (const value of values) {
    least = Math.min(least, value);
    greatest = Math.max(greatest, value);
  }
  return { least, greatest };
}
