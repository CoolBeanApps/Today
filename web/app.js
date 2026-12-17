(() => {
  "use strict";

  const STORAGE_KEY = "today.selfhosted.v1";
  const APP_VERSION_CODE = 12;
  const APP_VERSION_NAME = "0.8.1";
  const MAX_CATEGORIES = 24;
  const MAX_BACKUPS = 12;
  const MAX_LOCAL_BACKUP_BYTES = 2 * 1024 * 1024;
  const MAX_BACKUP_BYTES = 512 * 1024;
  const MAX_CUSTOM_RECURRENCE_DATES = 100;
  const MAX_SUBTASKS = 100;
  const MAX_SUBTASK_TITLE_LENGTH = 500;
  const TIME_ESTIMATE_OPTIONS = Object.freeze([15, 30, 60, 120, 240, 480, 720]);
  const TIME_ESTIMATE_SLIDER_OPTIONS = Object.freeze([null, ...TIME_ESTIMATE_OPTIONS]);
  const CATEGORY_TYPE_ORDER = Object.freeze([
    "briefcase", "home", "dumbbell", "money", "scale", "heart", "cart",
    "car", "book", "star", "bolt", "camera", "calendar", "flag", "drawing", "image",
  ]);
  const WEEKDAY_LABELS = Object.freeze(["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]);
  const WEEKDAY_SHORT_LABELS = Object.freeze(["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]);
  const ORDINAL_LABELS = Object.freeze({ 1: "first", 2: "second", 3: "third", 4: "fourth", "-1": "last" });
  // Keep 24 optional category icons comfortably inside the sync request limit.
  // A 96 px upload or a simple 192 px drawing remains crisp at this size.
  const MAX_CATEGORY_ICON_DATA_LENGTH = 48000;
  const CATEGORY_ICON_PRESETS = Object.freeze({
    briefcase: { label: "Work", paths: ["M4 8h16v11H4z", "M8 8V5h8v3", "M4 12h16"] },
    home: { label: "Home", paths: ["m3 11 9-7 9 7v9H3z", "M9 20v-6h6v6"] },
    heart: { label: "Heart", paths: ["M20.8 4.8a5.4 5.4 0 0 0-7.6 0L12 6l-1.2-1.2a5.4 5.4 0 0 0-7.6 7.6L12 21l8.8-8.6a5.4 5.4 0 0 0 0-7.6Z"] },
    dumbbell: { label: "Fitness", paths: ["M5 9v6", "M8 7v10", "M16 7v10", "M19 9v6", "M8 12h8"] },
    money: { label: "Finance", paths: ["M12 3v18", "M16.2 7.2c-.9-1-2.3-1.6-4.2-1.6-2.3 0-3.8 1-3.8 2.7 0 4.1 7.5 1.7 7.5 5.8 0 1.8-1.6 3-3.9 3-1.8 0-3.3-.6-4.2-1.8"] },
    scale: { label: "Politics", paths: ["M12 3v18", "M5 7h14", "M7 7 3.5 13a3.5 3.5 0 0 0 7 0L7 7", "M17 7l-3.5 6a3.5 3.5 0 0 0 7 0L17 7", "M6 21h12"] },
    cart: { label: "Shopping", paths: ["M3 4h2l2.1 11.2h10.6L20 8H6", "M9 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z", "M18 20a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"] },
    car: { label: "Car", paths: ["m5 16 1.5-6h11L19 16v3H5z", "M8 13h.01", "M16 13h.01", "M7 10 9 6h6l2 4"] },
    book: { label: "Book", paths: ["M4 5.5A2.5 2.5 0 0 1 6.5 3H12v17H6.5A2.5 2.5 0 0 0 4 22Z", "M20 5.5A2.5 2.5 0 0 0 17.5 3H12v17h5.5A2.5 2.5 0 0 1 20 22Z"] },
    star: { label: "Star", paths: ["m12 3 2.8 5.8 6.4.9-4.6 4.5 1.1 6.4-5.7-3-5.7 3 1.1-6.4-4.6-4.5 6.4-.9Z"] },
    bolt: { label: "Energy", paths: ["m13 2-9 12h7l-1 8 9-12h-7z"] },
    camera: { label: "Camera", paths: ["M4 7h4l1.5-2h5L16 7h4v12H4z", "M12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z"] },
    calendar: { label: "Calendar", paths: ["M5 4h14v16H5z", "M8 2v4", "M16 2v4", "M5 9h14"] },
    flag: { label: "Flag", paths: ["M5 21V4", "M5 5c4-3 6 3 10 0v9c-4 3-6-3-10 0"] },
  });
  const DEFAULT_SETTINGS = {
    accent: "#37c785",
    theme: "dark",
    surfaceStyle: "pill",
    surfaceOpacity: 0.92,
    groupCategories: false,
    categories: [],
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
    updatedAt: 0,
  };

  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];
  const elements = {
    authScreen: $("#authScreen"),
    authForm: $("#authForm"),
    authMessage: $("#authMessage"),
    authTitle: $("#authTitle"),
    authCopy: $("#authCopy"),
    serverUrl: $("#serverUrl"),
    username: $("#username"),
    password: $("#password"),
    passwordToggle: $("#passwordToggle"),
    signInButton: $("#signInButton"),
    useLocalButton: $("#useLocalButton"),
    localOnlyHint: $("#localOnlyHint"),
    createAccountButton: $("#createAccountButton"),
    backToLocalButton: $("#backToLocalButton"),
    taskScreen: $("#taskScreen"),
    dateLine: $("#dateLine"),
    syncButton: $("#syncButton"),
    syncDot: $("#syncDot"),
    syncLabel: $("#syncLabel"),
    taskFilterBanner: $("#taskFilterBanner"),
    taskFilterText: $("#taskFilterText"),
    taskFilterClearButton: $("#taskFilterClearButton"),
    desktopAllTasksButton: $("#desktopAllTasksButton"),
    desktopAllTaskCount: $("#desktopAllTaskCount"),
    desktopUncategorizedButton: $("#desktopUncategorizedButton"),
    desktopUncategorizedCount: $("#desktopUncategorizedCount"),
    desktopCategoryList: $("#desktopCategoryList"),
    desktopManageCategoriesButton: $("#desktopManageCategoriesButton"),
    desktopCalendarPrevious: $("#desktopCalendarPrevious"),
    desktopCalendarNext: $("#desktopCalendarNext"),
    desktopCalendarMonth: $("#desktopCalendarMonth"),
    desktopCalendarGrid: $("#desktopCalendarGrid"),
    desktopSyncTitle: $("#desktopSyncTitle"),
    desktopSyncCopy: $("#desktopSyncCopy"),
    desktopSyncButton: $("#desktopSyncButton"),
    desktopSettingsButton: $("#desktopSettingsButton"),
    desktopBackupsButton: $("#desktopBackupsButton"),
    desktopDeletedTasksButton: $("#desktopDeletedTasksButton"),
    desktopDeletedTaskCount: $("#desktopDeletedTaskCount"),
    desktopTimePanel: $("#desktopTimePanel"),
    desktopTimeTitle: $("#desktopTimeTitle"),
    desktopTimeCopy: $("#desktopTimeCopy"),
    desktopTimeFill: $("#desktopTimeFill"),
    newTaskButton: $("#newTaskButton"),
    settingsButton: $("#settingsButton"),
    todayList: $("#todayList"),
    allList: $("#allList"),
    completedList: $("#completedList"),
    todayEmpty: $("#todayEmpty"),
    allEmpty: $("#allEmpty"),
    todayCount: $("#todayCount"),
    allCount: $("#allCount"),
    completedCount: $("#completedCount"),
    completedSection: $("#completedSection"),
    completedToggle: $("#completedToggle"),
    taskModal: $("#taskModal"),
    taskForm: $("#taskForm"),
    taskModeLabel: $("#taskModeLabel"),
    taskModalTitle: $("#taskModalTitle"),
    taskTitle: $("#taskTitle"),
    taskDescription: $("#taskDescription"),
    taskSubtaskList: $("#taskSubtaskList"),
    newSubtaskTitle: $("#newSubtaskTitle"),
    addSubtaskButton: $("#addSubtaskButton"),
    timeEstimateRow: $("#timeEstimateRow"),
    timeEstimate: $("#timeEstimate"),
    timeEstimateLabel: $("#timeEstimateLabel"),
    taskCategoryButton: $("#taskCategoryButton"),
    taskCategoryIcon: $("#taskCategoryIcon"),
    taskCategoryLabel: $("#taskCategoryLabel"),
    dueEnabled: $("#dueEnabled"),
    dueControls: $("#dueControls"),
    dueDate: $("#dueDate"),
    repeatEnabled: $("#repeatEnabled"),
    repeatControls: $("#repeatControls"),
    recurrenceButton: $("#recurrenceButton"),
    recurrenceSummary: $("#recurrenceSummary"),
    deleteTaskButton: $("#deleteTaskButton"),
    recurrenceModal: $("#recurrenceModal"),
    recurrenceChoices: $("#recurrenceChoices"),
    recurrenceIntervalRow: $("#recurrenceIntervalRow"),
    recurrenceInterval: $("#recurrenceInterval"),
    recurrenceIntervalUnit: $("#recurrenceIntervalUnit"),
    weeklyRecurrenceRow: $("#weeklyRecurrenceRow"),
    weeklyDayChoices: $("#weeklyDayChoices"),
    monthlyRecurrenceRow: $("#monthlyRecurrenceRow"),
    monthlyRecurrenceMode: $("#monthlyRecurrenceMode"),
    monthlyDayRow: $("#monthlyDayRow"),
    monthlyDay: $("#monthlyDay"),
    monthlyOrdinalRow: $("#monthlyOrdinalRow"),
    monthlyOrdinal: $("#monthlyOrdinal"),
    monthlyWeekday: $("#monthlyWeekday"),
    yearlyRecurrenceRow: $("#yearlyRecurrenceRow"),
    yearlyRecurrenceDate: $("#yearlyRecurrenceDate"),
    saveRecurrenceButton: $("#saveRecurrenceButton"),
    taskCategoryModal: $("#taskCategoryModal"),
    taskCategoryChoices: $("#taskCategoryChoices"),
    categorySearch: $("#categorySearch"),
    manageCategoriesFromTaskButton: $("#manageCategoriesFromTaskButton"),
    settingsModal: $("#settingsModal"),
    colorOptions: $("#colorOptions"),
    customColor: $("#customColor"),
    themeControl: $("#themeControl"),
    shapeControl: $("#shapeControl"),
    cardCornerControl: $("#cardCornerControl"),
    cardCornerRadius: $("#cardCornerRadius"),
    cardCornerValue: $("#cardCornerValue"),
    surfaceOpacity: $("#surfaceOpacity"),
    opacityValue: $("#opacityValue"),
    appearancePreview: $("#appearancePreview"),
    previewClusterHeading: $("#previewClusterHeading"),
    previewClusterCount: $("#previewClusterCount"),
    previewMarkerColumn: $("#previewMarkerColumn"),
    previewCategoryIcon: $("#previewCategoryIcon"),
    previewCategoryTag: $("#previewCategoryTag"),
    previewTodayTag: $("#previewTodayTag"),
    previewDescription: $("#previewDescription"),
    previewSubtasks: $("#previewSubtasks"),
    previewMeta: $("#previewMeta"),
    previewIconTime: $("#previewIconTime"),
    previewTitleTime: $("#previewTitleTime"),
    previewCheckTime: $("#previewCheckTime"),
    compactMode: $("#compactMode"),
    showDescriptions: $("#showDescriptions"),
    showSubtasks: $("#showSubtasks"),
    showTodayTags: $("#showTodayTags"),
    showCategoryTags: $("#showCategoryTags"),
    categoryCount: $("#categoryCount"),
    manageCategoriesButton: $("#manageCategoriesButton"),
    groupCategories: $("#groupCategories"),
    showCategoryIcons: $("#showCategoryIcons"),
    showCategoryCounts: $("#showCategoryCounts"),
    timeManagementEnabled: $("#timeManagementEnabled"),
    timeTargetControl: $("#timeTargetControl"),
    dailyTimeTargetHours: $("#dailyTimeTargetHours"),
    timeEstimatePosition: $("#timeEstimatePosition"),
    backupFrequency: $("#backupFrequency"),
    createBackupButton: $("#createBackupButton"),
    manageBackupsButton: $("#manageBackupsButton"),
    importTasksInput: $("#importTasksInput"),
    importTasksButton: $("#importTasksButton"),
    deletedTaskCount: $("#deletedTaskCount"),
    manageDeletedTasksButton: $("#manageDeletedTasksButton"),
    syncSettingsCopy: $("#syncSettingsCopy"),
    connectServerButton: $("#connectServerButton"),
    syncConflictPolicy: $("#syncConflictPolicy"),
    syncConflictCopy: $("#syncConflictCopy"),
    resolveSyncConflictsButton: $("#resolveSyncConflictsButton"),
    updateManifestUrl: $("#updateManifestUrl"),
    updateStatus: $("#updateStatus"),
    checkUpdatesButton: $("#checkUpdatesButton"),
    downloadAppUpdateButton: $("#downloadAppUpdateButton"),
    downloadServerUpdateButton: $("#downloadServerUpdateButton"),
    syncConflictModal: $("#syncConflictModal"),
    syncConflictProgress: $("#syncConflictProgress"),
    syncConflictTaskTitle: $("#syncConflictTaskTitle"),
    syncConflictKind: $("#syncConflictKind"),
    syncConflictLocal: $("#syncConflictLocal"),
    syncConflictServer: $("#syncConflictServer"),
    useServerConflictButton: $("#useServerConflictButton"),
    useLocalConflictButton: $("#useLocalConflictButton"),
    categoriesModal: $("#categoriesModal"),
    categoryList: $("#categoryList"),
    addCategoryButton: $("#addCategoryButton"),
    categoryEditorModal: $("#categoryEditorModal"),
    categoryForm: $("#categoryForm"),
    categoryEditorMode: $("#categoryEditorMode"),
    categoryEditorTitle: $("#categoryEditorTitle"),
    categoryIconPreview: $("#categoryIconPreview"),
    categoryPreviewName: $("#categoryPreviewName"),
    categoryName: $("#categoryName"),
    categoryColorOptions: $("#categoryColorOptions"),
    categoryColor: $("#categoryColor"),
    categoryColorHex: $("#categoryColorHex"),
    categoryIconMode: $("#categoryIconMode"),
    categoryPresetPanel: $("#categoryPresetPanel"),
    categoryDrawingPanel: $("#categoryDrawingPanel"),
    categoryImagePanel: $("#categoryImagePanel"),
    presetIconGrid: $("#presetIconGrid"),
    categoryDrawCanvas: $("#categoryDrawCanvas"),
    categoryDrawWidth: $("#categoryDrawWidth"),
    categoryDrawUndoButton: $("#categoryDrawUndoButton"),
    categoryDrawRedoButton: $("#categoryDrawRedoButton"),
    categoryDrawEraserButton: $("#categoryDrawEraserButton"),
    categoryDrawClearButton: $("#categoryDrawClearButton"),
    categoryIconUpload: $("#categoryIconUpload"),
    categoryUploadButton: $("#categoryUploadButton"),
    deleteCategoryButton: $("#deleteCategoryButton"),
    archiveCategoryButton: $("#archiveCategoryButton"),
    completeModal: $("#completeModal"),
    completeModalTask: $("#completeModalTask"),
    confirmCompleteButton: $("#confirmCompleteButton"),
    actionSheet: $("#actionSheet"),
    actionSheetTitle: $("#actionSheetTitle"),
    sheetTodayButton: $("#sheetTodayButton"),
    sheetTodayText: $("#sheetTodayText"),
    sheetEditButton: $("#sheetEditButton"),
    sheetCalendarButton: $("#sheetCalendarButton"),
    sheetCalendarText: $("#sheetCalendarText"),
    sheetDeleteButton: $("#sheetDeleteButton"),
    timeProgress: $("#timeProgress"),
    timeProgressLabel: $("#timeProgressLabel"),
    timeProgressFill: $("#timeProgressFill"),
    backupsModal: $("#backupsModal"),
    backupList: $("#backupList"),
    deletedTasksModal: $("#deletedTasksModal"),
    deletedTaskList: $("#deletedTaskList"),
    toast: $("#toast"),
    confettiField: $("#confettiField"),
  };

  let state = {
    mode: "server",
    serverUrl: "",
    token: "",
    user: null,
    tasks: {},
    tombstones: {},
    backups: {},
    serverBackups: [],
    settings: { ...DEFAULT_SETTINGS },
  };
  let authMode = "login";
  let connectingLocalTasks = false;
  let editingTaskId = null;
  let completingTaskId = null;
  let actionTaskId = null;
  let recurrenceDraft = null;
  let taskCategoryDraftId = null;
  let subtaskDraft = [];
  let editingCategoryId = null;
  let categoryDraft = null;
  let categoryDrawState = { strokes: [], redo: [], activeStroke: null, eraser: false };
  let completedOpen = false;
  let syncPromise = null;
  let syncTimer = null;
  let syncQueuedAfterCurrent = false;
  let toastTimer = null;
  let activeCategoryFilterId = "";
  let activeDueDateFilter = "";
  let calendarMonthCursor = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  let syncStatus = { mode: "local", label: "On this device" };
  let pendingSyncConflicts = null;
  let availableUpdate = null;
  let updateStatusMessage = "";

  function localDayKey(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function makeId() {
    if (globalThis.crypto?.randomUUID) {
      return `tsk_${globalThis.crypto.randomUUID().replaceAll("-", "")}`;
    }
    return `tsk_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
  }

  function makeSubtaskId() {
    if (globalThis.crypto?.randomUUID) {
      return `sub_${globalThis.crypto.randomUUID().replaceAll("-", "")}`;
    }
    return `sub_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
  }

  function now() {
    return Date.now();
  }

  function normalizeSubtasks(value) {
    if (!Array.isArray(value)) return [];
    const seen = new Set();
    const subtasks = [];
    for (const raw of value) {
      if (subtasks.length >= MAX_SUBTASKS) break;
      const id = typeof raw?.id === "string" ? raw.id : "";
      const title = typeof raw?.title === "string" ? raw.title.trim().slice(0, MAX_SUBTASK_TITLE_LENGTH) : "";
      if (!/^sub_[a-zA-Z0-9_-]{8,}$/.test(id) || !title || seen.has(id)) continue;
      seen.add(id);
      const completedAt = Number(raw?.completedAt);
      subtasks.push({ id, title, completedAt: Number.isFinite(completedAt) && completedAt > 0 ? completedAt : null });
    }
    return subtasks;
  }

  function cloneSubtasks(value) {
    return normalizeSubtasks(value).map((subtask) => ({ ...subtask }));
  }

  function normalizeColor(value, fallback) {
    return /^#[0-9a-f]{6}$/i.test(value || "") ? value.toLowerCase() : fallback;
  }

  function normalizeCategoryIcon(value = {}) {
    const type = ["preset", "drawing", "image"].includes(value.type) ? value.type : "preset";
    const preset = CATEGORY_ICON_PRESETS[value.value] ? value.value : "briefcase";
    const data = typeof value.data === "string"
      && value.data.length <= MAX_CATEGORY_ICON_DATA_LENGTH
      && /^data:image\/(?:png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(value.data)
      ? value.data
      : "";
    return { type, value: preset, data: type === "preset" ? "" : data };
  }

  function normalizeCategory(value) {
    const id = typeof value?.id === "string" ? value.id : "";
    const name = typeof value?.name === "string" ? value.name.trim().slice(0, 40) : "";
    if (!/^cat_[a-zA-Z0-9_-]{8,}$/.test(id) || !name) return null;
    const createdAt = Number(value.createdAt);
    const updatedAt = Number(value.updatedAt);
    return {
      id,
      name,
      color: normalizeColor(value.color, DEFAULT_SETTINGS.accent),
      icon: normalizeCategoryIcon(value.icon),
      archived: Boolean(value.archived),
      createdAt: Number.isFinite(createdAt) && createdAt > 0 ? createdAt : now(),
      updatedAt: Number.isFinite(updatedAt) && updatedAt > 0 ? updatedAt : now(),
    };
  }

  function categoryTypeRank(category) {
    const type = category?.icon?.type === "preset" ? category.icon.value : category?.icon?.type;
    const rank = CATEGORY_TYPE_ORDER.indexOf(type);
    return rank >= 0 ? rank : CATEGORY_TYPE_ORDER.length;
  }

  function sortCategories(categories) {
    return [...categories].sort((left, right) => {
      const rankDifference = categoryTypeRank(left) - categoryTypeRank(right);
      if (rankDifference) return rankDifference;
      return left.name.localeCompare(right.name);
    });
  }

  function normalizeCategories(value) {
    if (!Array.isArray(value)) return [];
    const categories = new Map();
    value.slice(0, MAX_CATEGORIES).forEach((raw) => {
      const category = normalizeCategory(raw);
      if (!category) return;
      const existing = categories.get(category.id);
      if (!existing || category.updatedAt >= existing.updatedAt) categories.set(category.id, category);
    });
    return sortCategories([...categories.values()]);
  }

  function normalizeUpdateManifestUrl(value) {
    const raw = String(value || "").trim();
    if (!raw) return "";
    try {
      const url = new URL(raw);
      return url.protocol === "https:" ? url.toString() : "";
    } catch {
      return "";
    }
  }

  function normalizeSettings(value = {}) {
    const accent = normalizeColor(value.accent, DEFAULT_SETTINGS.accent);
    const theme = ["dark", "light", "system"].includes(value.theme) ? value.theme : DEFAULT_SETTINGS.theme;
    const surfaceStyle = ["pill", "card", "list"].includes(value.surfaceStyle) ? value.surfaceStyle : DEFAULT_SETTINGS.surfaceStyle;
    const requestedOpacity = Number(value.surfaceOpacity);
    const requestedDailyMinutes = Number(value.dailyTimeTargetMinutes);
    const requestedCornerRadius = Number(value.cardCornerRadius);
    const backupFrequency = ["off", "daily", "weekly", "monthly"].includes(value.backupFrequency)
      ? value.backupFrequency
      : DEFAULT_SETTINGS.backupFrequency;
    const timeEstimatePosition = ["check", "title", "icon", "hidden"].includes(value.timeEstimatePosition)
      ? value.timeEstimatePosition
      : DEFAULT_SETTINGS.timeEstimatePosition;
    const syncConflictPolicy = ["latest", "ask", "preserve"].includes(value.syncConflictPolicy)
      ? value.syncConflictPolicy
      : DEFAULT_SETTINGS.syncConflictPolicy;
    return {
      accent,
      theme,
      surfaceStyle,
      surfaceOpacity: Number.isFinite(requestedOpacity) ? Math.min(1, Math.max(0, requestedOpacity)) : DEFAULT_SETTINGS.surfaceOpacity,
      groupCategories: Boolean(value.groupCategories),
      categories: normalizeCategories(value.categories),
      compactMode: Boolean(value.compactMode),
      showDescriptions: value.showDescriptions !== false,
      showSubtasks: value.showSubtasks !== false,
      showTodayTags: value.showTodayTags !== false,
      showCategoryTags: value.showCategoryTags !== false,
      showCategoryIcons: value.showCategoryIcons !== false,
      showCategoryCounts: value.showCategoryCounts !== false,
      cardCornerRadius: Number.isFinite(requestedCornerRadius)
        ? Math.min(28, Math.max(0, Math.round(requestedCornerRadius)))
        : DEFAULT_SETTINGS.cardCornerRadius,
      timeManagementEnabled: Boolean(value.timeManagementEnabled),
      dailyTimeTargetMinutes: Number.isFinite(requestedDailyMinutes)
        ? Math.min(1440, Math.max(60, Math.round(requestedDailyMinutes / 30) * 30))
        : DEFAULT_SETTINGS.dailyTimeTargetMinutes,
      timeEstimatePosition,
      backupFrequency,
      backupLastCreatedAt: Math.max(0, Number(value.backupLastCreatedAt) || 0),
      syncConflictPolicy,
      updateManifestUrl: normalizeUpdateManifestUrl(value.updateManifestUrl),
      updatedAt: Number(value.updatedAt) || 0,
    };
  }

  function normalizeBackup(raw) {
    const id = typeof raw?.id === "string" ? raw.id : "";
    const name = typeof raw?.name === "string" ? raw.name.slice(0, 140) : "";
    const csv = typeof raw?.csv === "string" && csvByteLength(raw.csv) <= MAX_BACKUP_BYTES ? raw.csv : "";
    const createdAt = Number(raw?.createdAt);
    if (!/^bkp_[a-zA-Z0-9_-]{8,}$/.test(id) || !name || !csv || !Number.isFinite(createdAt) || createdAt <= 0) return null;
    return { id, name, csv, createdAt };
  }

  function normalizeBackups(raw) {
    if (!raw || typeof raw !== "object") return {};
    const backups = {};
    Object.values(raw).forEach((candidate) => {
      const backup = normalizeBackup(candidate);
      if (backup) backups[backup.id] = backup;
    });
    const newest = Object.values(backups).sort((left, right) => right.createdAt - left.createdAt).slice(0, MAX_BACKUPS);
    return Object.fromEntries(newest.map((backup) => [backup.id, backup]));
  }

  function loadState() {
    try {
      const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (!stored || typeof stored !== "object") return;
      state = {
        mode: stored.mode === "local" ? "local" : "server",
        serverUrl: typeof stored.serverUrl === "string" ? stored.serverUrl : "",
        token: typeof stored.token === "string" ? stored.token : "",
        user: stored.user && typeof stored.user === "object" ? stored.user : null,
        tasks: stored.tasks && typeof stored.tasks === "object" ? stored.tasks : {},
        tombstones: stored.tombstones && typeof stored.tombstones === "object" ? stored.tombstones : {},
        backups: normalizeBackups(stored.backups),
        serverBackups: [],
        settings: normalizeSettings(stored.settings),
      };
    } catch {
      localStorage.removeItem(STORAGE_KEY);
    }
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function setAuthMessage(message = "", type = "") {
    elements.authMessage.textContent = message;
    elements.authMessage.className = `form-message ${type}`.trim();
  }

  function normalizeServerUrl(raw) {
    let value = String(raw || "").trim().replace(/\/$/, "");
    if (!value) throw new Error("Enter the server address first.");

    if (!/^https?:\/\//i.test(value)) {
      const looksLikeBareIp = /^\d{1,3}(?:\.\d{1,3}){3}(?::\d{1,5})?$/.test(value);
      value = looksLikeBareIp ? `http://${value}:8094` : `https://${value}`;
    }

    let url;
    try {
      url = new URL(value);
    } catch {
      throw new Error("Use a valid address, such as 100.x.x.x:8094 or https://server-name.");
    }
    if (!["http:", "https:"].includes(url.protocol)) {
      throw new Error("The server address must start with http or https.");
    }
    return url.toString().replace(/\/$/, "");
  }

  async function fetchApi(path, options = {}, serverUrl = state.serverUrl, token = state.token) {
    const headers = new Headers(options.headers || {});
    if (token) headers.set("Authorization", `Bearer ${token}`);
    if (options.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");

    const response = await fetch(`${serverUrl}${path}`, { ...options, headers });
    let payload = {};
    try {
      payload = await response.json();
    } catch {
      // The server should always send JSON on API routes, but keep the client failure readable.
    }
    if (!response.ok) {
      const error = new Error(payload.error || `The server returned ${response.status}.`);
      error.status = response.status;
      throw error;
    }
    return payload;
  }

  function showScreen(name) {
    const taskView = name === "tasks";
    elements.authScreen.classList.toggle("hidden", taskView);
    elements.taskScreen.classList.toggle("hidden", !taskView);
  }

  function isLocalMode() {
    return state.mode === "local";
  }

  function serverLabel(serverUrl) {
    try {
      return new URL(serverUrl).host;
    } catch {
      return "your server";
    }
  }

  function setAuthPresentation() {
    const connecting = connectingLocalTasks;
    elements.authTitle.textContent = connecting ? "Connect your server" : "Today";
    elements.authCopy.textContent = connecting
      ? "Sign in whenever your server is ready. The tasks on this phone will be added to your account."
      : "A simple list that follows you between your phone, browser, and server.";
    elements.useLocalButton.classList.toggle("hidden", connecting);
    elements.localOnlyHint.classList.toggle("hidden", connecting);
    elements.backToLocalButton.classList.toggle("hidden", !connecting);
  }

  function useLocalMode() {
    state.mode = "local";
    state.serverUrl = "";
    state.token = "";
    state.user = null;
    connectingLocalTasks = false;
    saveState();
    setAuthPresentation();
    applyAppearance();
    setAuthMessage("");
    showScreen("tasks");
    renderTasks();
    setSyncState("local", "On this device");
    toast("Local mode is ready. Tasks stay on this phone.");
  }

  function openServerConnection() {
    connectingLocalTasks = isLocalMode();
    setAuthMode("login");
    setAuthPresentation();
    closeModal(elements.settingsModal);
    showScreen("auth");
    elements.password.value = "";
    setAuthMessage(connectingLocalTasks ? "Sign in or create the first account. Your local tasks will be added after you connect." : "");
    window.setTimeout(() => elements.serverUrl.focus(), 30);
  }

  function returnToLocalTasks() {
    if (!isLocalMode()) return;
    connectingLocalTasks = false;
    setAuthPresentation();
    applyAppearance();
    setAuthMessage("");
    showScreen("tasks");
    setSyncState("local", "On this device");
  }

  function setModalScrollLock(locked) {
    document.body.style.overflow = locked ? "hidden" : "";
    document.documentElement.style.overflow = locked ? "hidden" : "";
  }

  function openModal(element) {
    element.classList.remove("hidden");
    setModalScrollLock(true);
    updateVisualViewport();
  }

  function closeModal(element) {
    element.classList.add("hidden");
    if (element === elements.taskModal) element.classList.remove("keyboard-open");
    if (!$(".modal-layer:not(.hidden)")) {
      setModalScrollLock(false);
    }
  }

  function closeAllModals() {
    $$(".modal-layer").forEach((element) => element.classList.add("hidden"));
    elements.taskModal.classList.remove("keyboard-open");
    setModalScrollLock(false);
  }

  function toast(message) {
    window.clearTimeout(toastTimer);
    elements.toast.textContent = message;
    elements.toast.classList.remove("hidden");
    toastTimer = window.setTimeout(() => elements.toast.classList.add("hidden"), 2600);
  }

  function effectiveTheme() {
    if (state.settings.theme !== "system") return state.settings.theme;
    return window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  }

  function syncConflictPolicyDescription(policy = state.settings.syncConflictPolicy) {
    if (policy === "ask") return "When the same task differs, review one change at a time before anything is overwritten.";
    if (policy === "preserve") return "Different versions stay available. A conflicting task becomes a clearly labeled recovered copy instead of being discarded.";
    return "The newest saved change replaces an older version of the same task.";
  }

  function externalHttpsUrl(value) {
    const raw = String(value || "").trim();
    if (!raw) return "";
    try {
      const url = new URL(raw);
      return url.protocol === "https:" ? url.toString() : "";
    } catch {
      return "";
    }
  }

  function renderUpdateControls() {
    const manifestUrl = state.settings.updateManifestUrl;
    const manifest = availableUpdate;
    const versionCode = Number(manifest?.versionCode);
    const appUrl = externalHttpsUrl(manifest?.apkUrl);
    const serverUrl = externalHttpsUrl(manifest?.zimaosPackageUrl);
    const appUpdateAvailable = Number.isFinite(versionCode) && versionCode > APP_VERSION_CODE && Boolean(appUrl);
    const serverUpdateAvailable = Boolean(serverUrl) && Number.isFinite(versionCode) && versionCode >= APP_VERSION_CODE;

    elements.downloadAppUpdateButton.classList.toggle("hidden", !appUpdateAvailable);
    elements.downloadServerUpdateButton.classList.toggle("hidden", !serverUpdateAvailable);
    elements.downloadAppUpdateButton.textContent = appUpdateAvailable ? `Update to ${manifest.versionName || `v${versionCode}`}` : "Update phone";

    if (!manifestUrl) {
      elements.updateStatus.textContent = "No GitHub release manifest is configured.";
      return;
    }
    if (updateStatusMessage) {
      elements.updateStatus.textContent = updateStatusMessage;
      return;
    }
    if (manifest) {
      elements.updateStatus.textContent = appUpdateAvailable
        ? `Today ${manifest.versionName || `v${versionCode}`} is ready to download.`
        : `This device is already on Today ${APP_VERSION_NAME}.`;
      return;
    }
    elements.updateStatus.textContent = "Ready to check this GitHub release feed.";
  }

  function updateSettingsControls() {
    const settings = state.settings;
    elements.customColor.value = settings.accent;
    elements.opacityValue.value = `${Math.round(settings.surfaceOpacity * 100)}%`;
    elements.surfaceOpacity.value = String(Math.round(settings.surfaceOpacity * 100));
    $$(".color-swatch").forEach((button) => button.classList.toggle("active", button.dataset.color.toLowerCase() === settings.accent.toLowerCase()));
    $$("[data-theme-choice]").forEach((button) => button.classList.toggle("active", button.dataset.themeChoice === settings.theme));
    $$("[data-shape-choice]").forEach((button) => button.classList.toggle("active", button.dataset.shapeChoice === settings.surfaceStyle));
    elements.appearancePreview.classList.remove("pill", "card", "list");
    elements.appearancePreview.classList.add(settings.surfaceStyle);
    elements.appearancePreview.dataset.compact = settings.compactMode ? "true" : "false";
    const showPreviewEstimate = settings.timeManagementEnabled && settings.timeEstimatePosition !== "hidden";
    elements.previewClusterHeading.classList.toggle("hidden", !settings.groupCategories);
    elements.previewClusterCount.classList.toggle("hidden", !settings.showCategoryCounts);
    elements.previewCategoryTag.classList.toggle("hidden", !settings.showCategoryTags);
    elements.previewTodayTag.classList.toggle("hidden", !settings.showTodayTags);
    elements.previewDescription.classList.toggle("hidden", !settings.showDescriptions);
    elements.previewSubtasks.classList.toggle("hidden", !settings.showSubtasks);
    elements.previewMeta.classList.toggle("hidden", !settings.showCategoryTags && !settings.showTodayTags);
    elements.previewCategoryIcon.classList.toggle("hidden", !settings.showCategoryIcons);
    elements.previewMarkerColumn.classList.toggle("hidden", !settings.showCategoryIcons && !(showPreviewEstimate && settings.timeEstimatePosition === "icon"));
    elements.previewIconTime.classList.toggle("hidden", !(showPreviewEstimate && settings.timeEstimatePosition === "icon"));
    elements.previewTitleTime.classList.toggle("hidden", !(showPreviewEstimate && settings.timeEstimatePosition === "title"));
    elements.previewCheckTime.classList.toggle("hidden", !(showPreviewEstimate && settings.timeEstimatePosition === "check"));
    elements.cardCornerControl.classList.toggle("hidden", settings.surfaceStyle !== "card");
    elements.cardCornerRadius.value = String(settings.cardCornerRadius);
    elements.cardCornerValue.value = String(settings.cardCornerRadius) + " px";
    elements.categoryCount.textContent = String(settings.categories.length);
    elements.groupCategories.checked = settings.groupCategories;
    elements.compactMode.checked = settings.compactMode;
    elements.showDescriptions.checked = settings.showDescriptions;
    elements.showSubtasks.checked = settings.showSubtasks;
    elements.showTodayTags.checked = settings.showTodayTags;
    elements.showCategoryTags.checked = settings.showCategoryTags;
    elements.showCategoryIcons.checked = settings.showCategoryIcons;
    elements.showCategoryCounts.checked = settings.showCategoryCounts;
    elements.timeManagementEnabled.checked = settings.timeManagementEnabled;
    elements.timeTargetControl.classList.toggle("hidden", !settings.timeManagementEnabled);
    elements.dailyTimeTargetHours.value = String(settings.dailyTimeTargetMinutes / 60);
    elements.timeEstimatePosition.value = settings.timeEstimatePosition;
    elements.backupFrequency.value = settings.backupFrequency;
    elements.syncConflictPolicy.value = settings.syncConflictPolicy;
    elements.syncConflictCopy.textContent = syncConflictPolicyDescription(settings.syncConflictPolicy);
    elements.resolveSyncConflictsButton.classList.toggle("hidden", !pendingSyncConflicts?.conflicts?.length);
    elements.updateManifestUrl.value = settings.updateManifestUrl;
    renderUpdateControls();
    elements.deletedTaskCount.textContent = String(deletedTaskRecords().length);
    const local = isLocalMode();
    elements.syncSettingsCopy.textContent = local
      ? "Stored only on this device. Connect your server whenever you are ready to sync."
      : `Syncing with ${serverLabel(state.serverUrl)}.`;
    elements.connectServerButton.textContent = local ? "Connect your server" : "Change server";
  }

  function applyAppearance() {
    const root = document.documentElement;
    root.dataset.theme = effectiveTheme();
    root.dataset.compact = state.settings.compactMode ? "true" : "false";
    root.style.setProperty("--accent", state.settings.accent);
    root.style.setProperty("--surface-opacity", String(state.settings.surfaceOpacity));
    root.style.setProperty("--card-radius", String(state.settings.cardCornerRadius) + "px");
    const themeColor = effectiveTheme() === "light" ? "#f7f7fb" : "#10111a";
    $("meta[name='theme-color']").setAttribute("content", themeColor);
    updateSettingsControls();
  }

  function updateSettings(changes) {
    state.settings = normalizeSettings({ ...state.settings, ...changes, updatedAt: now() });
    saveState();
    applyAppearance();
    renderTasks();
    scheduleSync();
  }

  function makeCategoryId() {
    if (globalThis.crypto?.randomUUID) {
      return `cat_${globalThis.crypto.randomUUID().replaceAll("-", "")}`;
    }
    return `cat_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
  }

  function getCategory(categoryId) {
    return state.settings.categories.find((category) => category.id === categoryId) || null;
  }

  function makePresetIcon(presetKey) {
    const preset = CATEGORY_ICON_PRESETS[presetKey] || CATEGORY_ICON_PRESETS.briefcase;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    preset.paths.forEach((definition) => {
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", definition);
      path.setAttribute("fill", "none");
      path.setAttribute("stroke", "currentColor");
      path.setAttribute("stroke-width", "1.9");
      path.setAttribute("stroke-linecap", "round");
      path.setAttribute("stroke-linejoin", "round");
      svg.append(path);
    });
    return svg;
  }

  function populateCategoryIcon(target, category, unassignedText = "") {
    target.replaceChildren();
    target.style.removeProperty("--category-color");
    target.classList.toggle("unassigned", !category);
    if (!category) {
      target.textContent = unassignedText;
      return;
    }
    target.style.setProperty("--category-color", category.color);
    if (category.icon?.data) {
      const image = document.createElement("img");
      image.src = category.icon.data;
      image.alt = "";
      target.append(image);
      return;
    }
    target.append(makePresetIcon(category.icon?.value));
  }

  function makeCategoryIcon(category, className = "category-icon", unassignedText = "") {
    const icon = document.createElement("span");
    icon.className = className;
    icon.setAttribute("aria-hidden", "true");
    populateCategoryIcon(icon, category, unassignedText);
    return icon;
  }

  function updateTaskCategoryControl() {
    const category = getCategory(taskCategoryDraftId);
    populateCategoryIcon(elements.taskCategoryIcon, category, "+");
    elements.taskCategoryLabel.textContent = category ? category.name : "No category";
  }

  function updateVisualViewport() {
    const viewport = window.visualViewport;
    const visibleHeight = Math.round(viewport?.height || window.innerHeight);
    const obscured = Math.max(0, window.innerHeight - visibleHeight - (viewport?.offsetTop || 0));
    document.documentElement.style.setProperty("--visual-viewport-height", `${visibleHeight}px`);
    elements.taskModal.classList.toggle("keyboard-open", !elements.taskModal.classList.contains("hidden") && obscured > 110);
  }

  function categoryIconDescription(category) {
    if (category.icon?.type === "image") return "Image icon";
    if (category.icon?.type === "drawing") return "Custom drawing";
    return CATEGORY_ICON_PRESETS[category.icon?.value]?.label || "Preset icon";
  }

  function renderCategoryList() {
    const categories = sortCategories(state.settings.categories);
    if (!categories.length) {
      const empty = document.createElement("p");
      empty.className = "category-list-empty";
      empty.textContent = "No categories yet. Add one for work, home, errands, or anything else you want to recognize at a glance.";
      elements.categoryList.replaceChildren(empty);
      return;
    }

    const fragment = document.createDocumentFragment();
    categories.forEach((category) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "category-list-item";
      button.style.setProperty("--category-color", category.color);
      button.append(makeCategoryIcon(category));
      const copy = document.createElement("span");
      copy.className = "category-list-item-copy";
      const name = document.createElement("strong");
      name.textContent = category.name;
      const detail = document.createElement("small");
      detail.textContent = category.archived ? `${categoryIconDescription(category)} · Archived` : categoryIconDescription(category);
      copy.append(name, detail);
      const arrow = document.createElement("span");
      arrow.className = "category-group-count";
      arrow.textContent = "›";
      button.append(copy, arrow);
      button.addEventListener("click", () => openCategoryEditor(category));
      fragment.append(button);
    });
    elements.categoryList.replaceChildren(fragment);
  }

  function openCategoriesModal() {
    renderCategoryList();
    openModal(elements.categoriesModal);
  }

  function createTaskCategoryChoice(category, selected) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "category-choice-button";
    button.classList.toggle("active", selected);
    if (category) button.style.setProperty("--category-color", category.color);
    button.append(makeCategoryIcon(category, "category-icon", "+"));
    const copy = document.createElement("span");
    copy.className = "category-choice-copy";
    const name = document.createElement("strong");
    name.textContent = category ? category.name : "No category";
    const detail = document.createElement("small");
    detail.textContent = category ? categoryIconDescription(category) : "Keep this task ungrouped";
    copy.append(name, detail);
    const check = document.createElement("span");
    check.className = "category-choice-check";
    check.textContent = selected ? "✓" : "";
    button.append(copy, check);
    button.addEventListener("click", () => {
      taskCategoryDraftId = category?.id || null;
      updateTaskCategoryControl();
      closeModal(elements.taskCategoryModal);
    });
    return button;
  }

  function renderTaskCategoryChoices() {
    const fragment = document.createDocumentFragment();
    fragment.append(createTaskCategoryChoice(null, !taskCategoryDraftId));
    const search = elements.categorySearch.value.trim().toLocaleLowerCase();
    sortCategories(state.settings.categories)
      .filter((category) => !category.archived || category.id === taskCategoryDraftId)
      .filter((category) => !search || category.name.toLocaleLowerCase().includes(search))
      .forEach((category) => {
      fragment.append(createTaskCategoryChoice(category, category.id === taskCategoryDraftId));
      });
    elements.taskCategoryChoices.replaceChildren(fragment);
  }

  function openTaskCategoryModal() {
    elements.categorySearch.value = "";
    renderTaskCategoryChoices();
    openModal(elements.taskCategoryModal);
  }

  function freshCategoryDraft() {
    const timestamp = now();
    return {
      id: "",
      name: "",
      color: DEFAULT_SETTINGS.accent,
      icon: { type: "preset", value: "briefcase", data: "" },
      archived: false,
      createdAt: timestamp,
      updatedAt: timestamp,
    };
  }

  function renderPresetIconGrid() {
    const fragment = document.createDocumentFragment();
    Object.entries(CATEGORY_ICON_PRESETS)
      .sort(([left], [right]) => CATEGORY_TYPE_ORDER.indexOf(left) - CATEGORY_TYPE_ORDER.indexOf(right))
      .forEach(([key, preset]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "preset-icon-button";
      button.title = preset.label;
      button.setAttribute("aria-label", preset.label);
      button.classList.toggle("active", categoryDraft?.icon?.type === "preset" && categoryDraft.icon.value === key);
      button.style.setProperty("--category-color", categoryDraft?.color || DEFAULT_SETTINGS.accent);
      button.append(makePresetIcon(key));
      button.addEventListener("click", () => {
        categoryDraft.icon = { type: "preset", value: key, data: "" };
        updateCategoryEditor();
      });
      fragment.append(button);
      });
    elements.presetIconGrid.replaceChildren(fragment);
  }

  function updateCategoryEditorPreview() {
    const name = categoryDraft?.name?.trim() || "New category";
    elements.categoryPreviewName.textContent = name;
    populateCategoryIcon(elements.categoryIconPreview, categoryDraft);
  }

  function updateCategoryEditor() {
    if (!categoryDraft) return;
    elements.categoryName.value = categoryDraft.name;
    elements.categoryColor.value = categoryDraft.color;
    elements.categoryColorHex.value = categoryDraft.color.toUpperCase();
    $$("[data-category-color]").forEach((button) => button.classList.toggle("active", button.dataset.categoryColor.toLowerCase() === categoryDraft.color.toLowerCase()));
    const type = categoryDraft.icon.type;
    $$("[data-icon-mode]").forEach((button) => button.classList.toggle("active", button.dataset.iconMode === type));
    elements.categoryPresetPanel.classList.toggle("hidden", type !== "preset");
    elements.categoryDrawingPanel.classList.toggle("hidden", type !== "drawing");
    elements.categoryImagePanel.classList.toggle("hidden", type !== "image");
    renderPresetIconGrid();
    updateCategoryEditorPreview();
    if (type === "drawing") {
      prepareDrawingCanvas();
      setCategoryDrawEraser(categoryDrawState.eraser);
    }
  }

  function setCategoryIconMode(type) {
    if (!categoryDraft || !["preset", "drawing", "image"].includes(type)) return;
    const previousType = categoryDraft.icon.type;
    const previousData = categoryDraft.icon.data;
    categoryDraft.icon = {
      type,
      value: categoryDraft.icon.value || "briefcase",
      data: type === previousType ? previousData : "",
    };
    if (type !== previousType) {
      categoryDrawState = { strokes: [], redo: [], activeStroke: null, baseImage: null, initialized: false, source: "", eraser: false };
    }
    updateCategoryEditor();
  }

  function setCategoryColor(raw) {
    if (!categoryDraft) return;
    categoryDraft.color = normalizeColor(raw, categoryDraft.color);
    updateCategoryEditor();
  }

  function openCategoryEditor(category = null) {
    editingCategoryId = category?.id || null;
    categoryDraft = category
      ? { ...category, icon: { ...category.icon } }
      : freshCategoryDraft();
    categoryDrawState = { strokes: [], redo: [], activeStroke: null, baseImage: null, eraser: false };
    elements.categoryEditorMode.textContent = category ? "EDIT CATEGORY" : "NEW CATEGORY";
    elements.categoryEditorTitle.textContent = category ? "Refine this category" : "Make it recognizable";
    elements.deleteCategoryButton.classList.toggle("hidden", !category);
    elements.archiveCategoryButton.classList.toggle("hidden", !category);
    elements.archiveCategoryButton.textContent = category?.archived ? "Restore category" : "Archive category";
    updateCategoryEditor();
    openModal(elements.categoryEditorModal);
  }

  function saveCategory(event) {
    event.preventDefault();
    const name = elements.categoryName.value.trim();
    if (!name) {
      elements.categoryName.focus();
      toast("Give the category a name first.");
      return;
    }
    if (!categoryDraft) return;
    const icon = normalizeCategoryIcon(categoryDraft.icon);
    if ((icon.type === "drawing" || icon.type === "image") && !icon.data) {
      toast(icon.type === "drawing" ? "Draw an icon or choose a preset." : "Choose an image or use a preset icon.");
      return;
    }
    const timestamp = now();
    const category = {
      id: editingCategoryId || makeCategoryId(),
      name: name.slice(0, 40),
      color: normalizeColor(categoryDraft.color, DEFAULT_SETTINGS.accent),
      icon,
      archived: Boolean(categoryDraft.archived),
      createdAt: categoryDraft.createdAt || timestamp,
      updatedAt: timestamp,
    };
    const categories = [...state.settings.categories];
    const existingIndex = categories.findIndex((item) => item.id === category.id);
    if (existingIndex >= 0) {
      categories[existingIndex] = category;
    } else {
      if (categories.length >= MAX_CATEGORIES) {
        toast(`Keep it to ${MAX_CATEGORIES} categories or fewer.`);
        return;
      }
      categories.push(category);
    }
    updateSettings({ categories });
    closeModal(elements.categoryEditorModal);
    renderCategoryList();
    updateTaskCategoryControl();
    toast(existingIndex >= 0 ? "Category updated." : "Category added.");
  }

  function deleteCategory() {
    const category = getCategory(editingCategoryId);
    if (!category) return;
    const confirmed = window.confirm(`Delete ${category.name}? Tasks in this category will become uncategorized.`);
    if (!confirmed) return;
    const timestamp = now();
    Object.values(state.tasks).forEach((task) => {
      if (task.categoryId === category.id) {
        task.categoryId = null;
        task.updatedAt = timestamp;
      }
    });
    updateSettings({ categories: state.settings.categories.filter((item) => item.id !== category.id) });
    if (taskCategoryDraftId === category.id) taskCategoryDraftId = null;
    closeModal(elements.categoryEditorModal);
    renderCategoryList();
    updateTaskCategoryControl();
    toast("Category deleted.");
  }

  function archiveCategory() {
    const category = getCategory(editingCategoryId);
    if (!category) return;
    const timestamp = now();
    const archived = !category.archived;
    const categories = state.settings.categories.map((item) => item.id === category.id
      ? { ...item, archived, updatedAt: timestamp }
      : item);
    updateSettings({ categories });
    closeModal(elements.categoryEditorModal);
    renderCategoryList();
    updateTaskCategoryControl();
    toast(archived ? "Category archived. Existing tasks keep it." : "Category restored.");
  }

  function drawingContext() {
    return elements.categoryDrawCanvas.getContext("2d");
  }

  function drawCategoryStroke(context, stroke) {
    if (!stroke?.points?.length) return;
    context.save();
    context.globalCompositeOperation = stroke.erase ? "destination-out" : "source-over";
    context.strokeStyle = stroke.color;
    context.fillStyle = stroke.color;
    context.lineWidth = stroke.width;
    context.lineCap = "round";
    context.lineJoin = "round";
    if (stroke.points.length === 1) {
      const [point] = stroke.points;
      context.beginPath();
      context.arc(point.x, point.y, stroke.width / 2, 0, Math.PI * 2);
      context.fill();
    } else {
      context.beginPath();
      context.moveTo(stroke.points[0].x, stroke.points[0].y);
      stroke.points.slice(1).forEach((point) => context.lineTo(point.x, point.y));
      context.stroke();
    }
    context.restore();
  }

  function redrawCategoryCanvas() {
    const canvas = elements.categoryDrawCanvas;
    const context = drawingContext();
    context.clearRect(0, 0, canvas.width, canvas.height);
    if (categoryDrawState.baseImage) context.drawImage(categoryDrawState.baseImage, 0, 0, canvas.width, canvas.height);
    categoryDrawState.strokes.forEach((stroke) => drawCategoryStroke(context, stroke));
    drawCategoryStroke(context, categoryDrawState.activeStroke);
  }

  function prepareDrawingCanvas() {
    if (!categoryDraft || categoryDraft.icon.type !== "drawing") return;
    const source = categoryDraft.icon.data || "";
    if (categoryDrawState.initialized && categoryDrawState.source === source) {
      redrawCategoryCanvas();
      return;
    }
    categoryDrawState = { strokes: [], redo: [], activeStroke: null, baseImage: null, initialized: true, source, eraser: false };
    if (!source) {
      redrawCategoryCanvas();
      return;
    }
    const image = new Image();
    image.onload = () => {
      if (categoryDraft?.icon?.type !== "drawing" || categoryDrawState.source !== source) return;
      categoryDrawState.baseImage = image;
      redrawCategoryCanvas();
    };
    image.onerror = () => redrawCategoryCanvas();
    image.src = source;
  }

  function canvasPoint(event) {
    const canvas = elements.categoryDrawCanvas;
    const bounds = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - bounds.left) * (canvas.width / bounds.width),
      y: (event.clientY - bounds.top) * (canvas.height / bounds.height),
    };
  }

  function captureDrawingIcon() {
    if (!categoryDraft || categoryDraft.icon.type !== "drawing") return;
    const source = elements.categoryDrawCanvas;
    const savedCanvas = document.createElement("canvas");
    savedCanvas.width = 192;
    savedCanvas.height = 192;
    savedCanvas.getContext("2d").drawImage(source, 0, 0, savedCanvas.width, savedCanvas.height);
    const data = savedCanvas.toDataURL("image/png");
    if (data.length > MAX_CATEGORY_ICON_DATA_LENGTH) {
      toast("That drawing is too detailed to sync. Use a simpler icon.");
      return;
    }
    categoryDraft.icon = { ...categoryDraft.icon, data };
    categoryDrawState.source = data;
    updateCategoryEditorPreview();
  }

  function beginCategoryDrawing(event) {
    if (!categoryDraft || categoryDraft.icon.type !== "drawing") return;
    event.preventDefault();
    const canvas = elements.categoryDrawCanvas;
    canvas.setPointerCapture?.(event.pointerId);
    categoryDrawState.activeStroke = {
      points: [canvasPoint(event)],
      color: categoryDraft.color,
      width: Number(elements.categoryDrawWidth.value) || 9,
      erase: Boolean(categoryDrawState.eraser),
    };
    redrawCategoryCanvas();
  }

  function continueCategoryDrawing(event) {
    if (!categoryDrawState.activeStroke) return;
    event.preventDefault();
    categoryDrawState.activeStroke.points.push(canvasPoint(event));
    redrawCategoryCanvas();
  }

  function finishCategoryDrawing(event) {
    if (!categoryDrawState.activeStroke) return;
    event?.preventDefault();
    categoryDrawState.strokes.push(categoryDrawState.activeStroke);
    categoryDrawState.activeStroke = null;
    categoryDrawState.redo = [];
    redrawCategoryCanvas();
    captureDrawingIcon();
  }

  function undoCategoryDrawing() {
    const stroke = categoryDrawState.strokes.pop();
    if (!stroke) return;
    categoryDrawState.redo.push(stroke);
    redrawCategoryCanvas();
    captureDrawingIcon();
  }

  function redoCategoryDrawing() {
    const stroke = categoryDrawState.redo.pop();
    if (!stroke) return;
    categoryDrawState.strokes.push(stroke);
    redrawCategoryCanvas();
    captureDrawingIcon();
  }

  function clearCategoryDrawing() {
    if (!categoryDraft) return;
    categoryDrawState = { strokes: [], redo: [], activeStroke: null, baseImage: null, initialized: true, source: "", eraser: false };
    categoryDraft.icon = { ...categoryDraft.icon, data: "" };
    redrawCategoryCanvas();
    setCategoryDrawEraser(false);
    updateCategoryEditorPreview();
  }

  function setCategoryDrawEraser(enabled) {
    categoryDrawState.eraser = Boolean(enabled);
    elements.categoryDrawEraserButton.classList.toggle("active", categoryDrawState.eraser);
    elements.categoryDrawEraserButton.setAttribute("aria-pressed", String(categoryDrawState.eraser));
    elements.categoryDrawCanvas.classList.toggle("erasing", categoryDrawState.eraser);
  }

  function readImageFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Could not read that image."));
      reader.onload = () => resolve(reader.result);
      reader.readAsDataURL(file);
    });
  }

  function loadImage(source) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error("Could not use that image."));
      image.src = source;
    });
  }

  async function setCategoryImage(file) {
    if (!file) return;
    try {
      if (!file.type.startsWith("image/")) throw new Error("Choose an image file.");
      if (file.size > 8 * 1024 * 1024) throw new Error("Choose an image smaller than 8 MB.");
      const source = await readImageFile(file);
      const image = await loadImage(source);
      const canvas = document.createElement("canvas");
      const maximum = 96;
      const scale = Math.min(maximum / image.naturalWidth, maximum / image.naturalHeight, 1);
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
      let data = canvas.toDataURL("image/jpeg", 0.85);
      if (data.length > MAX_CATEGORY_ICON_DATA_LENGTH) {
        const smaller = document.createElement("canvas");
        smaller.width = Math.max(1, Math.round(canvas.width * 0.72));
        smaller.height = Math.max(1, Math.round(canvas.height * 0.72));
        smaller.getContext("2d").drawImage(canvas, 0, 0, smaller.width, smaller.height);
        data = smaller.toDataURL("image/jpeg", 0.7);
      }
      if (data.length > MAX_CATEGORY_ICON_DATA_LENGTH) throw new Error("That image is too detailed. Try a simpler one.");
      categoryDraft.icon = { type: "image", value: categoryDraft.icon.value || "briefcase", data };
      updateCategoryEditor();
      toast("Category image ready.");
    } catch (error) {
      toast(error.message || "Could not use that image.");
    } finally {
      elements.categoryIconUpload.value = "";
    }
  }

  function formatDate(dayKey) {
    if (!dayKey) return "";
    const [year, month, day] = dayKey.split("-").map(Number);
    const date = new Date(year, month - 1, day, 12);
    return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(date);
  }

  function formatTodayLine() {
    return new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" }).format(new Date()).toUpperCase();
  }

  function recurrenceInterval(value) {
    const parsed = Number.parseInt(value, 10);
    return Number.isFinite(parsed) ? Math.min(365, Math.max(1, parsed)) : 1;
  }

  function recurrenceUnit(frequency, interval = 1) {
    const base = {
      daily: "day",
      weekly: "week",
      monthly: "month",
      yearly: "year",
    }[frequency] || "time";
    return interval === 1 ? base : `${base}s`;
  }

  function validDayKey(value) {
    return /^\d{4}-\d{2}-\d{2}$/.test(value || "");
  }

  function taskScheduleDate(task) {
    if (validDayKey(task?.dueDate)) return task.dueDate;
    if (validDayKey(task?.repeatNextDate)) return task.repeatNextDate;
    return null;
  }

  function normalizeCustomRecurrenceDates(value) {
    if (!Array.isArray(value)) return [];
    return [...new Set(value.filter(validDayKey))].sort().slice(0, MAX_CUSTOM_RECURRENCE_DATES);
  }

  function normalizeWeekdays(value) {
    if (!Array.isArray(value)) return [];
    return [...new Set(value.map(Number).filter((day) => Number.isInteger(day) && day >= 0 && day <= 6))].sort((left, right) => left - right);
  }

  function normalizeDayOfMonth(value, fallback = null) {
    const day = Number.parseInt(value, 10);
    if (!Number.isFinite(day)) return fallback;
    return Math.min(31, Math.max(1, day));
  }

  function normalizeMonth(value, fallback = null) {
    const month = Number.parseInt(value, 10);
    if (!Number.isFinite(month)) return fallback;
    return Math.min(12, Math.max(1, month));
  }

  function normalizeOrdinal(value) {
    const ordinal = Number.parseInt(value, 10);
    return [1, 2, 3, 4, -1].includes(ordinal) ? ordinal : 1;
  }

  function normalizeRecurrence(value) {
    if (!value) return null;
    if (value.frequency === "custom") {
      const dates = normalizeCustomRecurrenceDates(value.dates);
      return dates.length ? { frequency: "custom", dates } : null;
    }
    if (!["daily", "weekly", "monthly", "yearly"].includes(value.frequency)) return null;
    const frequency = value.frequency;
    const interval = recurrenceInterval(value.interval);
    if (frequency === "weekly") {
      return {
        frequency,
        interval,
        weekdays: normalizeWeekdays(value.weekdays),
        anchorDate: validDayKey(value.anchorDate) ? value.anchorDate : null,
      };
    }
    if (frequency === "monthly") {
      const mode = value.mode === "ordinal" ? "ordinal" : "day";
      return mode === "ordinal"
        ? { frequency, interval, mode, ordinal: normalizeOrdinal(value.ordinal), weekday: normalizeWeekdays([value.weekday])[0] ?? 0 }
        : { frequency, interval, mode, day: normalizeDayOfMonth(value.day) };
    }
    if (frequency === "yearly") {
      return {
        frequency,
        interval,
        month: normalizeMonth(value.month),
        day: normalizeDayOfMonth(value.day),
      };
    }
    return { frequency, interval };
  }

  function cloneRecurrence(value) {
    const recurrence = normalizeRecurrence(value);
    if (!recurrence) return null;
    if (recurrence.frequency === "custom") return { ...recurrence, dates: [...recurrence.dates] };
    if (recurrence.frequency === "weekly") return { ...recurrence, weekdays: [...recurrence.weekdays] };
    return { ...recurrence };
  }

  function formatMonthDay(month, day) {
    if (!month || !day) return "";
    return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" })
      .format(new Date(2028, month - 1, Math.min(day, new Date(2028, month, 0).getDate()), 12));
  }

  function recurrenceText(recurrence) {
    const normalized = normalizeRecurrence(recurrence);
    if (!normalized) return "Does not repeat";
    if (normalized.frequency === "custom") {
      return "Legacy custom schedule";
    }
    const every = normalized.interval === 1 ? "Repeats " : "Repeats every " + normalized.interval + " ";
    if (normalized.frequency === "daily") {
      return normalized.interval === 1 ? "Repeats daily" : every + recurrenceUnit("daily", normalized.interval);
    }
    if (normalized.frequency === "weekly") {
      const days = normalized.weekdays.map((day) => WEEKDAY_SHORT_LABELS[day]).join(", ");
      const label = normalized.interval === 1 ? "Repeats weekly" : every + recurrenceUnit("weekly", normalized.interval);
      return label + (days ? " on " + days : "");
    }
    if (normalized.frequency === "monthly") {
      const label = normalized.interval === 1 ? "Repeats monthly" : every + recurrenceUnit("monthly", normalized.interval);
      if (normalized.mode === "ordinal") {
        return label + " on the "
          + ORDINAL_LABELS[normalized.ordinal] + " " + WEEKDAY_LABELS[normalized.weekday];
      }
      return label
        + (normalized.day ? " on day " + normalized.day : "");
    }
    const date = formatMonthDay(normalized.month, normalized.day);
    const label = normalized.interval === 1 ? "Repeats yearly" : every + recurrenceUnit("yearly", normalized.interval);
    return label + (date ? " on " + date : "");
  }

  function timeEstimateIndex(minutes) {
    const index = TIME_ESTIMATE_OPTIONS.indexOf(Number(minutes));
    return index >= 0 ? index + 1 : 0;
  }

  function timeEstimateMinutes() {
    return TIME_ESTIMATE_SLIDER_OPTIONS[Number(elements.timeEstimate.value)] || null;
  }

  function formatDuration(minutes) {
    const wholeHours = Math.floor(minutes / 60);
    const remainder = minutes % 60;
    if (!wholeHours) return `${remainder} min`;
    if (!remainder) return wholeHours >= 12 ? "12 hr+" : `${wholeHours} hr`;
    return `${wholeHours} hr ${remainder} min`;
  }

  function updateTimeEstimateControl() {
    const minutes = timeEstimateMinutes();
    elements.timeEstimateLabel.value = minutes ? formatDuration(minutes) : "No estimate";
  }

  function dueLabel(task) {
    const today = localDayKey();
    if (task.dueDate === today) return "Due today";
    if (task.dueDate) return `Due ${formatDate(task.dueDate)}`;
    if (task.repeatNextDate === today) return "Scheduled today";
    if (task.repeatNextDate && task.repeatNextDate < today) return "Scheduled earlier";
    if (task.manualTodayFor === today) return "In Today";
    return "";
  }

  function isInToday(task) {
    const today = localDayKey();
    return task.dueDate === today || task.manualTodayFor === today || Boolean(task.repeatNextDate && task.repeatNextDate <= today);
  }

  function sortTasks(left, right) {
    const leftDue = taskScheduleDate(left) || "9999-12-31";
    const rightDue = taskScheduleDate(right) || "9999-12-31";
    if (leftDue !== rightDue) return leftDue.localeCompare(rightDue);
    return left.createdAt - right.createdAt;
  }

  function svgCheck() {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", "m5 12 4.2 4.2L19 6.5");
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", "currentColor");
    path.setAttribute("stroke-width", "2.5");
    path.setAttribute("stroke-linecap", "round");
    path.setAttribute("stroke-linejoin", "round");
    svg.append(path);
    return svg;
  }

  function svgMore() {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    [5, 12, 19].forEach((cy) => {
      const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      circle.setAttribute("cx", "12");
      circle.setAttribute("cy", String(cy));
      circle.setAttribute("r", "1.6");
      circle.setAttribute("fill", "currentColor");
      svg.append(circle);
    });
    return svg;
  }

  function svgPlus() {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", "M12 5v14M5 12h14");
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", "currentColor");
    path.setAttribute("stroke-width", "2");
    path.setAttribute("stroke-linecap", "round");
    svg.append(path);
    return svg;
  }

  function makeChip(text, className = "") {
    const chip = document.createElement("span");
    chip.className = `meta-chip ${className}`.trim();
    chip.textContent = text;
    return chip;
  }

  function addLongPress(target, taskId) {
    let timer = null;
    let startX = 0;
    let startY = 0;
    const cancel = () => {
      if (timer) window.clearTimeout(timer);
      timer = null;
    };

    target.addEventListener("pointerdown", (event) => {
      if (event.button && event.button !== 0) return;
      startX = event.clientX;
      startY = event.clientY;
      cancel();
      timer = window.setTimeout(() => {
        timer = null;
        navigator.vibrate?.(20);
        openActionSheet(taskId);
      }, 560);
    });
    target.addEventListener("pointerup", cancel);
    target.addEventListener("pointercancel", cancel);
    target.addEventListener("pointerleave", cancel);
    target.addEventListener("pointermove", (event) => {
      if (Math.abs(event.clientX - startX) > 10 || Math.abs(event.clientY - startY) > 10) cancel();
    });
    target.addEventListener("contextmenu", (event) => {
      event.preventDefault();
      openActionSheet(taskId);
    });
  }

  function createTaskCard(task) {
    const card = document.createElement("article");
    card.className = `task-card ${state.settings.surfaceStyle}${task.completedAt ? " completed" : ""}`;
    card.dataset.taskId = task.id;
    addLongPress(card, task.id);

    const category = getCategory(task.categoryId);
    const marker = document.createElement("button");
    marker.type = "button";
    marker.className = "category-marker";
    marker.setAttribute("aria-label", category ? `Change category for ${task.title.split("\n")[0] || "task"}` : "Set task category");
    marker.title = category ? category.name : "Set category";
    populateCategoryIcon(marker, category, "+");
    marker.addEventListener("pointerdown", (event) => event.stopPropagation());
    marker.addEventListener("click", (event) => {
      event.stopPropagation();
      openTaskModal(task);
    });
    const markerColumn = document.createElement("div");
    markerColumn.className = "task-marker-column";
    if (!category || state.settings.showCategoryIcons) markerColumn.append(marker);

    const check = document.createElement("button");
    check.type = "button";
    check.className = `check-button${task.completedAt ? " completed" : ""}`;
    check.setAttribute("aria-label", task.completedAt ? "Completed" : "Complete task");
    check.title = task.completedAt ? "Completed" : "Complete task";
    check.append(svgCheck());
    if (!task.completedAt) {
      check.addEventListener("click", (event) => {
        event.stopPropagation();
        promptComplete(task.id);
      });
    } else {
      check.disabled = true;
    }
    const completionColumn = document.createElement("div");
    completionColumn.className = "task-completion-column";
    completionColumn.append(check);

    const showEstimate = state.settings.timeManagementEnabled
      && state.settings.timeEstimatePosition !== "hidden"
      && TIME_ESTIMATE_OPTIONS.includes(task.estimatedMinutes);
    const makeEstimate = () => {
      if (!showEstimate) return null;
      const estimate = document.createElement("span");
      estimate.className = "task-time-label";
      estimate.textContent = formatDuration(task.estimatedMinutes);
      return estimate;
    };
    if (state.settings.timeEstimatePosition === "icon") {
      const estimate = makeEstimate();
      if (estimate) markerColumn.append(estimate);
    }
    if (state.settings.timeEstimatePosition === "check") {
      const estimate = makeEstimate();
      if (estimate) completionColumn.append(estimate);
    }

    const content = document.createElement("div");
    content.className = "task-content";
    const titleButton = document.createElement("button");
    titleButton.type = "button";
    titleButton.className = "task-title-button";
    titleButton.setAttribute("aria-label", "Expand or collapse task");
    titleButton.setAttribute("aria-expanded", "false");
    const title = document.createElement("div");
    title.className = "task-title";
    title.textContent = task.title;
    titleButton.append(title);
    titleButton.addEventListener("click", (event) => {
      event.stopPropagation();
      card.classList.toggle("expanded");
      titleButton.setAttribute("aria-expanded", String(card.classList.contains("expanded")));
    });
    content.append(titleButton);
    if (state.settings.timeEstimatePosition === "title") {
      const estimate = makeEstimate();
      if (estimate) content.append(estimate);
    }

    if (state.settings.showDescriptions && task.description) {
      const description = document.createElement("p");
      description.className = "task-description";
      description.textContent = task.description;
      content.append(description);
    }

    const subtasks = normalizeSubtasks(task.subtasks);
    if (state.settings.showSubtasks && subtasks.length) {
      const subtaskList = document.createElement("div");
      subtaskList.className = "task-subtasks";
      subtasks.forEach((subtask) => {
        const row = document.createElement("div");
        row.className = `task-subtask-row${subtask.completedAt ? " completed" : ""}`;
        const subtaskCheck = document.createElement("button");
        subtaskCheck.type = "button";
        subtaskCheck.className = `task-subtask-check${subtask.completedAt ? " completed" : ""}`;
        subtaskCheck.setAttribute("aria-label", subtask.completedAt ? `Completed: ${subtask.title}` : `Complete sub-task: ${subtask.title}`);
        subtaskCheck.title = subtask.completedAt ? "Completed" : "Complete sub-task";
        subtaskCheck.append(svgCheck());
        subtaskCheck.addEventListener("pointerdown", (event) => event.stopPropagation());
        if (task.completedAt) {
          subtaskCheck.disabled = true;
        } else {
          subtaskCheck.addEventListener("click", (event) => {
            event.stopPropagation();
            toggleTaskSubtask(task.id, subtask.id);
          });
        }
        const subtaskTitle = document.createElement("span");
        subtaskTitle.className = "task-subtask-title";
        subtaskTitle.textContent = subtask.title;
        row.append(subtaskCheck, subtaskTitle);
        subtaskList.append(row);
      });
      content.append(subtaskList);
    }

    const metadata = document.createElement("div");
    metadata.className = "task-meta";
    if (category && state.settings.showCategoryTags) {
      const categoryChip = makeChip(category.name, "category");
      categoryChip.style.setProperty("--category-color", category.color);
      metadata.append(categoryChip);
    }
    if (task.completedAt) {
      metadata.append(makeChip("Completed", "today"));
    } else {
      const label = dueLabel(task);
      const todayOnlyLabel = label === "Due today" || label === "In Today";
      if (label && (state.settings.showTodayTags || !todayOnlyLabel)) {
        metadata.append(makeChip(label, isInToday(task) ? "today" : ""));
      }
      if (task.recurrence?.frequency) metadata.append(makeChip(recurrenceText(task.recurrence), "repeat"));
    }
    if (metadata.childElementCount) content.append(metadata);

    const more = document.createElement("button");
    more.type = "button";
    more.className = "task-more-button";
    more.setAttribute("aria-label", "Task actions");
    more.title = "Task actions";
    more.append(svgMore());
    more.addEventListener("click", (event) => {
      event.stopPropagation();
      openActionSheet(task.id);
    });

    if (markerColumn.childElementCount) card.append(markerColumn);
    card.append(content, more, completionColumn);
    return card;
  }

  function toggleTaskSubtask(taskId, subtaskId) {
    const task = state.tasks[taskId];
    if (!task || task.completedAt) return;
    const subtasks = cloneSubtasks(task.subtasks);
    const subtask = subtasks.find((candidate) => candidate.id === subtaskId);
    if (!subtask) return;
    subtask.completedAt = subtask.completedAt ? null : now();
    task.subtasks = subtasks;
    task.updatedAt = now();
    saveState();
    renderTasks();
    scheduleSync();
    maybeCreateScheduledBackup();
  }

  function renderList(element, tasks) {
    if (!state.settings.groupCategories || tasks.length < 2) {
      element.replaceChildren(...tasks.map(createTaskCard));
      return;
    }

    const groups = new Map();
    tasks.forEach((task) => {
      const category = getCategory(task.categoryId);
      const key = category ? category.id : "__uncategorized__";
      const current = groups.get(key) || { category, tasks: [] };
      current.tasks.push(task);
      groups.set(key, current);
    });
    const orderedGroups = [...groups.values()].sort((left, right) => {
      if (!left.category) return 1;
      if (!right.category) return -1;
      const rankDifference = categoryTypeRank(left.category) - categoryTypeRank(right.category);
      return rankDifference || left.category.name.localeCompare(right.category.name);
    });
    const fragment = document.createDocumentFragment();
    orderedGroups.forEach((group) => {
      const cluster = document.createElement("section");
      cluster.className = "task-category-cluster";
      const heading = document.createElement("div");
      heading.className = "task-category-heading";
      heading.append(makeCategoryIcon(group.category, "category-icon", "•"));
      const label = document.createElement("span");
      label.textContent = group.category ? group.category.name : "Uncategorized";
      const count = document.createElement("span");
      count.className = "category-group-count";
      count.textContent = String(group.tasks.length);
      const actions = document.createElement("span");
      actions.className = "task-category-actions";
      if (state.settings.showCategoryCounts) actions.append(count);
      if (group.category) {
        const add = document.createElement("button");
        add.type = "button";
        add.className = "category-add-task-button";
        add.setAttribute("aria-label", "Add a task to " + group.category.name);
        add.title = "Add a task to " + group.category.name;
        add.append(svgPlus());
        add.addEventListener("click", (event) => {
          event.stopPropagation();
          openTaskModal(null, { categoryId: group.category.id });
        });
        actions.append(add);
      }
      heading.append(label, actions);
      const list = document.createElement("div");
      list.className = "task-list";
      list.append(...group.tasks.map(createTaskCard));
      cluster.append(heading, list);
      fragment.append(cluster);
    });
    element.replaceChildren(fragment);
  }

  function taskMatchesActiveFilters(task) {
    if (activeCategoryFilterId === "__uncategorized__" && getCategory(task.categoryId)) return false;
    if (activeCategoryFilterId && activeCategoryFilterId !== "__uncategorized__" && task.categoryId !== activeCategoryFilterId) return false;
    if (activeDueDateFilter && taskScheduleDate(task) !== activeDueDateFilter) return false;
    return true;
  }

  function activeFilterLabel() {
    const labels = [];
    if (activeCategoryFilterId === "__uncategorized__") labels.push("Uncategorized");
    if (activeCategoryFilterId && activeCategoryFilterId !== "__uncategorized__") {
      labels.push(getCategory(activeCategoryFilterId)?.name || "Category");
    }
    if (activeDueDateFilter) labels.push(formatDate(activeDueDateFilter));
    return labels.join(" · ");
  }

  function renderTaskFilterBanner() {
    const label = activeFilterLabel();
    elements.taskFilterBanner.classList.toggle("hidden", !label);
    elements.taskFilterText.textContent = label ? `Showing: ${label}` : "";
  }

  function setCategoryFilter(categoryId) {
    activeCategoryFilterId = activeCategoryFilterId === categoryId ? "" : categoryId;
    renderTasks();
  }

  function setDueDateFilter(dayKey) {
    activeDueDateFilter = activeDueDateFilter === dayKey ? "" : dayKey;
    renderTasks();
  }

  function calendarMonthLabel(date) {
    return new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric" }).format(date);
  }

  function renderDesktopCategoryFilters(incompleteTasks) {
    elements.desktopAllTaskCount.textContent = String(incompleteTasks.length);
    elements.desktopUncategorizedCount.textContent = String(incompleteTasks.filter((task) => !getCategory(task.categoryId)).length);
    elements.desktopAllTasksButton.classList.toggle("active", !activeCategoryFilterId && !activeDueDateFilter);
    elements.desktopUncategorizedButton.classList.toggle("active", activeCategoryFilterId === "__uncategorized__");

    const fragment = document.createDocumentFragment();
    sortCategories(state.settings.categories)
      .filter((category) => !category.archived)
      .forEach((category) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "desktop-filter-button desktop-category-filter";
        button.classList.toggle("active", activeCategoryFilterId === category.id);
        button.style.setProperty("--category-color", category.color);
        button.append(makeCategoryIcon(category, "desktop-category-icon"));
        const label = document.createElement("span");
        label.className = "desktop-filter-label";
        label.textContent = category.name;
        const count = document.createElement("span");
        count.className = "desktop-filter-count";
        count.textContent = String(incompleteTasks.filter((task) => task.categoryId === category.id).length);
        button.append(label, count);
        button.addEventListener("click", () => setCategoryFilter(category.id));
        fragment.append(button);
      });
    elements.desktopCategoryList.replaceChildren(fragment);
  }

  function renderDesktopCalendar(incompleteTasks) {
    const year = calendarMonthCursor.getFullYear();
    const month = calendarMonthCursor.getMonth();
    const firstWeekday = new Date(year, month, 1, 12).getDay();
    const daysInMonth = new Date(year, month + 1, 0, 12).getDate();
    const today = localDayKey();
    elements.desktopCalendarMonth.textContent = calendarMonthLabel(calendarMonthCursor);

    const dueCounts = new Map();
    incompleteTasks.forEach((task) => {
      const scheduleDate = taskScheduleDate(task);
      if (!scheduleDate) return;
      dueCounts.set(scheduleDate, (dueCounts.get(scheduleDate) || 0) + 1);
    });

    const fragment = document.createDocumentFragment();
    const cellCount = Math.ceil((firstWeekday + daysInMonth) / 7) * 7;
    for (let index = 0; index < cellCount; index += 1) {
      const day = index - firstWeekday + 1;
      if (day < 1 || day > daysInMonth) {
        const spacer = document.createElement("span");
        spacer.className = "desktop-calendar-empty";
        spacer.setAttribute("aria-hidden", "true");
        fragment.append(spacer);
        continue;
      }
      const dayKey = dayKeyFromParts(year, month + 1, day);
      const dueCount = dueCounts.get(dayKey) || 0;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "desktop-calendar-day";
      button.classList.toggle("today", dayKey === today);
      button.classList.toggle("selected", dayKey === activeDueDateFilter);
      button.classList.toggle("has-tasks", dueCount > 0);
      button.setAttribute("aria-label", `${formatDate(dayKey)}${dueCount ? `, ${dueCount} task${dueCount === 1 ? "" : "s"} due` : ""}`);
      const dayNumber = document.createElement("span");
      dayNumber.textContent = String(day);
      button.append(dayNumber);
      if (dueCount) {
        const badge = document.createElement("small");
        badge.textContent = dueCount > 9 ? "9+" : String(dueCount);
        button.append(badge);
      }
      button.addEventListener("click", () => setDueDateFilter(dayKey));
      fragment.append(button);
    }
    elements.desktopCalendarGrid.replaceChildren(fragment);
  }

  function renderDesktopSyncPanel() {
    const local = isLocalMode();
    const syncing = syncStatus.mode === "syncing";
    const reviewing = syncStatus.mode === "review";
    elements.desktopSyncTitle.textContent = local ? "On this device" : syncStatus.label;
    elements.desktopSyncCopy.textContent = local
      ? "Connect your server whenever you are ready to keep this list in sync."
      : `Connected to ${serverLabel(state.serverUrl)}. Changes save here first, then sync automatically.`;
    elements.desktopSyncButton.textContent = local ? "Connect server" : reviewing ? "Review changes" : syncing ? "Syncing…" : "Sync now";
    elements.desktopSyncButton.disabled = false;
    elements.desktopDeletedTaskCount.textContent = String(deletedTaskRecords().length);
  }

  function renderDesktopSidebar(allTasks, incompleteTasks) {
    if (activeCategoryFilterId && activeCategoryFilterId !== "__uncategorized__" && !getCategory(activeCategoryFilterId)) {
      activeCategoryFilterId = "";
    }
    renderTaskFilterBanner();
    renderDesktopCategoryFilters(incompleteTasks);
    renderDesktopCalendar(incompleteTasks);
    renderDesktopSyncPanel();
  }

  function renderTasks() {
    elements.dateLine.textContent = formatTodayLine();
    if (activeCategoryFilterId && activeCategoryFilterId !== "__uncategorized__" && !getCategory(activeCategoryFilterId)) {
      activeCategoryFilterId = "";
    }
    const allTasks = Object.values(state.tasks).filter((task) => task && !state.tombstones[task.id]);
    const allIncomplete = allTasks.filter((task) => !task.completedAt);
    const tasks = allTasks.filter(taskMatchesActiveFilters);
    const incomplete = tasks.filter((task) => !task.completedAt);
    const todayTasks = incomplete.filter(isInToday).sort(sortTasks);
    const allTaskRows = incomplete.filter((task) => !isInToday(task)).sort(sortTasks);
    const completedTasks = tasks.filter((task) => task.completedAt).sort((left, right) => right.completedAt - left.completedAt);

    renderTimeProgress(todayTasks);
    renderList(elements.todayList, todayTasks);
    renderList(elements.allList, allTaskRows);
    renderList(elements.completedList, completedTasks);
    elements.todayEmpty.classList.toggle("hidden", todayTasks.length > 0);
    elements.allEmpty.classList.toggle("hidden", allTaskRows.length > 0);
    elements.todayCount.textContent = String(todayTasks.length);
    elements.allCount.textContent = String(allTaskRows.length);
    elements.completedCount.textContent = String(completedTasks.length);
    elements.completedSection.classList.toggle("hidden", completedTasks.length === 0);
    elements.completedList.classList.toggle("hidden", !completedOpen);
    elements.completedToggle.setAttribute("aria-expanded", String(completedOpen));
    renderDesktopSidebar(allTasks, allIncomplete);
  }

  function renderTimeProgress(todayTasks) {
    const enabled = state.settings.timeManagementEnabled;
    elements.timeProgress.classList.toggle("hidden", !enabled);
    elements.desktopTimePanel.classList.toggle("hidden", !enabled);
    if (!enabled) return;
    const plannedMinutes = todayTasks.reduce((sum, task) => sum + (TIME_ESTIMATE_OPTIONS.includes(task.estimatedMinutes) ? task.estimatedMinutes : 0), 0);
    const targetMinutes = state.settings.dailyTimeTargetMinutes;
    const percent = targetMinutes ? Math.min(100, Math.round((plannedMinutes / targetMinutes) * 100)) : 0;
    elements.timeProgressLabel.textContent = `${formatDuration(plannedMinutes)} of ${formatDuration(targetMinutes)} planned`;
    elements.timeProgressFill.style.width = `${percent}%`;
    elements.timeProgress.classList.toggle("over-limit", plannedMinutes > targetMinutes);
    elements.desktopTimeTitle.textContent = `${formatDuration(plannedMinutes)} planned`;
    elements.desktopTimeCopy.textContent = `${formatDuration(plannedMinutes)} of ${formatDuration(targetMinutes)} planned today`;
    elements.desktopTimeFill.style.width = `${percent}%`;
    elements.desktopTimePanel.classList.toggle("over-limit", plannedMinutes > targetMinutes);
  }

  function setDueControlsVisible() {
    elements.dueControls.classList.toggle("hidden", !elements.dueEnabled.checked);
  }

  function setRepeatControlsVisible() {
    elements.repeatControls.classList.toggle("hidden", !elements.repeatEnabled.checked);
    elements.recurrenceSummary.textContent = elements.repeatEnabled.checked
      ? (recurrenceDraft ? recurrenceText(recurrenceDraft) : "Choose a repeat schedule")
      : "Choose a repeat schedule";
  }

  function scheduleSourceDate() {
    if (elements.dueEnabled.checked && validDayKey(elements.dueDate.value)) return elements.dueDate.value;
    const existingRepeatDate = state.tasks[editingTaskId]?.repeatNextDate;
    return validDayKey(existingRepeatDate) ? existingRepeatDate : localDayKey();
  }

  function dayParts(dayKey) {
    const [year, month, day] = String(dayKey || "").split("-").map(Number);
    return { year, month, day };
  }

  function dayKeyFromParts(year, month, day) {
    return String(year).padStart(4, "0") + "-" + String(month).padStart(2, "0") + "-" + String(day).padStart(2, "0");
  }

  function weekdayForDayKey(dayKey) {
    const parts = dayParts(dayKey);
    return new Date(parts.year, parts.month - 1, parts.day, 12).getDay();
  }

  function ordinalForDayKey(dayKey) {
    const parts = dayParts(dayKey);
    const daysInMonth = new Date(parts.year, parts.month, 0).getDate();
    return parts.day + 7 > daysInMonth ? -1 : Math.min(4, Math.floor((parts.day - 1) / 7) + 1);
  }

  function renderTaskSubtaskEditor() {
    const fragment = document.createDocumentFragment();
    if (!subtaskDraft.length) {
      const empty = document.createElement("p");
      empty.className = "subtask-editor-empty";
      empty.textContent = "No sub-tasks yet.";
      fragment.append(empty);
    }
    subtaskDraft.forEach((subtask) => {
      const row = document.createElement("div");
      row.className = `subtask-editor-row${subtask.completedAt ? " completed" : ""}`;

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.className = "subtask-editor-check";
      checkbox.checked = Boolean(subtask.completedAt);
      checkbox.setAttribute("aria-label", `Complete ${subtask.title}`);
      checkbox.addEventListener("change", () => {
        subtask.completedAt = checkbox.checked ? now() : null;
        row.classList.toggle("completed", checkbox.checked);
      });

      const title = document.createElement("input");
      title.type = "text";
      title.maxLength = MAX_SUBTASK_TITLE_LENGTH;
      title.value = subtask.title;
      title.setAttribute("aria-label", "Sub-task name");
      title.addEventListener("input", () => {
        subtask.title = title.value.slice(0, MAX_SUBTASK_TITLE_LENGTH);
      });

      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "subtask-remove-button";
      remove.setAttribute("aria-label", `Remove ${subtask.title}`);
      remove.title = "Remove sub-task";
      remove.textContent = "×";
      remove.addEventListener("click", () => {
        subtaskDraft = subtaskDraft.filter((candidate) => candidate.id !== subtask.id);
        renderTaskSubtaskEditor();
      });

      row.append(checkbox, title, remove);
      fragment.append(row);
    });
    elements.taskSubtaskList.replaceChildren(fragment);
  }

  function addSubtaskDraft() {
    const title = elements.newSubtaskTitle.value.trim().slice(0, MAX_SUBTASK_TITLE_LENGTH);
    if (!title) {
      toast("Write the sub-task first.");
      return;
    }
    if (subtaskDraft.length >= MAX_SUBTASKS) {
      toast(`A task can have up to ${MAX_SUBTASKS} sub-tasks.`);
      return;
    }
    subtaskDraft.push({ id: makeSubtaskId(), title, completedAt: null });
    elements.newSubtaskTitle.value = "";
    renderTaskSubtaskEditor();
  }

  function openTaskModal(task = null, options = {}) {
    closeModal(elements.actionSheet);
    editingTaskId = task?.id || null;
    recurrenceDraft = normalizeRecurrence(task?.recurrence);
    const preferredCategoryId = task?.categoryId || options.categoryId || null;
    taskCategoryDraftId = getCategory(preferredCategoryId) ? preferredCategoryId : null;
    elements.taskModeLabel.textContent = task ? "EDIT TASK" : "NEW TASK";
    elements.taskModalTitle.textContent = task ? "Make a change" : "What needs doing?";
    elements.taskTitle.value = task?.title || "";
    elements.taskDescription.value = task?.description || "";
    subtaskDraft = cloneSubtasks(task?.subtasks);
    elements.newSubtaskTitle.value = "";
    renderTaskSubtaskEditor();
    elements.timeEstimateRow.classList.toggle("hidden", !state.settings.timeManagementEnabled);
    elements.timeEstimate.value = String(timeEstimateIndex(task?.estimatedMinutes));
    updateTimeEstimateControl();
    elements.dueEnabled.checked = Boolean(task?.dueDate);
    elements.dueDate.value = task?.dueDate || localDayKey();
    elements.repeatEnabled.checked = Boolean(recurrenceDraft);
    elements.deleteTaskButton.classList.toggle("hidden", !task);
    updateTaskCategoryControl();
    setDueControlsVisible();
    setRepeatControlsVisible();
    openModal(elements.taskModal);
    window.setTimeout(() => {
      elements.taskModal.querySelector(".task-modal-card")?.scrollTo({ top: 0, behavior: "auto" });
      updateVisualViewport();
    }, 30);
  }

  function openRecurrenceModal() {
    const selectedFrequency = ["daily", "weekly", "monthly", "yearly"].includes(recurrenceDraft?.frequency)
      ? recurrenceDraft.frequency
      : "none";
    const sourceDate = scheduleSourceDate();
    const parts = dayParts(sourceDate);
    $$("input[name='recurrence']").forEach((input) => {
      input.checked = input.value === selectedFrequency;
    });
    elements.recurrenceInterval.value = String(recurrenceDraft?.interval || 1);
    setWeeklyDayChoices(recurrenceDraft?.frequency === "weekly" && recurrenceDraft.weekdays.length
      ? recurrenceDraft.weekdays
      : [weekdayForDayKey(sourceDate)]);
    elements.monthlyRecurrenceMode.value = recurrenceDraft?.frequency === "monthly" ? recurrenceDraft.mode : "day";
    elements.monthlyDay.value = String(recurrenceDraft?.frequency === "monthly" && recurrenceDraft.mode === "day" && recurrenceDraft.day
      ? recurrenceDraft.day
      : parts.day);
    elements.monthlyOrdinal.value = String(recurrenceDraft?.frequency === "monthly" && recurrenceDraft.mode === "ordinal"
      ? recurrenceDraft.ordinal
      : ordinalForDayKey(sourceDate));
    elements.monthlyWeekday.value = String(recurrenceDraft?.frequency === "monthly" && recurrenceDraft.mode === "ordinal"
      ? recurrenceDraft.weekday
      : weekdayForDayKey(sourceDate));
    const yearlyMonth = recurrenceDraft?.frequency === "yearly" && recurrenceDraft.month ? recurrenceDraft.month : parts.month;
    const yearlyDay = recurrenceDraft?.frequency === "yearly" && recurrenceDraft.day ? recurrenceDraft.day : parts.day;
    elements.yearlyRecurrenceDate.value = dayKeyFromParts(parts.year, yearlyMonth, yearlyDay);
    updateRecurrenceIntervalControl(selectedFrequency);
    openModal(elements.recurrenceModal);
  }

  function selectedRecurrenceFrequency() {
    return $("input[name='recurrence']:checked")?.value || "none";
  }

  function updateRecurrenceIntervalControl(frequency = selectedRecurrenceFrequency()) {
    const interval = recurrenceInterval(elements.recurrenceInterval.value);
    elements.recurrenceInterval.value = String(interval);
    elements.recurrenceIntervalRow.classList.toggle("hidden", frequency === "none");
    elements.weeklyRecurrenceRow.classList.toggle("hidden", frequency !== "weekly");
    elements.monthlyRecurrenceRow.classList.toggle("hidden", frequency !== "monthly");
    elements.yearlyRecurrenceRow.classList.toggle("hidden", frequency !== "yearly");
    elements.recurrenceIntervalUnit.textContent = recurrenceUnit(frequency, interval);
    updateMonthlyRecurrenceControls();
  }

  function setWeeklyDayChoices(days) {
    const selectedDays = new Set(normalizeWeekdays(days));
    elements.weeklyDayChoices.querySelectorAll("[data-weekday]").forEach((button) => {
      const selected = selectedDays.has(Number(button.dataset.weekday));
      button.classList.toggle("active", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
  }

  function selectedWeeklyDays() {
    return normalizeWeekdays([...elements.weeklyDayChoices.querySelectorAll("[data-weekday].active")]
      .map((button) => button.dataset.weekday));
  }

  function updateMonthlyRecurrenceControls() {
    const ordinal = elements.monthlyRecurrenceMode.value === "ordinal";
    elements.monthlyDayRow.classList.toggle("hidden", ordinal);
    elements.monthlyOrdinalRow.classList.toggle("hidden", !ordinal);
  }

  function recurrenceFromControls() {
    const frequency = selectedRecurrenceFrequency();
    if (frequency === "none") return null;
    const interval = recurrenceInterval(elements.recurrenceInterval.value);
    if (frequency === "daily") return { frequency, interval };
    if (frequency === "weekly") {
      const weekdays = selectedWeeklyDays();
      if (!weekdays.length) {
        toast("Choose at least one day of the week.");
        return undefined;
      }
      return {
        frequency,
        interval,
        weekdays,
        anchorDate: scheduleSourceDate(),
      };
    }
    if (frequency === "monthly") {
      const mode = elements.monthlyRecurrenceMode.value === "ordinal" ? "ordinal" : "day";
      if (mode === "ordinal") {
        return {
          frequency,
          interval,
          mode,
          ordinal: normalizeOrdinal(elements.monthlyOrdinal.value),
          weekday: normalizeWeekdays([elements.monthlyWeekday.value])[0] ?? 0,
        };
      }
      return { frequency, interval, mode, day: normalizeDayOfMonth(elements.monthlyDay.value, 1) };
    }
    const date = elements.yearlyRecurrenceDate.value;
    if (!validDayKey(date)) {
      toast("Choose the month and day for the yearly schedule.");
      return undefined;
    }
    const parts = dayParts(date);
    return { frequency, interval, month: parts.month, day: parts.day };
  }

  function createOrUpdateTask(event) {
    event.preventDefault();
    if (elements.newSubtaskTitle.value.trim()) addSubtaskDraft();
    const title = elements.taskTitle.value.trim();
    if (!title) {
      elements.taskTitle.focus();
      toast("Give the task a name first.");
      return;
    }
    const hasDueDate = elements.dueEnabled.checked;
    const dueDate = hasDueDate ? elements.dueDate.value : null;
    if (hasDueDate && !dueDate) {
      elements.dueDate.focus();
      toast("Choose a due date or turn it off.");
      return;
    }

    const hasRepeat = elements.repeatEnabled.checked;
    const recurrence = hasRepeat ? cloneRecurrence(recurrenceDraft) : null;
    if (hasRepeat && !recurrence) {
      toast("Choose how this task repeats.");
      openRecurrenceModal();
      return;
    }

    const existing = editingTaskId ? state.tasks[editingTaskId] : null;
    const timestamp = now();
    const today = localDayKey();
    const task = {
      id: existing?.id || makeId(),
      title,
      description: elements.taskDescription.value.trim(),
      subtasks: cloneSubtasks(subtaskDraft),
      dueDate,
      categoryId: getCategory(taskCategoryDraftId) ? taskCategoryDraftId : null,
      // A due-dated task is useful in today's working list immediately, even when the
      // deadline itself is later. The pin naturally expires after the current day.
      manualTodayFor: dueDate ? today : existing?.manualTodayFor || null,
      recurrence,
      repeatNextDate: recurrence && !dueDate
        ? (validDayKey(existing?.repeatNextDate) ? existing.repeatNextDate : today)
        : null,
      estimatedMinutes: state.settings.timeManagementEnabled ? timeEstimateMinutes() : existing?.estimatedMinutes || null,
      createdAt: existing?.createdAt || timestamp,
      updatedAt: timestamp,
      completedAt: existing?.completedAt || null,
    };
    state.tasks[task.id] = task;
    delete state.tombstones[task.id];
    saveState();
    closeModal(elements.taskModal);
    renderTasks();
    scheduleSync();
    maybeCreateScheduledBackup();
    toast(existing ? "Task updated." : "Task added.");
  }

  function daysInMonth(year, month) {
    return new Date(year, month, 0).getDate();
  }

  function calendarWeekIndex(dayKey) {
    const parts = dayParts(dayKey);
    const date = new Date(parts.year, parts.month - 1, parts.day, 12);
    date.setDate(date.getDate() - date.getDay());
    return Math.floor(date.getTime() / 604800000);
  }

  function ordinalWeekdayDate(year, month, ordinal, weekday) {
    const totalDays = daysInMonth(year, month);
    if (ordinal === -1) {
      const lastWeekday = new Date(year, month - 1, totalDays, 12).getDay();
      return totalDays - ((lastWeekday - weekday + 7) % 7);
    }
    const firstWeekday = new Date(year, month - 1, 1, 12).getDay();
    const date = 1 + ((weekday - firstWeekday + 7) % 7) + ((ordinal - 1) * 7);
    return date > totalDays ? ordinalWeekdayDate(year, month, -1, weekday) : date;
  }

  function nextOccurrence(dayKey, recurrence) {
    const normalized = normalizeRecurrence(recurrence);
    if (!normalized || !validDayKey(dayKey)) return null;
    const { year, month, day } = dayParts(dayKey);
    if (normalized.frequency === "custom") {
      return normalized.dates.find((date) => date > dayKey) || null;
    }
    const interval = recurrenceInterval(normalized.interval);
    if (normalized.frequency === "daily") {
      return localDayKey(new Date(year, month - 1, day + interval, 12));
    }
    if (normalized.frequency === "weekly") {
      const weekdays = normalized.weekdays;
      if (!weekdays.length) {
        return localDayKey(new Date(year, month - 1, day + (7 * interval), 12));
      }
      const anchor = normalized.anchorDate || dayKey;
      const anchorWeek = calendarWeekIndex(anchor);
      const maximumDays = (7 * interval) + 14;
      for (let offset = 1; offset <= maximumDays; offset += 1) {
        const candidate = new Date(year, month - 1, day + offset, 12);
        const candidateKey = localDayKey(candidate);
        if (weekdays.includes(candidate.getDay()) && (calendarWeekIndex(candidateKey) - anchorWeek) % interval === 0) {
          return candidateKey;
        }
      }
      return null;
    }
    if (normalized.frequency === "monthly") {
      const targetIndex = (year * 12) + (month - 1) + interval;
      const targetYear = Math.floor(targetIndex / 12);
      const targetMonth = (targetIndex % 12) + 1;
      const targetDay = normalized.mode === "ordinal"
        ? ordinalWeekdayDate(targetYear, targetMonth, normalized.ordinal, normalized.weekday)
        : Math.min(normalized.day || day, daysInMonth(targetYear, targetMonth));
      return localDayKey(new Date(targetYear, targetMonth - 1, targetDay, 12));
    }
    if (normalized.frequency === "yearly") {
      const targetYear = year + interval;
      const targetMonth = normalized.month || month;
      const targetDay = Math.min(normalized.day || day, daysInMonth(targetYear, targetMonth));
      return localDayKey(new Date(targetYear, targetMonth - 1, targetDay, 12));
    }
    return null;
  }

  function promptComplete(taskId) {
    const task = state.tasks[taskId];
    if (!task || task.completedAt) return;
    completingTaskId = taskId;
    elements.completeModalTask.textContent = task.title;
    openModal(elements.completeModal);
  }

  function launchConfetti() {
    const colors = [state.settings.accent, "#37c785", "#f3bf4c", "#ed6a77", "#ffffff"];
    const fragment = document.createDocumentFragment();
    for (let index = 0; index < 38; index += 1) {
      const piece = document.createElement("span");
      const horizontal = (Math.random() - 0.5) * 580;
      const vertical = 140 + Math.random() * 480;
      piece.className = "confetti-piece";
      piece.style.setProperty("--x", `${horizontal}px`);
      piece.style.setProperty("--y", `${vertical}px`);
      piece.style.setProperty("--rotation", `${(Math.random() - 0.5) * 960}deg`);
      piece.style.setProperty("--piece-color", colors[index % colors.length]);
      piece.style.animationDelay = `${Math.random() * 100}ms`;
      fragment.append(piece);
    }
    elements.confettiField.replaceChildren(fragment);
    window.setTimeout(() => elements.confettiField.replaceChildren(), 1250);
  }

  function completeTask() {
    const task = state.tasks[completingTaskId];
    if (!task) return;
    const timestamp = now();
    task.completedAt = timestamp;
    task.updatedAt = timestamp;

    if (task.recurrence?.frequency) {
      const currentOccurrence = taskScheduleDate(task) || localDayKey();
      const nextOccurrenceDate = nextOccurrence(currentOccurrence, task.recurrence);
      if (nextOccurrenceDate) {
        const next = {
          id: makeId(),
          title: task.title,
          description: task.description || "",
          subtasks: cloneSubtasks(task.subtasks).map((subtask) => ({ ...subtask, completedAt: null })),
          dueDate: task.dueDate ? nextOccurrenceDate : null,
          categoryId: task.categoryId || null,
          manualTodayFor: null,
          recurrence: cloneRecurrence(task.recurrence),
          repeatNextDate: task.dueDate ? null : nextOccurrenceDate,
          estimatedMinutes: task.estimatedMinutes || null,
          createdAt: timestamp,
          updatedAt: timestamp,
          completedAt: null,
        };
        state.tasks[next.id] = next;
      }
    }

    saveState();
    closeModal(elements.completeModal);
    launchConfetti();
    renderTasks();
    scheduleSync();
    maybeCreateScheduledBackup();
    toast(task.recurrence?.frequency ? "Done. The next one is ready." : "Task completed.");
    completingTaskId = null;
  }

  function openActionSheet(taskId) {
    const task = state.tasks[taskId];
    if (!task) return;
    actionTaskId = taskId;
    const today = localDayKey();
    elements.actionSheetTitle.textContent = task.title.split("\n")[0] || "Task";
    if (task.manualTodayFor === today) {
      elements.sheetTodayButton.disabled = false;
      elements.sheetTodayText.textContent = "Remove from Today";
    } else if (task.dueDate === today) {
      elements.sheetTodayButton.disabled = true;
      elements.sheetTodayText.textContent = "Due today";
    } else if (task.repeatNextDate && task.repeatNextDate <= today) {
      elements.sheetTodayButton.disabled = true;
      elements.sheetTodayText.textContent = "Scheduled today";
    } else {
      elements.sheetTodayButton.disabled = false;
      elements.sheetTodayText.textContent = "Add to Today";
    }
    elements.sheetCalendarButton.disabled = false;
    elements.sheetCalendarText.textContent = "Add to Google Calendar";
    openModal(elements.actionSheet);
  }

  function calendarEventRange(task) {
    const now = new Date();
    const start = new Date(now.getTime() + (60 * 60 * 1000));
    start.setSeconds(0, 0);
    const today = localDayKey(now);
    if (validDayKey(task.dueDate) && task.dueDate > today) {
      const [year, month, day] = task.dueDate.split("-").map(Number);
      start.setFullYear(year, month - 1, day);
    }
    const durationMinutes = TIME_ESTIMATE_OPTIONS.includes(task.estimatedMinutes) ? task.estimatedMinutes : 60;
    const end = new Date(start.getTime() + (durationMinutes * 60 * 1000));
    return { start: start.getTime(), end: end.getTime() };
  }

  function addTaskToGoogleCalendar() {
    const task = state.tasks[actionTaskId];
    if (!task) return;
    const { start, end } = calendarEventRange(task);
    const category = getCategory(task.categoryId);
    const description = [
      task.description,
      category ? `Category: ${category.name}` : "",
      task.dueDate ? `Due date: ${formatDate(task.dueDate)}` : "",
      TIME_ESTIMATE_OPTIONS.includes(task.estimatedMinutes) ? `Estimated time: ${formatDuration(task.estimatedMinutes)}` : "",
    ].filter(Boolean).join("\n\n");
    if (window.TodayAndroid?.openCalendarEvent) {
      window.TodayAndroid.openCalendarEvent(task.title, description, start, end);
      closeModal(elements.actionSheet);
      return;
    }
    const calendarDate = (timestamp) => {
      const date = new Date(timestamp);
      return String(date.getFullYear())
        + String(date.getMonth() + 1).padStart(2, "0")
        + String(date.getDate()).padStart(2, "0")
        + "T"
        + String(date.getHours()).padStart(2, "0")
        + String(date.getMinutes()).padStart(2, "0")
        + "00";
    };
    const parameters = new URLSearchParams({
      action: "TEMPLATE",
      text: task.title,
      dates: calendarDate(start) + "/" + calendarDate(end),
      details: description,
    });
    window.open(`https://calendar.google.com/calendar/render?${parameters.toString()}`, "_blank", "noopener");
    closeModal(elements.actionSheet);
  }

  function toggleManualToday() {
    const task = state.tasks[actionTaskId];
    if (!task || elements.sheetTodayButton.disabled) return;
    const today = localDayKey();
    task.manualTodayFor = task.manualTodayFor === today ? null : today;
    task.updatedAt = now();
    saveState();
    closeModal(elements.actionSheet);
    renderTasks();
    scheduleSync();
    maybeCreateScheduledBackup();
    toast(task.manualTodayFor ? "Added to Today." : "Removed from Today.");
  }

  function deleteTask(taskId, feedback = true) {
    const task = state.tasks[taskId];
    if (!task) return;
    const timestamp = now();
    delete state.tasks[taskId];
    state.tombstones[taskId] = {
      id: taskId,
      updatedAt: timestamp,
      snapshot: {
        ...task,
        recurrence: cloneRecurrence(task.recurrence),
        subtasks: cloneSubtasks(task.subtasks),
      },
    };
    saveState();
    closeAllModals();
    renderTasks();
    scheduleSync();
    maybeCreateScheduledBackup();
    if (feedback) toast("Task deleted. Restore it from Settings if you need it back.");
  }

  function deletedTaskRecords() {
    return Object.values(state.tombstones)
      .filter((tombstone) => tombstone?.snapshot?.title)
      .sort((left, right) => recordTimestamp(right) - recordTimestamp(left));
  }

  function renderDeletedTaskList() {
    const records = deletedTaskRecords();
    if (!records.length) {
      const empty = document.createElement("p");
      empty.className = "category-list-empty";
      empty.textContent = "No restorable tasks on this device yet.";
      elements.deletedTaskList.replaceChildren(empty);
      return;
    }
    const fragment = document.createDocumentFragment();
    records.forEach((tombstone) => {
      const row = document.createElement("div");
      row.className = "backup-list-item";
      const copy = document.createElement("div");
      const title = document.createElement("strong");
      title.textContent = tombstone.snapshot.title.split("\n")[0] || "Task";
      const detail = document.createElement("small");
      detail.textContent = `Deleted ${new Date(tombstone.updatedAt).toLocaleString()}`;
      copy.append(title, detail);
      const restore = document.createElement("button");
      restore.type = "button";
      restore.className = "secondary-button compact";
      restore.textContent = "Restore";
      restore.addEventListener("click", () => restoreDeletedTask(tombstone.id));
      row.append(copy, restore);
      fragment.append(row);
    });
    elements.deletedTaskList.replaceChildren(fragment);
  }

  function openDeletedTasksModal() {
    renderDeletedTaskList();
    openModal(elements.deletedTasksModal);
  }

  function restoreDeletedTask(taskId) {
    const tombstone = state.tombstones[taskId];
    const snapshot = tombstone?.snapshot;
    if (!snapshot?.title) {
      toast("That deleted task is not available to restore here.");
      return;
    }
    const timestamp = now();
    state.tasks[taskId] = {
      ...snapshot,
      id: taskId,
      categoryId: getCategory(snapshot.categoryId) ? snapshot.categoryId : null,
      recurrence: cloneRecurrence(snapshot.recurrence),
      subtasks: cloneSubtasks(snapshot.subtasks),
      updatedAt: timestamp,
    };
    delete state.tombstones[taskId];
    saveState();
    renderTasks();
    renderDeletedTaskList();
    scheduleSync();
    maybeCreateScheduledBackup();
    toast("Task restored.");
  }

  function makeBackupId() {
    if (globalThis.crypto?.randomUUID) {
      return `bkp_${globalThis.crypto.randomUUID().replaceAll("-", "")}`;
    }
    return `bkp_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
  }

  function csvCell(value) {
    const text = String(value ?? "");
    return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
  }

  function csvByteLength(value) {
    return new TextEncoder().encode(String(value || "")).byteLength;
  }

  function createTaskCsv() {
    const headers = [
      "id", "title", "description", "category_name", "category_color", "due_date", "manual_today_for",
      "repeat_next_date", "recurrence", "subtasks_json", "estimated_minutes", "completed_at", "created_at", "updated_at",
    ];
    const rows = Object.values(state.tasks)
      .filter((task) => task && !state.tombstones[task.id])
      .sort((left, right) => left.createdAt - right.createdAt)
      .map((task) => {
        const category = getCategory(task.categoryId);
        return [
          task.id,
          task.title,
          task.description || "",
          category?.name || "",
          category?.color || "",
          task.dueDate || "",
          task.manualTodayFor || "",
          task.repeatNextDate || "",
          task.recurrence ? JSON.stringify(task.recurrence) : "",
          task.subtasks?.length ? JSON.stringify(cloneSubtasks(task.subtasks)) : "",
          task.estimatedMinutes || "",
          task.completedAt || "",
          task.createdAt || "",
          task.updatedAt || "",
        ].map(csvCell).join(",");
      });
    return `${headers.join(",")}\n${rows.join("\n")}\n`;
  }

  function backupName(createdAt) {
    const stamp = new Date(createdAt).toISOString().replaceAll(":", "-").replace(".", "-");
    return `Today-backup-${stamp}.csv`;
  }

  function localBackupRecords() {
    return Object.values(state.backups).sort((left, right) => right.createdAt - left.createdAt);
  }

  function trimLocalBackups() {
    let totalBytes = 0;
    const retained = localBackupRecords().filter((backup) => {
      const size = csvByteLength(backup.csv);
      if (totalBytes + size > MAX_LOCAL_BACKUP_BYTES || totalBytes + size > MAX_BACKUP_BYTES * MAX_BACKUPS) return false;
      totalBytes += size;
      return true;
    }).slice(0, MAX_BACKUPS);
    state.backups = Object.fromEntries(retained.map((backup) => [backup.id, backup]));
  }

  function backupIntervalMs(frequency) {
    return {
      daily: 24 * 60 * 60 * 1000,
      weekly: 7 * 24 * 60 * 60 * 1000,
      monthly: 30 * 24 * 60 * 60 * 1000,
    }[frequency] || 0;
  }

  async function uploadBackup(record, quiet = true) {
    if (isLocalMode() || !state.serverUrl || !state.token) return;
    try {
      const payload = await fetchApi("/api/backups", {
        method: "POST",
        body: JSON.stringify(record),
      });
      const metadata = payload.backup;
      if (metadata?.id) {
        state.serverBackups = [metadata, ...state.serverBackups.filter((backup) => backup.id !== metadata.id)];
        renderBackupList();
      }
      if (!quiet) toast("Backup saved on your server.");
    } catch (error) {
      if (!quiet) toast(error.message || "The backup is saved on this device, but the server copy failed.");
    }
  }

  function createBackup({ automatic = false } = {}) {
    const createdAt = now();
    const csv = createTaskCsv();
    if (csvByteLength(csv) > MAX_BACKUP_BYTES) {
      if (!automatic) toast("This backup is too large to keep locally. Export your tasks directly after trimming the list.");
      return null;
    }
    const record = { id: makeBackupId(), name: backupName(createdAt), csv, createdAt };
    state.backups[record.id] = record;
    trimLocalBackups();
    state.settings = normalizeSettings({
      ...state.settings,
      backupLastCreatedAt: createdAt,
      updatedAt: now(),
    });
    saveState();
    applyAppearance();
    renderBackupList();
    scheduleSync();
    uploadBackup(record, automatic);
    if (!automatic) toast(isLocalMode() ? "Backup saved on this device." : "Backup saved. A server copy is being added too.");
    return record;
  }

  function maybeCreateScheduledBackup() {
    const interval = backupIntervalMs(state.settings.backupFrequency);
    if (!interval) return;
    if (now() - state.settings.backupLastCreatedAt < interval) return;
    createBackup({ automatic: true });
  }

  function saveCsvFile(name, csv) {
    if (window.TodayAndroid?.saveCsv) {
      window.TodayAndroid.saveCsv(name, csv);
      toast("Choose where to save the CSV.");
      return;
    }
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = name;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function exportServerBackup(backup) {
    try {
      const response = await fetch(`${state.serverUrl}/api/backups/${encodeURIComponent(backup.id)}`, {
        headers: { Authorization: `Bearer ${state.token}` },
      });
      if (!response.ok) throw new Error("Could not load that server backup.");
      saveCsvFile(backup.name, await response.text());
    } catch (error) {
      toast(error.message || "Could not export that server backup.");
    }
  }

  function renderBackupRow(backup, source) {
    const row = document.createElement("div");
    row.className = "backup-list-item";
    const copy = document.createElement("div");
    const name = document.createElement("strong");
    name.textContent = backup.name;
    const detail = document.createElement("small");
    detail.textContent = `${source === "server" ? "Server" : "This device"} · ${new Date(backup.createdAt).toLocaleString()}`;
    copy.append(name, detail);
    const exportButton = document.createElement("button");
    exportButton.type = "button";
    exportButton.className = "secondary-button compact";
    exportButton.textContent = "Export";
    exportButton.addEventListener("click", () => {
      if (source === "server") exportServerBackup(backup);
      else saveCsvFile(backup.name, backup.csv);
    });
    row.append(copy, exportButton);
    return row;
  }

  function renderBackupList() {
    if (!elements.backupList) return;
    const local = localBackupRecords();
    const server = state.serverBackups.filter((backup) => !state.backups[backup.id]);
    if (!local.length && !server.length) {
      const empty = document.createElement("p");
      empty.className = "category-list-empty";
      empty.textContent = "No backups yet. Use Back up now or choose a schedule in Settings.";
      elements.backupList.replaceChildren(empty);
      return;
    }
    const fragment = document.createDocumentFragment();
    local.forEach((backup) => fragment.append(renderBackupRow(backup, "local")));
    server.forEach((backup) => fragment.append(renderBackupRow(backup, "server")));
    elements.backupList.replaceChildren(fragment);
  }

  async function refreshServerBackups() {
    if (isLocalMode() || !state.serverUrl || !state.token) return;
    try {
      const payload = await fetchApi("/api/backups");
      state.serverBackups = Array.isArray(payload.backups) ? payload.backups : [];
      renderBackupList();
    } catch {
      // Local backup export remains available when the server is unavailable.
    }
  }

  function openBackupsModal() {
    renderBackupList();
    openModal(elements.backupsModal);
    refreshServerBackups();
  }

  function parseCsvRows(text) {
    const rows = [];
    let row = [];
    let value = "";
    let quoted = false;
    for (let index = 0; index < text.length; index += 1) {
      const character = text[index];
      if (quoted) {
        if (character === '"' && text[index + 1] === '"') {
          value += '"';
          index += 1;
        } else if (character === '"') {
          quoted = false;
        } else {
          value += character;
        }
      } else if (character === '"') {
        quoted = true;
      } else if (character === ",") {
        row.push(value);
        value = "";
      } else if (character === "\n") {
        row.push(value.replace(/\r$/, ""));
        rows.push(row);
        row = [];
        value = "";
      } else {
        value += character;
      }
    }
    if (value || row.length) {
      row.push(value.replace(/\r$/, ""));
      rows.push(row);
    }
    return rows;
  }

  function readTextFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Could not read that CSV."));
      reader.onload = () => resolve(String(reader.result || ""));
      reader.readAsText(file);
    });
  }

  async function importTasksFromCsv(file) {
    if (!file) return;
    try {
      const fileName = String(file.name || "").toLocaleLowerCase();
      if (!fileName.endsWith(".csv")) throw new Error("Choose a CSV file.");
      if (file.size > MAX_BACKUP_BYTES) throw new Error("Choose a CSV smaller than 512 KB.");
      const rows = parseCsvRows(await readTextFile(file));
      const [header = [], ...records] = rows;
      const index = Object.fromEntries(header.map((name, position) => [name.trim().toLowerCase(), position]));
      if (index.title === undefined) throw new Error("That CSV needs a title column.");
      const column = (row, name) => row[index[name]] || "";
      const categories = [...state.settings.categories];
      const categoriesByName = new Map(categories.map((category) => [category.name.toLocaleLowerCase(), category]));
      const timestamp = now();
      let imported = 0;
      records.forEach((row, offset) => {
        const title = column(row, "title").trim();
        if (!title) return;
        const categoryName = column(row, "category_name").trim().slice(0, 40);
        let category = categoryName ? categoriesByName.get(categoryName.toLocaleLowerCase()) : null;
        if (!category && categoryName && categories.length < MAX_CATEGORIES) {
          category = {
            id: makeCategoryId(),
            name: categoryName,
            color: normalizeColor(column(row, "category_color"), DEFAULT_SETTINGS.accent),
            icon: { type: "preset", value: "briefcase", data: "" },
            archived: false,
            createdAt: timestamp,
            updatedAt: timestamp,
          };
          categories.push(category);
          categoriesByName.set(category.name.toLocaleLowerCase(), category);
        }
        let recurrence = null;
        try {
          recurrence = normalizeRecurrence(JSON.parse(column(row, "recurrence") || "null"));
        } catch {
          recurrence = null;
        }
        let subtasks = [];
        try {
          subtasks = normalizeSubtasks(JSON.parse(column(row, "subtasks_json") || "[]"));
        } catch {
          subtasks = [];
        }
        const importedId = column(row, "id");
        const id = /^tsk_[a-zA-Z0-9_-]{8,}$/.test(importedId) && !state.tasks[importedId] && !state.tombstones[importedId]
          ? importedId
          : makeId();
        const dueDate = validDayKey(column(row, "due_date")) ? column(row, "due_date") : null;
        const manualTodayFor = validDayKey(column(row, "manual_today_for")) ? column(row, "manual_today_for") : null;
        const importedRepeatDate = validDayKey(column(row, "repeat_next_date")) ? column(row, "repeat_next_date") : null;
        const completedAt = Number(column(row, "completed_at"));
        const estimatedMinutes = Number(column(row, "estimated_minutes"));
        state.tasks[id] = {
          id,
          title,
          description: column(row, "description").trim(),
          categoryId: category?.id || null,
          dueDate,
          manualTodayFor,
          recurrence,
          repeatNextDate: recurrence && !dueDate ? (importedRepeatDate || localDayKey()) : null,
          subtasks,
          estimatedMinutes: TIME_ESTIMATE_OPTIONS.includes(estimatedMinutes) ? estimatedMinutes : null,
          createdAt: timestamp + offset,
          updatedAt: timestamp + offset,
          completedAt: Number.isFinite(completedAt) && completedAt > 0 ? completedAt : null,
        };
        delete state.tombstones[id];
        imported += 1;
      });
      if (!imported) throw new Error("No tasks were found in that CSV.");
      state.settings = normalizeSettings({ ...state.settings, categories, updatedAt: now() });
      saveState();
      applyAppearance();
      renderTasks();
      scheduleSync();
      maybeCreateScheduledBackup();
      toast(`${imported} ${imported === 1 ? "task" : "tasks"} imported.`);
    } catch (error) {
      toast(error.message || "Could not import that CSV.");
    } finally {
      elements.importTasksInput.value = "";
    }
  }

  function recordTimestamp(record) {
    const timestamp = Number(record?.updatedAt);
    return Number.isFinite(timestamp) ? timestamp : 0;
  }

  function addNewestRecord(target, record) {
    if (!record?.id) return;
    const current = target[record.id];
    if (!current || recordTimestamp(record) >= recordTimestamp(current)) {
      target[record.id] = { ...record };
    }
  }

  function mergeLocalAndServerData(payload) {
    const tasks = {};
    const tombstones = {};
    [...Object.values(state.tasks), ...(Array.isArray(payload.tasks) ? payload.tasks : [])].forEach((task) => addNewestRecord(tasks, task));
    [...Object.values(state.tombstones), ...(Array.isArray(payload.tombstones) ? payload.tombstones : [])].forEach((tombstone) => addNewestRecord(tombstones, tombstone));

    Object.entries(tombstones).forEach(([taskId, tombstone]) => {
      const task = tasks[taskId];
      if (!task || recordTimestamp(tombstone) >= recordTimestamp(task)) {
        delete tasks[taskId];
      } else {
        delete tombstones[taskId];
      }
    });

    return { tasks, tombstones };
  }

  function mergeCategories(localCategories, serverCategories) {
    const categories = new Map();
    [...(serverCategories || []), ...(localCategories || [])].forEach((candidate) => {
      const category = normalizeCategory(candidate);
      if (!category) return;
      const current = categories.get(category.id);
      if (!current || category.updatedAt >= current.updatedAt) categories.set(category.id, category);
    });
    const newest = [...categories.values()]
      .sort((left, right) => right.updatedAt - left.updatedAt)
      .slice(0, MAX_CATEGORIES);
    return normalizeCategories(newest);
  }

  function mergeLocalAndServerSettings(incomingSettings) {
    const localSettings = normalizeSettings(state.settings);
    const serverSettings = normalizeSettings(incomingSettings);
    const newestSettings = localSettings.updatedAt > serverSettings.updatedAt ? localSettings : serverSettings;
    return normalizeSettings({
      ...newestSettings,
      categories: mergeCategories(localSettings.categories, serverSettings.categories),
      updatedAt: Math.max(localSettings.updatedAt, serverSettings.updatedAt),
    });
  }

  function payloadToState(payload, includeToken = false, mergeLocal = false) {
    if (includeToken && payload.token) state.token = payload.token;
    if (payload.user) state.user = payload.user;

    if (mergeLocal) {
      const merged = mergeLocalAndServerData(payload);
      state.tasks = merged.tasks;
      state.tombstones = merged.tombstones;
    } else {
      if (Array.isArray(payload.tasks)) {
        state.tasks = Object.fromEntries(payload.tasks.map((task) => [task.id, task]));
      }
      if (Array.isArray(payload.tombstones)) {
        state.tombstones = Object.fromEntries(payload.tombstones.map((tombstone) => [tombstone.id, tombstone]));
        Object.keys(state.tombstones).forEach((taskId) => delete state.tasks[taskId]);
      }
    }

    if (payload.settings) {
      const incomingSettings = normalizeSettings(payload.settings);
      state.settings = mergeLocal ? mergeLocalAndServerSettings(incomingSettings) : incomingSettings;
    }
    saveState();
    applyAppearance();
    renderTasks();
  }

  function copyTaskForClient(task) {
    if (!task || typeof task !== "object") return null;
    const { userId, ...copy } = task;
    return {
      ...copy,
      subtasks: cloneSubtasks(copy.subtasks),
      recurrence: cloneRecurrence(copy.recurrence),
      dueDate: validDayKey(copy.dueDate) ? copy.dueDate : null,
      repeatNextDate: validDayKey(copy.repeatNextDate) ? copy.repeatNextDate : null,
      manualTodayFor: validDayKey(copy.manualTodayFor) ? copy.manualTodayFor : null,
    };
  }

  function copyTombstoneForClient(tombstone) {
    if (!tombstone || typeof tombstone !== "object") return null;
    const { userId, ...copy } = tombstone;
    const snapshot = copyTaskForClient(copy.snapshot);
    return { ...copy, ...(snapshot ? { snapshot } : {}) };
  }

  // A response can arrive after a person has saved another change locally. Keep an
  // exact before/after snapshot around each request so that response cannot erase
  // work that was saved while it was in flight.
  function captureTaskSyncState() {
    return globalThis.TodaySyncSafety.snapshot(state.tasks, state.tombstones);
  }

  function restoreTaskChangesAfterSync(before, after) {
    const changed = globalThis.TodaySyncSafety.restoreChangedRecords(
      state.tasks,
      state.tombstones,
      before,
      after,
    );
    if (!changed.length) return false;
    saveState();
    renderTasks();
    return true;
  }

  function localSyncRecord(taskId) {
    const task = state.tasks[taskId];
    const tombstone = state.tombstones[taskId];
    if (task && (!tombstone || recordTimestamp(task) > recordTimestamp(tombstone))) {
      return { kind: "task", value: copyTaskForClient(task) };
    }
    if (tombstone) return { kind: "deleted", value: copyTombstoneForClient(tombstone) };
    return { kind: "missing", value: null };
  }

  function snapshotSyncRecords(payload) {
    const tasks = Object.fromEntries((Array.isArray(payload?.tasks) ? payload.tasks : [])
      .filter((task) => task?.id)
      .map((task) => [task.id, copyTaskForClient(task)]));
    const tombstones = Object.fromEntries((Array.isArray(payload?.tombstones) ? payload.tombstones : [])
      .filter((tombstone) => tombstone?.id)
      .map((tombstone) => [tombstone.id, copyTombstoneForClient(tombstone)]));

    return (taskId) => {
      const task = tasks[taskId];
      const tombstone = tombstones[taskId];
      if (task && (!tombstone || recordTimestamp(task) > recordTimestamp(tombstone))) {
        return { kind: "task", value: task };
      }
      if (tombstone) return { kind: "deleted", value: tombstone };
      return { kind: "missing", value: null };
    };
  }

  function comparableTask(task) {
    if (!task) return null;
    return {
      title: String(task.title || ""),
      description: String(task.description || ""),
      subtasks: cloneSubtasks(task.subtasks),
      dueDate: validDayKey(task.dueDate) ? task.dueDate : null,
      repeatNextDate: validDayKey(task.repeatNextDate) ? task.repeatNextDate : null,
      categoryId: typeof task.categoryId === "string" ? task.categoryId : null,
      manualTodayFor: validDayKey(task.manualTodayFor) ? task.manualTodayFor : null,
      recurrence: cloneRecurrence(task.recurrence),
      estimatedMinutes: TIME_ESTIMATE_OPTIONS.includes(task.estimatedMinutes) ? task.estimatedMinutes : null,
      completedAt: Number(task.completedAt) || null,
    };
  }

  function syncRecordsMatch(left, right) {
    if (left.kind !== right.kind) return false;
    if (left.kind === "missing") return true;
    if (left.kind === "task") return JSON.stringify(comparableTask(left.value)) === JSON.stringify(comparableTask(right.value));
    const leftSnapshot = comparableTask(left.value?.snapshot);
    const rightSnapshot = comparableTask(right.value?.snapshot);
    return JSON.stringify(leftSnapshot) === JSON.stringify(rightSnapshot);
  }

  function syncRecordTitle(record) {
    if (record.kind === "task") return record.value?.title?.split("\n")[0] || "Untitled task";
    if (record.kind === "deleted") return record.value?.snapshot?.title?.split("\n")[0] || "Deleted task";
    return "No task saved";
  }

  function syncRecordSummary(record) {
    if (record.kind === "missing") return "No matching task is saved here.";
    if (record.kind === "deleted") {
      const name = record.value?.snapshot?.title?.split("\n")[0];
      return name ? `Deleted task: ${name}` : "This task was deleted.";
    }
    const task = record.value;
    const details = [
      task.description || "No description.",
      task.dueDate ? `Due ${formatDate(task.dueDate)}` : "No due date.",
      task.repeatNextDate ? `Next scheduled ${formatDate(task.repeatNextDate)}` : "",
      task.recurrence ? recurrenceText(task.recurrence) : "",
    ].filter(Boolean);
    return details.join(" · ");
  }

  function syncConflictKind(local, remote) {
    if (local.kind === "missing") return "Only the server has a version of this task.";
    if (remote.kind === "missing") return "Only this device has a version of this task.";
    if (local.kind === "deleted" || remote.kind === "deleted") return "One copy was deleted while the other changed or remained.";
    return "This task changed differently on this device and the server.";
  }

  function collectSyncConflicts(snapshot) {
    const remoteRecord = snapshotSyncRecords(snapshot);
    const ids = new Set([
      ...Object.keys(state.tasks),
      ...Object.keys(state.tombstones),
      ...(Array.isArray(snapshot?.tasks) ? snapshot.tasks.map((task) => task.id) : []),
      ...(Array.isArray(snapshot?.tombstones) ? snapshot.tombstones.map((tombstone) => tombstone.id) : []),
    ].filter(Boolean));

    return [...ids].sort().map((id) => {
      const local = localSyncRecord(id);
      const remote = remoteRecord(id);
      return {
        id,
        local,
        remote,
        title: syncRecordTitle(local.kind !== "missing" ? local : remote),
        kind: syncConflictKind(local, remote),
      };
    }).filter((conflict) => !syncRecordsMatch(conflict.local, conflict.remote));
  }

  function renderPendingSyncConflict() {
    const session = pendingSyncConflicts;
    const conflict = session?.conflicts?.[session.index];
    if (!conflict) return;
    const total = session.conflicts.length;
    elements.syncConflictProgress.textContent = `Change ${session.index + 1} of ${total}. Pick the copy that should stay.`;
    elements.syncConflictTaskTitle.textContent = conflict.title;
    elements.syncConflictKind.textContent = conflict.kind;
    elements.syncConflictLocal.textContent = syncRecordSummary(conflict.local);
    elements.syncConflictServer.textContent = syncRecordSummary(conflict.remote);
    updateSettingsControls();
  }

  function openPendingSyncConflicts() {
    if (!pendingSyncConflicts?.conflicts?.length) return;
    renderPendingSyncConflict();
    openModal(elements.syncConflictModal);
  }

  function resolutionTimestamp(conflict) {
    return Math.max(
      now(),
      recordTimestamp(conflict.local.value) + 1,
      recordTimestamp(conflict.remote.value) + 1,
    );
  }

  function applyConflictResolution(conflict, source) {
    const selected = source === "local" ? conflict.local : conflict.remote;
    const other = source === "local" ? conflict.remote : conflict.local;
    const shouldWinOnServer = source === "local" || selected.kind === "missing";
    const timestamp = resolutionTimestamp(conflict);

    if (selected.kind === "task") {
      const task = copyTaskForClient(selected.value);
      if (shouldWinOnServer) task.updatedAt = timestamp;
      state.tasks[conflict.id] = task;
      delete state.tombstones[conflict.id];
      return;
    }

    if (selected.kind === "deleted") {
      const tombstone = copyTombstoneForClient(selected.value);
      if (shouldWinOnServer) tombstone.updatedAt = timestamp;
      state.tombstones[conflict.id] = tombstone;
      delete state.tasks[conflict.id];
      return;
    }

    const snapshot = other.kind === "task" ? copyTaskForClient(other.value) : copyTaskForClient(other.value?.snapshot);
    state.tombstones[conflict.id] = {
      id: conflict.id,
      updatedAt: timestamp,
      ...(snapshot ? { snapshot } : {}),
    };
    delete state.tasks[conflict.id];
  }

  function resolveCurrentSyncConflict(source) {
    const session = pendingSyncConflicts;
    const conflict = session?.conflicts?.[session.index];
    if (!conflict) return;
    applyConflictResolution(conflict, source);
    session.index += 1;
    if (session.index < session.conflicts.length) {
      renderPendingSyncConflict();
      return;
    }

    pendingSyncConflicts = null;
    saveState();
    applyAppearance();
    renderTasks();
    closeModal(elements.syncConflictModal);
    setSyncState("syncing", "Syncing");
    syncNow({ quiet: true, bypassConflictReview: true });
  }

  function setSyncState(mode, label) {
    syncStatus = { mode, label };
    elements.syncDot.classList.toggle("syncing", mode === "syncing");
    elements.syncDot.classList.toggle("offline", mode === "offline");
    elements.syncDot.classList.toggle("local", mode === "local");
    elements.syncDot.classList.toggle("review", mode === "review");
    elements.syncLabel.textContent = label;
    const local = mode === "local";
    const review = mode === "review";
    elements.syncButton.title = local ? "Connect your server" : review ? "Review pending sync changes" : "Sync now";
    elements.syncButton.setAttribute("aria-label", local ? "Connect your server" : review ? "Review pending sync changes" : "Sync now");
    renderDesktopSyncPanel();
  }

  function scheduleSync() {
    if (isLocalMode() || !state.serverUrl || !state.token || pendingSyncConflicts?.conflicts?.length) return;
    if (syncPromise) {
      syncQueuedAfterCurrent = true;
      return;
    }
    window.clearTimeout(syncTimer);
    syncTimer = window.setTimeout(() => {
      syncTimer = null;
      if (syncPromise) {
        syncQueuedAfterCurrent = true;
        return;
      }
      syncNow({ quiet: true });
    }, 500);
  }

  function syncAction() {
    if (pendingSyncConflicts?.conflicts?.length) {
      openPendingSyncConflicts();
      return;
    }
    if (isLocalMode()) {
      openServerConnection();
      return;
    }
    syncNow();
  }

  async function syncNow({ quiet = false, bypassConflictReview = false } = {}) {
    if (isLocalMode()) {
      setSyncState("local", "On this device");
      if (!quiet) toast("Saved on this device. Connect your server whenever you want to sync.");
      return;
    }
    if (!state.serverUrl || !state.token) return;
    if (pendingSyncConflicts?.conflicts?.length && !bypassConflictReview) {
      setSyncState("review", "Review changes");
      if (!quiet) openPendingSyncConflicts();
      return;
    }
    if (!navigator.onLine) {
      setSyncState("offline", "Saved locally");
      if (!quiet) toast("You are offline. Changes are saved here and will sync later.");
      return;
    }
    if (syncPromise) return syncPromise;

    window.clearTimeout(syncTimer);
    syncTimer = null;
    setSyncState("syncing", "Syncing");
    syncPromise = (async () => {
      try {
        const policy = bypassConflictReview ? "latest" : state.settings.syncConflictPolicy;
        if (policy !== "latest") {
          const snapshot = await fetchApi("/api/snapshot");
          if (policy === "ask") {
            const conflicts = collectSyncConflicts(snapshot);
            if (conflicts.length) {
              pendingSyncConflicts = { conflicts, index: 0 };
              setSyncState("review", "Review changes");
              renderPendingSyncConflict();
              if (!quiet) openPendingSyncConflicts();
              return;
            }
          }
        }

        const sentTaskState = captureTaskSyncState();
        const payload = await fetchApi("/api/sync", {
          method: "POST",
          body: JSON.stringify({
            tasks: Object.values(sentTaskState.tasks),
            tombstones: Object.values(sentTaskState.tombstones),
            settings: state.settings,
            conflictPolicy: policy === "preserve" ? "preserve" : "latest",
          }),
        });
        const completedTaskState = captureTaskSyncState();
        payloadToState(payload);
        const keptLocalChanges = restoreTaskChangesAfterSync(sentTaskState, completedTaskState);
        if (keptLocalChanges) {
          syncQueuedAfterCurrent = true;
          setSyncState("syncing", "Saving changes");
        } else {
          setSyncState("synced", "Synced");
          if (!quiet) toast("Everything is synced.");
        }
      } catch (error) {
        if (error.status === 401) {
          state.token = "";
          state.user = null;
          saveState();
          showScreen("auth");
          connectingLocalTasks = false;
          setAuthPresentation();
          setAuthMessage("Your saved session is no longer valid. Sign in again.", "error");
          return;
        }
        if (error.status === 404 && state.settings.syncConflictPolicy !== "latest") {
          setSyncState("offline", "Update server");
          if (!quiet) toast("Update your Today server to use these conflict controls. Your tasks are still saved here.");
          return;
        }
        setSyncState("offline", "Saved locally");
        if (!quiet) toast(error.message || "Could not reach the server. Your changes are still saved here.");
      } finally {
        const runQueuedSync = syncQueuedAfterCurrent;
        syncQueuedAfterCurrent = false;
        syncPromise = null;
        if (runQueuedSync) scheduleSync();
      }
    })();
    return syncPromise;
  }

  function openExternalHttpsUrl(value) {
    const url = externalHttpsUrl(value);
    if (!url) {
      toast("That update link is not a secure HTTPS address.");
      return;
    }
    if (window.TodayAndroid?.openExternalUrl) {
      window.TodayAndroid.openExternalUrl(url);
      return;
    }
    // v0.7's bundled Android bridge does not have openExternalUrl yet. Navigating the
    // existing WebView still lets its WebViewClient hand the HTTPS link to Android's browser.
    if (window.TodayAndroid) {
      window.location.assign(url);
      return;
    }
    window.open(url, "_blank", "noopener");
  }

  function saveUpdateManifestUrl() {
    const raw = elements.updateManifestUrl.value.trim();
    const url = normalizeUpdateManifestUrl(raw);
    if (raw && !url) {
      toast("Use a secure HTTPS URL for the GitHub release manifest.");
      elements.updateManifestUrl.value = state.settings.updateManifestUrl;
      return;
    }
    if (url === state.settings.updateManifestUrl) return;
    availableUpdate = null;
    updateStatusMessage = "";
    updateSettings({ updateManifestUrl: url });
  }

  async function checkForUpdates({ quiet = false } = {}) {
    const manifestUrl = state.settings.updateManifestUrl;
    if (!manifestUrl) {
      if (!quiet) toast("Paste your GitHub release manifest URL first.");
      return;
    }
    elements.checkUpdatesButton.disabled = true;
    updateStatusMessage = "Checking GitHub for an update…";
    renderUpdateControls();
    try {
      const response = await fetch(manifestUrl, { cache: "no-store" });
      if (!response.ok) throw new Error(`GitHub returned ${response.status}.`);
      const manifest = await response.json();
      const versionCode = Number(manifest?.versionCode);
      const versionName = String(manifest?.versionName || "").trim();
      const apkUrl = externalHttpsUrl(manifest?.apkUrl);
      const zimaosPackageUrl = externalHttpsUrl(manifest?.zimaosPackageUrl);
      if (!Number.isInteger(versionCode) || versionCode < 1 || (!apkUrl && !zimaosPackageUrl)) {
        throw new Error("That release manifest is missing a valid version or download link.");
      }
      availableUpdate = { versionCode, versionName, apkUrl, zimaosPackageUrl };
      updateStatusMessage = versionCode > APP_VERSION_CODE
        ? `Today ${versionName || `v${versionCode}`} is ready to download.`
        : `This device is already on Today ${APP_VERSION_NAME}.`;
      renderUpdateControls();
      if (!quiet && versionCode > APP_VERSION_CODE) toast("A Today update is ready.");
    } catch (error) {
      availableUpdate = null;
      updateStatusMessage = error.message || "Could not check GitHub for an update.";
      renderUpdateControls();
      if (!quiet) toast(updateStatusMessage);
    } finally {
      elements.checkUpdatesButton.disabled = false;
    }
  }

  async function beginSession(payload, mergeLocal = false) {
    payloadToState(payload, true, mergeLocal);
    state.mode = "server";
    saveState();
    showScreen("tasks");
    setSyncState(mergeLocal ? "syncing" : "synced", mergeLocal ? "Adding tasks" : "Synced");
    await syncNow({ quiet: true });
    if (mergeLocal) toast("Connected. Your local tasks are being added to this account.");
  }

  function setAuthMode(mode) {
    authMode = mode;
    const creating = mode === "setup";
    elements.signInButton.textContent = creating ? "Create account" : "Sign in";
    elements.password.autocomplete = creating ? "new-password" : "current-password";
    elements.createAccountButton.classList.toggle("hidden", creating);
    setAuthPresentation();
  }

  async function handleAuthSubmit(event) {
    event.preventDefault();
    try {
      const serverUrl = normalizeServerUrl(elements.serverUrl.value);
      const username = elements.username.value.trim();
      const password = elements.password.value;
      if (!username || !password) throw new Error("Enter your username and password.");
      setAuthMessage("Checking the server...");
      elements.signInButton.disabled = true;
      const status = await fetchApi("/api/status", {}, serverUrl, "");

      if (status.setupRequired && authMode !== "setup") {
        setAuthMode("setup");
        setAuthMessage("This is a new server. Create the first account to get started.", "success");
        return;
      }
      if (!status.setupRequired && authMode === "setup") {
        setAuthMode("login");
      }

      const endpoint = status.setupRequired ? "/api/setup" : "/api/login";
      const payload = await fetchApi(endpoint, {
        method: "POST",
        body: JSON.stringify({ username, password }),
      }, serverUrl, "");
      const mergeLocal = isLocalMode() && connectingLocalTasks;
      state.serverUrl = serverUrl;
      state.mode = "server";
      elements.serverUrl.value = serverUrl;
      await beginSession(payload, mergeLocal);
      connectingLocalTasks = false;
      setAuthPresentation();
      setAuthMessage("");
    } catch (error) {
      setAuthMessage(error.message || "Could not sign in.", "error");
    } finally {
      elements.signInButton.disabled = false;
    }
  }

  async function restoreSession() {
    if (isLocalMode()) {
      connectingLocalTasks = false;
      setAuthPresentation();
      showScreen("tasks");
      renderTasks();
      setSyncState("local", "On this device");
      return;
    }

    const directWebSession = location.protocol.startsWith("http") ? location.origin.replace(/\/$/, "") : "";
    if (!state.serverUrl && directWebSession) {
      state.serverUrl = directWebSession;
      elements.serverUrl.value = directWebSession;
      saveState();
    } else {
      elements.serverUrl.value = state.serverUrl;
    }

    if (!state.serverUrl || !state.token) {
      connectingLocalTasks = false;
      setAuthPresentation();
      showScreen("auth");
      return;
    }
    showScreen("tasks");
    renderTasks();
    try {
      await fetchApi("/api/me");
      setSyncState("synced", "Synced");
      syncNow({ quiet: true });
    } catch (error) {
      if (error.status === 401) {
        state.token = "";
        state.user = null;
        saveState();
        connectingLocalTasks = false;
        setAuthPresentation();
        showScreen("auth");
        setAuthMessage("Your saved session is no longer valid. Sign in again.", "error");
        return;
      }
      // A VPN or network switch must not erase a valid year-long session. Keep the
      // local task copy visible and retry automatically when the connection returns.
      setSyncState("offline", "Saved locally");
    }
  }

  function bindEvents() {
    elements.authForm.addEventListener("submit", handleAuthSubmit);
    elements.useLocalButton.addEventListener("click", useLocalMode);
    elements.backToLocalButton.addEventListener("click", returnToLocalTasks);
    elements.createAccountButton.addEventListener("click", () => {
      setAuthMode("setup");
      setAuthMessage(connectingLocalTasks ? "Create the first account. Your local tasks will be added after you connect." : "Create the first account for this server.");
      elements.username.focus();
    });
    elements.passwordToggle.addEventListener("click", () => {
      const hidden = elements.password.type === "password";
      elements.password.type = hidden ? "text" : "password";
      elements.passwordToggle.setAttribute("aria-label", hidden ? "Hide password" : "Show password");
    });
    elements.newTaskButton.addEventListener("click", () => openTaskModal());
    elements.settingsButton.addEventListener("click", () => openModal(elements.settingsModal));
    elements.syncButton.addEventListener("click", syncAction);
    elements.desktopAllTasksButton.addEventListener("click", () => {
      activeCategoryFilterId = "";
      activeDueDateFilter = "";
      renderTasks();
    });
    elements.desktopUncategorizedButton.addEventListener("click", () => setCategoryFilter("__uncategorized__"));
    elements.desktopManageCategoriesButton.addEventListener("click", openCategoriesModal);
    elements.desktopCalendarPrevious.addEventListener("click", () => {
      calendarMonthCursor = new Date(calendarMonthCursor.getFullYear(), calendarMonthCursor.getMonth() - 1, 1);
      renderDesktopSidebar(Object.values(state.tasks).filter((task) => task && !state.tombstones[task.id]), Object.values(state.tasks).filter((task) => task && !state.tombstones[task.id] && !task.completedAt));
    });
    elements.desktopCalendarNext.addEventListener("click", () => {
      calendarMonthCursor = new Date(calendarMonthCursor.getFullYear(), calendarMonthCursor.getMonth() + 1, 1);
      renderDesktopSidebar(Object.values(state.tasks).filter((task) => task && !state.tombstones[task.id]), Object.values(state.tasks).filter((task) => task && !state.tombstones[task.id] && !task.completedAt));
    });
    elements.desktopSyncButton.addEventListener("click", syncAction);
    elements.desktopSettingsButton.addEventListener("click", () => openModal(elements.settingsModal));
    elements.desktopBackupsButton.addEventListener("click", openBackupsModal);
    elements.desktopDeletedTasksButton.addEventListener("click", openDeletedTasksModal);
    elements.taskFilterClearButton.addEventListener("click", () => {
      activeCategoryFilterId = "";
      activeDueDateFilter = "";
      renderTasks();
    });
    elements.connectServerButton.addEventListener("click", openServerConnection);
    elements.syncConflictPolicy.addEventListener("change", () => {
      if (pendingSyncConflicts) {
        pendingSyncConflicts = null;
        closeModal(elements.syncConflictModal);
        toast("Pending choices were cleared. The next sync will use the new rule.");
      }
      updateSettings({ syncConflictPolicy: elements.syncConflictPolicy.value });
    });
    elements.resolveSyncConflictsButton.addEventListener("click", openPendingSyncConflicts);
    elements.updateManifestUrl.addEventListener("change", saveUpdateManifestUrl);
    elements.updateManifestUrl.addEventListener("blur", saveUpdateManifestUrl);
    elements.checkUpdatesButton.addEventListener("click", () => {
      saveUpdateManifestUrl();
      checkForUpdates();
    });
    elements.downloadAppUpdateButton.addEventListener("click", () => openExternalHttpsUrl(availableUpdate?.apkUrl));
    elements.downloadServerUpdateButton.addEventListener("click", () => openExternalHttpsUrl(availableUpdate?.zimaosPackageUrl));
    elements.useServerConflictButton.addEventListener("click", () => resolveCurrentSyncConflict("remote"));
    elements.useLocalConflictButton.addEventListener("click", () => resolveCurrentSyncConflict("local"));
    elements.completedToggle.addEventListener("click", () => {
      completedOpen = !completedOpen;
      renderTasks();
    });

    elements.dueEnabled.addEventListener("change", setDueControlsVisible);
    elements.repeatEnabled.addEventListener("change", setRepeatControlsVisible);
    elements.taskCategoryButton.addEventListener("click", openTaskCategoryModal);
    elements.addSubtaskButton.addEventListener("click", addSubtaskDraft);
    elements.newSubtaskTitle.addEventListener("keydown", (event) => {
      if (event.key !== "Enter") return;
      event.preventDefault();
      addSubtaskDraft();
    });
    elements.recurrenceButton.addEventListener("click", openRecurrenceModal);
    elements.recurrenceChoices.addEventListener("change", () => updateRecurrenceIntervalControl());
    elements.recurrenceInterval.addEventListener("input", () => updateRecurrenceIntervalControl());
    elements.weeklyDayChoices.addEventListener("click", (event) => {
      const button = event.target.closest("[data-weekday]");
      if (!button) return;
      const selected = !button.classList.contains("active");
      button.classList.toggle("active", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
    elements.monthlyRecurrenceMode.addEventListener("change", updateMonthlyRecurrenceControls);
    elements.saveRecurrenceButton.addEventListener("click", () => {
      const next = recurrenceFromControls();
      if (next === undefined) return;
      recurrenceDraft = next;
      elements.repeatEnabled.checked = Boolean(recurrenceDraft);
      setRepeatControlsVisible();
      closeModal(elements.recurrenceModal);
    });
    elements.timeEstimate.addEventListener("input", updateTimeEstimateControl);
    elements.taskForm.addEventListener("submit", createOrUpdateTask);
    elements.deleteTaskButton.addEventListener("click", () => {
      if (editingTaskId) deleteTask(editingTaskId);
    });

    elements.confirmCompleteButton.addEventListener("click", completeTask);
    elements.sheetTodayButton.addEventListener("click", toggleManualToday);
    elements.sheetEditButton.addEventListener("click", () => {
      const task = state.tasks[actionTaskId];
      if (task) openTaskModal(task);
    });
    elements.sheetDeleteButton.addEventListener("click", () => deleteTask(actionTaskId));
    elements.sheetCalendarButton.addEventListener("click", addTaskToGoogleCalendar);

    elements.colorOptions.addEventListener("click", (event) => {
      const button = event.target.closest(".color-swatch");
      if (button) updateSettings({ accent: button.dataset.color });
    });
    elements.customColor.addEventListener("input", () => updateSettings({ accent: elements.customColor.value }));
    elements.themeControl.addEventListener("click", (event) => {
      const button = event.target.closest("[data-theme-choice]");
      if (button) updateSettings({ theme: button.dataset.themeChoice });
    });
    elements.shapeControl.addEventListener("click", (event) => {
      const button = event.target.closest("[data-shape-choice]");
      if (button) updateSettings({ surfaceStyle: button.dataset.shapeChoice });
    });
    elements.cardCornerRadius.addEventListener("input", () => updateSettings({ cardCornerRadius: Number(elements.cardCornerRadius.value) }));
    elements.surfaceOpacity.addEventListener("input", () => updateSettings({ surfaceOpacity: Number(elements.surfaceOpacity.value) / 100 }));
    elements.manageCategoriesButton.addEventListener("click", openCategoriesModal);
    elements.groupCategories.addEventListener("change", () => updateSettings({ groupCategories: elements.groupCategories.checked }));
    elements.compactMode.addEventListener("change", () => updateSettings({ compactMode: elements.compactMode.checked }));
    elements.showDescriptions.addEventListener("change", () => updateSettings({ showDescriptions: elements.showDescriptions.checked }));
    elements.showSubtasks.addEventListener("change", () => updateSettings({ showSubtasks: elements.showSubtasks.checked }));
    elements.showTodayTags.addEventListener("change", () => updateSettings({ showTodayTags: elements.showTodayTags.checked }));
    elements.showCategoryTags.addEventListener("change", () => updateSettings({ showCategoryTags: elements.showCategoryTags.checked }));
    elements.showCategoryIcons.addEventListener("change", () => updateSettings({ showCategoryIcons: elements.showCategoryIcons.checked }));
    elements.showCategoryCounts.addEventListener("change", () => updateSettings({ showCategoryCounts: elements.showCategoryCounts.checked }));
    elements.timeManagementEnabled.addEventListener("change", () => updateSettings({ timeManagementEnabled: elements.timeManagementEnabled.checked }));
    elements.dailyTimeTargetHours.addEventListener("change", () => {
      const hours = Number(elements.dailyTimeTargetHours.value);
      const minutes = Number.isFinite(hours) ? Math.min(1440, Math.max(60, Math.round(hours * 60 / 30) * 30)) : DEFAULT_SETTINGS.dailyTimeTargetMinutes;
      updateSettings({ dailyTimeTargetMinutes: minutes });
    });
    elements.timeEstimatePosition.addEventListener("change", () => updateSettings({ timeEstimatePosition: elements.timeEstimatePosition.value }));
    elements.backupFrequency.addEventListener("change", () => updateSettings({ backupFrequency: elements.backupFrequency.value }));
    elements.createBackupButton.addEventListener("click", () => createBackup());
    elements.manageBackupsButton.addEventListener("click", openBackupsModal);
    elements.importTasksButton.addEventListener("click", () => elements.importTasksInput.click());
    elements.importTasksInput.addEventListener("change", () => importTasksFromCsv(elements.importTasksInput.files?.[0]));
    elements.manageDeletedTasksButton.addEventListener("click", openDeletedTasksModal);

    elements.manageCategoriesFromTaskButton.addEventListener("click", () => {
      closeModal(elements.taskCategoryModal);
      openCategoriesModal();
    });
    elements.addCategoryButton.addEventListener("click", () => openCategoryEditor());
    elements.categorySearch.addEventListener("input", renderTaskCategoryChoices);
    elements.categoryForm.addEventListener("submit", saveCategory);
    elements.deleteCategoryButton.addEventListener("click", deleteCategory);
    elements.archiveCategoryButton.addEventListener("click", archiveCategory);
    elements.categoryName.addEventListener("input", () => {
      if (!categoryDraft) return;
      categoryDraft.name = elements.categoryName.value.slice(0, 40);
      updateCategoryEditorPreview();
    });
    elements.categoryColorOptions.addEventListener("click", (event) => {
      const button = event.target.closest("[data-category-color]");
      if (button) setCategoryColor(button.dataset.categoryColor);
    });
    elements.categoryColor.addEventListener("input", () => setCategoryColor(elements.categoryColor.value));
    elements.categoryColorHex.addEventListener("input", () => {
      const color = normalizeColor(elements.categoryColorHex.value, "");
      if (color) setCategoryColor(color);
    });
    elements.categoryColorHex.addEventListener("blur", () => {
      if (categoryDraft) elements.categoryColorHex.value = categoryDraft.color.toUpperCase();
    });
    elements.categoryIconMode.addEventListener("click", (event) => {
      const button = event.target.closest("[data-icon-mode]");
      if (button) setCategoryIconMode(button.dataset.iconMode);
    });
    elements.categoryUploadButton.addEventListener("click", () => elements.categoryIconUpload.click());
    elements.categoryIconUpload.addEventListener("change", () => setCategoryImage(elements.categoryIconUpload.files?.[0]));
    elements.categoryDrawCanvas.addEventListener("pointerdown", beginCategoryDrawing);
    elements.categoryDrawCanvas.addEventListener("pointermove", continueCategoryDrawing);
    elements.categoryDrawCanvas.addEventListener("pointerup", finishCategoryDrawing);
    elements.categoryDrawCanvas.addEventListener("pointercancel", finishCategoryDrawing);
    elements.categoryDrawUndoButton.addEventListener("click", undoCategoryDrawing);
    elements.categoryDrawRedoButton.addEventListener("click", redoCategoryDrawing);
    elements.categoryDrawEraserButton.addEventListener("click", () => setCategoryDrawEraser(!categoryDrawState.eraser));
    elements.categoryDrawClearButton.addEventListener("click", clearCategoryDrawing);

    document.addEventListener("click", (event) => {
      const close = event.target.closest("[data-close]");
      if (close) closeModal($(`#${close.dataset.close}`));
      if (event.target.classList?.contains("modal-layer")) closeModal(event.target);
    });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        const visible = [...$$(".modal-layer")].reverse().find((element) => !element.classList.contains("hidden"));
        if (visible) closeModal(visible);
      }
    });
    window.addEventListener("online", () => syncNow({ quiet: true }));
    window.addEventListener("offline", () => setSyncState("offline", "Saved locally"));
    window.addEventListener("resize", updateVisualViewport);
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", updateVisualViewport);
      window.visualViewport.addEventListener("scroll", updateVisualViewport);
    }
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) syncNow({ quiet: true });
    });
    window.matchMedia("(prefers-color-scheme: light)").addEventListener("change", () => {
      if (state.settings.theme === "system") applyAppearance();
    });
  }

  function registerServiceWorker() {
    if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
      navigator.serviceWorker.register("service-worker.js").catch(() => {});
    }
  }

  function scheduleDayRollover() {
    const current = new Date();
    const next = new Date(current);
    next.setHours(24, 0, 1, 0);
    window.setTimeout(() => {
      renderTasks();
      scheduleDayRollover();
    }, Math.max(1000, next.getTime() - current.getTime()));
  }

  window.TodayApp = {
    handleBack() {
      const visible = [...$$(".modal-layer")].reverse().find((element) => !element.classList.contains("hidden"));
      if (!visible) return false;
      closeModal(visible);
      return true;
    },
  };

  loadState();
  applyAppearance();
  bindEvents();
  updateVisualViewport();
  renderTasks();
  restoreSession();
  if (state.settings.updateManifestUrl) checkForUpdates({ quiet: true });
  registerServiceWorker();
  scheduleDayRollover();
  window.setInterval(() => {
    syncNow({ quiet: true });
    maybeCreateScheduledBackup();
  }, 15000);
})();
