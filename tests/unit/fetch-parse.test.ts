import { describe, expect, it } from 'vitest';
import { parseRepoInput } from '@/lib/repo/fetch';

describe('parseRepoInput', () => {
  describe('full github URLs', () => {
    it('parses a bare https URL', () => {
      expect(parseRepoInput('https://github.com/honojs/hono')).toEqual({
        owner: 'honojs',
        repo: 'hono',
        ref: undefined,
      });
    });

    it('parses an http URL', () => {
      expect(parseRepoInput('http://github.com/honojs/hono')).toEqual({
        owner: 'honojs',
        repo: 'hono',
        ref: undefined,
      });
    });

    it('parses a www. URL', () => {
      expect(parseRepoInput('https://www.github.com/colinhacks/zod')).toEqual({
        owner: 'colinhacks',
        repo: 'zod',
        ref: undefined,
      });
    });

    it('strips a trailing .git', () => {
      expect(parseRepoInput('https://github.com/vitejs/vite.git')).toEqual({
        owner: 'vitejs',
        repo: 'vite',
        ref: undefined,
      });
    });

    it('strips a trailing slash', () => {
      expect(parseRepoInput('https://github.com/vitejs/vite/')).toEqual({
        owner: 'vitejs',
        repo: 'vite',
        ref: undefined,
      });
    });

    it('extracts a tree ref', () => {
      expect(parseRepoInput('https://github.com/vitejs/vite/tree/main')).toEqual({
        owner: 'vitejs',
        repo: 'vite',
        ref: 'main',
      });
    });

    it('extracts a commit sha ref', () => {
      const sha = 'a'.repeat(40);
      expect(parseRepoInput(`https://github.com/vitejs/vite/commit/${sha}`)).toEqual({
        owner: 'vitejs',
        repo: 'vite',
        ref: sha,
      });
    });

    it('extracts a branch ref that contains a slash', () => {
      expect(parseRepoInput('https://github.com/vitejs/vite/tree/release/v2')).toEqual({
        owner: 'vitejs',
        repo: 'vite',
        ref: 'release/v2',
      });
    });

    it('decodes a url-encoded ref', () => {
      expect(parseRepoInput('https://github.com/vitejs/vite/tree/feature%2Fnew-bundler')).toEqual({
        owner: 'vitejs',
        repo: 'vite',
        ref: 'feature/new-bundler',
      });
    });

    it('is case-insensitive on the github.com host', () => {
      expect(parseRepoInput('HTTPS://GitHub.com/vitejs/vite')).toEqual({
        owner: 'vitejs',
        repo: 'vite',
        ref: undefined,
      });
    });
  });

  describe('shorthand owner/repo', () => {
    it('parses owner/repo without a ref', () => {
      expect(parseRepoInput('honojs/hono')).toEqual({
        owner: 'honojs',
        repo: 'hono',
        ref: undefined,
      });
    });

    it('parses owner/repo@ref', () => {
      expect(parseRepoInput('honojs/hono@main')).toEqual({
        owner: 'honojs',
        repo: 'hono',
        ref: 'main',
      });
    });

    it('keeps a sha-shaped ref intact', () => {
      const sha = 'deadbeef1234567890';
      expect(parseRepoInput(`honojs/hono@${sha}`)).toEqual({
        owner: 'honojs',
        repo: 'hono',
        ref: sha,
      });
    });

    it('trims surrounding whitespace', () => {
      expect(parseRepoInput('   honojs/hono   ')).toEqual({
        owner: 'honojs',
        repo: 'hono',
        ref: undefined,
      });
    });
  });

  describe('rejections', () => {
    it('throws on empty input', () => {
      expect(() => parseRepoInput('')).toThrow(/Could not parse/);
    });

    it('throws on a non-github URL', () => {
      expect(() => parseRepoInput('https://gitlab.com/foo/bar')).toThrow(/Could not parse/);
    });

    it('throws on a string with no slash', () => {
      expect(() => parseRepoInput('just-a-name')).toThrow(/Could not parse/);
    });

    it('includes the offending input in the error message', () => {
      expect(() => parseRepoInput('not a repo')).toThrow(/not a repo/);
    });
  });
});
