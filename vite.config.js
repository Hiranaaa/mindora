import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { defineConfig } from 'vite';

function collectDistFiles(dir, baseDir = dir) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectDistFiles(fullPath, baseDir));
    } else if (entry.isFile()) {
      const rel = path.relative(baseDir, fullPath).split(path.sep).join('/');
      if (rel === 'sw.js' || rel === 'offline-manifest.json' || rel === '.DS_Store' || rel.endsWith('.md')) continue;
      results.push(rel);
    }
  }
  return results;
}

function isCriticalDistFile(rel) {
  return (
    rel === 'index.html' ||
    rel === 'favicon.svg' ||
    rel === 'manifest.webmanifest' ||
    rel === 'icons/icon-192.png' ||
    /^assets\/[^/]+\.(?:js|css)$/i.test(rel)
  );
}

function mindoraOfflinePrecachePlugin() {
  return {
    name: 'mindora-offline-precache',
    apply: 'build',
    closeBundle() {
      const distDir = path.resolve(process.cwd(), 'dist');
      const swPath = path.join(distDir, 'sw.js');
      if (!fs.existsSync(swPath)) return;

      const files = collectDistFiles(distDir).sort();
      const hash = crypto.createHash('sha256');
      for (const rel of files) {
        hash.update(rel);
        hash.update(fs.readFileSync(path.join(distDir, rel)));
      }
      const version = hash.digest('hex').slice(0, 10);
      const cacheName = `mindora-offline-${version}`;

      const criticalFiles = files.filter(isCriticalDistFile);
      const mediaFiles = files.filter((rel) => !isCriticalDistFile(rel));

      const criticalUrls = Array.from(new Set(['./', './index.html', ...criticalFiles.map((rel) => `./${rel}`)]));
      const mediaUrls = mediaFiles.map((rel) => `./${rel}`);
      const allUrls = Array.from(new Set([...criticalUrls, ...mediaUrls]));

      fs.writeFileSync(
        path.join(distDir, 'offline-manifest.json'),
        JSON.stringify({ version, cacheName, assets: allUrls }, null, 2),
        'utf8'
      );

      let swCode = fs.readFileSync(swPath, 'utf8');
      swCode = swCode.replace(
        /\/\* __MINDORA_CACHE_NAME__ \*\/\s*'[^']*'/,
        `/* __MINDORA_CACHE_NAME__ */ '${cacheName}'`
      );
      swCode = swCode.replace(
        /\/\* __MINDORA_CRITICAL_START__ \*\/[\s\S]*?\/\* __MINDORA_CRITICAL_END__ \*\//,
        `/* __MINDORA_CRITICAL_START__ */\n${JSON.stringify(criticalUrls, null, 2)}\n/* __MINDORA_CRITICAL_END__ */`
      );
      swCode = swCode.replace(
        /\/\* __MINDORA_PRECACHE_START__ \*\/[\s\S]*?\/\* __MINDORA_PRECACHE_END__ \*\//,
        `/* __MINDORA_PRECACHE_START__ */\n${JSON.stringify(mediaUrls, null, 2)}\n/* __MINDORA_PRECACHE_END__ */`
      );
      fs.writeFileSync(swPath, swCode, 'utf8');
    }
  };
}

export default defineConfig({
  base: './',
  plugins: [mindoraOfflinePrecachePlugin()],
  server: {
    port: 5173,
    open: false
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets'
  }
});
