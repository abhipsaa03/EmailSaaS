import { escapeHtml } from './emailFormat.js';

const SCOPES = [
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.send',
  'https://www.googleapis.com/auth/gmail.modify',
];

export const GMAIL_SCOPES = SCOPES;

export const FOLDER_TO_LABEL = {
  inbox: 'INBOX',
  sent: 'SENT',
  drafts: 'DRAFT',
  trash: 'TRASH',
};

function headerMap(payload) {
  const map = {};
  if (!payload?.headers) return map;
  for (const h of payload.headers) {
    map[h.name.toLowerCase()] = h.value;
  }
  return map;
}

export function parseFromHeader(fromVal) {
  if (!fromVal) return { name: 'Unknown', email: '' };
  const bracket = fromVal.match(/^(.+?)\s*<([^>]+)>$/);
  if (bracket) {
    let name = bracket[1].replace(/^"|"$/g, '').trim();
    const email = bracket[2].trim();
    if (!name) name = email.split('@')[0] || email;
    return { name, email };
  }
  if (fromVal.includes('@')) {
    return { name: fromVal.split('@')[0], email: fromVal.trim() };
  }
  return { name: fromVal, email: '' };
}

function decodeB64(data) {
  if (!data) return '';
  const normalized = data.replace(/-/g, '+').replace(/_/g, '/');
  return Buffer.from(normalized, 'base64').toString('utf8');
}

export function extractMimeBody(payload) {
  if (!payload) return '';
  if (payload.body?.data) {
    const raw = decodeB64(payload.body.data);
    if (payload.mimeType === 'text/html') return raw;
    if (payload.mimeType === 'text/plain') return `<div class="whitespace-pre-wrap">${escapeHtml(raw)}</div>`;
  }
  if (payload.parts?.length) {
    let html = '';
    let plain = '';
    const walk = (parts) => {
      for (const p of parts || []) {
        if (p.mimeType === 'text/html' && p.body?.data) {
          html = decodeB64(p.body.data);
        } else if (p.mimeType === 'text/plain' && p.body?.data) {
          plain = decodeB64(p.body.data);
        } else if (p.parts) walk(p.parts);
      }
    };
    walk(payload.parts);
    if (html) return html;
    if (plain) return `<div class="whitespace-pre-wrap">${escapeHtml(plain)}</div>`;
  }
  return '';
}

export function gmailMessageToEmail(msg, folder, accountEmail, { fullBody = true } = {}) {
  const headers = headerMap(msg.payload);
  const from = parseFromHeader(headers.from);
  const subject = headers.subject || '(no subject)';
  const to = headers.to || accountEmail || '';
  const date = new Date(Number(msg.internalDate)).toISOString();
  const read = !msg.labelIds?.includes('UNREAD');
  const starred = !!msg.labelIds?.includes('STARRED');
  const snippet = msg.snippet || '';
  const body = fullBody
    ? extractMimeBody(msg.payload) || `<p>${escapeHtml(snippet)}</p>`
    : `<p class="text-muted-foreground">${escapeHtml(snippet)}</p>`;

  return {
    id: `gmail:${msg.id}`,
    gmailId: msg.id,
    source: 'gmail',
    from,
    to,
    subject,
    body,
    preview: snippet,
    date,
    read,
    folder,
    starred,
    bodyLoaded: fullBody,
  };
}

export function buildRfc822Raw(fromAddr, to, subject, bodyText) {
  const lines = [
    `From: ${fromAddr}`,
    `To: ${to}`,
    `Subject: ${subject}`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: 7bit',
    '',
    bodyText.replace(/\r?\n/g, '\r\n'),
  ];
  return Buffer.from(lines.join('\r\n'))
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}
