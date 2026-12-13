import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { formatKnowledgeForRAG, retrieveRelevantKnowledge } from './knowledgeBase.ts';
import type {
  ConversationMessage,
  DiseaseScreeningResult,
  FertilizerAdviceResult,
  GrowthComparisonResult,
  Language,
  PlantAnalysisRecord,
  PlantIdentificationResult,
  PlantRecord,
  ReminderRecord,
  SuggestedReminder,
  WateringAdviceResult,
} from '../src/types.ts';

const TEXT_VISION_MODEL = 'gemini-4-hydrogen';
const TRANSCRIBE_MODEL = 'gemini-3.5-transcribe';
const TTS_MODEL = 'gemini-3.8-flash-lite-tts';

function getApiKey(): string {
  const key = (process.env.GEMINI_API_KEY || '').trim();
  if (!key || key === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please check your API key in Settings > Secrets.'
    );
  }
  return key;
}

let cachedAi: GoogleGenAI | null = null;
let cachedTtsAi: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI {
  const apiKey = getApiKey();
  if (!cachedAi) {
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedAi;
}

function getTtsAiClient(): GoogleGenAI {
  const apiKey = getApiKey();
  if (!cachedTtsAi) {
    cachedTtsAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedTtsAi;
}

export function isGeminiConfigured(): boolean {
  const key = (process.env.GEMINI_API_KEY || '').trim();
  return Boolean(key && key !== 'MY_GEMINI_API_KEY');
}

async function withTimeoutAndRetry<T>(fn: () => Promise<T>, timeoutMs = 45000, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const result = await Promise.race([
        fn(),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('AI request timed out. Please try again.')), timeoutMs)
        ),
      ]);
      return result;
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isTransient = /429|503|UNAVAILABLE|RESOURCE_EXHAUSTED|timeout/i.test(msg);
      if (!isTransient || attempt === maxRetries) {
        break;
      }
      await new Promise((r) => setTimeout(r, 700 * Math.pow(2, attempt)));
    }
  }
  throw lastError;
}

function langDirective(language: Language): string {
  if (language === 'te') {
    return 'Respond in natural, clear, everyday Telugu (తెలుగు) using polite conversational wording. You may include universally recognized Latin scientific names in parentheses where helpful.';
  }
  return 'Respond in clear, warm, practical English suitable for home gardeners and farmers.';
}

function safeJsonParse<T>(raw: string | undefined, fallbackMessage: string): T {
  const text = (raw || '').trim();
  if (!text) {
    throw new Error(fallbackMessage);
  }
  const cleaned = text.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  return JSON.parse(cleaned) as T;
}

export async function identifyPlantWithGemini(
  imageBase64: string,
  mimeType: string,
  language: Language,
  userNotes = ''
): Promise<PlantIdentificationResult> {
  const ai = getAiClient();
  const ragPlants = retrieveRelevantKnowledge(userNotes || 'indoor outdoor vegetable medicinal plant', 4);
  const ragContext = formatKnowledgeForRAG(ragPlants);

  const systemInstruction = `You are PlantCare AI, a cautious botanical identification specialist.
${langDirective(language)}
CRITICAL SCIENTIFIC INTEGRITY RULES:
1. Examine the uploaded photograph carefully. If the image is blurry, too dark, shows no plant, or lacks enough visible botanical detail to identify reliably, set "isUnclear": true, set "confidenceLevel": "Low / Uncertain", do NOT invent a plant species, and ask clearly for a sharper, well-lit photograph in "clarificationRequest".
2. Never claim 100% certainty. Explain briefly why your confidence is High, Moderate, or Low / Uncertain based on visible features (leaf shape, venation, stem, flowers, fruit).
3. Ground care guidance in reliable horticulture practices without fabricating scientific citations.
Reference knowledge snippets (use only if relevant to what is visually present):
${ragContext}`;

  const response = await withTimeoutAndRetry(() =>
    ai.models.generateContent({
      model: TEXT_VISION_MODEL,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data: imageBase64,
            },
          },
          {
            text: `Identify the plant in this photograph and provide complete practical care requirements.${
              userNotes ? ` User notes: ${userNotes}` : ''
            }`,
          },
        ],
      },
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isUnclear: { type: Type.BOOLEAN },
            clarificationRequest: { type: Type.STRING },
            commonName: { type: Type.STRING },
            teluguName: { type: Type.STRING },
            scientificName: { type: Type.STRING },
            category: { type: Type.STRING },
            confidenceLevel: {
              type: Type.STRING,
              enum: ['High', 'Moderate', 'Low / Uncertain'],
            },
            confidenceExplanation: { type: Type.STRING },
            visibleCharacteristics: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            growingRequirements: { type: Type.STRING },
            sunlight: { type: Type.STRING },
            wateringGuidance: { type: Type.STRING },
            soilRequirements: { type: Type.STRING },
            suitableEnvironment: { type: Type.STRING },
            careSummarySpeech: {
              type: Type.STRING,
              description: 'A natural 2-3 sentence spoken summary in the target language.',
            },
          },
          required: [
            'isUnclear',
            'commonName',
            'teluguName',
            'scientificName',
            'category',
            'confidenceLevel',
            'confidenceExplanation',
            'visibleCharacteristics',
            'growingRequirements',
            'sunlight',
            'wateringGuidance',
            'soilRequirements',
            'suitableEnvironment',
            'careSummarySpeech',
          ],
        },
      },
    })
  );

  return safeJsonParse<PlantIdentificationResult>(
    response.text,
    'Could not parse plant identification response.'
  );
}

