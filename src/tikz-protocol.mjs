export const tikzPath = '/api/flowcanvas.tikz';
export const tikzSourceLimit = 12 * 1024;
export const validTikzSource = source => new TextEncoder().encode(source).byteLength <= tikzSourceLimit;
