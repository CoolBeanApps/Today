(() => {
  "use strict";

  function recordTimestamp(record) {
    const timestamp = Number(record?.updatedAt);
    return Number.isFinite(timestamp) ? timestamp : 0;
  }

  function clone(value) {
    return value == null ? value : JSON.parse(JSON.stringify(value));
  }

  function recordFor(snapshot, taskId) {
    const task = snapshot?.tasks?.[taskId];
    const tombstone = snapshot?.tombstones?.[taskId];
    if (task && (!tombstone || recordTimestamp(task) > recordTimestamp(tombstone))) {
      return { kind: "task", value: task };
    }
    if (tombstone) return { kind: "deleted", value: tombstone };
    return { kind: "missing", value: null };
  }

  function snapshot(tasks = {}, tombstones = {}) {
    return {
      tasks: clone(tasks) || {},
      tombstones: clone(tombstones) || {},
    };
  }

  function recordsMatch(left, right) {
    return left.kind === right.kind && JSON.stringify(left.value) === JSON.stringify(right.value);
  }

  function changedIds(before, after) {
    const ids = new Set([
      ...Object.keys(before?.tasks || {}),
      ...Object.keys(before?.tombstones || {}),
      ...Object.keys(after?.tasks || {}),
      ...Object.keys(after?.tombstones || {}),
    ]);
    return [...ids].filter((taskId) => !recordsMatch(recordFor(before, taskId), recordFor(after, taskId)));
  }

  function restoreChangedRecords(targetTasks, targetTombstones, before, after) {
    const changed = changedIds(before, after);
    changed.forEach((taskId) => {
      const record = recordFor(after, taskId);
      if (record.kind === "task") {
        targetTasks[taskId] = clone(record.value);
        delete targetTombstones[taskId];
        return;
      }
      if (record.kind === "deleted") {
        targetTombstones[taskId] = clone(record.value);
        delete targetTasks[taskId];
        return;
      }
      delete targetTasks[taskId];
      delete targetTombstones[taskId];
    });
    return changed;
  }

  globalThis.TodaySyncSafety = Object.freeze({ snapshot, changedIds, restoreChangedRecords });
})();
