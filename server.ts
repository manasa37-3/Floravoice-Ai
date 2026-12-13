import 'dotenv/config';
import crypto from 'crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import multer from 'multer';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  authenticateUser,
  createChatSession,
  db,
  deleteChatSession,
  getChatMessages,
  getChatSessionById,
  getDashboardAnalytics,
  getPlantById,
  getProfile,
  getUserBySessionToken,
  insertChatMessage,
  insertConversationMessage,
  listAnalyses,
  listCareLogs,
  listChatSessions,
  listConversations,
  listGrowthEntries,
  listPlants,
  listReminders,
  registerUser,
  renameChatSession,
  revokeSessionToken,
  updateProfile,
  UPLOADS_DIR,
} from './server/db.ts';
import {
  chatWithPlantAssistant,
  comparePlantGrowthWithGemini,
  getFertilizerAdvice,
  getSmartWateringAdvice,
  identifyPlantWithGemini,
  isGeminiConfigured,
  screenPlantDiseaseWithGemini,
  synthesizeSpeechWithGemini,
  transcribeAudioWithGemini,
} from './server/gemini.ts';
import { PLANT_KNOWLEDGE_BASE } from './server/knowledgeBase.ts';
import type { AuthUser, ConversationMessage, Language } from './src/types.ts';

interface AuthenticatedRequest extends Request {
  authUser?: AuthUser;
  authToken?: string;
}

const PORT = Number(process.env.PORT) || 3000;
const MAX_IMAGE_BYTES = 6 * 1024 * 1024; // 6 MB
const MAX_AUDIO_BYTES = 10 * 1024 * 1024; // 10 MB

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '12mb' }));

// Security headers suitable for iframe preview
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_IMAGE_BYTES },
});

const audioUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_AUDIO_BYTES },
});

function detectImageType(buffer: Buffer): { mime: string; ext: string } | null {
  if (buffer.length < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { mime: 'image/jpeg', ext: '.jpg' };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return { mime: 'image/png', ext: '.png' };
  }
  // WebP: RIFF .... WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { mime: 'image/webp', ext: '.webp' };
  }
  return null;
}

function saveValidatedImage(file: Express.Multer.File): {
  url: string;
  mimeType: string;
  base64: string;
} {
  const detected = detectImageType(file.buffer);
  if (!detected) {
    throw new Error('Invalid image format. Please upload a valid JPG, PNG, or WebP photograph.');
  }
  const filename = `${crypto.randomUUID()}${detected.ext}`;
  const targetPath = path.resolve(UPLOADS_DIR, filename);
  if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
    throw new Error('Invalid upload target path.');
  }
  fs.writeFileSync(targetPath, file.buffer);
  return {
    url: `/api/uploads/${filename}`,
    mimeType: detected.mime,
    base64: file.buffer.toString('base64'),
  };
}

function readStoredImageAsBase64(imageUrl: string): { base64: string; mimeType: string } {
  let filePath = '';
  if (imageUrl.startsWith('/api/uploads/')) {
    const baseName = path.basename(imageUrl);
    const candidate = path.resolve(UPLOADS_DIR, baseName);
    if (!candidate.startsWith(UPLOADS_DIR + path.sep)) {
      throw new Error('Invalid image path.');
    }
    filePath = candidate;
  } else if (imageUrl.startsWith('/src/assets/images/')) {
    const assetsDir = path.resolve(process.cwd(), 'src', 'assets', 'images');
    const baseName = path.basename(imageUrl);
    const candidate = path.resolve(assetsDir, baseName);
    if (!candidate.startsWith(assetsDir + path.sep)) {
      throw new Error('Invalid asset path.');
    }
    filePath = candidate;
  } else {
    throw new Error('Unsupported stored image reference.');
  }

  if (!fs.existsSync(filePath)) {
    throw new Error('Stored photograph file not found.');
  }
  const buf = fs.readFileSync(filePath);
  const detected = detectImageType(buf);
  if (!detected) {
    throw new Error('Stored file is not a supported image.');
  }
  return { base64: buf.toString('base64'), mimeType: detected.mime };
}

function parseLanguage(val: unknown): Language {
  return val === 'te' ? 'te' : 'en';
}

function parsePositiveInt(val: unknown): number | null {
  const n = Number(val);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function formatApiError(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : 'An unexpected server error occurred.';
  if (/GEMINI_API_KEY|API_KEY_INVALID|PERMISSION_DENIED/i.test(msg)) {
    return {
      status: 503,
      message: 'Gemini API key issue detected. Please verify your API key in Settings > Secrets.',
    };
  }
  if (/RESOURCE_EXHAUSTED|429/i.test(msg)) {
    return {
      status: 429,
      message: 'AI service is temporarily busy or quota-limited. Please wait a moment and try again.',
    };
  }
  if (/Invalid image|File too large|Unsupported/i.test(msg)) {
    return { status: 400, message: msg };
  }
  return { status: 500, message: msg };
}

// Serve uploaded images safely with path confinement
app.get('/api/uploads/:filename', (req: Request, res: Response) => {
  const rawName = String(req.params.filename || '');
  if (!/^[a-zA-Z0-9_-]+\.(jpg|png|webp)$/.test(rawName)) {
    res.status(400).json({ error: 'Invalid filename.' });
    return;
  }
  const resolved = path.resolve(UPLOADS_DIR, rawName);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
    res.status(404).json({ error: 'Image not found.' });
    return;
  }
  res.sendFile(resolved);
});

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    apiReady: isGeminiConfigured(),
    timestamp: new Date().toISOString(),
  });
});

