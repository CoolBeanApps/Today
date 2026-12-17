import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";

const source = readFileSync(new URL("../web/sync-safety.js", import.meta.url), "utf8");
const context = {};
context.globalThis = context;
vm.runInNewContext(source, context, { filename: "sync-safety.js" });
const { snapshot, changedIds, restoreChangedRecords } = context.TodaySyncSafety;

function task(id, title, updatedAt) {
  return { id, title, updatedAt, subtasks: [] };
}

test("a task saved during an in-flight sync survives a stale response", () => {
  const existing = task("tsk_existing", "Existing task", 100);
  const added = task("tsk_added", "Must not disappear", 200);
  const beforeRequest = snapshot({ [existing.id]: existing }, {});
  const afterLocalSave = snapshot({ [existing.id]: existing, [added.id]: added }, {});

  // This is what the client has immediately after applying a response that was
  // generated before the new task was saved.
  const responseTasks = { [existing.id]: existing };
  const responseTombstones = {};
  const restored = restoreChangedRecords(responseTasks, responseTombstones, beforeRequest, afterLocalSave);

  assert.deepEqual([...restored], [added.id]);
  assert.deepEqual(JSON.parse(JSON.stringify(responseTasks[added.id])), added);
  assert.equal(responseTombstones[added.id], undefined);
});

test("a deletion made during an in-flight sync is not revived by a stale response", () => {
  const existing = task("tsk_existing", "Existing task", 100);
  const beforeRequest = snapshot({ [existing.id]: existing }, {});
  const tombstone = { id: existing.id, updatedAt: 200, snapshot: existing };
  const afterLocalDelete = snapshot({}, { [existing.id]: tombstone });
  const responseTasks = { [existing.id]: existing };
  const responseTombstones = {};

  const restored = restoreChangedRecords(responseTasks, responseTombstones, beforeRequest, afterLocalDelete);

  assert.deepEqual([...restored], [existing.id]);
  assert.equal(responseTasks[existing.id], undefined);
  assert.deepEqual(JSON.parse(JSON.stringify(responseTombstones[existing.id])), tombstone);
});

test("unchanged records do not trigger another sync", () => {
  const existing = task("tsk_existing", "Existing task", 100);
  const beforeRequest = snapshot({ [existing.id]: existing }, {});
  const afterResponse = snapshot({ [existing.id]: existing }, {});

  assert.deepEqual([...changedIds(beforeRequest, afterResponse)], []);
});
