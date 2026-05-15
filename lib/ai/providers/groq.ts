import Groq from 'groq-sdk';
import {
  MapNarration as MapNarrationSchema,
  type NarrationInput,
  type BiomeKey,
  type IconHint,
  type PurposeHint,
} from '../schema';
import { SYSTEM_PROMPT, buildUserPrompt, appendValidatorError } from '../prompt';
import type { NarrationAttempt } from './anthropic';

export const GROQ_MODEL = 'llama-3.3-70b-versatile';
const MAX_OUTPUT_TOKENS = 2048;

let _client: Groq | null = null;
function client(): Groq {
  if (_client) return _client;
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error('GROQ_API_KEY is not set.');
  _client = new Groq({ apiKey });
  return _client;
}

const JSON_INSTRUCTION = `

Return a single JSON object matching this TypeScript shape:
{
  realmName: string;
  cartouche: string;
  regions: {
    topLevelDir: string;
    biomeKey: 'forest'|'mountain'|'marsh'|'desert'|'tundra'|'plains'|'coast'|'volcanic'|'archipelago'|'wastes';
    fantasyName: string;
    flavor: string;
    iconHint: 'castle'|'tower'|'temple'|'ruin'|'village'|'lighthouse'|'fortress'|'observatory'|'crypt'|'shrine';
  }[];
  hubs: { filePath: string; cityName: string }[];
}

Output only the JSON object — no commentary, no markdown fences.`;

const HINT_TO_BIOME: Record<PurposeHint, BiomeKey> = {
  tests: 'marsh',
  docs: 'plains',
  scripts: 'volcanic',
  migrations: 'coast',
  web: 'coast',
  core: 'mountain',
  assets: 'desert',
};

const HINT_TO_ICON: Record<PurposeHint, IconHint> = {
  tests: 'observatory',
  docs: 'temple',
  scripts: 'tower',
  migrations: 'lighthouse',
  web: 'fortress',
  core: 'castle',
  assets: 'shrine',
};

const VALID_BIOMES: ReadonlySet<string> = new Set([
  'forest','mountain','marsh','desert','tundra','plains','coast','volcanic','archipelago','wastes',
]);
const VALID_ICONS: ReadonlySet<string> = new Set([
  'castle','tower','temple','ruin','village','lighthouse','fortress','observatory','crypt','shrine',
]);

// Recover borderline-but-meaningful Groq responses: fill missing/invalid biome
// and icon enum values from purposeHint, default empty hubs array, and clamp
// over-long flavor strings rather than rejecting the whole response.
function coerceTowardSchema(raw: unknown, input: NarrationInput): unknown {
  if (!raw || typeof raw !== 'object') return raw;
  const obj = { ...(raw as Record<string, unknown>) };
  const hintByDir = new Map(input.topLevelDirs.map((d) => [d.name, d.purposeHint]));

  if (Array.isArray(obj.regions)) {
    obj.regions = (obj.regions as unknown[]).map((r) => {
      if (!r || typeof r !== 'object') return r;
      const region = { ...(r as Record<string, unknown>) };
      const dir = typeof region.topLevelDir === 'string' ? region.topLevelDir : null;
      const hint = dir ? hintByDir.get(dir) ?? null : null;

      if (typeof region.biomeKey !== 'string' || !VALID_BIOMES.has(region.biomeKey)) {
        region.biomeKey = hint ? HINT_TO_BIOME[hint] : 'plains';
      }
      if (typeof region.iconHint !== 'string' || !VALID_ICONS.has(region.iconHint)) {
        region.iconHint = hint ? HINT_TO_ICON[hint] : 'village';
      }
      if (typeof region.flavor === 'string' && region.flavor.length > 280) {
        region.flavor = region.flavor.slice(0, 280);
      }
      return region;
    });
  }

  if (!Array.isArray(obj.hubs)) obj.hubs = [];
  if (typeof obj.cartouche === 'string' && obj.cartouche.length > 220) {
    obj.cartouche = (obj.cartouche as string).slice(0, 220);
  }
  return obj;
}

export async function generateNarrationGroq(input: NarrationInput): Promise<NarrationAttempt> {
  const basePrompt = buildUserPrompt(input);
  let userPrompt = basePrompt;
  let lastError = 'unknown';

  for (let attempt = 0; attempt < 2; attempt++) {
    const resp = await client().chat.completions.create({
      model: GROQ_MODEL,
      max_tokens: MAX_OUTPUT_TOKENS,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM_PROMPT + JSON_INSTRUCTION },
        { role: 'user', content: userPrompt },
      ],
    });

    const text = resp.choices[0]?.message?.content ?? '';
    const usage = {
      inputTokens: resp.usage?.prompt_tokens ?? 0,
      outputTokens: resp.usage?.completion_tokens ?? 0,
    };

    let raw: unknown;
    try {
      raw = JSON.parse(text);
    } catch {
      lastError = 'response was not valid JSON';
      console.warn('[narration] groq attempt', attempt, 'rejected:', lastError, '— rawSample:', text.slice(0, 400));
      userPrompt = appendValidatorError(basePrompt, lastError);
      continue;
    }

    const coerced = coerceTowardSchema(raw, input);
    const parsed = MapNarrationSchema.safeParse(coerced);
    if (parsed.success) {
      return { ok: true, narration: parsed.data, usage };
    }
    lastError = parsed.error.issues
      .map((i) => `${i.path.join('.') || '<root>'}: ${i.message}`)
      .join('; ');
    console.warn('[narration] groq attempt', attempt, 'rejected:', lastError, '— rawSample:', text.slice(0, 400));
    userPrompt = appendValidatorError(basePrompt, lastError);
  }

  return { ok: false, error: lastError };
}