// --- Authentication Helpers & Routes ---

function extractBearerToken(req: Request): string {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return '';
  return header.slice(7).trim();
}

function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const token = extractBearerToken(req);
  const user = getUserBySessionToken(token);
  if (!user) {
    res.status(401).json({ error: 'Please sign in to access your account and chat history.' });
    return;
  }
  req.authUser = user;
  req.authToken = token;
  next();
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

app.post('/api/auth/register', (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const language = parseLanguage(req.body.language);

    if (name.length < 2) {
      res.status(400).json({ error: 'Please enter your name (at least 2 characters).' });
      return;
    }
    if (!EMAIL_REGEX.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be at least 6 characters long.' });
      return;
    }

    const result = registerUser(name, email, password, language);
    res.status(201).json(result);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Registration failed.';
    const status = /already exists/i.test(msg) ? 409 : 400;
    res.status(status).json({ error: msg });
  }
});

app.post('/api/auth/login', (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');

    if (!EMAIL_REGEX.test(email) || !password) {
      res.status(400).json({ error: 'Please enter both your email address and password.' });
      return;
    }

    const result = authenticateUser(email, password);
    if (!result) {
      res.status(401).json({ error: 'Incorrect email or password. Please try again.' });
      return;
    }

    updateProfile({ name: result.user.name });
    res.json(result);
  } catch (err) {
    const e = formatApiError(err);
    res.status(e.status).json({ error: e.message });
  }
});

app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  res.json({ user: req.authUser });
});

app.post('/api/auth/logout', (req: AuthenticatedRequest, res: Response) => {
  const token = extractBearerToken(req);
  if (token) {
    revokeSessionToken(token);
  }
  res.json({ loggedOut: true });
});

// --- Per-User AI Chat & Persistent Chat History Routes ---

app.get('/api/chat/sessions', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const q = String(req.query.q || '').trim();
  const sessions = listChatSessions(req.authUser!.id, q);
  res.json({ sessions });
});

app.post('/api/chat/sessions', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const title = String(req.body.title || '').trim() || 'New Plant Chat';
  const language = parseLanguage(req.body.language);
  const session = createChatSession(req.authUser!.id, title, language);
  res.status(201).json({ session });
});

app.patch('/api/chat/sessions/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const sessionId = parsePositiveInt(req.params.id);
  const title = String(req.body.title || '').trim();
  if (!sessionId || !title) {
    res.status(400).json({ error: 'Valid chat session ID and title are required.' });
    return;
  }
  const updated = renameChatSession(req.authUser!.id, sessionId, title);
  if (!updated) {
    res.status(404).json({ error: 'Chat session not found.' });
    return;
  }
  res.json({ session: updated });
});

app.delete('/api/chat/sessions/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const sessionId = parsePositiveInt(req.params.id);
  if (!sessionId) {
    res.status(400).json({ error: 'Invalid chat session ID.' });
    return;
  }
  const deleted = deleteChatSession(req.authUser!.id, sessionId);
  if (!deleted) {
    res.status(404).json({ error: 'Chat session not found.' });
    return;
  }
  res.json({ deleted: true, id: sessionId });
});

app.get('/api/chat/sessions/:id/messages', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const sessionId = parsePositiveInt(req.params.id);
  if (!sessionId) {
    res.status(400).json({ error: 'Invalid chat session ID.' });
    return;
  }
  const session = getChatSessionById(req.authUser!.id, sessionId);
  if (!session) {
    res.status(404).json({ error: 'Chat session not found.' });
    return;
  }
  const messages = getChatMessages(req.authUser!.id, sessionId, 120);
  res.json({ session, messages });
});

