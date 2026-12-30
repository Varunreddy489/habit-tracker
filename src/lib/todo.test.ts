import test from "node:test";
import assert from "node:assert/strict";
import { todoTitleSchema } from "./todo";

test("to-do titles are trimmed and reject empty or overly long input", () => {
  assert.equal(todoTitleSchema.parse("  Buy groceries  "), "Buy groceries");
  assert.equal(todoTitleSchema.safeParse("   ").success, false);
  assert.equal(todoTitleSchema.safeParse("a".repeat(201)).success, false);
});
