import { readFile } from 'node:fs/promises';
import { registerTikz } from './tikz-host.mjs';

export const inject = ['skills'];

export async function apply(ctx) {
  const source = await readFile(new URL('../skills/stem-canvas/SKILL.md', import.meta.url), 'utf8');
  ctx.effect(() => ctx.skills.register({
    name: 'stem-canvas',
    description: 'Compose STEM explanations with TikZ figures, reading layouts, and interactive experiments in DSH.',
    source: 'bundled',
    content: source.split(/^---\s*$/m)[2].trim(),
  }));
  ctx.inject(['connection'], registerTikz);
}
