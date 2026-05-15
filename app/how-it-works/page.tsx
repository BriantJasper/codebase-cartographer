import Link from 'next/link';
import { Icon } from '@/components/ornaments/icon';
import { Divider } from '@/components/ornaments/divider';
import { CornerOrnament } from '@/components/ornaments/corner-ornament';
import { BIOMES } from '@/lib/render/biomes';
import type { IconName } from '@/lib/render/icons';
import type { BiomeKey } from '@/lib/ai/schema';

export const metadata = {
  title: 'How it works',
  description: 'The map grammar: how a GitHub repository becomes a fantasy realm.',
};

/* ----------------------------------------------------------------------------
   Hand-laid JSX port of docs/MAPPING.md. Inline biome swatches read from
   BIOMES (lib/render/biomes.ts) so the page can't drift from the renderer.
   ---------------------------------------------------------------------------- */

const BIOME_GLYPH: Record<BiomeKey, IconName> = {
  forest: 'tree-mark',
  mountain: 'peak-mark',
  marsh: 'reed-mark',
  desert: 'dune-mark',
  tundra: 'snowflake-mark',
  plains: 'tussock-mark',
  coast: 'wave-mark',
  volcanic: 'lava-vent',
  archipelago: 'isle-mark',
  wastes: 'crack-mark',
};

const BIOME_ROWS: Array<{
  key: BiomeKey;
  dirs: string;
  flavor: string;
}> = [
  { key: 'marsh',       dirs: 'tests, __tests__, spec, e2e',   flavor: 'Reeds, stilt-walks, verifier camps.' },
  { key: 'plains',      dirs: 'docs, documentation',           flavor: 'Wheat-courts, post-riders.' },
  { key: 'volcanic',    dirs: 'scripts, bin, tools',           flavor: 'Forges, ash roads.' },
  { key: 'coast',       dirs: 'api, routes, app, pages, server, migrations', flavor: 'Harbours, customs houses.' },
  { key: 'mountain',    dirs: 'lib, src, core, packages',      flavor: 'Keeps, ridge watchtowers.' },
  { key: 'desert',      dirs: 'assets, static, public, resources', flavor: 'Sun-bleached waystations.' },
  { key: 'forest',      dirs: '(LLM-only)',                    flavor: 'Libraries, shared code.' },
  { key: 'tundra',      dirs: '(LLM-only)',                    flavor: 'Deprecated, archived.' },
  { key: 'archipelago', dirs: '(LLM-only)',                    flavor: 'Loosely related modules.' },
  { key: 'wastes',      dirs: '(LLM-only)',                    flavor: 'Legacy, dead code.' },
];

const SETTLEMENT_TIERS: Array<{ icon: IconName; tier: string; loc: string; note: string }> = [
  { icon: 'castle',   tier: 'Hub',     loc: 'top ~5% by in-degree', note: 'Named city in italic Garamond.' },
  { icon: 'city',     tier: 'City',    loc: '≥ 500',  note: 'Castle / city / port (biome-dependent).' },
  { icon: 'fortress', tier: 'Town',    loc: '150–499', note: 'Fortress / town / port.' },
  { icon: 'hamlet',   tier: 'Village', loc: '20–149', note: 'Hamlet / chapel / farmstead.' },
  { icon: 'village',  tier: 'Dot',     loc: '< 20',   note: 'Plain ink dot.' },
];

const MARGINALIA_GROUPS: Array<{ where: string; items: IconName[] }> = [
  { where: 'Edge band (the ocean)', items: ['sea-serpent', 'whale', 'tall-ship', 'kraken', 'tiny-island'] },
  { where: 'Region borders (the coast)', items: ['lone-mountain', 'lone-tree', 'tiny-island', 'ink-blot'] },
  { where: 'Interior voids', items: ['curlicue', 'fleur-de-lis', 'ink-blot'] },
];