export async function screenPlantDiseaseWithGemini(
  imageBase64: string,
  mimeType: string,
  language: Language,
  plantNameHint = '',
  symptomNotes = ''
): Promise<DiseaseScreeningResult> {
  const ai = getAiClient();
  const ragPlants = retrieveRelevantKnowledge(`${plantNameHint} ${symptomNotes}`, 4);
  const ragContext = formatKnowledgeForRAG(ragPlants);

  const systemInstruction = `You are PlantCare AI, an educational plant health and disease screening assistant.
${langDirective(language)}
CRITICAL SAFETY & ACCURACY RULES:
1. Always distinguish AI visual screening from a confirmed laboratory or agronomist diagnosis. Never claim 100% disease detection accuracy.
2. Inspect visible symptoms carefully (yellowing/chlorosis, brown/black spots, powdery white patches, leaf curling, drying edges, holes/pest feeding, discoloration, or abnormal growth).
3. If the image is unclear, out of focus, too far away, or does not clearly show leaf/plant symptoms, set "isUnclear": true, "confidenceLevel": "Low / Uncertain", "severity": "Uncertain", and ask for a clearer close-up photo in "clarificationRequest".
4. NEVER recommend hazardous pesticide combinations, banned chemicals, or unsupported chemical dosages. Focus on safe cultural practices (airflow, pruning affected leaves, watering adjustments, soil drainage), gentle organic precautions (e.g., diluted neem oil, soap-water rinse, yellow sticky traps), and consulting a local horticulture/agricultural extension expert (e.g., KVK / Rythu Bharosa Kendra) for severe field crop outbreaks.
5. Include 2–3 helpful follow-up questions to refine understanding (watering frequency, sunlight, underside pest check, recent weather).
Reference horticulture context:
${ragContext}`;

  const response = await withTimeoutAndRetry(() =>
    ai.models.generateContent({
      model: TEXT_VISION_MODEL,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data: imageBase64,
            },
          },
          {
            text: `Screen this plant/leaf photograph for visible health issues or possible plant diseases.${
              plantNameHint ? ` Plant name hint: ${plantNameHint}.` : ''
            }${symptomNotes ? ` User observations: ${symptomNotes}.` : ''}`,
          },
        ],
      },
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.MEDIUM },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isUnclear: { type: Type.BOOLEAN },
            clarificationRequest: { type: Type.STRING },
            disclaimer: { type: Type.STRING },
            plantIdentified: { type: Type.STRING },
            possibleCondition: { type: Type.STRING },
            confidenceLevel: {
              type: Type.STRING,
              enum: ['High', 'Moderate', 'Low / Uncertain'],
            },
            severity: {
              type: Type.STRING,
              enum: ['Low', 'Moderate', 'High', 'Uncertain'],
            },
            visibleSymptoms: { type: Type.ARRAY, items: { type: Type.STRING } },
            possibleCauses: { type: Type.ARRAY, items: { type: Type.STRING } },
            explanation: { type: Type.STRING },
            suggestedNextSteps: { type: Type.ARRAY, items: { type: Type.STRING } },
            preventiveMeasures: { type: Type.ARRAY, items: { type: Type.STRING } },
            safeCareRecommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
            followUpQuestions: { type: Type.ARRAY, items: { type: Type.STRING } },
            spokenSummary: {
              type: Type.STRING,
              description: 'A clear, calm 2-3 sentence spoken summary in the target language.',
            },
          },
          required: [
            'isUnclear',
            'disclaimer',
            'plantIdentified',
            'possibleCondition',
            'confidenceLevel',
            'severity',
            'visibleSymptoms',
            'possibleCauses',
            'explanation',
            'suggestedNextSteps',
            'preventiveMeasures',
            'safeCareRecommendations',
            'followUpQuestions',
            'spokenSummary',
          ],
        },
      },
    })
  );

  return safeJsonParse<DiseaseScreeningResult>(
    response.text,
    'Could not parse disease screening response.'
  );
}