app.post(
  '/api/chat/sessions/:id/messages',
  requireAuth,
  imageUpload.single('image'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userId = req.authUser!.id;
      const sessionId = parsePositiveInt(req.params.id);
      if (!sessionId) {
        res.status(400).json({ error: 'Invalid chat session ID.' });
        return;
      }

      const session = getChatSessionById(userId, sessionId);
      if (!session) {
        res.status(404).json({ error: 'Chat session not found.' });
        return;
      }

      const rawMessage = String(req.body.message || '').trim();
      const language = parseLanguage(req.body.language);
      if (!rawMessage && !req.file) {
        res.status(400).json({ error: 'Please type a message or attach a plant photograph.' });
        return;
      }

      let savedImg: { url: string; mimeType: string; base64: string } | null = null;
      if (req.file) {
        savedImg = saveValidatedImage(req.file);
      }

      const effectiveMessage =
        rawMessage ||
        (language === 'te'
          ? 'ఈ మొక్క ఫోటోను పరిశీలించి వివరాలు మరియు సంరక్షణ సూచనలు చెప్పండి.'
          : 'Please examine this plant photograph and give care advice.');

      const existingMessages = getChatMessages(userId, sessionId, 24);
      const historyForAi: ConversationMessage[] = existingMessages.map((m) => ({
        id: m.id,
        channel: 'doctor',
        role: m.role,
        content: m.content,
        language: m.language,
        image_url: m.image_url,
        metadata_json: m.metadata_json,
        created_at: m.created_at,
      }));

      // Auto-title session on first user message if it still has default title
      if (
        existingMessages.length === 0 &&
        (session.title === 'New Plant Chat' || session.title === 'కొత్త మొక్క చాట్')
      ) {
        const autoTitle = effectiveMessage.replace(/\s+/g, ' ').slice(0, 52);
        renameChatSession(userId, sessionId, autoTitle + (effectiveMessage.length > 52 ? '…' : ''));
      }

      const userMessage = insertChatMessage(
        userId,
        sessionId,
        'user',
        effectiveMessage,
        language,
        savedImg?.url ?? null
      );

      const profile = getProfile();
      const aiResult = await chatWithPlantAssistant({
        channel: 'doctor',
        message: effectiveMessage,
        language,
        climate: profile.location_climate,
        history: historyForAi,
        savedPlants: listPlants(),
        recentAnalyses: listAnalyses(6),
        recentReminders: listReminders(),
        imageBase64: savedImg?.base64,
        imageMimeType: savedImg?.mimeType,
      });

      const assistantMessage = insertChatMessage(
        userId,
        sessionId,
        'assistant',
        aiResult.reply,
        language,
        null,
        {
          detectedIntent: aiResult.detectedIntent,
          suggestedReminder: aiResult.suggestedReminder,
          referencedPlants: aiResult.referencedPlants,
          followUpSuggestions: aiResult.followUpSuggestions,
        }
      );

      const updatedSession = getChatSessionById(userId, sessionId);

      res.json({
        session: updatedSession,
        userMessage,
        assistantMessage,
        suggestedReminder: aiResult.suggestedReminder,
        followUpSuggestions: aiResult.followUpSuggestions,
      });
    } catch (err) {
      const e = formatApiError(err);
      res.status(e.status).json({ error: e.message });
    }
  }
);

// Full bootstrap payload for dashboard & state hydration
app.get('/api/bootstrap', (_req, res) => {
  try {
    res.json({
      profile: getProfile(),
      plants: listPlants(),
      reminders: listReminders(),
      analyses: listAnalyses(30),
      careLogs: listCareLogs(40),
      growthEntries: listGrowthEntries(),
      analytics: getDashboardAnalytics(),
      guideCount: PLANT_KNOWLEDGE_BASE.length,
      apiReady: isGeminiConfigured(),
    });
  } catch (err) {
    const e = formatApiError(err);
    res.status(e.status).json({ error: e.message });
  }
});

// Profile & settings
app.get('/api/profile', (_req, res) => {
  res.json(getProfile());
});

app.put('/api/profile', (req, res) => {
  try {
    const updated = updateProfile({
      name: typeof req.body.name === 'string' ? req.body.name.slice(0, 80) : undefined,
      preferred_language: req.body.preferred_language,
      location_climate: typeof req.body.location_climate === 'string' ? req.body.location_climate.slice(0, 120) : undefined,
      voice_auto_speak: typeof req.body.voice_auto_speak === 'number' ? req.body.voice_auto_speak : undefined,
      tts_engine: req.body.tts_engine,
    });
    res.json(updated);
  } catch (err) {
    const e = formatApiError(err);
    res.status(e.status).json({ error: e.message });
  }
});

// Plant Care Guide (curated botanical library)
app.get('/api/guide', (req, res) => {
  const q = String(req.query.q || '').toLowerCase().trim();
  const category = String(req.query.category || '').trim();

  let items = PLANT_KNOWLEDGE_BASE;
  if (category && category !== 'All') {
    items = items.filter((p) => p.category.toLowerCase() === category.toLowerCase());
  }
  if (q) {
    items = items.filter((p) =>
      [p.commonName, p.teluguName, p.scientificName, p.category, p.description, p.descriptionTe]
        .join(' ')
        .toLowerCase()
        .includes(q)
    );
  }
  res.json({ plants: items, total: items.length });
});

// Personal Plant Collection CRUD
app.get('/api/plants', (_req, res) => {
  res.json({ plants: listPlants() });
});

