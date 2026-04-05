import { Router } from 'express';
import mongoose from 'mongoose';
import { Email } from '../models/Email.js';
import { authRequired } from '../middleware/auth.js';
import { plainTextToHtml, htmlToPreview } from '../lib/emailFormat.js';
import { User } from '../models/User.js';

const router = Router();

router.use(authRequired);

function serialize(doc) {
  const id = doc._id != null ? String(doc._id) : doc.id;
  return {
    id,
    source: 'app',
    from: doc.from,
    to: doc.to,
    subject: doc.subject,
    body: doc.body,
    preview: doc.preview,
    date: doc.date instanceof Date ? doc.date.toISOString() : new Date(doc.date).toISOString(),
    read: doc.read,
    folder: doc.folder,
    starred: doc.starred,
  };
}

router.get('/', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.userId)) {
      return res.status(401).json({ message: 'Invalid session' });
    }
    const userId = new mongoose.Types.ObjectId(req.userId);
    const list = await Email.find({ userId }).sort({ date: -1 }).lean();
    return res.json({ emails: list.map((d) => serialize(d)) });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Could not load emails' });
  }
});

router.post('/', async (req, res) => {
  try {
    const { to, subject, body } = req.body || {};
    if (!to?.trim() || !subject?.trim()) {
      return res.status(400).json({ message: 'Recipient and subject are required' });
    }
    if (!mongoose.Types.ObjectId.isValid(req.userId)) {
      return res.status(401).json({ message: 'Invalid session' });
    }
    const userId = new mongoose.Types.ObjectId(req.userId);
    const user = await User.findById(userId).lean();
    if (!user) {
      return res.status(401).json({ message: 'User not found' });
    }
    const html = plainTextToHtml(body ?? '');
    const preview = htmlToPreview(html);
    const doc = await Email.create({
      userId,
      from: { name: user.name, email: user.email },
      to: to.trim(),
      subject: subject.trim(),
      body: html,
      preview,
      read: true,
      folder: 'sent',
      starred: false,
    });
    return res.status(201).json({ email: serialize(doc) });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Could not send message' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.userId)) {
      return res.status(401).json({ message: 'Invalid session' });
    }
    const userId = new mongoose.Types.ObjectId(req.userId);
    const result = await Email.deleteOne({ _id: req.params.id, userId });
    if (result.deletedCount === 0) {
      return res.status(404).json({ message: 'Email not found' });
    }
    return res.json({ ok: true });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ message: 'Could not delete email' });
  }
});

export default router;
