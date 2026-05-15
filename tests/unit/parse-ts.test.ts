import { describe, expect, it } from 'vitest';
import { extractTsImports } from '@/lib/repo/parse-ts';

describe('extractTsImports', () => {
  it('captures static import declarations', () => {
    const code = `
      import foo from './foo';
      import { bar } from '../bar';
      import * as baz from 'baz';
      import 'side-effect';
    `;
    expect(new Set(extractTsImports(code))).toEqual(
      new Set(['./foo', '../bar', 'baz', 'side-effect']),
    );
  });

  it('captures re-export sources', () => {
    const code = `
      export { a } from './a';
      export * from './b';
      export * as c from 'c';
    `;
    expect(new Set(extractTsImports(code))).toEqual(new Set(['./a', './b', 'c']));
  });

  it('captures require() calls', () => {
    const code = `
      const fs = require('fs');
      const local = require('./local');
      // dynamic require — caller-provided variable, should be ignored
      const dyn = require(name);
    `;
    expect(new Set(extractTsImports(code))).toEqual(new Set(['fs', './local']));
  });

  it('captures dynamic import() calls', () => {
    const code = `
      async function load() {
        const m = await import('./lazy');
        const ext = await import('lodash');
      }
    `;
    expect(new Set(extractTsImports(code))).toEqual(new Set(['./lazy', 'lodash']));
  });

  it('handles tsx + decorators + class properties', () => {
    const code = `
      import React from 'react';
      @decorator
      class Foo {
        x = 1;
        render() { return <div>{this.x}</div>; }
      }
      export default Foo;
    `;
    expect(extractTsImports(code)).toContain('react');
  });

  it('returns [] on unparseable code without throwing', () => {
    const code = `import @@@ broken syntax {{{`;
    expect(Array.isArray(extractTsImports(code))).toBe(true);
  });

  it('deduplicates repeated imports', () => {
    const code = `
      import { a } from './x';
      import { b } from './x';
      const c = require('./x');
    `;
    expect(extractTsImports(code)).toEqual(['./x']);
  });

  it('captures import attributes (json modules)', () => {
    const code = `import data from './data.json' with { type: 'json' };`;
    expect(extractTsImports(code)).toContain('./data.json');
  });
});