app.post('/api/plants', imageUpload.single('image'), (req, res) => {
  try {
    const name = String(req.body.name || '').trim();
    if (!name) {
      res.status(400).json({ error: 'Plant name is required.' });
      return;
    }

    let imageUrl = typeof req.body.image_url === 'string' ? req.body.image_url.trim() : '';
    if (req.file) {
      imageUrl = saveValidatedImage(req.file).url;
    }
    if (imageUrl && !imageUrl.startsWith('/api/uploads/') && !imageUrl.startsWith('/src/assets/images/')) {
      imageUrl = '';
    }

    const freq = Math.max(1, Math.min(60, Number(req.body.watering_frequency_days) || 4));
    const nowIso = new Date().toISOString();
    const nextIso = new Date(Date.now() + freq * 86400000).toISOString();

    const info = db.prepare(`
      INSERT INTO plants (
        name, scientific_name, category, image_url, location_type, sunlight, soil_type,
        watering_frequency_days, last_watered_at, next_watering_at, soil_moisture_note, health_status, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      name.slice(0, 100),
      String(req.body.scientific_name || '').trim().slice(0, 120),
      String(req.body.category || 'Indoor').trim().slice(0, 50),
      imageUrl,
      String(req.body.location_type || 'Home Garden').trim().slice(0, 80),
      String(req.body.sunlight || 'Bright indirect light').trim().slice(0, 120),
      String(req.body.soil_type || 'Well-draining potting mix').trim().slice(0, 120),
      freq,
      req.body.last_watered_at || nowIso,
      req.body.next_watering_at || nextIso,
      String(req.body.soil_moisture_note || 'Balanced moisture').trim().slice(0, 120),
      ['Healthy', 'Needs Attention', 'Under Screening', 'Recovering'].includes(req.body.health_status)
        ? req.body.health_status
        : 'Healthy',
      String(req.body.notes || '').trim().slice(0, 1000)
    );

    const plant = getPlantById(Number(info.lastInsertRowid));
    res.status(201).json({ plant });
  } catch (err) {
    const e = formatApiError(err);
    res.status(e.status).json({ error: e.message });
  }
});

app.put('/api/plants/:id', imageUpload.single('image'), (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid plant ID.' });
      return;
    }
    const existing = getPlantById(id);
    if (!existing) {
      res.status(404).json({ error: 'Plant not found.' });
      return;
    }

    let imageUrl = existing.image_url;
    if (req.file) {
      imageUrl = saveValidatedImage(req.file).url;
    }

    const freq = Math.max(1, Math.min(60, Number(req.body.watering_frequency_days) || existing.watering_frequency_days));
    const healthStatus = ['Healthy', 'Needs Attention', 'Under Screening', 'Recovering'].includes(req.body.health_status)
      ? req.body.health_status
      : existing.health_status;

    db.prepare(`
      UPDATE plants
      SET name = ?, scientific_name = ?, category = ?, image_url = ?, location_type = ?,
          sunlight = ?, soil_type = ?, watering_frequency_days = ?, soil_moisture_note = ?,
          health_status = ?, notes = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(
      String(req.body.name || existing.name).trim().slice(0, 100),
      String(req.body.scientific_name ?? existing.scientific_name).trim().slice(0, 120),
      String(req.body.category || existing.category).trim().slice(0, 50),
      imageUrl,
      String(req.body.location_type ?? existing.location_type).trim().slice(0, 80),
      String(req.body.sunlight ?? existing.sunlight).trim().slice(0, 120),
      String(req.body.soil_type ?? existing.soil_type).trim().slice(0, 120),
      freq,
      String(req.body.soil_moisture_note ?? existing.soil_moisture_note).trim().slice(0, 120),
      healthStatus,
      String(req.body.notes ?? existing.notes).trim().slice(0, 1000),
      id
    );

    res.json({ plant: getPlantById(id) });
  } catch (err) {
    const e = formatApiError(err);
    res.status(e.status).json({ error: e.message });
  }
});

app.delete('/api/plants/:id', (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid plant ID.' });
    return;
  }
  const info = db.prepare('DELETE FROM plants WHERE id = ?').run(id);
  if (info.changes === 0) {
    res.status(404).json({ error: 'Plant not found.' });
    return;
  }
  res.json({ deleted: true, id });
});

