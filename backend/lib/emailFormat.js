export function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function plainTextToHtml(text) {
  const lines = String(text).split('\n');
  return lines.map((line) => `<p>${escapeHtml(line) || '<br/>'}</p>`).join('');
}

export function htmlToPreview(html) {
  const plain = String(html)
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return plain.length > 160 ? `${plain.slice(0, 157)}...` : plain;
}
