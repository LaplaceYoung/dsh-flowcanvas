import { readFile } from 'node:fs/promises';
import { registerTikz } from './tikz-host.mjs';

export const inject = ['skills'];

export async function apply(ctx) {
  for (const name of ['stem-chat', 'stem-canvas']) {
    const source = await readFile(new URL('../skills/' + name + '/SKILL.md', import.meta.url), 'utf8');
    const [, header, content] = source.split(/^---\s*$/m);
    const description = header.match(/^description: (.+)$/m)[1];
    ctx.effect(() => ctx.skills.register({ name, description, source: 'bundled', content: content.trim() }));
  }
  ctx.inject(['connection'], registerTikz);
}
