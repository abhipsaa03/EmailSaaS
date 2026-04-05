import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { google } from 'googleapis';
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { authRequired } from '../middleware/auth.js';
import { GMAIL_SCOPES, FOLDER_TO_LABEL, gmailMessageToEmail, buildRfc822Raw } from '../lib/gmailParse.js';

const router = Router();

function getOAuthClient() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri = process.env.GOOGLE_REDIRECT_URI;
  if (!clientId || !clientSecret || !redirectUri) {
    return null;
  }
  return new google.auth.OAuth2(clientId, clientSecret, redirectUri);
}

function frontendBase() {
  return (process.env.FRONTEND_URL || 'http://localhost:8080').replace(/\/$/, '');
}

async function getGmailForUser(userId) {
  const user = await User.findById(userId).select('+googleRefreshToken').lean();
  if (!user?.googleRefreshToken) return { error: 'not_connected', user: null, gmail: null };
  const oauth2 = getOAuthClient();
  if (!oauth2) return { error: 'not_configured', user: null, gmail: null };
  oauth2.setCredentials({ refresh_token: user.googleRefreshToken });
  const gmail = google.gmail({ version: 'v1', auth: oauth2 });
  return { error: null, user, gmail };
}

router.get('/status', authRequired, async (req, res) => {
  try {
    const u = await User.findById(req.userId).select('+googleRefreshToken').lean();
    const configured = Boolean(getOAuthClient());
    const connected = Boolean(u?.googleRefreshToken);
    return res.json({
      configured,
      connected,
      googleMailAddress: u?.googleMailAddress || null,
    });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Could not read mail status' });
  }
});

router.get('/auth-url', authRequired, (req, res) => {
  const oauth2 = getOAuthClient();
  if (!oauth2) {
    return res.status(503).json({
      message:
        'Gmail is not configured. Set GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, and GOOGLE_REDIRECT_URI on the server.',
    });
  }
  if (!mongoose.Types.ObjectId.isValid(req.userId)) {
    return res.status(401).json({ message: 'Invalid session' });
  }
  const state = jwt.sign({ sub: req.userId, p: 'gmail_oauth' }, process.env.JWT_SECRET, {
    expiresIn: '15m',
  });
  const url = oauth2.generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent',
    scope: GMAIL_SCOPES,
    state,
  });
  return res.json({ url });
});

router.get('/oauth2/callback', async (req, res) => {
  const base = frontendBase();
  const fail = (msg) => res.redirect(`${base}/dashboard?gmail=error&message=${encodeURIComponent(msg)}`);

  const { code, state, error: oauthErr } = req.query;
  if (oauthErr) return fail(String(oauthErr));
  if (!code || !state) return fail('Missing OAuth response');

  let payload;
  try {
    payload = jwt.verify(String(state), process.env.JWT_SECRET);
  } catch {
    return fail('Invalid or expired OAuth state');
  }
  if (payload.p !== 'gmail_oauth' || !mongoose.Types.ObjectId.isValid(payload.sub)) {
    return fail('Invalid OAuth state');
  }

  const oauth2 = getOAuthClient();
  if (!oauth2) return fail('Server is not configured for Google OAuth');

  try {
    const { tokens } = await oauth2.getToken(String(code));
    if (!tokens.refresh_token) {
      return fail('No refresh token received. Revoke app access in Google Account and try again.');
    }
    oauth2.setCredentials(tokens);
    const gmail = google.gmail({ version: 'v1', auth: oauth2 });
    const prof = await gmail.users.getProfile({ userId: 'me' });
    const emailAddr = prof.data.emailAddress || '';

    await User.findByIdAndUpdate(payload.sub, {
      googleRefreshToken: tokens.refresh_token,
      googleMailAddress: emailAddr,
    });

    return res.redirect(`${base}/dashboard?gmail=connected`);
  } catch (e) {
    console.error('Gmail OAuth callback:', e);
    return fail(e.message || 'OAuth failed');
  }
});

router.post('/disconnect', authRequired, async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.userId, {
      $unset: { googleRefreshToken: 1, googleMailAddress: 1 },
    });
    return res.json({ ok: true });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Could not disconnect Gmail' });
  }
});

