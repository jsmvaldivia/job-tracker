import { describe, it, expect } from "vitest";
import { omitNullFields } from "./mappers";

describe("omitNullFields", () => {
  it("should remove null fields", () => {
    const input = {
      name: "Alice",
      email: null,
      age: 30,
    };

    const result = omitNullFields(input);

    expect(result).toEqual({ name: "Alice", age: 30 });
    expect(result).not.toHaveProperty("email");
  });

  it("should remove undefined fields", () => {
    const input = {
      name: "Bob",
      email: undefined,
      age: 25,
    };

    const result = omitNullFields(input);

    expect(result).toEqual({ name: "Bob", age: 25 });
    expect(result).not.toHaveProperty("email");
  });

  it("should preserve false values", () => {
    const input = {
      name: "Charlie",
      isActive: false,
      age: 40,
    };

    const result = omitNullFields(input);

    expect(result).toEqual({ name: "Charlie", isActive: false, age: 40 });
    expect(result).toHaveProperty("isActive");
    expect(result.isActive).toBe(false);
  });

  it("should preserve zero values", () => {
    const input = {
      name: "Diana",
      count: 0,
      age: 35,
    };

    const result = omitNullFields(input);

    expect(result).toEqual({ name: "Diana", count: 0, age: 35 });
    expect(result).toHaveProperty("count");
    expect(result.count).toBe(0);
  });

  it("should preserve empty string values", () => {
    const input = {
      name: "Eve",
      description: "",
      age: 28,
    };

    const result = omitNullFields(input);

    expect(result).toEqual({ name: "Eve", description: "", age: 28 });
    expect(result).toHaveProperty("description");
    expect(result.description).toBe("");
  });

  it("should handle empty objects", () => {
    const input = {};

    const result = omitNullFields(input);

    expect(result).toEqual({});
  });

  it("should handle objects with only null/undefined values", () => {
    const input = {
      a: null,
      b: undefined,
      c: null,
    };

    const result = omitNullFields(input);

    expect(result).toEqual({});
  });

  it("should handle mixed types", () => {
    const input = {
      string: "text",
      number: 42,
      boolean: true,
      nullValue: null,
      undefinedValue: undefined,
      array: [1, 2, 3],
      object: { nested: "value" },
    };

    const result = omitNullFields(input);

    expect(result).toEqual({
      string: "text",
      number: 42,
      boolean: true,
      array: [1, 2, 3],
      object: { nested: "value" },
    });
    expect(result).not.toHaveProperty("nullValue");
    expect(result).not.toHaveProperty("undefinedValue");
  });

  it("should not recursively process nested objects", () => {
    const input = {
      name: "Frank",
      nested: {
        value: "test",
        nullField: null,
      },
    };

    const result = omitNullFields(input);

    // The nested object should be preserved as-is (not recursive)
    expect(result).toEqual({
      name: "Frank",
      nested: {
        value: "test",
        nullField: null,
      },
    });
    expect(result.nested).toHaveProperty("nullField");
  });
});
