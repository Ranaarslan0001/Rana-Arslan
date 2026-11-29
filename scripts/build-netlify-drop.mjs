import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const distDir = path.join(rootDir, 'dist');
const outDir = path.join(rootDir, 'netlify-drop');
const outFile = path.join(outDir, 'index.html');

const indexHtmlPath = path.join(distDir, 'index.html');
if (!fs.existsSync(indexHtmlPath)) {
  throw new Error('dist/index.html not found. Run "npm run build" first.');
}

let html = fs.readFileSync(indexHtmlPath, 'utf8');

// Find and inline linked CSS from dist/
const cssMatches = [...html.matchAll(/<link\b[^>]*rel=["']stylesheet["'][^>]*href=["']([^"']+)["'][^>]*>/gi)];
let combinedCss = '';
for (const m of cssMatches) {
  const relHref = m[1].replace(/^\//, '');
  const cssPath = path.join(distDir, relHref);
  if (fs.existsSync(cssPath)) {
    combinedCss += fs.readFileSync(cssPath, 'utf8') + '\n';
    html = html.replace(m[0], () => '');
  }
}

// Find and inline module JS from dist/
const jsMatches = [...html.matchAll(/<script\b[^>]*type=["']module["'][^>]*src=["']([^"']+)["'][^>]*><\/script>/gi)];
let combinedJs = '';
for (const m of jsMatches) {
  const relSrc = m[1].replace(/^\//, '');
  const jsPath = path.join(distDir, relSrc);
  if (fs.existsSync(jsPath)) {
    combinedJs += fs.readFileSync(jsPath, 'utf8') + '\n';
    html = html.replace(m[0], () => '');
  }
}

const safeCss = combinedCss.replace(/<\/style/gi, '<\\/style');
const safeJs = combinedJs.replace(/<\/script/gi, '<\\/script');

html = html.replace('</head>', () => `  <style>\n${safeCss}  </style>\n  </head>`);
html = html.replace('</body>', () => `  <script type="module">\n${safeJs}  </script>\n  </body>`);

fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(outFile, html, 'utf8');

const sizeKb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
console.log(`Built standalone Netlify Drop file: ${path.relative(rootDir, outFile)} (${sizeKb} KB)`);
