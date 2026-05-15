import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { db } from '@/lib/db/client';
import { maps } from '@/lib/db/schema';

export const runtime = 'nodejs';

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: RouteContext) {
  const { id } = await params;
  const rows = await db
    .select({
      svg: maps.svg,
      status: maps.status,
      repoOwner: maps.repoOwner,
      repoName: maps.repoName,
      commitSha: maps.commitSha,
    })
    .from(maps)
    .where(eq(maps.id, id))
    .limit(1);
  const row = rows[0];
  if (!row || row.status !== 'rendered' || !row.svg) {
    return NextResponse.json({ error: 'Map not ready.' }, { status: 404 });
  }

  const shortSha = row.commitSha.slice(0, 7);
  const fileName = `${row.repoOwner}-${row.repoName}-${shortSha}.svg`;

  // Strict CSP: the SVG is rendered server-side from escapeXml'd strings,
  // but defense-in-depth here forbids scripts / external loads anyway.
  return new NextResponse(row.svg, {
    headers: {
      'content-type': 'image/svg+xml; charset=utf-8',
      'content-disposition': `attachment; filename="${fileName}"`,
      'content-security-policy':
        "default-src 'none'; style-src 'unsafe-inline'; img-src 'none'; script-src 'none'; sandbox",
      'cache-control': 'public, max-age=31536000, immutable',
    },
  });
}