const STRUCTURE_ROWS: Array<{ from: string; to: string; via: string }> = [
  { from: 'The repo',                    to: 'The realm (whole map)',          via: 'lib/render/svg.ts' },
  { from: 'Top-level directory',         to: 'A region (convex hull polygon)', via: 'lib/repo/layout.ts' },
  { from: 'Source file',                 to: 'A settlement',                   via: 'lib/render/svg.ts' },
  { from: 'Internal import',             to: 'A road',                          via: 'lib/repo/layout.ts' },
  { from: 'External package',            to: 'A foreign port + trade route',    via: 'lib/repo/layout.ts' },
  { from: 'High in-degree file',         to: 'A hub city with a name',          via: 'lib/repo/layout.ts' },
];

const tableStyle: React.CSSProperties = {
  width: '100%',
  borderCollapse: 'collapse',
  fontSize: '0.9rem',
};
const cellStyle: React.CSSProperties = {
  padding: '0.55rem 0.7rem',
  borderBottom: '1px solid var(--rule)',
  textAlign: 'left',
  verticalAlign: 'top',
};
const headStyle: React.CSSProperties = {
  ...cellStyle,
  fontFamily: 'ui-monospace, monospace',
  fontSize: '0.72rem',
  letterSpacing: '0.08em',
  textTransform: 'uppercase',
  color: 'var(--ink-soft)',
  borderBottom: '1px solid var(--ink-faint)',
};

