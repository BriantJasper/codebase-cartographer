import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { runPipeline } from '@/lib/pipeline';
import { limitMapGeneration } from '@/lib/ratelimit';

export const runtime = 'nodejs';
export const maxDuration = 60;

const Body = z.object({
  repoUrl: z.string().min(1).max(500),
});

export async function POST(req: NextRequest) {
  // Same-origin guard. fetch() from the browser sends Sec-Fetch-Site;
  // cross-origin POSTs from a hostile page would either omit it (legacy)
  // or set it to "cross-site". Reject anything that isn't first-party.
  const fetchSite = req.headers.get('sec-fetch-site');
  if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'same-site') {
    return NextResponse.json({ error: 'Cross-origin requests not allowed.' }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body.' }, { status: 400 });
  }

  const parsed = Body.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? 'Invalid request.' },
      { status: 400 },
    );
  }

  const ip = clientIp(req);
  const limit = await limitMapGeneration(ip);
  if (!limit.success) {
    return NextResponse.json(
      { error: 'Rate limit exceeded. Try again later.' },
      { status: 429 },
    );
  }

  const result = await runPipeline(parsed.data.repoUrl);

  if (result.kind === 'rejected') {
    const status = result.code === 'github' ? 404 : 400;
    return NextResponse.json({ error: result.reason, code: result.code }, { status });
  }

  return NextResponse.json({
    id: result.id,
    status: 'rendered',
    cached: result.cached,
  });
}

function clientIp(req: NextRequest): string {
  // Prefer platform-trusted headers when present (Vercel/Cloudflare set these
  // server-side, so they can't be spoofed by clients). Fall back to the
  // standard XFF, then to a static bucket so anonymous traffic still rate-
  // limits as a single bucket rather than bypassing limits with no IP.
  return (
    req.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim() ||
    req.headers.get('cf-connecting-ip')?.trim() ||
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'anon'
  );
}
