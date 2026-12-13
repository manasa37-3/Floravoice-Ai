import crypto from 'crypto';
import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import type {
  AuthUser,
  CareLog,
  ChatMessage,
  ChatSession,
  ConversationMessage,
  DashboardAnalytics,
  GrowthEntry,
  Language,
  PlantAnalysisRecord,
  PlantRecord,
  ReminderRecord,
  UserProfile,
} from '../src/types.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
export const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const DB_PATH = path.resolve(DATA_DIR, 'plantcare.db');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

export const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Initialize relational schema
db.exec(`
  CREATE TABLE IF NOT EXISTS app_meta (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS user_profile (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    name TEXT NOT NULL DEFAULT 'Garden Enthusiast',
    preferred_language TEXT NOT NULL DEFAULT 'en',
    location_climate TEXT NOT NULL DEFAULT 'Warm Tropical / Semi-Arid (Hyderabad / AP-TS)',
    voice_auto_speak INTEGER NOT NULL DEFAULT 1,
    tts_engine TEXT NOT NULL DEFAULT 'gemini',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS plants (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    scientific_name TEXT NOT NULL DEFAULT '',
    category TEXT NOT NULL DEFAULT 'Indoor',
    image_url TEXT NOT NULL DEFAULT '',
    location_type TEXT NOT NULL DEFAULT 'Indoor Window',
    sunlight TEXT NOT NULL DEFAULT 'Bright indirect light',
    soil_type TEXT NOT NULL DEFAULT 'Well-draining potting mix',
    watering_frequency_days INTEGER NOT NULL DEFAULT 4,
    last_watered_at TEXT,
    next_watering_at TEXT,
    soil_moisture_note TEXT NOT NULL DEFAULT 'Balanced moisture',
    health_status TEXT NOT NULL DEFAULT 'Healthy',
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS care_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    plant_id INTEGER NOT NULL,
    action_type TEXT NOT NULL,
    notes TEXT NOT NULL DEFAULT '',
    soil_moisture TEXT NOT NULL DEFAULT '',
    amount_ml INTEGER,
    performed_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (plant_id) REFERENCES plants(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS plant_analyses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    plant_id INTEGER,
    analysis_type TEXT NOT NULL CHECK (analysis_type IN ('identification', 'disease')),
    image_url TEXT NOT NULL,
    language TEXT NOT NULL DEFAULT 'en',
    result_json TEXT NOT NULL,
    confidence_level TEXT NOT NULL DEFAULT 'Moderate',
    summary TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (plant_id) REFERENCES plants(id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS reminders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    plant_id INTEGER,
    title TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'Watering',
    due_at TEXT NOT NULL,
    completed INTEGER NOT NULL DEFAULT 0,
    completed_at TEXT,
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (plant_id) REFERENCES plants(id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS conversations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    channel TEXT NOT NULL CHECK (channel IN ('voice', 'doctor')),
    role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
    content TEXT NOT NULL,
    language TEXT NOT NULL DEFAULT 'en',
    image_url TEXT,
    metadata_json TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS growth_entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    plant_id INTEGER NOT NULL,
    image_url TEXT NOT NULL,
    captured_at TEXT NOT NULL,
    notes TEXT NOT NULL DEFAULT '',
    height_cm REAL,
    leaf_count INTEGER,
    visual_condition TEXT NOT NULL DEFAULT 'Healthy foliage',
    comparison_json TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (plant_id) REFERENCES plants(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    preferred_language TEXT NOT NULL DEFAULT 'en',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS chat_sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    title TEXT NOT NULL DEFAULT 'New Plant Chat',
    language TEXT NOT NULL DEFAULT 'en',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS chat_messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id INTEGER NOT NULL,
    user_id INTEGER NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
    content TEXT NOT NULL,
    language TEXT NOT NULL DEFAULT 'en',
    image_url TEXT,
    metadata_json TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (session_id) REFERENCES chat_sessions(id) ON DELETE CASCADE,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
  );
`);

function addDaysISO(daysOffset: number): string {
  const d = new Date(Date.now() + daysOffset * 86400000);
  return d.toISOString();
}

