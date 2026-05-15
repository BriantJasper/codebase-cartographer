import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';

/* ============================================================================
   Per-IP rate limiting via Upstash. Two buckets:

   - mapGeneration: 3 fresh map renders per IP per hour
   - mapRead:      60 reads per IP per minute (cached map page + SSE events)

   In dev (no Upstash creds), returns success: true so localhost iteration
   never blocks. Production deploys must set the env vars.
   ============================================================================ */

const URL = process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;
const redis = URL && TOKEN ? new Redis({ url: URL, token: TOKEN }) : null;

const generation = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(3, '1 h'),
      prefix: 'rl:mapgen',
      analytics: true,
    })
  : null;

const read = redis
  ? new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(60, '1 m'),
      prefix: 'rl:mapread',
      analytics: true,
    })
  : null;

export type RateLimitResult = {
  success: boolean;
  remaining: number;
  reset: number;
};

const PERMISSIVE: RateLimitResult = {
  success: true,
  remaining: Number.POSITIVE_INFINITY,
  reset: 0,
};

export async function limitMapGeneration(ip: string): Promise<RateLimitResult> {
  if (!generation) return PERMISSIVE;
  const r = await generation.limit(ip);
  return { success: r.success, remaining: r.remaining, reset: r.reset };
}

export async function limitMapRead(ip: string): Promise<RateLimitResult> {
  if (!read) return PERMISSIVE;
  const r = await read.limit(ip);
  return { success: r.success, remaining: r.remaining, reset: r.reset };
}
