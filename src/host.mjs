import { readFile } from 'node:fs/promises';

export const inject = ['skills'];

export async function apply(ctx) {
  const source = await readFile(new URL('../skills/stem-canvas/SKILL.md', import.meta.url), 'utf8');
  ctx.effect(() => ctx.skills.register({
    name: 'stem-canvas',
    description: 'Compose rich STEM answer layouts and interactive power electronics experiments in DSH.',
    source: 'bundled',
    content: source.split(/^---\s*$/m)[2].trim(),
  }));
}
