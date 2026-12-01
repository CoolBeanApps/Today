import { createHash, createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { createReadStream, existsSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = fileURLToPath(new URL(".", import.meta.url));
const WEB_DIR = resolve(__dirname, "../web");
const PORT = Number(process.env.PORT || 8080);
const HOST = process.env.HOST || "0.0.0.0";
const DATA_DIR = process.env.DATA_DIR || "/data";
const DATA_FILE = join(DATA_DIR, "today-data.json");
const BACKUP_DIR = join(DATA_DIR, "backups");
const MAX_BODY_BYTES = 2 * 1024 * 1024;
const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 365;
const MAX_CATEGORIES = 24;
const MAX_CATEGORY_ICON_DATA_LENGTH = 48000;
const MAX_SERVER_BACKUPS = 24;
const MAX_BACKUP_BYTES = 512 * 1024;
const MAX_CUSTOM_RECURRENCE_DATES = 100;
const MAX_SUBTASKS = 100;
const MAX_SUBTASK_TITLE_LENGTH = 500;
const TIME_ESTIMATE_OPTIONS = new Set([15, 30, 60, 120, 240, 480, 720]);

const DEFAULT_SETTINGS = Object.freeze({
  accent: "#37c785",
  theme: "dark",
  surfaceStyle: "pill",
  surfaceOpacity: 0.92,
  groupCategories: false,
  compactMode: false,
  showDescriptions: true,
  showSubtasks: true,
  showTodayTags: true,
  showCategoryTags: true,
  showCategoryIcons: true,
  showCategoryCounts: true,
  cardCornerRadius: 14,
  timeManagementEnabled: false,
  dailyTimeTargetMinutes: 480,
  timeEstimatePosition: "check",
  backupFrequency: "off",
  backupLastCreatedAt: 0,
  syncConflictPolicy: "latest",
  updateManifestUrl: "",
  categories: [],
  updatedAt: 0,
});

const MIME_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".webmanifest": "application/manifest+json; charset=utf-8",
};

function newDatabase() {
  return {
    serverSecret: randomBytes(32).toString("base64url"),
    users: {},
    tasks: {},
    tombstones: {},
  };
}

function ensureDataDirectory() {
  if (!existsSync(DATA_DIR)) {
    mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!existsSync(BACKUP_DIR)) {
    mkdirSync(BACKUP_DIR, { recursive: true });
  }
}

function loadDatabase() {
  ensureDataDirectory();
  if (!existsSync(DATA_FILE)) {
    const fresh = newDatabase();
    writeFileSync(DATA_FILE, JSON.stringify(fresh, null, 2));
    return fresh;
  }

  try {
    const loaded = JSON.parse(readFileSync(DATA_FILE, "utf8"));
    return {
      serverSecret: loaded.serverSecret || randomBytes(32).toString("base64url"),
      users: loaded.users || {},
      tasks: loaded.tasks || {},
      tombstones: loaded.tombstones || {},
    };
  } catch (error) {
    throw new Error(`Could not read ${DATA_FILE}: ${error.message}`);
  }
}

let database = loadDatabase();

function persistDatabase() {
  const temporary = `${DATA_FILE}.tmp`;
  writeFileSync(temporary, JSON.stringify(database, null, 2));
  renameSync(temporary, DATA_FILE);
}

function now() {
  return Date.now();
}

function normalizeTimestamp(value, fallback = now()) {
  const timestamp = Number(value);
  return Number.isFinite(timestamp) && timestamp > 0 ? timestamp : fallback;
}

function json(res, status, payload) {
  res.writeHead(status, {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Authorization, Content-Type",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Cache-Control": "no-store",
    "Content-Type": "application/json; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
  });
  res.end(JSON.stringify(payload));
}

function csv(res, status, filename, content) {
  const safeName = safeString(filename, 140).replace(/[\r\n"\\/]/g, "_") || "Today-backup.csv";
  res.writeHead(status, {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Authorization, Content-Type",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Cache-Control": "no-store",
    "Content-Disposition": `attachment; filename="${safeName}"`,
    "Content-Type": "text/csv; charset=utf-8",
    "X-Content-Type-Options": "nosniff",
  });
  res.end(content);
}

function empty(res, status = 204) {
  res.writeHead(status, {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Authorization, Content-Type",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  });
  res.end();
}

async function bodyAsJson(req) {
  let size = 0;
  const chunks = [];

  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) {
      const error = new Error("Request is too large.");
      error.statusCode = 413;
      throw error;
    }
    chunks.push(chunk);
  }

  if (chunks.length === 0) {
    return {};
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    const error = new Error("Request body must be valid JSON.");
    error.statusCode = 400;
    throw error;
  }
}

function safeString(value, maxLength = 200000) {
  if (typeof value !== "string") {
    return "";
  }
  return value.slice(0, maxLength);
}

function hashPassword(password, salt) {
  return scryptSync(password, salt, 64).toString("base64");
}

function makeUserId() {
  return `usr_${randomBytes(16).toString("base64url")}`;
}

function makeToken(userId) {
  const payload = Buffer.from(JSON.stringify({ userId, expiresAt: now() + TOKEN_TTL_MS })).toString("base64url");
  const signature = createHmac("sha256", database.serverSecret).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

function authenticate(req) {
  const header = safeString(req.headers.authorization, 5000);
  if (!header.startsWith("Bearer ")) {
    return null;
  }

  const token = header.slice(7);
  const [payload, receivedSignature] = token.split(".");
  if (!payload || !receivedSignature) {
    return null;
  }

  const expectedSignature = createHmac("sha256", database.serverSecret).update(payload).digest("base64url");
  const a = Buffer.from(receivedSignature);
  const b = Buffer.from(expectedSignature);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!decoded.userId || normalizeTimestamp(decoded.expiresAt, 0) < now()) {
      return null;
    }
    return database.users[decoded.userId] || null;
  } catch {
    return null;
  }
}

function findUserByUsername(username) {
  const normalized = username.trim().toLowerCase();
  return Object.values(database.users).find((user) => user.username.toLowerCase() === normalized) || null;
}

function publicUser(user) {
  return { id: user.id, username: user.username };
}

function cleanCategoryIcon(raw) {
  const type = ["preset", "drawing", "image"].includes(raw?.type) ? raw.type : "preset";
  const value = /^[a-z0-9-]{1,32}$/i.test(safeString(raw?.value, 32)) ? safeString(raw.value, 32) : "briefcase";
  const rawData = safeString(raw?.data, MAX_CATEGORY_ICON_DATA_LENGTH);
  const data = /^data:image\/(?:png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(rawData) ? rawData : "";
  return { type, value, data: type === "preset" ? "" : data };
}

function cleanCategories(raw) {
  if (!Array.isArray(raw)) {
    return [];
  }

  const categories = new Map();
  for (const candidate of raw.slice(0, MAX_CATEGORIES)) {
    const id = safeString(candidate?.id, 120);
    const name = safeString(candidate?.name, 40).trim();
    if (!/^cat_[a-zA-Z0-9_-]{8,}$/.test(id) || !name) {
      continue;
    }
    const category = {
      id,
      name,
      color: /^#[0-9a-fA-F]{6}$/.test(candidate?.color || "") ? candidate.color.toLowerCase() : DEFAULT_SETTINGS.accent,
      icon: cleanCategoryIcon(candidate?.icon),
      archived: Boolean(candidate?.archived),
      createdAt: normalizeTimestamp(candidate?.createdAt),
      updatedAt: normalizeTimestamp(candidate?.updatedAt),
    };
    const current = categories.get(id);
    if (!current || category.updatedAt >= current.updatedAt) {
      categories.set(id, category);
    }
  }
  return [...categories.values()].sort((left, right) => left.name.localeCompare(right.name));
}

function cleanSettings(raw, fallback = DEFAULT_SETTINGS) {
  const base = { ...DEFAULT_SETTINGS, ...(fallback || {}) };
  const accent = /^#[0-9a-fA-F]{6}$/.test(raw?.accent || "") ? raw.accent : base.accent;
  const theme = ["dark", "light", "system"].includes(raw?.theme) ? raw.theme : base.theme;
  const surfaceStyle = ["pill", "card", "list"].includes(raw?.surfaceStyle) ? raw.surfaceStyle : base.surfaceStyle;
  const requestedOpacity = Number(raw?.surfaceOpacity);
  const surfaceOpacity = Number.isFinite(requestedOpacity)
    ? Math.min(1, Math.max(0, requestedOpacity))
    : base.surfaceOpacity;
  const requestedDailyMinutes = Number(raw?.dailyTimeTargetMinutes);
  const requestedCornerRadius = Number(raw?.cardCornerRadius);
  const backupFrequency = ["off", "daily", "weekly", "monthly"].includes(raw?.backupFrequency)
    ? raw.backupFrequency
    : base.backupFrequency;
  const timeEstimatePosition = ["check", "title", "icon", "hidden"].includes(raw?.timeEstimatePosition)
    ? raw.timeEstimatePosition
    : base.timeEstimatePosition;
  const syncConflictPolicy = ["latest", "ask", "preserve"].includes(raw?.syncConflictPolicy)
    ? raw.syncConflictPolicy
    : base.syncConflictPolicy;
  let updateManifestUrl = "";
  try {
    const candidate = new URL(safeString(raw?.updateManifestUrl ?? base.updateManifestUrl, 2000));
    updateManifestUrl = candidate.protocol === "https:" ? candidate.toString() : "";
  } catch {
    updateManifestUrl = "";
  }
  return {
    accent,
    theme,
    surfaceStyle,
    surfaceOpacity,
    groupCategories: typeof raw?.groupCategories === "boolean" ? raw.groupCategories : Boolean(base.groupCategories),
    compactMode: typeof raw?.compactMode === "boolean" ? raw.compactMode : Boolean(base.compactMode),
    showDescriptions: typeof raw?.showDescriptions === "boolean" ? raw.showDescriptions : base.showDescriptions !== false,
    showSubtasks: typeof raw?.showSubtasks === "boolean" ? raw.showSubtasks : base.showSubtasks !== false,
    showTodayTags: typeof raw?.showTodayTags === "boolean" ? raw.showTodayTags : base.showTodayTags !== false,
    showCategoryTags: typeof raw?.showCategoryTags === "boolean" ? raw.showCategoryTags : base.showCategoryTags !== false,
    showCategoryIcons: typeof raw?.showCategoryIcons === "boolean" ? raw.showCategoryIcons : base.showCategoryIcons !== false,
    showCategoryCounts: typeof raw?.showCategoryCounts === "boolean" ? raw.showCategoryCounts : base.showCategoryCounts !== false,
    cardCornerRadius: Number.isFinite(requestedCornerRadius)
      ? Math.min(28, Math.max(0, Math.round(requestedCornerRadius)))
      : base.cardCornerRadius,
    timeManagementEnabled: typeof raw?.timeManagementEnabled === "boolean" ? raw.timeManagementEnabled : Boolean(base.timeManagementEnabled),
    dailyTimeTargetMinutes: Number.isFinite(requestedDailyMinutes)
      ? Math.min(1440, Math.max(60, Math.round(requestedDailyMinutes / 30) * 30))
      : base.dailyTimeTargetMinutes,
    timeEstimatePosition,
    backupFrequency,
    backupLastCreatedAt: Math.max(0, Number(raw?.backupLastCreatedAt) || 0),
    syncConflictPolicy,
    updateManifestUrl,
    categories: Array.isArray(raw?.categories) ? cleanCategories(raw.categories) : cleanCategories(base.categories),
    updatedAt: normalizeTimestamp(raw?.updatedAt, base.updatedAt || 0),
  };
}

function cleanRecurrence(raw) {
  const frequency = raw?.frequency;
  if (frequency === "custom") {
    const dates = [...new Set((Array.isArray(raw?.dates) ? raw.dates : [])
      .filter((date) => /^\d{4}-\d{2}-\d{2}$/.test(date)))]
      .sort()
      .slice(0, MAX_CUSTOM_RECURRENCE_DATES);
    return dates.length ? { frequency, dates } : null;
  }
  if (!["daily", "weekly", "monthly", "yearly"].includes(frequency)) {
    return null;
  }
  const requestedInterval = Number.parseInt(raw?.interval, 10);
  const interval = Number.isFinite(requestedInterval) ? Math.min(365, Math.max(1, requestedInterval)) : 1;
  if (frequency === "weekly") {
    const weekdays = [...new Set((Array.isArray(raw?.weekdays) ? raw.weekdays : [])
      .map(Number)
      .filter((day) => Number.isInteger(day) && day >= 0 && day <= 6))]
      .sort((left, right) => left - right);
    const anchorDate = /^\d{4}-\d{2}-\d{2}$/.test(raw?.anchorDate || "") ? raw.anchorDate : null;
    return { frequency, interval, weekdays, anchorDate };
  }
  if (frequency === "monthly") {
    if (raw?.mode === "ordinal") {
      const ordinal = [1, 2, 3, 4, -1].includes(Number(raw?.ordinal)) ? Number(raw.ordinal) : 1;
      const weekday = Number.isInteger(Number(raw?.weekday)) && Number(raw.weekday) >= 0 && Number(raw.weekday) <= 6
        ? Number(raw.weekday)
        : 0;
      return { frequency, interval, mode: "ordinal", ordinal, weekday };
    }
    const requestedDay = Number.parseInt(raw?.day, 10);
    const day = Number.isFinite(requestedDay) ? Math.min(31, Math.max(1, requestedDay)) : null;
    return { frequency, interval, mode: "day", day };
  }
  if (frequency === "yearly") {
    const requestedMonth = Number.parseInt(raw?.month, 10);
    const requestedDay = Number.parseInt(raw?.day, 10);
    const month = Number.isFinite(requestedMonth) ? Math.min(12, Math.max(1, requestedMonth)) : null;
    const day = Number.isFinite(requestedDay) ? Math.min(31, Math.max(1, requestedDay)) : null;
    return { frequency, interval, month, day };
  }
  return { frequency, interval };
}

function cleanSubtasks(raw) {
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  const subtasks = [];
  for (const candidate of raw.slice(0, MAX_SUBTASKS)) {
    const id = safeString(candidate?.id, 120);
    const title = safeString(candidate?.title, MAX_SUBTASK_TITLE_LENGTH).trim();
    if (!/^sub_[a-zA-Z0-9_-]{8,}$/.test(id) || !title || seen.has(id)) continue;
    seen.add(id);
    const rawCompletedAt = Number(candidate?.completedAt);
    subtasks.push({
      id,
      title,
      completedAt: Number.isFinite(rawCompletedAt) && rawCompletedAt > 0 ? rawCompletedAt : null,
    });
  }
  return subtasks;
}

function cleanTask(raw, userId) {
  const id = safeString(raw?.id, 120);
  if (!/^tsk_[a-zA-Z0-9_-]{8,}$/.test(id)) {
    return null;
  }

  const title = safeString(raw?.title).trim();
  if (!title) {
    return null;
  }

  const dueDate = /^\d{4}-\d{2}-\d{2}$/.test(raw?.dueDate || "") ? raw.dueDate : null;
  const repeatNextDate = /^\d{4}-\d{2}-\d{2}$/.test(raw?.repeatNextDate || "") ? raw.repeatNextDate : null;
  const manualTodayFor = /^\d{4}-\d{2}-\d{2}$/.test(raw?.manualTodayFor || "") ? raw.manualTodayFor : null;
  const createdAt = normalizeTimestamp(raw?.createdAt);
  const updatedAt = normalizeTimestamp(raw?.updatedAt);
  const completedAt = raw?.completedAt ? normalizeTimestamp(raw.completedAt) : null;
  const categoryId = /^cat_[a-zA-Z0-9_-]{8,}$/.test(raw?.categoryId || "") ? raw.categoryId : null;
  const estimatedMinutes = Number(raw?.estimatedMinutes);

  return {
    id,
    userId,
    title,
    description: safeString(raw?.description, 200000).trim(),
    subtasks: cleanSubtasks(raw?.subtasks),
    dueDate,
    repeatNextDate,
    categoryId,
    manualTodayFor,
    recurrence: cleanRecurrence(raw?.recurrence),
    createdAt,
    updatedAt,
    completedAt,
    estimatedMinutes: TIME_ESTIMATE_OPTIONS.has(estimatedMinutes) ? estimatedMinutes : null,
  };
}

function cleanTombstone(raw, userId) {
  const id = safeString(raw?.id, 120);
  if (!/^tsk_[a-zA-Z0-9_-]{8,}$/.test(id)) return null;
  const updatedAt = normalizeTimestamp(raw?.updatedAt);
  const snapshot = cleanTask(raw?.snapshot, userId);
  return {
    id,
    userId,
    updatedAt,
    ...(snapshot?.id === id ? { snapshot } : {}),
  };
}

function userTasks(userId) {
  return Object.values(database.tasks)
    .filter((task) => task.userId === userId)
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

function userTombstones(userId) {
  return Object.values(database.tombstones)
    .filter((tombstone) => tombstone.userId === userId)
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

function syncPayload(user) {
  return {
    tasks: userTasks(user.id),
    tombstones: userTombstones(user.id),
    settings: cleanSettings(user.settings),
    serverTime: now(),
  };
}

function comparableTask(task) {
  if (!task) return null;
  return {
    title: task.title,
    description: task.description,
    subtasks: task.subtasks,
    dueDate: task.dueDate,
    repeatNextDate: task.repeatNextDate,
    categoryId: task.categoryId,
    manualTodayFor: task.manualTodayFor,
    recurrence: task.recurrence,
    estimatedMinutes: task.estimatedMinutes,
    completedAt: task.completedAt,
  };
}

function tasksMatch(left, right) {
  return JSON.stringify(comparableTask(left)) === JSON.stringify(comparableTask(right));
}

function preservedCopy(task, userId) {
  const digest = createHash("sha256")
    .update(`${userId}|${task.id}|${task.updatedAt}|${JSON.stringify(comparableTask(task))}`)
    .digest("hex")
    .slice(0, 32);
  return cleanTask({
    ...task,
    id: `tsk_${digest}`,
    title: `[Recovered copy] ${task.title}`,
  }, userId);
}

function preserveTaskVersion(task, userId) {
  const copy = preservedCopy(task, userId);
  if (!copy || database.tasks[copy.id] || database.tombstones[copy.id]) return false;
  database.tasks[copy.id] = copy;
  return true;
}

function cleanBackupMetadata(raw) {
  const id = safeString(raw?.id, 120);
  const name = safeString(raw?.name, 140).trim();
  const createdAt = Number(raw?.createdAt);
  if (!/^bkp_[a-zA-Z0-9_-]{8,}$/.test(id)
    || !name
    || !/\.csv$/i.test(name)
    || /[\r\n]/.test(name)
    || !Number.isFinite(createdAt)
    || createdAt <= 0) {
    return null;
  }
  return { id, name, createdAt };
}

function backupPath(userId, backupId) {
  return join(BACKUP_DIR, `${userId}-${backupId}.csv`);
}

function userBackups(user) {
  const records = new Map();
  (Array.isArray(user.backups) ? user.backups : []).forEach((raw) => {
    const backup = cleanBackupMetadata(raw);
    if (!backup) return;
    const current = records.get(backup.id);
    if (!current || backup.createdAt >= current.createdAt) records.set(backup.id, backup);
  });
  return [...records.values()].sort((left, right) => right.createdAt - left.createdAt);
}

function backupListPayload(user) {
  return userBackups(user).map(({ id, name, createdAt }) => ({ id, name, createdAt }));
}

function badRequest(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

function storeBackup(user, raw) {
  const backup = cleanBackupMetadata(raw);
  const content = typeof raw?.csv === "string" ? raw.csv : "";
  if (!backup) throw badRequest("That backup is missing its name or details.");
  if (!content) throw badRequest("That backup is empty.");
  if (Buffer.byteLength(content, "utf8") > MAX_BACKUP_BYTES) {
    throw badRequest("That backup is larger than 512 KB.");
  }

  ensureDataDirectory();
  const filePath = backupPath(user.id, backup.id);
  const temporaryPath = `${filePath}.tmp`;
  writeFileSync(temporaryPath, content, "utf8");
  renameSync(temporaryPath, filePath);

  const previous = userBackups(user);
  const retained = [backup, ...previous.filter((record) => record.id !== backup.id)]
    .sort((left, right) => right.createdAt - left.createdAt)
    .slice(0, MAX_SERVER_BACKUPS);
  const retainedIds = new Set(retained.map((record) => record.id));
  if (!retainedIds.has(backup.id)) {
    if (existsSync(filePath)) unlinkSync(filePath);
    throw badRequest("That backup is older than the backups already stored on this server.");
  }
  previous.filter((record) => !retainedIds.has(record.id)).forEach((record) => {
    const oldPath = backupPath(user.id, record.id);
    if (existsSync(oldPath)) unlinkSync(oldPath);
  });
  user.backups = retained;
  persistDatabase();
  return backup;
}

function readBackup(user, backupId) {
  const backup = userBackups(user).find((record) => record.id === backupId);
  if (!backup) return null;
  const filePath = backupPath(user.id, backup.id);
  if (!existsSync(filePath)) return null;
  return { backup, content: readFileSync(filePath, "utf8") };
}

function createAccount(req, res, payload) {
  if (Object.keys(database.users).length > 0) {
    return json(res, 409, { error: "An account already exists. Sign in instead." });
  }

  const username = safeString(payload.username, 64).trim();
  const password = safeString(payload.password, 500);
  if (username.length < 3) {
    return json(res, 400, { error: "Username must be at least 3 characters." });
  }
  if (password.length < 4) {
    return json(res, 400, { error: "Password must be at least 4 characters." });
  }

  const salt = randomBytes(16).toString("base64");
  const user = {
    id: makeUserId(),
    username,
    salt,
    passwordHash: hashPassword(password, salt),
    settings: { ...DEFAULT_SETTINGS, updatedAt: now() },
    backups: [],
    createdAt: now(),
  };
  database.users[user.id] = user;
  persistDatabase();
  return json(res, 201, { token: makeToken(user.id), user: publicUser(user), ...syncPayload(user) });
}

function signIn(req, res, payload) {
  const username = safeString(payload.username, 64).trim();
  const password = safeString(payload.password, 500);
  const user = findUserByUsername(username);
  if (!user) {
    return json(res, 401, { error: "Incorrect username or password." });
  }

  const expectedHash = Buffer.from(user.passwordHash, "base64");
  const submittedHash = Buffer.from(hashPassword(password, user.salt), "base64");
  if (expectedHash.length !== submittedHash.length || !timingSafeEqual(expectedHash, submittedHash)) {
    return json(res, 401, { error: "Incorrect username or password." });
  }

  return json(res, 200, { token: makeToken(user.id), user: publicUser(user), ...syncPayload(user) });
}

function sync(req, res, user, payload) {
  const tasks = Array.isArray(payload.tasks) ? payload.tasks : [];
  const tombstones = Array.isArray(payload.tombstones) ? payload.tombstones : [];
  const preserveEveryVersion = payload?.conflictPolicy === "preserve";
  let changed = false;

  for (const rawTask of tasks.slice(0, 5000)) {
    const task = cleanTask(rawTask, user.id);
    if (!task) {
      continue;
    }

    const currentTask = database.tasks[task.id];
    const currentTombstone = database.tombstones[task.id];
    if ((currentTask && currentTask.userId !== user.id) || (currentTombstone && currentTombstone.userId !== user.id)) {
      continue;
    }

    if (preserveEveryVersion && currentTask && !tasksMatch(currentTask, task)) {
      if (task.updatedAt >= currentTask.updatedAt) {
        changed = preserveTaskVersion(currentTask, user.id) || changed;
        database.tasks[task.id] = task;
      } else {
        changed = preserveTaskVersion(task, user.id) || changed;
      }
      if (currentTombstone) delete database.tombstones[task.id];
      changed = true;
      continue;
    }

    if (currentTombstone) {
      if (preserveEveryVersion) {
        // A task contains more recoverable information than a delete marker, so the
        // keep-every-version policy restores it instead of allowing a remote delete to win.
        database.tasks[task.id] = task;
        delete database.tombstones[task.id];
        changed = true;
        continue;
      }
      if (currentTombstone.updatedAt >= task.updatedAt) continue;
    }

    if (!currentTask || task.updatedAt >= currentTask.updatedAt) {
      database.tasks[task.id] = task;
      if (currentTombstone) {
        delete database.tombstones[task.id];
      }
      changed = true;
    }
  }

  for (const rawTombstone of tombstones.slice(0, 5000)) {
    const tombstone = cleanTombstone(rawTombstone, user.id);
    if (!tombstone) continue;
    const { id, updatedAt } = tombstone;

    const currentTask = database.tasks[id];
    const currentTombstone = database.tombstones[id];
    if (currentTask && currentTask.userId !== user.id) {
      continue;
    }
    if (currentTombstone && currentTombstone.userId !== user.id) {
      continue;
    }
    if (preserveEveryVersion && currentTask) {
      // In this mode, a deletion cannot erase a task that another device still has.
      // The regular Recently deleted list remains available when every copy is deleted.
      continue;
    }
    if (currentTombstone && currentTombstone.updatedAt > updatedAt) {
      continue;
    }
    if (currentTask && currentTask.updatedAt > updatedAt) {
      continue;
    }

    delete database.tasks[id];
    database.tombstones[id] = tombstone;
    changed = true;
  }

  if (payload.settings && typeof payload.settings === "object") {
    const incoming = cleanSettings(payload.settings, user.settings || DEFAULT_SETTINGS);
    const current = cleanSettings(user.settings || DEFAULT_SETTINGS);
    if (incoming.updatedAt >= current.updatedAt) {
      user.settings = incoming;
      changed = true;
    }
  }

  if (changed) {
    persistDatabase();
  }
  return json(res, 200, syncPayload(user));
}

function serveStatic(req, res, pathname) {
  const requestedPath = pathname === "/" ? "/index.html" : pathname;
  const relativePath = normalize(requestedPath).replace(/^([/\\])+/, "");
  const filePath = join(WEB_DIR, relativePath);

  if (!filePath.startsWith(WEB_DIR) || !existsSync(filePath)) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Not found");
    return;
  }

  const extension = extname(filePath).toLowerCase();
  res.writeHead(200, {
    "Content-Type": MIME_TYPES[extension] || "application/octet-stream",
    "Cache-Control": extension === ".html" ? "no-cache" : "public, max-age=3600",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "SAMEORIGIN",
  });
  createReadStream(filePath).pipe(res);
}

const server = createServer(async (req, res) => {
  const requestUrl = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
  const { pathname } = requestUrl;

  if (req.method === "OPTIONS") {
    return empty(res);
  }

  try {
    if (pathname === "/api/status" && req.method === "GET") {
      return json(res, 200, { setupRequired: Object.keys(database.users).length === 0 });
    }

    if (pathname === "/api/setup" && req.method === "POST") {
      return createAccount(req, res, await bodyAsJson(req));
    }

    if (pathname === "/api/login" && req.method === "POST") {
      return signIn(req, res, await bodyAsJson(req));
    }

    if (pathname.startsWith("/api/")) {
      const user = authenticate(req);
      if (!user) {
        return json(res, 401, { error: "Sign in required." });
      }

      if (pathname === "/api/me" && req.method === "GET") {
        return json(res, 200, { user: publicUser(user) });
      }

      if (pathname === "/api/snapshot" && req.method === "GET") {
        return json(res, 200, syncPayload(user));
      }

      if (pathname === "/api/sync" && req.method === "POST") {
        return sync(req, res, user, await bodyAsJson(req));
      }

      if (pathname === "/api/backups" && req.method === "GET") {
        return json(res, 200, { backups: backupListPayload(user) });
      }

      if (pathname === "/api/backups" && req.method === "POST") {
        return json(res, 201, { backup: storeBackup(user, await bodyAsJson(req)) });
      }

      const backupMatch = pathname.match(/^\/api\/backups\/(bkp_[a-zA-Z0-9_-]{8,})$/);
      if (backupMatch && req.method === "GET") {
        const stored = readBackup(user, backupMatch[1]);
        if (!stored) return json(res, 404, { error: "Backup not found." });
        return csv(res, 200, stored.backup.name, stored.content);
      }

      return json(res, 404, { error: "API route not found." });
    }

    return serveStatic(req, res, pathname);
  } catch (error) {
    const status = error.statusCode || 500;
    if (status >= 500) {
      console.error(error);
    }
    return json(res, status, { error: status >= 500 ? "Server error." : error.message });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Today server running on ${HOST}:${PORT}`);
});