// Log Watering / Care event
app.post('/api/plants/:id/water', (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid plant ID.' });
      return;
    }
    const plant = getPlantById(id);
    if (!plant) {
      res.status(404).json({ error: 'Plant not found.' });
      return;
    }

    const actionType = String(req.body.action_type || 'Watering').trim().slice(0, 40);
    const notes = String(req.body.notes || 'Watered plant').trim().slice(0, 400);
    const soilMoisture = String(req.body.soil_moisture || 'Freshly watered').trim().slice(0, 100);
    const amountMl = req.body.amount_ml ? Math.max(0, Math.min(20000, Number(req.body.amount_ml))) : null;
    const freqDays = req.body.watering_frequency_days
      ? Math.max(1, Math.min(60, Number(req.body.watering_frequency_days)))
      : plant.watering_frequency_days;

    const nowIso = new Date().toISOString();
    const nextIso = new Date(Date.now() + freqDays * 86400000).toISOString();

    db.prepare(`
      INSERT INTO care_logs (plant_id, action_type, notes, soil_moisture, amount_ml, performed_at)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(id, actionType, notes, soilMoisture, amountMl, nowIso);

    if (actionType === 'Watering') {
      db.prepare(`
        UPDATE plants
        SET watering_frequency_days = ?, last_watered_at = ?, next_watering_at = ?,
            soil_moisture_note = ?, updated_at = datetime('now')
        WHERE id = ?
      `).run(freqDays, nowIso, nextIso, soilMoisture, id);
    }

    res.status(201).json({
      plant: getPlantById(id),
      careLogs: listCareLogs(40),
    });
  } catch (err) {
    const e = formatApiError(err);
    res.status(e.status).json({ error: e.message });
  }
});

// AI Module 2: Plant Identification
app.post('/api/ai/identify', imageUpload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'Please upload a plant photograph to identify.' });
      return;
    }
    const language = parseLanguage(req.body.language);
    const userNotes = String(req.body.notes || '').trim().slice(0, 400);
    const plantId = parsePositiveInt(req.body.plantId);

    const savedImg = saveValidatedImage(req.file);
    const result = await identifyPlantWithGemini(
      savedImg.base64,
      savedImg.mimeType,
      language,
      userNotes
    );

    const summary = result.isUnclear
      ? result.clarificationRequest || 'Unclear image — clearer photo requested'
      : `${result.commonName}${result.scientificName ? ` (${result.scientificName})` : ''}`;

    const info = db.prepare(`
      INSERT INTO plant_analyses (plant_id, analysis_type, image_url, language, result_json, confidence_level, summary)
      VALUES (?, 'identification', ?, ?, ?, ?, ?)
    `).run(
      plantId,
      savedImg.url,
      language,
      JSON.stringify(result),
      result.confidenceLevel,
      summary.slice(0, 240)
    );

    res.json({
      id: Number(info.lastInsertRowid),
      imageUrl: savedImg.url,
      result,
    });
  } catch (err) {
    const e = formatApiError(err);
    res.status(e.status).json({ error: e.message });
  }
});

// AI Module 3: Plant Disease Screening
app.post('/api/ai/disease', imageUpload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'Please upload a clear leaf or plant photograph for disease screening.' });
      return;
    }
    const language = parseLanguage(req.body.language);
    const plantNameHint = String(req.body.plantName || '').trim().slice(0, 100);
    const symptomNotes = String(req.body.notes || '').trim().slice(0, 500);
    const plantId = parsePositiveInt(req.body.plantId);

    const savedImg = saveValidatedImage(req.file);
    const result = await screenPlantDiseaseWithGemini(
      savedImg.base64,
      savedImg.mimeType,
      language,
      plantNameHint,
      symptomNotes
    );

    const summary = result.isUnclear
      ? result.clarificationRequest || 'Unclear leaf photo — closer photograph needed'
      : `${result.possibleCondition} (${result.severity} severity)`;

    const info = db.prepare(`
      INSERT INTO plant_analyses (plant_id, analysis_type, image_url, language, result_json, confidence_level, summary)
      VALUES (?, 'disease', ?, ?, ?, ?, ?)
    `).run(
      plantId,
      savedImg.url,
      language,
      JSON.stringify(result),
      result.confidenceLevel,
      summary.slice(0, 240)
    );

    if (plantId && !result.isUnclear && (result.severity === 'Moderate' || result.severity === 'High')) {
      db.prepare("UPDATE plants SET health_status = 'Under Screening', updated_at = datetime('now') WHERE id = ?").run(plantId);
    }

    res.json({
      id: Number(info.lastInsertRowid),
      imageUrl: savedImg.url,
      result,
    });
  } catch (err) {
    const e = formatApiError(err);
    res.status(e.status).json({ error: e.message });
  }
});

app.get('/api/analyses', (_req, res) => {
  res.json({ analyses: listAnalyses(50) });
});

app.delete('/api/analyses/:id', (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid analysis ID.' });
    return;
  }
  db.prepare('DELETE FROM plant_analyses WHERE id = ?').run(id);
  res.json({ deleted: true, id });
});

// AI Module 1 & 4: Voice Assistant + AI Plant Doctor (Multimodal + Persistent Memory)
app.post('/api/ai/assistant', imageUpload.single('image'), async (req, res) => {
  try {
    const channel = req.body.channel === 'doctor' ? 'doctor' : 'voice';
    const message = String(req.body.message || '').trim();
    const language = parseLanguage(req.body.language);
    const autoCreateReminder = req.body.autoCreateReminder === 'true' || req.body.autoCreateReminder === true;

    if (!message && !req.file) {
      res.status(400).json({ error: 'Please speak or type a question before sending.' });
      return;
    }

    let savedImg: { url: string; mimeType: string; base64: string } | null = null;
    if (req.file) {
      savedImg = saveValidatedImage(req.file);
    }

    const effectiveMessage =
      message ||
      (language === 'te'
        ? 'ఈ మొక్క ఫోటోను పరిశీలించి వివరాలు మరియు సంరక్షణ సూచనలు చెప్పండి.'
        : 'Please examine this plant photo and explain what you observe and how to care for it.');

    const history = listConversations(channel, 20);
    const profile = getProfile();
    const savedPlants = listPlants();
    const recentAnalyses = listAnalyses(6);
    const recentReminders = listReminders();

    const userMsg = insertConversationMessage(
      channel,
      'user',
      effectiveMessage,
      language,
      savedImg?.url ?? null
    );

    const aiResult = await chatWithPlantAssistant({
      channel,
      message: effectiveMessage,
      language,
      climate: profile.location_climate,
      history,
      savedPlants,
      recentAnalyses,
      recentReminders,
      imageBase64: savedImg?.base64,
      imageMimeType: savedImg?.mimeType,
    });

    let createdReminder = null;
    if (aiResult.suggestedReminder && autoCreateReminder) {
      const rem = aiResult.suggestedReminder;
      const matchedPlant = savedPlants.find((p) =>
        rem.title.toLowerCase().includes(p.name.toLowerCase().split(' ')[0])
      );
      const rInfo = db.prepare(`
        INSERT INTO reminders (plant_id, title, category, due_at, completed, notes)
        VALUES (?, ?, ?, ?, 0, ?)
      `).run(
        matchedPlant?.id ?? null,
        rem.title.slice(0, 140),
        rem.category,
        rem.dueAt,
        rem.notes.slice(0, 400)
      );
      createdReminder = db.prepare('SELECT * FROM reminders WHERE id = ?').get(rInfo.lastInsertRowid);
    }

    const assistantMsg = insertConversationMessage(
      channel,
      'assistant',
      aiResult.reply,
      language,
      null,
      {
        detectedIntent: aiResult.detectedIntent,
        suggestedReminder: aiResult.suggestedReminder,
        createdReminderId: createdReminder ? (createdReminder as { id: number }).id : null,
        referencedPlants: aiResult.referencedPlants,
        followUpSuggestions: aiResult.followUpSuggestions,
      }
    );

    res.json({
      userMessage: userMsg,
      assistantMessage: assistantMsg,
      detectedIntent: aiResult.detectedIntent,
      suggestedReminder: aiResult.suggestedReminder,
      createdReminder,
      followUpSuggestions: aiResult.followUpSuggestions,
    });
  } catch (err) {
    const e = formatApiError(err);
    res.status(e.status).json({ error: e.message });
  }
});

// Conversations retrieval & clearing
app.get('/api/conversations/:channel', (req, res) => {
  const channel = req.params.channel === 'doctor' ? 'doctor' : 'voice';
  res.json({ messages: listConversations(channel, 80) });
});

app.delete('/api/conversations/:channel', (req, res) => {
  const channel = req.params.channel === 'doctor' ? 'doctor' : 'voice';
  db.prepare('DELETE FROM conversations WHERE channel = ?').run(channel);
  res.json({ cleared: true, channel });
});

// Speech-to-Text (Gemini audio transcription fallback for Telugu/English mic recordings)
app.post('/api/ai/transcribe', audioUpload.single('audio'), async (req, res) => {
  try {
    if (!req.file) {
      res.status(400).json({ error: 'No audio recording received.' });
      return;
    }
    const language = parseLanguage(req.body.language);
    const allowedAudioMimes = [
      'audio/webm',
      'audio/ogg',
      'audio/mp4',
      'audio/mpeg',
      'audio/wav',
      'audio/x-wav',
      'audio/mp3',
    ];
    const rawMime = (req.file.mimetype || 'audio/webm').split(';')[0].trim().toLowerCase();
    const mimeType = allowedAudioMimes.includes(rawMime) ? rawMime : 'audio/webm';
    const transcript = await transcribeAudioWithGemini(
      req.file.buffer.toString('base64'),
      mimeType,
      language
    );
    if (!transcript) {
      res.status(422).json({ error: 'Speech could not be recognized clearly. Please speak closer to the microphone.' });
      return;
    }
    res.json({ transcript });
  } catch (err) {
    const e = formatApiError(err);
    res.status(e.status).json({ error: e.message });
  }
});

// Text-to-Speech (Gemini 3.8 Flash Lite TTS — authentic Telugu & English WAV audio)
app.post('/api/ai/tts', async (req, res) => {
  try {
    const text = String(req.body.text || '').trim();
    const language = parseLanguage(req.body.language);
    if (!text) {
      res.status(400).json({ error: 'Text is required for speech playback.' });
      return;
    }
    const audioBase64 = await synthesizeSpeechWithGemini(text, language);
    res.json({ audioBase64, mimeType: 'audio/wav' });
  } catch (err) {
    const e = formatApiError(err);
    res.status(e.status).json({ error: e.message });
  }
});

// Smart Watering AI Advice
app.post('/api/ai/watering-advice', async (req, res) => {
  try {
    const plantName = String(req.body.plantName || '').trim();
    if (!plantName) {
      res.status(400).json({ error: 'Please select or enter a plant name.' });
      return;
    }
    const result = await getSmartWateringAdvice(
      plantName.slice(0, 100),
      String(req.body.category || 'Garden Plant').slice(0, 60),
      String(req.body.soilType || 'Loamy potting soil').slice(0, 120),
      String(req.body.soilMoisture || 'Top inch feels dry').slice(0, 120),
      String(req.body.climate || getProfile().location_climate).slice(0, 120),
      String(req.body.lastWatered || '').slice(0, 60),
      parseLanguage(req.body.language)
    );
    res.json({ advice: result });
  } catch (err) {
    const e = formatApiError(err);
    res.status(e.status).json({ error: e.message });
  }
});

// Fertilizer AI Advice
app.post('/api/ai/fertilizer-advice', async (req, res) => {
  try {
    const plantName = String(req.body.plantName || '').trim();
    if (!plantName) {
      res.status(400).json({ error: 'Please select or enter a plant name.' });
      return;
    }
    const result = await getFertilizerAdvice(
      plantName.slice(0, 100),
      String(req.body.growthStage || 'Vegetative').slice(0, 60),
      String(req.body.soilType || 'Well-draining loamy soil').slice(0, 120),
      String(req.body.symptoms || '').slice(0, 300),
      parseLanguage(req.body.language)
    );
    res.json({ advice: result });
  } catch (err) {
    const e = formatApiError(err);
    res.status(e.status).json({ error: e.message });
  }
});

// Reminders CRUD
app.get('/api/reminders', (_req, res) => {
  res.json({ reminders: listReminders() });
});

app.post('/api/reminders', (req, res) => {
  try {
    const title = String(req.body.title || '').trim();
    const dueAt = String(req.body.due_at || '').trim();
    if (!title || !dueAt || Number.isNaN(Date.parse(dueAt))) {
      res.status(400).json({ error: 'A valid reminder title and date/time are required.' });
      return;
    }
    const validCategories = ['Watering', 'Fertilizing', 'Leaf Health', 'Cleaning', 'Pest Inspection', 'General'];
    const category = validCategories.includes(req.body.category) ? req.body.category : 'Watering';
    const plantId = parsePositiveInt(req.body.plant_id);
    const notes = String(req.body.notes || '').trim().slice(0, 400);

    const info = db.prepare(`
      INSERT INTO reminders (plant_id, title, category, due_at, completed, notes)
      VALUES (?, ?, ?, ?, 0, ?)
    `).run(plantId, title.slice(0, 140), category, new Date(dueAt).toISOString(), notes);

    const created = db.prepare(`
      SELECT r.*, p.name AS plant_name
      FROM reminders r LEFT JOIN plants p ON r.plant_id = p.id
      WHERE r.id = ?
    `).get(info.lastInsertRowid);
    res.status(201).json({ reminder: created });
  } catch (err) {
    const e = formatApiError(err);
    res.status(e.status).json({ error: e.message });
  }
});

app.put('/api/reminders/:id', (req, res) => {
  try {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      res.status(400).json({ error: 'Invalid reminder ID.' });
      return;
    }
    const existing = db.prepare('SELECT * FROM reminders WHERE id = ?').get(id) as
      | { id: number; plant_id: number | null; title: string; category: string; due_at: string; completed: number; notes: string }
      | undefined;
    if (!existing) {
      res.status(404).json({ error: 'Reminder not found.' });
      return;
    }

    const completed = typeof req.body.completed === 'boolean'
      ? (req.body.completed ? 1 : 0)
      : typeof req.body.completed === 'number'
      ? (req.body.completed ? 1 : 0)
      : existing.completed;

    const completedAt = completed ? new Date().toISOString() : null;
    const dueAt = req.body.due_at && !Number.isNaN(Date.parse(req.body.due_at))
      ? new Date(req.body.due_at).toISOString()
      : existing.due_at;

    db.prepare(`
      UPDATE reminders
      SET plant_id = ?, title = ?, category = ?, due_at = ?, completed = ?, completed_at = ?, notes = ?
      WHERE id = ?
    `).run(
      req.body.plant_id !== undefined ? parsePositiveInt(req.body.plant_id) : existing.plant_id,
      String(req.body.title || existing.title).trim().slice(0, 140),
      String(req.body.category || existing.category).trim().slice(0, 40),
      dueAt,
      completed,
      completedAt,
      String(req.body.notes ?? existing.notes).trim().slice(0, 400),
      id
    );

    const updated = db.prepare(`
      SELECT r.*, p.name AS plant_name
      FROM reminders r LEFT JOIN plants p ON r.plant_id = p.id
      WHERE r.id = ?
    `).get(id);
    res.json({ reminder: updated });
  } catch (err) {
    const e = formatApiError(err);
    res.status(e.status).json({ error: e.message });
  }
});

app.delete('/api/reminders/:id', (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid reminder ID.' });
    return;
  }
  db.prepare('DELETE FROM reminders WHERE id = ?').run(id);
  res.json({ deleted: true, id });
});

// Growth Monitoring
app.get('/api/growth', (req, res) => {
  const plantId = parsePositiveInt(req.query.plantId);
  res.json({ entries: listGrowthEntries(plantId ?? undefined) });
});

app.post('/api/growth', imageUpload.single('image'), (req, res) => {
  try {
    const plantId = parsePositiveInt(req.body.plant_id);
    if (!plantId || !getPlantById(plantId)) {
      res.status(400).json({ error: 'Please select a valid saved plant.' });
      return;
    }
    if (!req.file) {
      res.status(400).json({ error: 'Please upload a plant photograph for this growth entry.' });
      return;
    }
    const saved = saveValidatedImage(req.file);
    const capturedAt = String(req.body.captured_at || new Date().toISOString().slice(0, 10)).slice(0, 30);
    const heightCm = req.body.height_cm ? Number(req.body.height_cm) : null;
    const leafCount = req.body.leaf_count ? Number(req.body.leaf_count) : null;

    const info = db.prepare(`
      INSERT INTO growth_entries (plant_id, image_url, captured_at, notes, height_cm, leaf_count, visual_condition)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      plantId,
      saved.url,
      capturedAt,
      String(req.body.notes || '').trim().slice(0, 500),
      Number.isFinite(heightCm) ? heightCm : null,
      Number.isInteger(leafCount) ? leafCount : null,
      String(req.body.visual_condition || 'Observed visually').trim().slice(0, 120)
    );

    const entry = db.prepare(`
      SELECT g.*, p.name AS plant_name
      FROM growth_entries g LEFT JOIN plants p ON g.plant_id = p.id
      WHERE g.id = ?
    `).get(info.lastInsertRowid);
    res.status(201).json({ entry });
  } catch (err) {
    const e = formatApiError(err);
    res.status(e.status).json({ error: e.message });
  }
});

