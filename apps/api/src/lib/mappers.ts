/**
 * Removes null and undefined fields from an object.
 * Useful for mapping Drizzle $inferSelect types to API response types.
 */
export function omitNullFields<T extends Record<string, unknown>>(
  obj: T
): Partial<T> {
  const result: Partial<T> = {};

  for (const [key, value] of Object.entries(obj)) {
    if (value !== null && value !== undefined) {
      result[key as keyof T] = value;
    }
  }

  return result;
}