export default function HowItWorksPage() {
  return (
    <div style={{ maxWidth: 920, margin: '0 auto', padding: 'clamp(2rem, 6vh, 5rem) var(--gutter)' }}>
      {/* Hero */}
      <header
        style={{
          position: 'relative',
          padding: 'clamp(1.5rem, 4vw, 2.5rem) clamp(1.25rem, 3vw, 2rem) clamp(2rem, 5vw, 3rem)',
          background: 'var(--grad-paper-tilt)',
          border: '1px solid var(--rule)',
          borderRadius: 8,
          boxShadow: 'var(--shadow-lift-1)',
          overflow: 'hidden',
          marginBottom: '3rem',
        }}
      >
        <CornerOrnament corner="tl" variant="compass" />
        <CornerOrnament corner="tr" variant="compass" />
        <CornerOrnament corner="bl" variant="fleur" />
        <CornerOrnament corner="br" variant="fleur" />

        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '0.85rem',
            textAlign: 'center',
          }}
        >
          <span className="compass-spin" style={{ color: 'var(--ink-soft)' }}>
            <Icon name="compass-rose" size={88} />
          </span>
          <p className="italic-serif" style={{ color: 'var(--ink-soft)', margin: 0 }}>
            The map grammar.
          </p>
          <h1 className="display" style={{ fontSize: 'clamp(2rem, 5vw, 3rem)', margin: '0.25rem 0 0' }}>
            How a repo becomes a realm.
          </h1>
          <p style={{ color: 'var(--ink-soft)', maxWidth: '54ch', margin: '0.4rem auto 0' }}>
            Two halves — <em>structural</em> rules derived from your code, and <em>decorative</em> flourishes seeded
            from the commit. If a feature on the map surprises you, it’s almost certainly in the second half.
          </p>
        </div>
      </header>

      {/* Structural */}
      <Section title="1. Structural — set by your code" eyebrow="Section i">
        <p style={{ color: 'var(--ink-soft)' }}>
          Deterministic, derived from the repo’s files and imports. The same <code>(repoUrl, commitSha)</code>
          {' '}always produces the same structure.
        </p>
        <table style={tableStyle}>
          <thead>
            <tr>
              <th style={headStyle}>Repo concept</th>
              <th style={headStyle}>Map element</th>
              <th style={headStyle}>Source</th>
            </tr>
          </thead>
          <tbody>
            {STRUCTURE_ROWS.map((r, i) => (
              <tr key={r.from} style={i % 2 ? { background: 'var(--paper-deep)' } : undefined}>
                <td style={cellStyle}>{r.from}</td>
                <td style={cellStyle}>{r.to}</td>
                <td style={{ ...cellStyle, fontFamily: 'ui-monospace, monospace', fontSize: '0.8rem', color: 'var(--ink-soft)' }}>
                  {r.via}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      <Divider variant="curlicue" />

      {/* Settlement tiers */}
      <Section title="Settlement tiers (by LOC)" eyebrow="Section i · cont.">
        <table style={tableStyle}>
          <thead>
            <tr>
              <th style={headStyle}>Icon</th>
              <th style={headStyle}>Tier</th>
              <th style={headStyle}>LOC</th>
              <th style={headStyle}>Notes</th>
            </tr>
          </thead>
          <tbody>
            {SETTLEMENT_TIERS.map((row, i) => (
              <tr key={row.tier} style={i % 2 ? { background: 'var(--paper-deep)' } : undefined}>
                <td style={cellStyle}>
                  <Icon name={row.icon} size={26} title={row.tier} />
                </td>
                <td style={{ ...cellStyle, fontFamily: 'var(--font-display)', fontSize: '1rem' }}>{row.tier}</td>
                <td style={{ ...cellStyle, fontFamily: 'ui-monospace, monospace', fontSize: '0.85rem' }}>{row.loc}</td>
                <td style={cellStyle}>{row.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      <Divider variant="fleur" />

      {/* Roads */}
      <Section title="Roads — visual weight by distance" eyebrow="Section i · cont.">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          <RoadRow
            label="Long inter-region"
            spec=">= 220px"
            preview={
              <svg viewBox="0 0 120 18" width="120" height="18">
                <line x1="5" y1="9" x2="115" y2="9" stroke="var(--ink-soft)" strokeWidth="2.2" opacity="0.1" />
                <line x1="5" y1="9" x2="115" y2="9" stroke="var(--ink-soft)" strokeWidth="1.2" strokeDasharray="5 4" />
              </svg>
            }
            text="The visual story — modules talking to modules."
          />
          <RoadRow
            label="Short intra-region"
            spec="< 220px"
            preview={
              <svg viewBox="0 0 120 18" width="120" height="18">
                <line x1="5" y1="9" x2="115" y2="9" stroke="var(--ink-soft)" strokeWidth="0.9" opacity="0.45" />
              </svg>
            }
            text="Texture: file talks to its sibling in the same module."
          />
          <RoadRow
            label="External trade route"
            spec="any external import"
            preview={
              <svg viewBox="0 0 120 18" width="120" height="18">
                <line x1="5" y1="9" x2="115" y2="9" stroke="var(--accent)" strokeWidth="1" strokeDasharray="1 5" />
              </svg>
            }
            text="From a file to the foreign port for its package."
          />
        </div>
      </Section>

      <Divider variant="ship" />

      {/* Biomes */}
      <Section title="2. Biomes — region terrain" eyebrow="Section ii">
        <p style={{ color: 'var(--ink-soft)' }}>
          The LLM picks one of ten biomes per region. If LLM narration is unavailable, the deterministic fallback
          chooses by directory name. Each biome controls the polygon fill, the inner glyph scatter, and the settlement
          icon pool.
        </p>
        <table style={tableStyle}>
          <thead>
            <tr>
              <th style={headStyle}>Fill</th>
              <th style={headStyle}>Glyph</th>
              <th style={headStyle}>Biome</th>
              <th style={headStyle}>Directory names</th>
              <th style={headStyle}>Flavor</th>
            </tr>
          </thead>
          <tbody>
            {BIOME_ROWS.map((row, i) => {
              const biome = BIOMES[row.key];
              const glyph = BIOME_GLYPH[row.key];
              return (
                <tr key={row.key} style={i % 2 ? { background: 'var(--paper-deep)' } : undefined}>
                  <td style={cellStyle}>
                    <span
                      aria-hidden="true"
                      style={{
                        display: 'inline-block',
                        width: 22,
                        height: 22,
                        background: biome.fill,
                        border: '1px solid var(--rule)',
                        borderRadius: 3,
                      }}
                    />
                  </td>
                  <td style={cellStyle}>
                    <span style={{ color: biome.inkTint, display: 'inline-flex' }}>
                      <Icon name={glyph} size={20} />
                    </span>
                  </td>
                  <td style={{ ...cellStyle, fontFamily: 'var(--font-display)', textTransform: 'capitalize' }}>
                    {row.key}
                  </td>
                  <td style={{ ...cellStyle, fontFamily: 'ui-monospace, monospace', fontSize: '0.8rem', color: 'var(--ink-soft)' }}>
                    {row.dirs}
                  </td>
                  <td style={{ ...cellStyle, fontStyle: 'italic', fontFamily: 'var(--font-italic)' }}>
                    {row.flavor}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Section>

      <Divider variant="fleur" />

      {/* Marginalia */}
      <Section title="3. Marginalia — what fills the empty parchment" eyebrow="Section iii">
        <p style={{ color: 'var(--ink-soft)' }}>
          The boats and krakens are <em>not</em> tied to your repo. They’re seeded ornaments dropped into empty
          cells of a 28×18 grid, with placement deterministic per commit. Different commits shuffle them.
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}>
          {MARGINALIA_GROUPS.map((group) => (
            <div key={group.where}>
              <div className="mono-meta" style={{ marginBottom: '0.45rem' }}>
                {group.where}
              </div>
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '0.85rem',
                  padding: '0.85rem',
                  border: '1px solid var(--rule)',
                  borderRadius: 4,
                  background: 'var(--paper-deep)',
                }}
              >
                {group.items.map((item) => (
                  <div
                    key={item}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '0.35rem',
                      width: 80,
                    }}
                  >
                    <Icon name={item} size={42} title={item} />
                    <span className="mono-meta" style={{ fontSize: '0.6rem' }}>
                      {item.replace(/-/g, ' ')}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Divider variant="curlicue" />

      {/* Determinism footnote */}
      <Section title="A footnote on determinism" eyebrow="Section iv">
        <p
          className="italic-serif"
          style={{ color: 'var(--ink-soft)', fontSize: '1rem', lineHeight: 1.7 }}
        >
          The <code>(repoUrl, commitSha)</code> cache key promises byte-identical SVG across runs. That holds because
          every random draw in <code>lib/render/</code> and <code>lib/repo/layout.ts</code> threads through{' '}
          <code>mulberry32</code> seeded from the commit; d3-force runs a fixed 300 ticks with pre-seeded positions; the
          fetched <code>sources</code> array is sorted before downstream use; and the LLM call either succeeds and we
          cache the row, or falls back to a deterministic narration seeded by the same SHA. Two runs of the same
          commit producing different maps is almost always an unseeded random call or an unsorted parallel collection.
        </p>
      </Section>

      <div style={{ textAlign: 'center', marginTop: '2.5rem' }}>
        <Link href="/" className="btn btn-outline">
          <Icon name="compass-rose" size={16} />
          Back to the cartographer’s table
        </Link>
      </div>
    </div>
  );
}

function Section({
  title,
  eyebrow,
  children,
}: {
  title: string;
  eyebrow: string;
  children: React.ReactNode;
}) {
  return (
    <section style={{ marginBottom: '2.5rem' }}>
      <div className="mono-meta" style={{ marginBottom: '0.35rem' }}>{eyebrow}</div>
      <h2 className="display" style={{ fontSize: 'clamp(1.5rem, 3.5vw, 2rem)', marginBottom: '1rem' }}>
        {title}
      </h2>
      {children}
    </section>
  );
}

function RoadRow({
  label,
  spec,
  preview,
  text,
}: {
  label: string;
  spec: string;
  preview: React.ReactNode;
  text: string;
}) {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '130px 130px 1fr',
        gap: '1rem',
        alignItems: 'center',
        padding: '0.5rem 0.75rem',
        border: '1px solid var(--rule)',
        borderRadius: 4,
      }}
    >
      <span style={{ fontFamily: 'var(--font-display)', fontSize: '0.95rem' }}>{label}</span>
      <span>{preview}</span>
      <span style={{ fontSize: '0.85rem', color: 'var(--ink-soft)' }}>
        <span className="mono-meta" style={{ marginRight: '0.5rem' }}>{spec}</span>
        {text}
      </span>
    </div>
  );
}
