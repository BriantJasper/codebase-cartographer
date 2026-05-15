/* ============================================================================
   XML/SVG escaping for any user- or LLM-controlled text inserted into the
   composed SVG string. Without this, a fantasy name like `<script>` would
   break the document.
   ============================================================================ */

const TABLE: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&apos;',
};

export function escapeXml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => TABLE[c]);
}