export interface AssistantTurnInput {
  channel: 'voice' | 'doctor';
  message: string;
  language: Language;
  climate: string;
  history: ConversationMessage[];
  savedPlants: PlantRecord[];
  recentAnalyses: PlantAnalysisRecord[];
  recentReminders: ReminderRecord[];
  imageBase64?: string;
  imageMimeType?: string;
}

export interface AssistantTurnOutput {
  reply: string;
  detectedIntent: 'general_care' | 'diagnosis' | 'watering' | 'fertilizer' | 'identification' | 'reminder' | 'other';
  suggestedReminder: SuggestedReminder | null;
  referencedPlants: string[];
  followUpSuggestions: string[];
}

export async function chatWithPlantAssistant(input: AssistantTurnInput): Promise<AssistantTurnOutput> {
  const ai = getAiClient();
  const ragPlants = retrieveRelevantKnowledge(input.message, 4);
  const ragContext = formatKnowledgeForRAG(ragPlants);

  const plantsSummary =
    input.savedPlants.length > 0
      ? input.savedPlants
          .map(
            (p) =>
              `- ${p.name} (${p.scientific_name || p.category}): Location=${p.location_type}, Health=${p.health_status}, WaterEvery=${p.watering_frequency_days}d, LastWatered=${p.last_watered_at || 'unknown'}, Soil=${p.soil_type}, MoistureNote=${p.soil_moisture_note}, Notes=${p.notes}`
          )
          .join('\n')
      : 'No saved plants yet.';

  const analysesSummary =
    input.recentAnalyses.length > 0
      ? input.recentAnalyses
          .slice(0, 5)
          .map((a) => `- [${a.analysis_type}] ${a.created_at}: ${a.summary} (Confidence: ${a.confidence_level})`)
          .join('\n')
      : 'No recent image analyses.';

  const remindersSummary =
    input.recentReminders.length > 0
      ? input.recentReminders
          .filter((r) => !r.completed)
          .slice(0, 6)
          .map((r) => `- ${r.title} (${r.category}, due ${r.due_at})`)
          .join('\n')
      : 'No pending reminders.';

  const todayISO = new Date().toISOString();

  const roleDesc =
    input.channel === 'voice'
      ? 'You are PlantCare AI Voice Assistant — natural, concise, helpful, and easy to listen to when spoken aloud.'
      : 'You are PlantCare AI Plant Doctor — an empathetic, thorough, practical botanical clinician who asks clarifying questions and gives structured, safe recommendations.';

  const systemInstruction = `${roleDesc}
Current UTC timestamp: ${todayISO}
User climate context: ${input.climate}

LANGUAGE RULES:
- Preferred UI language is: ${input.language === 'te' ? 'Telugu (తెలుగు)' : 'English'}.
- Understand English, Telugu, and Telugu-English mixed queries (e.g. "Naa tomato plant leaves yellow avuthunnayi, em cheyali?" or "Explain plant diseases in Telugu").
- If the user explicitly asks to respond in Telugu (or speaks in Telugu), respond in natural, easy-to-understand Telugu. If the user explicitly asks for English, respond in English. Otherwise follow the preferred UI language (${input.language === 'te' ? 'Telugu' : 'English'}).

SAFETY & HONESTY RULES:
- Ground your answers in the verified botanical knowledge and user's personal plant records below. Do not invent fake scientific citations.
- Distinguish visual/symptom predictions from confirmed lab diagnoses; avoid promising 100% certainty.
- Never recommend hazardous pesticide mixes or unsupported chemical dosages. Prioritize safe cultural care, organic approaches, and local horticulture extension experts for severe outbreaks.
- If the user asks to set a reminder (e.g., "Remind me to water my tomato plant tomorrow morning"), set "detectedIntent": "reminder" and populate "suggestedReminder" with a clean title, valid category ('Watering'|'Fertilizing'|'Leaf Health'|'Cleaning'|'Pest Inspection'|'General'), an ISO dueAt date calculated relative to ${todayISO}, and short notes. Otherwise set "suggestedReminder" to null.
- Keep voice assistant replies crisp (3–5 natural sentences unless detailed explanation is asked) with no markdown clutter like ** or ### so they sound natural when spoken aloud.

USER'S SAVED PLANTS:
${plantsSummary}

RECENT IMAGE ANALYSES:
${analysesSummary}

PENDING REMINDERS:
${remindersSummary}

VERIFIED PLANT KNOWLEDGE BASE (RAG):
${ragContext}`;

  const recentTurns = input.history.slice(-10).map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }],
  }));

  const currentParts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
  if (input.imageBase64 && input.imageMimeType) {
    currentParts.push({
      inlineData: {
        mimeType: input.imageMimeType,
        data: input.imageBase64,
      },
    });
  }
  currentParts.push({ text: input.message });

  const response = await withTimeoutAndRetry(() =>
    ai.models.generateContent({
      model: TEXT_VISION_MODEL,
      contents: [...recentTurns, { role: 'user', parts: currentParts }],
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reply: { type: Type.STRING },
            detectedIntent: {
              type: Type.STRING,
              enum: ['general_care', 'diagnosis', 'watering', 'fertilizer', 'identification', 'reminder', 'other'],
            },
            hasSuggestedReminder: { type: Type.BOOLEAN },
            reminderTitle: { type: Type.STRING },
            reminderCategory: {
              type: Type.STRING,
              enum: ['Watering', 'Fertilizing', 'Leaf Health', 'Cleaning', 'Pest Inspection', 'General'],
            },
            reminderDueAt: { type: Type.STRING },
            reminderNotes: { type: Type.STRING },
            referencedPlants: { type: Type.ARRAY, items: { type: Type.STRING } },
            followUpSuggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['reply', 'detectedIntent', 'hasSuggestedReminder', 'referencedPlants', 'followUpSuggestions'],
        },
      },
    })
  );

  const parsed = safeJsonParse<{
    reply: string;
    detectedIntent: AssistantTurnOutput['detectedIntent'];
    hasSuggestedReminder: boolean;
    reminderTitle?: string;
    reminderCategory?: ReminderRecord['category'];
    reminderDueAt?: string;
    reminderNotes?: string;
    referencedPlants: string[];
    followUpSuggestions: string[];
  }>(response.text, 'Could not parse assistant response.');

  let suggestedReminder: SuggestedReminder | null = null;
  if (parsed.hasSuggestedReminder && parsed.reminderTitle) {
    const dueDate = parsed.reminderDueAt && !Number.isNaN(Date.parse(parsed.reminderDueAt))
      ? new Date(parsed.reminderDueAt).toISOString()
      : new Date(Date.now() + 86400000).toISOString();

    suggestedReminder = {
      title: parsed.reminderTitle,
      category: parsed.reminderCategory || 'Watering',
      dueAt: dueDate,
      notes: parsed.reminderNotes || '',
    };
  }

  return {
    reply: parsed.reply,
    detectedIntent: parsed.detectedIntent,
    suggestedReminder,
    referencedPlants: parsed.referencedPlants || [],
    followUpSuggestions: (parsed.followUpSuggestions || []).slice(0, 3),
  };
}

