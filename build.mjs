import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { build } from 'esbuild';

const result = await build({
  entryPoints: ['src/client.jsx'],
  bundle: true,
  format: 'cjs',
  platform: 'browser',
  target: 'es2022',
  jsx: 'automatic',
  external: ['react', 'react/jsx-runtime', '@deepseek-ai/dsh-client-ui-primitives'],
  define: { 'process.env.NODE_ENV': '"production"' },
  loader: { '.css': 'text' },
  legalComments: 'inline',
  minify: true,
  metafile: true,
  write: false,
});
await mkdir('dist', { recursive: true });
const prefix = 'window.__ModuleLoader__.load({ id: "dsh-stem-canvas", factory: (require) => { const module = { exports: {} }; const exports = module.exports;\n';
await writeFile('dist/client.js', prefix + result.outputFiles[0].text + '\nreturn module.exports; } });\n');

const packages = new Set();
for (const input of Object.keys(result.metafile.inputs)) {
  const marker = 'node_modules/';
  const start = input.lastIndexOf(marker);
  if (start < 0) continue;
  const name = input.slice(start + marker.length).match(/^(?:@[^/]+\/)?[^/]+/)[0];
  packages.add(input.slice(0, start + marker.length) + name);
}
const licenses = await Promise.all([...packages].sort().map(async directory => {
  const manifest = JSON.parse(await readFile(directory + '/package.json', 'utf8'));
  const files = (await readdir(directory)).filter(file => /^licen[cs]e(?:\..+)?$/i.test(file)).sort();
  if (!files.length) throw new Error('Missing license text for ' + manifest.name);
  const terms = await Promise.all(files.map(file => readFile(directory + '/' + file, 'utf8')));
  return manifest.name + '@' + manifest.version + '\n\n' + terms.join('\n\n');
}));
await writeFile('dist/THIRD_PARTY_LICENSES.txt', licenses.join('\n\n' + '-'.repeat(60) + '\n\n'));