app.post('/api/growth/compare', async (req, res) => {
  try {
    const beforeId = parsePositiveInt(req.body.beforeEntryId);
    const afterId = parsePositiveInt(req.body.afterEntryId);
    const language = parseLanguage(req.body.language);

    if (!beforeId || !afterId || beforeId === afterId) {
      res.status(400).json({ error: 'Please select two different dated growth photographs to compare.' });
      return;
    }

    const beforeEntry = db.prepare(`
      SELECT g.*, p.name AS plant_name FROM growth_entries g
      LEFT JOIN plants p ON g.plant_id = p.id WHERE g.id = ?
    `).get(beforeId) as { id: number; image_url: string; captured_at: string; plant_name: string } | undefined;

    const afterEntry = db.prepare(`
      SELECT g.*, p.name AS plant_name FROM growth_entries g
      LEFT JOIN plants p ON g.plant_id = p.id WHERE g.id = ?
    `).get(afterId) as { id: number; image_url: string; captured_at: string; plant_name: string } | undefined;

    if (!beforeEntry || !afterEntry) {
      res.status(404).json({ error: 'Selected growth entries could not be found.' });
      return;
    }

    const beforeImg = readStoredImageAsBase64(beforeEntry.image_url);
    const afterImg = readStoredImageAsBase64(afterEntry.image_url);

    const comparison = await comparePlantGrowthWithGemini(
      beforeImg.base64,
      beforeImg.mimeType,
      afterImg.base64,
      afterImg.mimeType,
      beforeEntry.captured_at,
      afterEntry.captured_at,
      afterEntry.plant_name || beforeEntry.plant_name || 'Saved Plant',
      language
    );

    db.prepare('UPDATE growth_entries SET comparison_json = ? WHERE id = ?').run(
      JSON.stringify(comparison),
      afterEntry.id
    );

    res.json({ comparison, beforeEntry, afterEntry });
  } catch (err) {
    const e = formatApiError(err);
    res.status(e.status).json({ error: e.message });
  }
});

