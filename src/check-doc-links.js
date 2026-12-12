#!/usr/bin/env node
// Checks relative links (files and #anchors) in README.md and docs/*.md.
// External URLs are not fetched. Exit code 1 when a link is broken.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export function githubSlug(heading) {
  return heading
    .trim()
    .toLowerCase()
    .replace(/<[^>]+>/g, '')
    .replace(/[^\p{L}\p{N}\s_-]/gu, '')
    .replace(/\s/g, '-');
}

function stripCode(markdown) {
  return markdown.replace(/^(```|~~~)[\s\S]*?^\1/gm, '').replace(/`[^`\n]*`/g, '``');
}

export function anchorsOf(markdown) {
  const anchors = new Set();
  const seen = new Map();
  const withoutFences = markdown.replace(/^(```|~~~)[\s\S]*?^\1/gm, '');
  for (const match of withoutFences.matchAll(/^#{1,6}\s+(.+?)\s*#*\s*$/gm)) {
    const base = githubSlug(match[1]);
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    anchors.add(count === 0 ? base : `${base}-${count}`);
  }
  for (const match of withoutFences.matchAll(/<a\s+(?:name|id)="([^"]+)"/g)) anchors.add(match[1]);
  return anchors;
}

export function linksOf(markdown) {
  const text = stripCode(markdown);
  const links = [];
  for (const match of text.matchAll(/\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g)) links.push(match[1]);
  for (const match of text.matchAll(/<(?:img|a)\s[^>]*?(?:src|href)="([^"]+)"/g)) links.push(match[1]);
  return links;
}

export function checkFiles(files) {
  const problems = [];
  const anchorCache = new Map();
  const anchorsFor = file => {
    if (!anchorCache.has(file)) anchorCache.set(file, anchorsOf(readFileSync(file, 'utf8')));
    return anchorCache.get(file);
  };
  for (const file of files) {
    for (const link of linksOf(readFileSync(file, 'utf8'))) {
      if (/^[a-z][a-z0-9+.-]*:/i.test(link)) continue;
      const [pathPart, anchor] = link.split('#');
      const target = pathPart ? resolve(dirname(file), decodeURIComponent(pathPart)) : file;
      const where = `${relative(root, file)} -> ${link}`;
      if (!existsSync(target)) { problems.push(`${where}: file not found`); continue; }
      if (anchor !== undefined && target.endsWith('.md') && statSync(target).isFile()) {
        if (!anchorsFor(target).has(decodeURIComponent(anchor))) problems.push(`${where}: anchor not found`);
      }
    }
  }
  return problems;
}

export function defaultFiles() {
  const docs = join(root, 'docs');
  return [join(root, 'README.md'), ...readdirSync(docs).filter(name => name.endsWith('.md')).sort().map(name => join(docs, name))];
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const files = process.argv.length > 2 ? process.argv.slice(2).map(file => resolve(file)) : defaultFiles();
  const problems = checkFiles(files);
  for (const problem of problems) console.error(problem);
  console.log(`${files.length} files checked, ${problems.length} broken links`);
  process.exitCode = problems.length ? 1 : 0;
}