export async function comparePlantGrowthWithGemini(
  beforeBase64: string,
  beforeMime: string,
  afterBase64: string,
  afterMime: string,
  beforeDate: string,
  afterDate: string,
  plantName: string,
  language: Language
): Promise<GrowthComparisonResult> {
  const ai = getAiClient();

  const systemInstruction = `You are PlantCare AI Growth Monitoring analyst.
${langDirective(language)}
CRITICAL SCIENTIFIC RIGOR:
1. Compare the earlier photograph (${beforeDate}) with the newer photograph (${afterDate}) of ${plantName || 'this plant'}.
2. Focus strictly on observable visual changes: canopy fullness, new leaf emergence, leaf turgor/droop, leaf color shifts, spots/browning, or stem extension.
3. Explicitly clarify in "scientificNote" that visual photographic comparison reflects qualitative visual changes and lighting/angle differences, and is NOT a substitute for scientifically measured height, leaf area, or biomass measurements.`;

  const response = await withTimeoutAndRetry(() =>
    ai.models.generateContent({
      model: TEXT_VISION_MODEL,
      contents: {
        parts: [
          { text: `Image 1 — Earlier photograph captured on ${beforeDate}:` },
          { inlineData: { mimeType: beforeMime, data: beforeBase64 } },
          { text: `Image 2 — Current photograph captured on ${afterDate}:` },
          { inlineData: { mimeType: afterMime, data: afterBase64 } },
          { text: `Compare these two photographs of ${plantName || 'the plant'} and summarize visible growth and health changes.` },
        ],
      },
      config: {
        systemInstruction,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            visibleGrowthChanges: { type: Type.ARRAY, items: { type: Type.STRING } },
            leafChanges: { type: Type.ARRAY, items: { type: Type.STRING } },
            colorChanges: { type: Type.ARRAY, items: { type: Type.STRING } },
            generalCondition: { type: Type.STRING },
            careAdjustments: { type: Type.ARRAY, items: { type: Type.STRING } },
            scientificNote: { type: Type.STRING },
            overallTrend: {
              type: Type.STRING,
              enum: ['Improving', 'Stable', 'Declining', 'Uncertain'],
            },
            spokenSummary: { type: Type.STRING },
          },
          required: [
            'visibleGrowthChanges',
            'leafChanges',
            'colorChanges',
            'generalCondition',
            'careAdjustments',
            'scientificNote',
            'overallTrend',
            'spokenSummary',
          ],
        },
      },
    })
  );

  return safeJsonParse<GrowthComparisonResult>(
    response.text,
    'Could not parse growth comparison response.'
  );
}

