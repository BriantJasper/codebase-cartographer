import type { MapNarration, NarrationInput } from './schema';
import { generateNarrationAnthropic, ANTHROPIC_MODEL } from './providers/anthropic';
import { generateNarrationGroq, GROQ_MODEL } from './providers/groq';
import { anthropicAvailable } from './budget';
import { buildFallbackNarration } from './fallback';

export type ProviderName = 'anthropic' | 'groq' | 'fallback';

export type NarrationResult = {
  provider: ProviderName;
  model: string;
  degraded: boolean;
  narration: MapNarration;
  usage?: { inputTokens: number; outputTokens: number };
};

/* ============================================================================
   Single entry point for narration. Tries Anthropic (with one retry on
   validator failure), falls through to Groq (with one retry), and finally
   to a deterministic placeholder so a map is never blocked on LLM trouble.
   ============================================================================ */

export async function generateMapNarration(input: NarrationInput): Promise<NarrationResult> {
  let anthropicError: string | null = null;
  let groqError: string | null = null;
  const anthropicOk = await anthropicAvailable();

  if (anthropicOk) {
    const r = await generateNarrationAnthropic(input);
    if (r.ok) {
      return {
        provider: 'anthropic',
        model: ANTHROPIC_MODEL,
        degraded: false,
        narration: r.narration,
        usage: r.usage,
      };
    }
    anthropicError = r.error;
  }

  if (process.env.GROQ_API_KEY) {
    const r = await generateNarrationGroq(input);
    if (r.ok) {
      return {
        provider: 'groq',
        model: GROQ_MODEL,
        degraded: true,
        narration: r.narration,
        usage: r.usage,
      };
    }
    groqError = r.error;
  }

  console.warn('[narration] falling back to deterministic placeholder', {
    anthropicAvailable: anthropicOk,
    anthropicError,
    groqError,
  });

  return {
    provider: 'fallback',
    model: 'deterministic',
    degraded: true,
    narration: buildFallbackNarration(input),
  };
}