function seedIfNeeded(): void {
  // Always ensure user_profile id=1 exists
  const profileExists = db.prepare('SELECT id FROM user_profile WHERE id = 1').get();
  if (!profileExists) {
    db.prepare(`
      INSERT INTO user_profile (id, name, preferred_language, location_climate, voice_auto_speak, tts_engine)
      VALUES (1, 'Botanical Keeper', 'en', 'Warm Tropical / Semi-Arid', 1, 'gemini')
    `).run();
  }

  const seeded = db.prepare("SELECT value FROM app_meta WHERE key = 'initial_seed_v1'").get();
  if (seeded) return;

  const insertPlant = db.prepare(`
    INSERT INTO plants (
      name, scientific_name, category, image_url, location_type, sunlight, soil_type,
      watering_frequency_days, last_watered_at, next_watering_at, soil_moisture_note, health_status, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const p1 = insertPlant.run(
    'Monstera Deliciosa',
    'Monstera deliciosa',
    'Indoor',
    '/src/assets/images/plant_specimen_monstera_1797143669074.jpg',
    'Living Room East Window',
    'Bright indirect light',
    'Chunky coco-peat, perlite & bark mix',
    8,
    addDaysISO(-5),
    addDaysISO(3),
    'Top 1 inch dry, moist deeper down',
    'Healthy',
    'New fenestrated leaf unfurling cleanly.'
  ).lastInsertRowid as number;

  const p2 = insertPlant.run(
    'Heirloom Tomato (Tamata)',
    'Solanum lycopersicum',
    'Vegetable',
    '/src/assets/images/plant_specimen_tomato_1797143624060.jpg',
    'Sunny South Balcony',
    '6–8 hours direct sun',
    'Compost-rich loamy potting soil',
    2,
    addDaysISO(-2),
    addDaysISO(0),
    'Top soil feels dry — due for watering today',
    'Needs Attention',
    'Fruiting stage; watch lower leaves for early spots and keep watering even.'
  ).lastInsertRowid as number;

  const p3 = insertPlant.run(
    'Holy Basil (Tulsi)',
    'Ocimum tenuiflorum',
    'Medicinal',
    '/src/assets/images/plant_specimen_tulsi_1797143610957.jpg',
    'Courtyard Morning Sun',
    '4–5 hours morning sun',
    'Loamy soil with aged vermicompost',
    2,
    addDaysISO(-1),
    addDaysISO(1),
    'Lightly moist and aerated',
    'Healthy',
    'Pinch flower spikes (manjari) weekly to encourage lush leaf growth.'
  ).lastInsertRowid as number;

  // Seed care logs across last 7 days so analytics chart has real baseline activity
  const insertLog = db.prepare(`
    INSERT INTO care_logs (plant_id, action_type, notes, soil_moisture, amount_ml, performed_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `);
  insertLog.run(p2, 'Watering', 'Deep morning root watering', 'Dry top inch', 450, addDaysISO(-6));
  insertLog.run(p3, 'Watering', 'Morning watering and manjari pinching', 'Slightly dry', 250, addDaysISO(-5));
  insertLog.run(p1, 'Watering', 'Slow soak until saucer drain', 'Dry top 2 inches', 500, addDaysISO(-5));
  insertLog.run(p2, 'Leaf Check', 'Checked undersides for whiteflies — clean', 'Evenly moist', null, addDaysISO(-4));
  insertLog.run(p2, 'Watering', 'Evening root-zone watering', 'Dry surface', 400, addDaysISO(-4));
  insertLog.run(p3, 'Watering', 'Gentle watering', 'Lightly dry', 250, addDaysISO(-3));
  insertLog.run(p2, 'Watering', 'Deep watering with vermicompost tea', 'Dry top inch', 450, addDaysISO(-2));
  insertLog.run(p1, 'Cleaning', 'Wiped dust off broad leaves with damp cloth', 'Moist', null, addDaysISO(-1));
  insertLog.run(p3, 'Watering', 'Morning watering', 'Slightly dry', 250, addDaysISO(-1));

  // Seed starter reminders
  const insertReminder = db.prepare(`
    INSERT INTO reminders (plant_id, title, category, due_at, completed, notes)
    VALUES (?, ?, ?, ?, 0, ?)
  `);
  insertReminder.run(p2, 'Water Heirloom Tomato plant', 'Watering', addDaysISO(0.1), 'Water slowly at root base; avoid wetting lower leaves.');
  insertReminder.run(p3, 'Pinch Tulsi flower spikes & inspect leaves', 'Leaf Health', addDaysISO(1), 'Keep foliage dense and inspect tender tips for aphids.');
  insertReminder.run(p1, 'Add diluted vermicompost tea to Monstera', 'Fertilizing', addDaysISO(3), 'Monthly active-season organic feeding.');

  // Seed starter growth entry for Tomato so Growth Monitoring shows an immediate baseline entry
  db.prepare(`
    INSERT INTO growth_entries (plant_id, image_url, captured_at, notes, height_cm, leaf_count, visual_condition)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    p2,
    '/src/assets/images/plant_specimen_tomato_1797143624060.jpg',
    addDaysISO(-7).slice(0, 10),
    'Baseline fruiting photograph — healthy dark green canopy and early red fruit clusters.',
    48,
    34,
    'Healthy fruiting canopy'
  );

  db.prepare("INSERT INTO app_meta (key, value) VALUES ('initial_seed_v1', '1')").run();
}

seedIfNeeded();

export function getProfile(): UserProfile {
  return db.prepare('SELECT * FROM user_profile WHERE id = 1').get() as UserProfile;
}

export function updateProfile(updates: Partial<Pick<UserProfile, 'name' | 'preferred_language' | 'location_climate' | 'voice_auto_speak' | 'tts_engine'>>): UserProfile {
  const current = getProfile();
  const next = {
    name: updates.name?.trim() || current.name,
    preferred_language: updates.preferred_language === 'te' ? 'te' : updates.preferred_language === 'en' ? 'en' : current.preferred_language,
    location_climate: updates.location_climate?.trim() || current.location_climate,
    voice_auto_speak: typeof updates.voice_auto_speak === 'number' ? (updates.voice_auto_speak ? 1 : 0) : current.voice_auto_speak,
    tts_engine: updates.tts_engine === 'browser' ? 'browser' : updates.tts_engine === 'gemini' ? 'gemini' : current.tts_engine,
  };
  db.prepare(`
    UPDATE user_profile
    SET name = ?, preferred_language = ?, location_climate = ?, voice_auto_speak = ?, tts_engine = ?, updated_at = datetime('now')
    WHERE id = 1
  `).run(next.name, next.preferred_language, next.location_climate, next.voice_auto_speak, next.tts_engine);
  return getProfile();
}

export function listPlants(): PlantRecord[] {
  return db.prepare('SELECT * FROM plants ORDER BY updated_at DESC, id DESC').all() as PlantRecord[];
}

export function getPlantById(id: number): PlantRecord | undefined {
  return db.prepare('SELECT * FROM plants WHERE id = ?').get(id) as PlantRecord | undefined;
}

export function listReminders(): ReminderRecord[] {
  return db.prepare(`
    SELECT r.*, p.name AS plant_name
    FROM reminders r
    LEFT JOIN plants p ON r.plant_id = p.id
    ORDER BY r.completed ASC, r.due_at ASC
  `).all() as ReminderRecord[];
}

export function listAnalyses(limit = 30): PlantAnalysisRecord[] {
  const rows = db.prepare(`
    SELECT a.*, p.name AS plant_name
    FROM plant_analyses a
    LEFT JOIN plants p ON a.plant_id = p.id
    ORDER BY a.created_at DESC, a.id DESC
    LIMIT ?
  `).all(limit) as PlantAnalysisRecord[];

  return rows.map((row) => {
    try {
      return { ...row, result: JSON.parse(row.result_json) };
    } catch {
      return row;
    }
  });
}

export function listCareLogs(limit = 40): CareLog[] {
  return db.prepare(`
    SELECT c.*, p.name AS plant_name
    FROM care_logs c
    LEFT JOIN plants p ON c.plant_id = p.id
    ORDER BY c.performed_at DESC, c.id DESC
    LIMIT ?
  `).all(limit) as CareLog[];
}

export function listGrowthEntries(plantId?: number): GrowthEntry[] {
  const rows = (
    plantId
      ? db.prepare(`
          SELECT g.*, p.name AS plant_name
          FROM growth_entries g
          LEFT JOIN plants p ON g.plant_id = p.id
          WHERE g.plant_id = ?
          ORDER BY g.captured_at DESC, g.id DESC
        `).all(plantId)
      : db.prepare(`
          SELECT g.*, p.name AS plant_name
          FROM growth_entries g
          LEFT JOIN plants p ON g.plant_id = p.id
          ORDER BY g.captured_at DESC, g.id DESC
        `).all()
  ) as GrowthEntry[];

  return rows.map((r) => {
    if (!r.comparison_json) return { ...r, comparison: null };
    try {
      return { ...r, comparison: JSON.parse(r.comparison_json) };
    } catch {
      return { ...r, comparison: null };
    }
  });
}

export function listConversations(channel: 'voice' | 'doctor', limit = 60): ConversationMessage[] {
  return db.prepare(`
    SELECT * FROM (
      SELECT * FROM conversations WHERE channel = ? ORDER BY id DESC LIMIT ?
    ) ORDER BY id ASC
  `).all(channel, limit) as ConversationMessage[];
}

export function insertConversationMessage(
  channel: 'voice' | 'doctor',
  role: 'user' | 'assistant',
  content: string,
  language: 'en' | 'te',
  imageUrl: string | null = null,
  metadata: Record<string, unknown> | null = null
): ConversationMessage {
  const info = db.prepare(`
    INSERT INTO conversations (channel, role, content, language, image_url, metadata_json)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(channel, role, content, language, imageUrl, metadata ? JSON.stringify(metadata) : null);

  return db.prepare('SELECT * FROM conversations WHERE id = ?').get(info.lastInsertRowid) as ConversationMessage;
}

export function getDashboardAnalytics(): DashboardAnalytics {
  const plants = listPlants();
  const reminders = listReminders();
  const now = Date.now();

  const pendingReminders = reminders.filter((r) => !r.completed).length;
  const overdueReminders = reminders.filter((r) => !r.completed && new Date(r.due_at).getTime() < now).length;
  const totalAnalyses = (db.prepare('SELECT COUNT(*) AS cnt FROM plant_analyses').get() as { cnt: number }).cnt;
  const healthyPlants = plants.filter((p) => p.health_status === 'Healthy').length;

  // Build 7-day care activity series
  const logs = listCareLogs(100);
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const careActivityByDay: { day: string; waterings: number; checks: number }[] = [];

  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000);
    const key = d.toISOString().slice(0, 10);
    const dayLogs = logs.filter((l) => (l.performed_at || '').slice(0, 10) === key);
    careActivityByDay.push({
      day: dayNames[d.getDay()],
      waterings: dayLogs.filter((l) => l.action_type === 'Watering').length,
      checks: dayLogs.filter((l) => l.action_type !== 'Watering').length,
    });
  }

  const healthCounts: Record<string, number> = {
    Healthy: 0,
    'Needs Attention': 0,
    'Under Screening': 0,
    Recovering: 0,
  };
  for (const p of plants) {
    healthCounts[p.health_status] = (healthCounts[p.health_status] || 0) + 1;
  }

  const healthBreakdown = [
    { name: 'Healthy', value: healthCounts['Healthy'], color: '#15803D' },
    { name: 'Needs Attention', value: healthCounts['Needs Attention'], color: '#D97706' },
    { name: 'Under Screening', value: healthCounts['Under Screening'], color: '#DC2626' },
    { name: 'Recovering', value: healthCounts['Recovering'], color: '#0284C7' },
  ].filter((item) => item.value > 0);

  const catMap = new Map<string, number>();
  for (const p of plants) {
    catMap.set(p.category, (catMap.get(p.category) || 0) + 1);
  }
  const categoryBreakdown = Array.from(catMap.entries()).map(([category, count]) => ({
    category,
    count,
  }));

  return {
    totalPlants: plants.length,
    pendingReminders,
    overdueReminders,
    totalAnalyses,
    healthyPlants,
    careActivityByDay,
    healthBreakdown,
    categoryBreakdown,
  };
}

// --- Authentication & Session Security Helpers ---

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function hashSessionToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function createSessionForUser(userId: number): string {
  // Prune expired sessions opportunistically
  db.prepare("DELETE FROM sessions WHERE expires_at <= datetime('now')").run();
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashSessionToken(rawToken);
  const expiresAt = new Date(Date.now() + 7 * 86400000).toISOString();
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)').run(
    tokenHash,
    userId,
    expiresAt
  );
  return rawToken;
}

export function registerUser(
  name: string,
  email: string,
  password: string,
  preferredLanguage: Language = 'en'
): { user: AuthUser; token: string } {
  const cleanEmail = email.trim().toLowerCase();
  const cleanName = name.trim().slice(0, 80);

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
  if (existing) {
    throw new Error('An account with this email already exists. Please sign in instead.');
  }

  const passwordHash = hashPassword(password);
  const info = db.prepare(`
    INSERT INTO users (name, email, password_hash, preferred_language)
    VALUES (?, ?, ?, ?)
  `).run(cleanName, cleanEmail, passwordHash, preferredLanguage === 'te' ? 'te' : 'en');

  const userId = Number(info.lastInsertRowid);
  const token = createSessionForUser(userId);
  const user = db.prepare(
    'SELECT id, name, email, preferred_language, created_at FROM users WHERE id = ?'
  ).get(userId) as AuthUser;

  // Keep profile display name synced
  updateProfile({ name: cleanName, preferred_language: user.preferred_language });

  return { user, token };
}

export function authenticateUser(
  email: string,
  password: string
): { user: AuthUser; token: string } | null {
  const cleanEmail = email.trim().toLowerCase();
  const row = db.prepare(
    'SELECT id, name, email, password_hash, preferred_language, created_at FROM users WHERE email = ?'
  ).get(cleanEmail) as (AuthUser & { password_hash: string }) | undefined;

  if (!row || !verifyPassword(password, row.password_hash)) {
    return null;
  }

  const token = createSessionForUser(row.id);
  const user: AuthUser = {
    id: row.id,
    name: row.name,
    email: row.email,
    preferred_language: row.preferred_language,
    created_at: row.created_at,
  };
  return { user, token };
}

export function getUserBySessionToken(rawToken: string): AuthUser | null {
  if (!rawToken || rawToken.length < 32) return null;
  const tokenHash = hashSessionToken(rawToken);
  const row = db.prepare(`
    SELECT u.id, u.name, u.email, u.preferred_language, u.created_at
    FROM sessions s
    JOIN users u ON s.user_id = u.id
    WHERE s.token_hash = ? AND s.expires_at > datetime('now')
  `).get(tokenHash) as AuthUser | undefined;
  return row ?? null;
}

export function revokeSessionToken(rawToken: string): void {
  if (!rawToken) return;
  const tokenHash = hashSessionToken(rawToken);
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
}

// --- Per-User Multi-Session Chat History Helpers ---

export function listChatSessions(userId: number, searchQuery = ''): ChatSession[] {
  const q = searchQuery.trim();
  if (q) {
    const like = `%${q}%`;
    return db.prepare(`
      SELECT
        s.id,
        s.user_id,
        s.title,
        s.language,
        s.created_at,
        s.updated_at,
        (SELECT COUNT(*) FROM chat_messages m WHERE m.session_id = s.id) AS message_count,
        COALESCE(
          (SELECT m.content FROM chat_messages m WHERE m.session_id = s.id ORDER BY m.id DESC LIMIT 1),
          ''
        ) AS last_message_preview
      FROM chat_sessions s
      WHERE s.user_id = ?
        AND (
          s.title LIKE ?
          OR EXISTS (
            SELECT 1 FROM chat_messages m
            WHERE m.session_id = s.id AND m.content LIKE ?
          )
        )
      ORDER BY s.updated_at DESC, s.id DESC
    `).all(userId, like, like) as ChatSession[];
  }

  return db.prepare(`
    SELECT
      s.id,
      s.user_id,
      s.title,
      s.language,
      s.created_at,
      s.updated_at,
      (SELECT COUNT(*) FROM chat_messages m WHERE m.session_id = s.id) AS message_count,
      COALESCE(
        (SELECT m.content FROM chat_messages m WHERE m.session_id = s.id ORDER BY m.id DESC LIMIT 1),
        ''
      ) AS last_message_preview
    FROM chat_sessions s
    WHERE s.user_id = ?
    ORDER BY s.updated_at DESC, s.id DESC
  `).all(userId) as ChatSession[];
}

export function getChatSessionById(userId: number, sessionId: number): ChatSession | null {
  const row = db.prepare(`
    SELECT
      s.id,
      s.user_id,
      s.title,
      s.language,
      s.created_at,
      s.updated_at,
      (SELECT COUNT(*) FROM chat_messages m WHERE m.session_id = s.id) AS message_count,
      COALESCE(
        (SELECT m.content FROM chat_messages m WHERE m.session_id = s.id ORDER BY m.id DESC LIMIT 1),
        ''
      ) AS last_message_preview
    FROM chat_sessions s
    WHERE s.id = ? AND s.user_id = ?
  `).get(sessionId, userId) as ChatSession | undefined;
  return row ?? null;
}

export function createChatSession(
  userId: number,
  title = 'New Plant Chat',
  language: Language = 'en'
): ChatSession {
  const info = db.prepare(`
    INSERT INTO chat_sessions (user_id, title, language)
    VALUES (?, ?, ?)
  `).run(userId, title.trim().slice(0, 100) || 'New Plant Chat', language === 'te' ? 'te' : 'en');
  return getChatSessionById(userId, Number(info.lastInsertRowid))!;
}

export function renameChatSession(
  userId: number,
  sessionId: number,
  title: string
): ChatSession | null {
  const cleanTitle = title.trim().slice(0, 100);
  if (!cleanTitle) return null;
  const info = db.prepare(`
    UPDATE chat_sessions
    SET title = ?, updated_at = datetime('now')
    WHERE id = ? AND user_id = ?
  `).run(cleanTitle, sessionId, userId);
  if (info.changes === 0) return null;
  return getChatSessionById(userId, sessionId);
}

export function deleteChatSession(userId: number, sessionId: number): boolean {
  const info = db.prepare('DELETE FROM chat_sessions WHERE id = ? AND user_id = ?').run(
    sessionId,
    userId
  );
  return info.changes > 0;
}

export function getChatMessages(userId: number, sessionId: number, limit = 100): ChatMessage[] {
  const owned = getChatSessionById(userId, sessionId);
  if (!owned) return [];
  return db.prepare(`
    SELECT * FROM (
      SELECT * FROM chat_messages
      WHERE session_id = ? AND user_id = ?
      ORDER BY id DESC
      LIMIT ?
    ) ORDER BY id ASC
  `).all(sessionId, userId, limit) as ChatMessage[];
}

export function insertChatMessage(
  userId: number,
  sessionId: number,
  role: 'user' | 'assistant',
  content: string,
  language: Language,
  imageUrl: string | null = null,
  metadata: Record<string, unknown> | null = null
): ChatMessage {
  const info = db.prepare(`
    INSERT INTO chat_messages (session_id, user_id, role, content, language, image_url, metadata_json)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    sessionId,
    userId,
    role,
    content,
    language === 'te' ? 'te' : 'en',
    imageUrl,
    metadata ? JSON.stringify(metadata) : null
  );

  db.prepare("UPDATE chat_sessions SET updated_at = datetime('now') WHERE id = ? AND user_id = ?").run(
    sessionId,
    userId
  );

  return db.prepare('SELECT * FROM chat_messages WHERE id = ?').get(info.lastInsertRowid) as ChatMessage;
}