export async function getSmartWateringAdvice(
  plantName: string,
  category: string,
  soilType: string,
  soilMoisture: string,
  climate: string,
  lastWatered: string,
  language: Language
): Promise<WateringAdviceResult> {
  const ai = getAiClient();
  const rag = formatKnowledgeForRAG(retrieveRelevantKnowledge(`${plantName} ${category}`, 3));

  const response = await withTimeoutAndRetry(() =>
    ai.models.generateContent({
      model: TEXT_VISION_MODEL,
      contents: `Create a customized watering plan for:
Plant: ${plantName} (${category})
Soil type: ${soilType}
Current soil moisture observation: ${soilMoisture}
Climate / growing environment: ${climate}
Last watered: ${lastWatered || 'Not recorded'}`,
      config: {
        systemInstruction: `You are PlantCare AI Smart Watering Advisor. ${langDirective(language)}
Never apply one fixed schedule to every plant. Adjust watering frequency and volume specifically for species, pot/soil drainage, current moisture feel, and local climate.
Reference knowledge:
${rag}`,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            recommendedFrequencyDays: { type: Type.INTEGER },
            waterAmountGuidance: { type: Type.STRING },
            soilCheckMethod: { type: Type.STRING },
            climateAdjustment: { type: Type.STRING },
            overwateringSigns: { type: Type.ARRAY, items: { type: Type.STRING } },
            underwateringSigns: { type: Type.ARRAY, items: { type: Type.STRING } },
            nextAction: { type: Type.STRING },
            spokenSummary: { type: Type.STRING },
          },
          required: [
            'recommendedFrequencyDays',
            'waterAmountGuidance',
            'soilCheckMethod',
            'climateAdjustment',
            'overwateringSigns',
            'underwateringSigns',
            'nextAction',
            'spokenSummary',
          ],
        },
      },
    })
  );

  return safeJsonParse<WateringAdviceResult>(
    response.text,
    'Could not parse smart watering advice.'
  );
}

