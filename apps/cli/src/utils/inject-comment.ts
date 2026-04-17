const COMMENT_PATTERN = /promptdiff:[a-f0-9]{16}/;

const TS_JS_EXTS = ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs'];
const PYTHON_EXTS = ['.py'];
const GO_EXTS = ['.go'];

function commentFor(ext: string, hashPrefix: string): string {
  const tag = `promptdiff:${hashPrefix}`;
  if (PYTHON_EXTS.includes(ext)) return `# ${tag} — DO NOT EDIT this line`;
  return `// ${tag} — DO NOT EDIT this line`;
}

export function injectComment(content: string, filePath: string, hashPrefix: string): string {
  const ext = filePath.slice(filePath.lastIndexOf('.')).toLowerCase();

  // Remove existing comment if present
  const lines = content.split('\n').filter((line) => !COMMENT_PATTERN.test(line));
  const comment = commentFor(ext, hashPrefix);
  return [comment, ...lines].join('\n');
}

export function extractHash(content: string): string | null {
  const match = content.match(/promptdiff:([a-f0-9]{16})/);
  return match ? match[1] : null;
}
