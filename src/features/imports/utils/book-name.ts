/**
 * The title and author a file name suggests: "deep_work - Cal Newport.pdf". Only a first guess,
 * until the AI has read the title page.
 */
export function readFileName(fileName: string): { title: string; author: string | null } {
  const words = fileName
    .replace(/\.[^.]+$/, '')
    .replace(/_+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const [first, ...rest] = words.split(/ [-–—] /);
  // In a name without spaces, hyphens stand for them: "deep-work", but not "catch-22"
  const title = (first.includes(' ') ? first : first.replace(/-+(?=\D)/g, ' ')).trim();
  return {
    title: title ? title[0].toUpperCase() + title.slice(1) : 'Untitled book',
    author: rest.join(' ').trim() || null
  };
}
