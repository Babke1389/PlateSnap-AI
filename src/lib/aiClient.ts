import i18n from '../i18n';

const GROQ_CHAT = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_AUDIO = 'https://api.groq.com/openai/v1/audio/transcriptions';
const GROQ_MODEL = 'qwen/qwen3.8-27b';
const WHISPER_MODEL = 'whisper-large-v3-turbo';
const GEMINI_MODEL = 'gemini-3.6-flash';
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;
const TIMEOUT_MS = 45000;
const RETRYABLE = new Set([429, 500, 502, 503]);

export class AiUnavailableError extends Error {
  constructor() {
    super(i18n.t('ai.unavailable', 'AI features are not set up in this build.'));
    this.name = 'AiUnavailableError';
  }
}

export function hasGroq(): boolean {
  return !!process.env.EXPO_PUBLIC_GROQ_API_KEY;
}

export function hasGemini(): boolean {
  return !!process.env.EXPO_PUBLIC_GEMINI_API_KEY;
}

const LANG_NAME: Record<string, string> = { en: 'English', sr: 'Serbian (Latin script)', es: 'Spanish', de: 'German', fr: 'French' };

export function appLanguageName(): string {
  return LANG_NAME[i18n.language] ?? 'English';
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchRetry(url: string, init: RequestInit, attempts = 3): Promise<Response> {
  let last: Response | null = null;
  for (let a = 0; a < attempts; a++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      last = await fetch(url, { ...init, signal: controller.signal });
    } catch (err: any) {
      clearTimeout(timer);
      if (err?.name === 'AbortError') throw new Error(i18n.t('ai.timeout', 'The request timed out. Check your connection and try again.'));
      if (a < attempts - 1) {
        await sleep(800 * (a + 1));
        continue;
      }
      throw new Error(i18n.t('ai.network', 'Could not connect. Check your internet connection and try again.'));
    }
    clearTimeout(timer);
    if (last.ok || !RETRYABLE.has(last.status) || a === attempts - 1) break;
    await sleep(1000 * (a + 1));
  }
  if (!last!.ok) {
    if (RETRYABLE.has(last!.status)) throw new Error(i18n.t('ai.busy', 'The AI service is busy right now. Please try again in a moment.'));
    const body = await last!.text().catch(() => '');
    throw new Error(`AI error ${last!.status}: ${body.slice(0, 160)}`);
  }
  return last!;
}

function stripThinking(s: string): string {
  return s.replace(/<think>[\s\S]*?<\/think>/g, '').trim();
}

export function parseJsonLoose<T>(content: string): T {
  const clean = stripThinking(content).replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  try {
    return JSON.parse(clean) as T;
  } catch {
    const m = clean.match(/\{[\s\S]*\}/);
    if (!m) throw new Error(i18n.t('ai.badResponse', 'The AI returned an unexpected answer. Please try again.'));
    return JSON.parse(m[0]) as T;
  }
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

async function groq(messages: ChatMessage[], json: boolean, temperature: number, maxTokens?: number): Promise<string> {
  const key = process.env.EXPO_PUBLIC_GROQ_API_KEY;
  if (!key) throw new AiUnavailableError();
  const res = await fetchRetry(GROQ_CHAT, {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages,
      temperature,
      ...(maxTokens ? { max_tokens: maxTokens } : {}),
      ...(json ? { response_format: { type: 'json_object' } } : {}),
    }),
  });
  const data = await res.json();
  return String(data?.choices?.[0]?.message?.content ?? '');
}

export async function groqJSON<T>(system: string, user: string, temperature = 0.2): Promise<T> {
  const content = await groq(
    [
      { role: 'system', content: system },
      { role: 'user', content: user },
    ],
    true,
    temperature
  );
  return parseJsonLoose<T>(content);
}

export async function groqChat(messages: ChatMessage[], temperature = 0.6, maxTokens = 900): Promise<string> {
  return stripThinking(await groq(messages, false, temperature, maxTokens));
}

export interface AiImage {
  base64: string;
  mime: string;
}

export async function geminiJSON<T>(prompt: string, image?: AiImage | AiImage[]): Promise<T> {
  const key = process.env.EXPO_PUBLIC_GEMINI_API_KEY;
  if (!key) throw new AiUnavailableError();
  const parts: object[] = [{ text: prompt }];
  for (const img of image ? (Array.isArray(image) ? image : [image]) : []) {
    parts.push({ inline_data: { mime_type: img.mime, data: img.base64 } });
  }
  const res = await fetchRetry(`${GEMINI_URL}?key=${key}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts }],
      generationConfig: { temperature: 0.2, responseMimeType: 'application/json' },
    }),
  });
  const data = await res.json();
  const text = (data?.candidates?.[0]?.content?.parts ?? []).map((p: { text?: string }) => p.text ?? '').join('');
  return parseJsonLoose<T>(text);
}

// Speech to text with Whisper on Groq. `uri` is a local audio file.
export async function transcribe(uri: string): Promise<string> {
  const key = process.env.EXPO_PUBLIC_GROQ_API_KEY;
  if (!key) throw new AiUnavailableError();
  const form = new FormData();
  const name = uri.split('/').pop() || 'voice.m4a';
  const ext = name.split('.').pop()?.toLowerCase();
  const type = ext === '3gp' ? 'audio/3gpp' : ext === 'wav' ? 'audio/wav' : 'audio/m4a';
  form.append('file', { uri, name, type } as unknown as Blob);
  form.append('model', WHISPER_MODEL);
  form.append('response_format', 'json');
  if (i18n.language && i18n.language !== 'en') form.append('language', i18n.language === 'sr' ? 'sr' : i18n.language);
  const res = await fetchRetry(GROQ_AUDIO, {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}` },
    body: form,
  });
  const data = await res.json();
  const text = String(data?.text ?? '').trim();
  return i18n.language === 'sr' ? cyrillicToLatin(text) : text;
}

const CYR: Record<string, string> = {
  А: 'A', Б: 'B', В: 'V', Г: 'G', Д: 'D', Ђ: 'Đ', Е: 'E', Ж: 'Ž', З: 'Z', И: 'I', Ј: 'J', К: 'K', Л: 'L', Љ: 'Lj', М: 'M',
  Н: 'N', Њ: 'Nj', О: 'O', П: 'P', Р: 'R', С: 'S', Т: 'T', Ћ: 'Ć', У: 'U', Ф: 'F', Х: 'H', Ц: 'C', Ч: 'Č', Џ: 'Dž', Ш: 'Š',
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', ђ: 'đ', е: 'e', ж: 'ž', з: 'z', и: 'i', ј: 'j', к: 'k', л: 'l', љ: 'lj', м: 'm',
  н: 'n', њ: 'nj', о: 'o', п: 'p', р: 'r', с: 's', т: 't', ћ: 'ć', у: 'u', ф: 'f', х: 'h', ц: 'c', ч: 'č', џ: 'dž', ш: 'š',
};

// Whisper often answers Serbian in Cyrillic; the app uses Latin script.
export function cyrillicToLatin(s: string): string {
  return s.replace(/[\u0400-\u04FF]/g, (ch) => CYR[ch] ?? ch);
}
