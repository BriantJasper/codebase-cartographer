import { describe, expect, it } from 'vitest';
import { extractPyImports } from '@/lib/repo/parse-py';

describe('extractPyImports', () => {
  it('captures plain imports as top-level module', () => {
    const code = `
      import os
      import sys
      import requests
    `;
    expect(new Set(extractPyImports(code))).toEqual(new Set(['os', 'sys', 'requests']));
  });

  it('reduces dotted imports to their top-level module', () => {
    const code = `
      import foo.bar.baz
      import requests.adapters as ra
    `;
    expect(new Set(extractPyImports(code))).toEqual(new Set(['foo', 'requests']));
  });

  it('captures from-import top-level modules', () => {
    const code = `
      from collections import OrderedDict
      from urllib.parse import urlparse
    `;
    expect(new Set(extractPyImports(code))).toEqual(new Set(['collections', 'urllib']));
  });

  it('preserves relative imports verbatim with leading dots', () => {
    const code = `
      from . import utils
      from .. import sibling
      from .helpers import thing
      from ..pkg.sub import x
    `;
    const got = new Set(extractPyImports(code));
    expect(got).toContain('.');
    expect(got).toContain('..');
    expect(got).toContain('.helpers');
    expect(got).toContain('..pkg.sub');
  });

  it('ignores indented (function-local) imports only when not at line start', () => {
    // Our regex uses `^[ \t]*` so leading whitespace IS allowed; this test
    // documents that fact rather than challenging it.
    const code = `
def fn():
    import json
    `;
    expect(extractPyImports(code)).toContain('json');
  });

  it('does not match the word "import" in strings or comments', () => {
    const code = `
      # import faked
      x = "import notreally"
    `;
    expect(extractPyImports(code)).toEqual([]);
  });

  it('deduplicates repeated imports', () => {
    const code = `
      import os
      import os
      from os.path import join
    `;
    expect(extractPyImports(code)).toEqual(['os']);
  });
});
