import Anthropic from '@anthropic-ai/sdk';
import type { Tool, ToolUseBlock } from '@anthropic-ai/sdk/resources/messages';
import {
  MapNarration as MapNarrationSchema,
  type MapNarration,
  type NarrationInput,
} from '../schema';
import {
  SYSTEM_PROMPT,
  NARRATION_TOOL_NAME,
  buildUserPrompt,
  appendValidatorError,
} from '../prompt';
import { narrateMapToolSchema } from '../tool-schema';
import { recordAnthropicUsage } from '../budget';

export const ANTHROPIC_MODEL = 'claude-sonnet-4-6';
const MAX_OUTPUT_TOKENS = 2048;

let _client: Anthropic | null = null;
function client(): Anthropic {
  if (_client) return _client;
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error('ANTHROPIC_API_KEY is not set.');
  _client = new Anthropic({ apiKey });
  return _client;
}

export type NarrationAttempt =
  | { ok: true; narration: MapNarration; usage: { inputTokens: number; outputTokens: number } }
  | { ok: false; error: string };

export async function generateNarrationAnthropic(
  input: NarrationInput,
): Promise<NarrationAttempt> {
  const basePrompt = buildUserPrompt(input);
  let userPrompt = basePrompt;
  let lastError = 'unknown';

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const resp = await client().messages.create({
        model: ANTHROPIC_MODEL,
        max_tokens: MAX_OUTPUT_TOKENS,
        system: SYSTEM_PROMPT,
        tools: [
          {
            name: NARRATION_TOOL_NAME,
            description: 'Render the repository as a fantasy realm.',
            input_schema: narrateMapToolSchema as unknown as Tool['input_schema'],
          },
        ],
        tool_choice: { type: 'tool', name: NARRATION_TOOL_NAME },
        messages: [{ role: 'user', content: userPrompt }],
      });

      await recordAnthropicUsage({
        inputTokens: resp.usage.input_tokens,
        outputTokens: resp.usage.output_tokens,
      }).catch(() => {
        /* budget tracking is best-effort */
      });

      const toolUse = resp.content.find(
        (b): b is ToolUseBlock => b.type === 'tool_use',
      );
      if (!toolUse) {
        lastError = 'no tool_use block returned';
        console.warn('[narration] anthropic attempt', attempt, 'rejected:', lastError);
        userPrompt = appendValidatorError(basePrompt, lastError);
        continue;
      }

      const parsed = MapNarrationSchema.safeParse(toolUse.input);
      if (parsed.success) {
        return {
          ok: true,
          narration: parsed.data,
          usage: {
            inputTokens: resp.usage.input_tokens,
            outputTokens: resp.usage.output_tokens,
          },
        };
      }

      lastError = parsed.error.issues
        .map((i) => `${i.path.join('.') || '<root>'}: ${i.message}`)
        .join('; ');
      console.warn('[narration] anthropic attempt', attempt, 'rejected:', lastError);
      userPrompt = appendValidatorError(basePrompt, lastError);
    } catch (e) {
      // Network errors, 401 auth failures, rate limits — surface as a recoverable
      // {ok:false} so the router can fall through to Groq instead of throwing.
      lastError = e instanceof Error ? e.message : String(e);
      console.warn('[narration] anthropic attempt', attempt, 'threw:', lastError);
      userPrompt = appendValidatorError(basePrompt, lastError);
    }
  }

  return { ok: false, error: lastError };
}