router.get('/messages', authRequired, async (req, res) => {
  const folder = String(req.query.folder || 'inbox').toLowerCase();
  const labelId = FOLDER_TO_LABEL[folder];
  if (!labelId) {
    return res.status(400).json({ message: 'Invalid folder' });
  }

  const { error, gmail, user } = await getGmailForUser(req.userId);
  if (error === 'not_configured') {
    return res.status(503).json({ message: 'Gmail API is not configured on the server.' });
  }
  if (error === 'not_connected') {
    return res.json({ connected: false, emails: [] });
  }

  try {
    const listRes = await gmail.users.messages.list({
      userId: 'me',
      labelIds: [labelId],
      maxResults: 40,
    });
    const ids = listRes.data.messages?.map((m) => m.id) || [];
    const accountEmail = user.googleMailAddress || '';

    const emails = [];
    const chunk = 8;
    for (let i = 0; i < ids.length; i += chunk) {
      const slice = ids.slice(i, i + chunk);
      const batch = await Promise.all(
        slice.map(async (id) => {
          const { data } = await gmail.users.messages.get({
            userId: 'me',
            id,
            format: 'metadata',
            metadataHeaders: ['From', 'To', 'Subject', 'Date'],
          });
          return gmailMessageToEmail(data, folder, accountEmail, { fullBody: false });
        })
      );
      emails.push(...batch);
    }

    return res.json({ connected: true, emails });
  } catch (e) {
    console.error('Gmail list:', e);
    return res.status(502).json({ message: 'Could not load Gmail. Reconnect your account if this continues.' });
  }
});

router.get('/messages/:gmailId', authRequired, async (req, res) => {
  const { error, gmail, user } = await getGmailForUser(req.userId);
  if (error === 'not_connected') {
    return res.status(400).json({ message: 'Gmail is not connected' });
  }
  if (error === 'not_configured') {
    return res.status(503).json({ message: 'Gmail API is not configured.' });
  }

  try {
    const { data } = await gmail.users.messages.get({
      userId: 'me',
      id: req.params.gmailId,
      format: 'full',
    });
    const accountEmail = user.googleMailAddress || '';
    const folder = String(req.query.folder || 'inbox').toLowerCase();
    const email = gmailMessageToEmail(data, folder in FOLDER_TO_LABEL ? folder : 'inbox', accountEmail, {
      fullBody: true,
    });
    return res.json({ email });
  } catch (e) {
    console.error('Gmail get message:', e);
    return res.status(502).json({ message: 'Could not open message' });
  }
});

router.post('/send', authRequired, async (req, res) => {
  const { to, subject, body } = req.body || {};
  if (!to?.trim() || !subject?.trim()) {
    return res.status(400).json({ message: 'Recipient and subject are required' });
  }

  const { error, gmail, user } = await getGmailForUser(req.userId);
  if (error === 'not_connected') {
    return res.status(400).json({ message: 'Connect Gmail in the sidebar to send from your real address.' });
  }
  if (error === 'not_configured') {
    return res.status(503).json({ message: 'Gmail API is not configured.' });
  }

  const fromAddr = user.googleMailAddress;
  if (!fromAddr) {
    return res.status(400).json({ message: 'Missing connected Gmail address' });
  }

  try {
    const raw = buildRfc822Raw(fromAddr, to.trim(), subject.trim(), body ?? '');
    await gmail.users.messages.send({
      userId: 'me',
      requestBody: { raw },
    });
    return res.json({ ok: true });
  } catch (e) {
    console.error('Gmail send:', e);
    return res.status(502).json({ message: 'Could not send via Gmail' });
  }
});

router.post('/messages/:gmailId/trash', authRequired, async (req, res) => {
  const { error, gmail } = await getGmailForUser(req.userId);
  if (error === 'not_connected') {
    return res.status(400).json({ message: 'Gmail is not connected' });
  }
  if (error === 'not_configured') {
    return res.status(503).json({ message: 'Gmail API is not configured.' });
  }

  try {
    await gmail.users.messages.trash({ userId: 'me', id: req.params.gmailId });
    return res.json({ ok: true });
  } catch (e) {
    console.error('Gmail trash:', e);
    return res.status(502).json({ message: 'Could not move message to trash' });
  }
});

export default router;
