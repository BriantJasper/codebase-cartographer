/* ============================================================================
   Hand-authored JSON Schema mirroring MapNarration. Hand-authored (not Zod →
   JSON-Schema generated) because we want to control wording and constraint
   ordering — the LLM's behavior is sensitive to the structure of the schema
   it sees.
   ============================================================================ */

export const narrateMapToolSchema = {
  type: 'object',
  properties: {
    realmName: {
      type: 'string',
      minLength: 2,
      maxLength: 80,
      description:
        'Name of the entire realm. Should reference the repository name without quoting it literally. Example: "The Lands of Ky" for a repo named "ky".',
    },
    cartouche: {
      type: 'string',
      minLength: 40,
      maxLength: 220,
      description:
        'Dedication-line text for the map cartouche. 1–2 sentences in in-world voice. No meta-references to "code".',
    },
    regions: {
      type: 'array',
      minItems: 1,
      description:
        'One region per top-level directory in the input. The `topLevelDir` field must match the input directory name exactly.',
      items: {
        type: 'object',
        properties: {
          topLevelDir: {
            type: 'string',
            description: 'Must match an input top-level directory name verbatim.',
          },
          biomeKey: {
            type: 'string',
            enum: [
              'forest', 'mountain', 'marsh', 'desert', 'tundra',
              'plains', 'coast', 'volcanic', 'archipelago', 'wastes',
            ],
          },
          fantasyName: { type: 'string', minLength: 2, maxLength: 60 },
          flavor: { type: 'string', minLength: 40, maxLength: 280 },
          iconHint: {
            type: 'string',
            enum: [
              'castle', 'tower', 'temple', 'ruin', 'village',
              'lighthouse', 'fortress', 'observatory', 'crypt', 'shrine',
            ],
          },
        },
        required: ['topLevelDir', 'biomeKey', 'fantasyName', 'flavor', 'iconHint'],
      },
    },
    hubs: {
      type: 'array',
      maxItems: 8,
      description:
        'Optional. Named cities for high-in-degree files. The `filePath` field must match an input hub file exactly.',
      items: {
        type: 'object',
        properties: {
          filePath: { type: 'string' },
          cityName: { type: 'string', minLength: 2, maxLength: 60 },
        },
        required: ['filePath', 'cityName'],
      },
    },
  },
  required: ['realmName', 'cartouche', 'regions', 'hubs'],
} as const;
