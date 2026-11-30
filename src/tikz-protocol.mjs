export const tikzPath = '/api/flowcanvas.tikz';
export const tikzSourceLimit = 12 * 1024;
export const validTikzSource = source => new TextEncoder().encode(source).byteLength <= tikzSourceLimit;

export const latexFigureFence = 'latex-figure';

export function latexFigureSource(source) {
  const fragment = source.replace(/^(?:[ \t]*%[^\n]*\n)*/, '').trim();
  if (!fragment) return '';
  const display = /^\\\[([\s\S]*)\\\]$/.exec(fragment)?.[1];
  const body = display === undefined ? fragment : '\\(\\displaystyle ' + display + '\\)';
  return '\\begin{tikzpicture}\n\\node[inner sep=1pt] {\n' + body + '\n};\n\\end{tikzpicture}';
}
