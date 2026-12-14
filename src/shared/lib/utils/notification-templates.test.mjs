import { test } from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_TEMPLATES,
  defaultsChanged,
  listTemplates,
  NO_CHANGES,
  parseChanges,
  removeTemplate,
  restoreDefaults,
  saveTemplate,
  templatesFor,
} from "./notification-templates.ts";

const text = { title: "T", titleAr: "ع", body: "B", bodyAr: "ن" };
const defaults = [
  { id: "a", audience: "client", ...text },
  { id: "b", audience: "driver", ...text },
  { id: "c", audience: "all", ...text },
];
const ids = (changes) => listTemplates(changes, defaults).map((t) => t.id);

test("the built-in templates are complete and have unique ids", () => {
  assert.equal(new Set(DEFAULT_TEMPLATES.map((t) => t.id)).size, DEFAULT_TEMPLATES.length);
  for (const t of DEFAULT_TEMPLATES) {
    for (const field of ["title", "titleAr", "body", "bodyAr"]) assert.ok(t[field].trim(), `${t.id}.${field}`);
  }
});

test("added templates come first, the newest on top", () => {
  let changes = saveTemplate(NO_CHANGES, { id: "x1", audience: "client", ...text });
  changes = saveTemplate(changes, { id: "x2", audience: "client", ...text });
  assert.deepEqual(ids(changes), ["x2", "x1", "a", "b", "c"]);
});

test("editing a built-in template keeps its place; restoring undoes it", () => {
  let changes = saveTemplate(NO_CHANGES, { ...defaults[0], title: "Edited" });
  changes = saveTemplate(changes, { id: "x1", audience: "client", ...text });
  assert.deepEqual(ids(changes), ["x1", "a", "b", "c"]);
  assert.equal(listTemplates(changes, defaults)[1].title, "Edited");
  assert.equal(defaultsChanged(changes, defaults), true);

  const restored = restoreDefaults(changes, defaults);
  assert.deepEqual(ids(restored), ["x1", "a", "b", "c"]);
  assert.equal(listTemplates(restored, defaults)[1].title, "T");
  assert.equal(defaultsChanged(restored, defaults), false);
});

test("removing: a built-in one is hidden, an added one is gone", () => {
  const changes = removeTemplate(saveTemplate(NO_CHANGES, { id: "x1", audience: "all", ...text }), "x1", defaults);
  assert.deepEqual(changes, NO_CHANGES);
  assert.deepEqual(ids(removeTemplate(NO_CHANGES, "b", defaults)), ["a", "c"]);
});

test("only the templates that suit the audience", () => {
  const forAudience = (audience) => templatesFor(defaults, audience).map((t) => t.id);
  assert.deepEqual(forAudience("client"), ["a", "c"]);
  assert.deepEqual(forAudience("driver"), ["b", "c"]);
  assert.deepEqual(forAudience("all"), ["c"]);
});

test("stored text survives a round trip; damaged text is dropped", () => {
  const changes = saveTemplate(NO_CHANGES, { id: "x1", audience: "client", ...text });
  assert.deepEqual(parseChanges(JSON.stringify(changes)), changes);
  assert.deepEqual(parseChanges("{oops"), NO_CHANGES);
  assert.deepEqual(parseChanges("null"), NO_CHANGES);
  assert.deepEqual(parseChanges(JSON.stringify({ saved: { x: { id: "x" } }, removed: [1, "a"] })), {
    saved: {},
    removed: ["a"],
  });
});
