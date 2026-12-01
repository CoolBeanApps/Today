import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawn } from "node:child_process";
import test from "node:test";

const dataDir = mkdtempSync(join(tmpdir(), "today-server-test-"));
const port = 18945 + Math.floor(Math.random() * 1000);
const server = spawn(process.execPath, ["server/server.mjs"], {
  cwd: new URL("..", import.meta.url),
  env: { ...process.env, DATA_DIR: dataDir, PORT: String(port), HOST: "127.0.0.1" },
  stdio: "pipe",
});

const base = `http://127.0.0.1:${port}`;

async function waitForServer() {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    try {
      const response = await fetch(`${base}/api/status`);
      if (response.ok) return;
    } catch {
      // The child process is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 25));
  }
  throw new Error("Test server did not start.");
}

async function request(path, options = {}) {
  const response = await fetch(`${base}${path}`, options);
  return { response, body: await response.json() };
}

test("self-hosted server creates an account and syncs latest tasks", async (t) => {
  t.after(() => {
    server.kill();
    rmSync(dataDir, { recursive: true, force: true });
  });

  await waitForServer();

  const initialStatus = await request("/api/status");
  assert.equal(initialStatus.body.setupRequired, true);

  const setup = await request("/api/setup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username: "christian", password: "safe-password" }),
  });
  assert.equal(setup.response.status, 201);
  assert.equal(setup.body.user.username, "christian");
  assert.ok(setup.body.token);

  const token = setup.body.token;
  const category = {
    id: "cat_12345678",
    name: "Work",
    color: "#7c8cff",
    icon: { type: "preset", value: "briefcase", data: "" },
    archived: false,
    createdAt: setup.body.settings.updatedAt,
    updatedAt: setup.body.settings.updatedAt + 1,
  };
  const settings = {
    ...setup.body.settings,
    surfaceOpacity: 0,
    groupCategories: true,
    categories: [category],
    updatedAt: setup.body.settings.updatedAt + 1,
  };
  const task = {
    id: "tsk_12345678",
    title: "Finish the first version\n- check Android\n- check server",
    description: "Keep the release notes with the task.",
    dueDate: "2026-10-02",
    categoryId: category.id,
    manualTodayFor: null,
    recurrence: { frequency: "weekly", interval: 2 },
    estimatedMinutes: 60,
    createdAt: 100,
    updatedAt: 200,
    completedAt: null,
  };

  const firstSync = await request("/api/sync", {
    method: "POST",
    headers: { "Authorization": `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ tasks: [task], tombstones: [], settings }),
  });
  assert.equal(firstSync.response.status, 200);
  assert.equal(firstSync.body.tasks.length, 1);
  assert.equal(firstSync.body.tasks[0].title, task.title);
  assert.equal(firstSync.body.tasks[0].description, task.description);
  assert.equal(firstSync.body.tasks[0].estimatedMinutes, 60);
  assert.deepEqual(firstSync.body.tasks[0].recurrence, {
    frequency: "weekly",
    interval: 2,
    weekdays: [],
    anchorDate: null,
  });

  const newer = { ...task, title: "Newer version wins", updatedAt: 400 };
  const secondSync = await request("/api/sync", {
    method: "POST",
    headers: { "Authorization": `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ tasks: [newer], tombstones: [], settings: setup.body.settings }),
  });
  assert.equal(secondSync.body.tasks[0].title, "Newer version wins");

  const older = { ...task, title: "Old version should lose", updatedAt: 300 };
  const finalSync = await request("/api/sync", {
    method: "POST",
    headers: { "Authorization": `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ tasks: [older], tombstones: [], settings: setup.body.settings }),
  });
  assert.equal(finalSync.body.tasks[0].title, "Newer version wins");
  assert.equal(finalSync.body.tasks[0].categoryId, category.id);
  assert.equal(finalSync.body.settings.surfaceOpacity, 0);
  assert.equal(finalSync.body.settings.groupCategories, true);
  assert.deepEqual(finalSync.body.settings.categories, [category]);

  const snapshot = await request("/api/snapshot", {
    headers: { "Authorization": `Bearer ${token}` },
  });
  assert.equal(snapshot.response.status, 200);
  assert.equal(snapshot.body.tasks[0].title, "Newer version wins");

  const preserveIncoming = { ...newer, title: "Phone version to preserve", updatedAt: 500 };
  const preserveSync = await request("/api/sync", {
    method: "POST",
    headers: { "Authorization": `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      tasks: [preserveIncoming],
      tombstones: [],
      settings: setup.body.settings,
      conflictPolicy: "preserve",
    }),
  });
  assert.equal(preserveSync.body.tasks.find((candidate) => candidate.id === task.id)?.title, "Phone version to preserve");
  assert.ok(preserveSync.body.tasks.some((candidate) => candidate.title === "[Recovered copy] Newer version wins"));

  const deletionAttempt = { id: task.id, updatedAt: 600, snapshot: preserveIncoming };
  const preserveDeletion = await request("/api/sync", {
    method: "POST",
    headers: { "Authorization": `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      tasks: [],
      tombstones: [deletionAttempt],
      settings: setup.body.settings,
      conflictPolicy: "preserve",
    }),
  });
  assert.ok(preserveDeletion.body.tasks.some((candidate) => candidate.id === task.id));
});