app.delete('/api/growth/:id', (req, res) => {
  const id = parsePositiveInt(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'Invalid growth entry ID.' });
    return;
  }
  db.prepare('DELETE FROM growth_entries WHERE id = ?').run(id);
  res.json({ deleted: true, id });
});

// Privacy & User-Controlled Data Deletion
app.delete('/api/user-data', (req: AuthenticatedRequest, res: Response) => {
  const scope = String(req.query.scope || 'conversations');
  const token = extractBearerToken(req);
  const authUser = getUserBySessionToken(token);

  if (scope === 'conversations') {
    db.prepare('DELETE FROM conversations').run();
    if (authUser) {
      db.prepare('DELETE FROM chat_sessions WHERE user_id = ?').run(authUser.id);
    }
  } else if (scope === 'analyses') {
    db.prepare('DELETE FROM plant_analyses').run();
  } else if (scope === 'all') {
    db.prepare('DELETE FROM conversations').run();
    if (authUser) {
      db.prepare('DELETE FROM chat_sessions WHERE user_id = ?').run(authUser.id);
    }
    db.prepare('DELETE FROM plant_analyses').run();
    db.prepare('DELETE FROM reminders').run();
    db.prepare('DELETE FROM care_logs').run();
    db.prepare('DELETE FROM growth_entries').run();
    db.prepare('DELETE FROM plants').run();
  } else {
    res.status(400).json({ error: 'Unsupported deletion scope.' });
    return;
  }
  res.json({ cleared: true, scope });
});

// Handle Multer & JSON parse errors cleanly
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      res.status(400).json({ error: 'Uploaded file is too large. Images must be 6 MB or smaller.' });
      return;
    }
    res.status(400).json({ error: err.message });
    return;
  }
  const e = formatApiError(err);
  res.status(e.status).json({ error: e.message });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`PlantCare AI server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