export async function getFertilizerAdvice(
  plantName: string,
  growthStage: string,
  soilType: string,
  symptoms: string,
  language: Language
): Promise<FertilizerAdviceResult> {
  const ai = getAiClient();
  const rag = formatKnowledgeForRAG(retrieveRelevantKnowledge(plantName, 3));

  const response = await withTimeoutAndRetry(() =>
    ai.models.generateContent({
      model: TEXT_VISION_MODEL,
      contents: `Provide safe organic-first fertilizer and nutrient guidance for:
Plant: ${plantName}
Growth stage: ${growthStage}
Soil type: ${soilType}
Observed leaf/growth symptoms: ${symptoms || 'None reported'}`,
      config: {
        systemInstruction: `You are PlantCare AI Organic Nutrition & Fertilizer Advisor. ${langDirective(language)}
Prioritize safe organic inputs (vermicompost, well-rotted compost, neem cake, seaweed extract, banana peel tea, soil testing).
NEVER prescribe unsupported synthetic chemical dosages or hazardous chemical mixtures. Always include a practical safety caution.
Reference knowledge:
${rag}`,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            plantSummary: { type: Type.STRING },
            organicOptions: { type: Type.ARRAY, items: { type: Type.STRING } },
            compostGuidance: { type: Type.STRING },
            nutrientDeficiencyNotes: { type: Type.ARRAY, items: { type: Type.STRING } },
            applicationGuidance: { type: Type.STRING },
            growthStagePlan: { type: Type.STRING },
            safetyCaution: { type: Type.STRING },
            spokenSummary: { type: Type.STRING },
          },
          required: [
            'plantSummary',
            'organicOptions',
            'compostGuidance',
            'nutrientDeficiencyNotes',
            'applicationGuidance',
            'growthStagePlan',
            'safetyCaution',
            'spokenSummary',
          ],
        },
      },
    })
  );

  return safeJsonParse<FertilizerAdviceResult>(
    response.text,
    'Could not parse fertilizer advice.'
  );
}

export async function transcribeAudioWithGemini(
  audioBase64: string,
  mimeType: string,
  language: Language
): Promise<string> {
  const ai = getAiClient();
  const hint =
    language === 'te'
      ? 'Transcribe this spoken audio accurately. The speaker may speak Telugu (తెలుగు), English, or mixed Telugu-English about plants. Return only the clean transcript text without extra commentary.'
      : 'Transcribe this spoken audio accurately. The speaker may speak English, Telugu, or mixed Telugu-English about plants. Return only the clean transcript text without extra commentary.';

  const response = await withTimeoutAndRetry(() =>
    ai.models.generateContent({
      model: TRANSCRIBE_MODEL,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data: audioBase64,
            },
          },
          { text: hint },
        ],
      },
    })
  );

  return (response.text || '').trim();
}

export async function synthesizeSpeechWithGemini(
  text: string,
  language: Language
): Promise<string> {
  const ttsAi = getTtsAiClient();
  const trimmed = text.replace(/[*#_`]/g, '').trim().slice(0, 1200);
  if (!trimmed) {
    throw new Error('No text provided for speech synthesis.');
  }

  const style =
    language === 'te'
      ? 'Warm, clear, natural Telugu botanical assistant voice speaking at a comfortable steady pace'
      : 'Warm, friendly, clear botanical expert voice speaking at a natural conversational pace';

  const response = await withTimeoutAndRetry(() =>
    ttsAi.models.generateContent({
      model: TTS_MODEL,
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: trimmed,
              speechMetadata: {
                style,
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    })
  );

  const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
  if (!base64Audio) {
    throw new Error('Speech synthesis returned empty audio.');
  }
  return base64Audio;
}
