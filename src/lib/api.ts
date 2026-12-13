import type {
  AuthUser,
  BootstrapPayload,
  ChatMessage,
  ChatSession,
  ConversationMessage,
  DiseaseScreeningResult,
  FertilizerAdviceResult,
  GrowthComparisonResult,
  GrowthEntry,
  GuidePlant,
  Language,
  PlantIdentificationResult,
  PlantRecord,
  ReminderRecord,
  SuggestedReminder,
  UserProfile,
  WateringAdviceResult,
} from '../types';

// Stored exclusively in JS memory (never localStorage or sessionStorage)
let inMemoryAuthToken: string | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryAuthToken = token;
}

export function getAuthToken(): string | null {
  return inMemoryAuthToken;
}

async function handleResponse<T>(res: Response): Promise<T> {
  const text = await res.text();
  let data: unknown = {};
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      throw new Error(res.ok ? 'Invalid response from server.' : `Server error (${res.status})`);
    }
  }
  if (!res.ok) {
    const errObj = data as { error?: string };
    throw new Error(errObj?.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    throw new Error('You appear to be offline. Please check your internet connection and try again.');
  }
  try {
    const headers = new Headers(options?.headers || {});
    if (inMemoryAuthToken && !headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${inMemoryAuthToken}`);
    }
    const res = await fetch(url, { ...options, headers });
    return await handleResponse<T>(res);
  } catch (err) {
    if (err instanceof TypeError && /fetch/i.test(err.message)) {
      throw new Error('Unable to reach PlantCare AI server. Check your network connection.');
    }
    throw err;
  }
}

export const api = {
  // Authentication
  register: (payload: { name: string; email: string; password: string; language: Language }) =>
    apiFetch<{ user: AuthUser; token: string }>('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string }) =>
    apiFetch<{ user: AuthUser; token: string }>('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  getMe: () => apiFetch<{ user: AuthUser }>('/api/auth/me'),

  logout: () => apiFetch<{ loggedOut: boolean }>('/api/auth/logout', { method: 'POST' }),

  // Multi-Session AI Chat & Persistent Chat History
  listChatSessions: (q = '') => {
    const params = q ? `?q=${encodeURIComponent(q)}` : '';
    return apiFetch<{ sessions: ChatSession[] }>(`/api/chat/sessions${params}`);
  },

  createChatSession: (title = 'New Plant Chat', language: Language = 'en') =>
    apiFetch<{ session: ChatSession }>('/api/chat/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title, language }),
    }),

  renameChatSession: (id: number, title: string) =>
    apiFetch<{ session: ChatSession }>(`/api/chat/sessions/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title }),
    }),

  deleteChatSession: (id: number) =>
    apiFetch<{ deleted: boolean; id: number }>(`/api/chat/sessions/${id}`, {
      method: 'DELETE',
    }),

  getChatMessages: (sessionId: number) =>
    apiFetch<{ session: ChatSession; messages: ChatMessage[] }>(
      `/api/chat/sessions/${sessionId}/messages`
    ),

  sendChatMessage: (params: {
    sessionId: number;
    message: string;
    language: Language;
    imageFile?: File | null;
  }) => {
    const fd = new FormData();
    fd.append('message', params.message);
    fd.append('language', params.language);
    if (params.imageFile) fd.append('image', params.imageFile);
    return apiFetch<{
      session: ChatSession;
      userMessage: ChatMessage;
      assistantMessage: ChatMessage;
      suggestedReminder: SuggestedReminder | null;
      followUpSuggestions: string[];
    }>(`/api/chat/sessions/${params.sessionId}/messages`, {
      method: 'POST',
      body: fd,
    });
  },

  bootstrap: () => apiFetch<BootstrapPayload>('/api/bootstrap'),

  updateProfile: (payload: Partial<UserProfile>) =>
    apiFetch<UserProfile>('/api/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  getGuide: (q = '', category = 'All') => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (category && category !== 'All') params.set('category', category);
    return apiFetch<{ plants: GuidePlant[]; total: number }>(`/api/guide?${params.toString()}`);
  },

  identifyPlant: (file: File, language: Language, notes = '', plantId?: number | null) => {
    const fd = new FormData();
    fd.append('image', file);
    fd.append('language', language);
    if (notes) fd.append('notes', notes);
    if (plantId) fd.append('plantId', String(plantId));
    return apiFetch<{ id: number; imageUrl: string; result: PlantIdentificationResult }>(
      '/api/ai/identify',
      { method: 'POST', body: fd }
    );
  },

  screenDisease: (
    file: File,
    language: Language,
    plantName = '',
    notes = '',
    plantId?: number | null
  ) => {
    const fd = new FormData();
    fd.append('image', file);
    fd.append('language', language);
    if (plantName) fd.append('plantName', plantName);
    if (notes) fd.append('notes', notes);
    if (plantId) fd.append('plantId', String(plantId));
    return apiFetch<{ id: number; imageUrl: string; result: DiseaseScreeningResult }>(
      '/api/ai/disease',
      { method: 'POST', body: fd }
    );
  },

  sendAssistantMessage: (params: {
    channel: 'voice' | 'doctor';
    message: string;
    language: Language;
    imageFile?: File | null;
    autoCreateReminder?: boolean;
  }) => {
    const fd = new FormData();
    fd.append('channel', params.channel);
    fd.append('message', params.message);
    fd.append('language', params.language);
    if (params.autoCreateReminder) fd.append('autoCreateReminder', 'true');
    if (params.imageFile) fd.append('image', params.imageFile);
    return apiFetch<{
      userMessage: ConversationMessage;
      assistantMessage: ConversationMessage;
      detectedIntent: string;
      suggestedReminder: SuggestedReminder | null;
      createdReminder: ReminderRecord | null;
      followUpSuggestions: string[];
    }>('/api/ai/assistant', { method: 'POST', body: fd });
  },

  getConversations: (channel: 'voice' | 'doctor') =>
    apiFetch<{ messages: ConversationMessage[] }>(`/api/conversations/${channel}`),

  clearConversations: (channel: 'voice' | 'doctor') =>
    apiFetch<{ cleared: boolean }>(`/api/conversations/${channel}`, { method: 'DELETE' }),

  transcribeAudio: (audioBlob: Blob, language: Language) => {
    const fd = new FormData();
    const ext = audioBlob.type.includes('mp4') ? 'm4a' : audioBlob.type.includes('ogg') ? 'ogg' : 'webm';
    fd.append('audio', audioBlob, `recording.${ext}`);
    fd.append('language', language);
    return apiFetch<{ transcript: string }>('/api/ai/transcribe', {
      method: 'POST',
      body: fd,
    });
  },

  synthesizeSpeech: (text: string, language: Language) =>
    apiFetch<{ audioBase64: string; mimeType: string }>('/api/ai/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, language }),
    }),

  getWateringAdvice: (payload: {
    plantName: string;
    category: string;
    soilType: string;
    soilMoisture: string;
    climate: string;
    lastWatered: string;
    language: Language;
  }) =>
    apiFetch<{ advice: WateringAdviceResult }>('/api/ai/watering-advice', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  getFertilizerAdvice: (payload: {
    plantName: string;
    growthStage: string;
    soilType: string;
    symptoms: string;
    language: Language;
  }) =>
    apiFetch<{ advice: FertilizerAdviceResult }>('/api/ai/fertilizer-advice', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  createPlant: (fd: FormData) =>
    apiFetch<{ plant: PlantRecord }>('/api/plants', { method: 'POST', body: fd }),

  updatePlant: (id: number, fd: FormData) =>
    apiFetch<{ plant: PlantRecord }>(`/api/plants/${id}`, { method: 'PUT', body: fd }),

  deletePlant: (id: number) =>
    apiFetch<{ deleted: boolean }>(`/api/plants/${id}`, { method: 'DELETE' }),

  logPlantCare: (
    id: number,
    payload: {
      action_type?: string;
      notes?: string;
      soil_moisture?: string;
      amount_ml?: number | null;
      watering_frequency_days?: number;
    }
  ) =>
    apiFetch<{ plant: PlantRecord }>(`/api/plants/${id}/water`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  createReminder: (payload: {
    plant_id?: number | null;
    title: string;
    category: ReminderRecord['category'];
    due_at: string;
    notes?: string;
  }) =>
    apiFetch<{ reminder: ReminderRecord }>('/api/reminders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  updateReminder: (id: number, payload: Partial<ReminderRecord>) =>
    apiFetch<{ reminder: ReminderRecord }>(`/api/reminders/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    }),

  deleteReminder: (id: number) =>
    apiFetch<{ deleted: boolean }>(`/api/reminders/${id}`, { method: 'DELETE' }),

  deleteAnalysis: (id: number) =>
    apiFetch<{ deleted: boolean }>(`/api/analyses/${id}`, { method: 'DELETE' }),

  addGrowthEntry: (fd: FormData) =>
    apiFetch<{ entry: GrowthEntry }>('/api/growth', { method: 'POST', body: fd }),

  compareGrowth: (beforeEntryId: number, afterEntryId: number, language: Language) =>
    apiFetch<{
      comparison: GrowthComparisonResult;
      beforeEntry: GrowthEntry;
      afterEntry: GrowthEntry;
    }>('/api/growth/compare', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ beforeEntryId, afterEntryId, language }),
    }),

  deleteGrowthEntry: (id: number) =>
    apiFetch<{ deleted: boolean }>(`/api/growth/${id}`, { method: 'DELETE' }),

  wipeUserData: (scope: 'conversations' | 'analyses' | 'all') =>
    apiFetch<{ cleared: boolean }>(`/api/user-data?scope=${scope}`, { method: 'DELETE' }),
};
