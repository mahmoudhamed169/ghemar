// Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  detectNameLanguage,
  isNameInLanguage,
  getClientNames,
  missingNameLanguage,
} from "./client-name.ts";

test("language of a name: most letters win, a tie is Arabic", () => {
  assert.equal(detectNameLanguage("محمد عبدالله"), "ar");
  assert.equal(detectNameLanguage("Mohammed Abdullah"), "en");
  assert.equal(detectNameLanguage("Ali علي"), "ar");
  assert.equal(detectNameLanguage("123"), null);
});

test("an empty value is allowed (it clears the field)", () => {
  assert.equal(isNameInLanguage("", "ar"), true);
  assert.equal(isNameInLanguage("  ", "en"), true);
  assert.equal(isNameInLanguage("Ahmed", "ar"), false);
  assert.equal(isNameInLanguage("أحمد", "en"), false);
  assert.equal(isNameInLanguage("José", "en"), true);
});

test("clients not migrated yet: name goes in its language's slot", () => {
  assert.deepEqual(getClientNames({ name: "Sara" }), { nameAr: null, nameEn: "Sara" });
  assert.deepEqual(getClientNames({ name: "سارة" }), { nameAr: "سارة", nameEn: null });
  assert.deepEqual(getClientNames({ name: "سارة", nameEn: "Sara" }), { nameAr: null, nameEn: "Sara" });
  assert.deepEqual(getClientNames(null), { nameAr: null, nameEn: null });
});

test("missing name badge", () => {
  assert.equal(missingNameLanguage({ nameAr: "سارة" }), "en");
  assert.equal(missingNameLanguage({ name: "Sara" }), "ar");
  assert.equal(missingNameLanguage({ nameAr: "سارة", nameEn: "Sara" }), null);
  assert.equal(missingNameLanguage({}), null);
});
