import { Email } from '../models/Email.js';
import { htmlToPreview } from './emailFormat.js';

export async function seedWelcomeEmails(userId, userEmail, userName) {
  const samples = [
    {
      from: { name: 'FlowMail', email: 'hello@flowmail.app' },
      to: userEmail,
      subject: 'Welcome to FlowMail',
      body: `<p>Hi ${userName},</p><p>Your account is ready. Use <strong>Compose</strong> to send mail, folders to organize, and <strong>Ask AI</strong> on any message for summaries and drafts.</p><p>Happy mailing,<br/>The FlowMail team</p>`,
      read: false,
      folder: 'inbox',
      starred: true,
    },
    {
      from: { name: 'Sarah Chen', email: 'sarah@acme.co' },
      to: userEmail,
      subject: 'Q4 roadmap — your feedback',
      body: `<p>Hi ${userName.split(' ')[0] || 'there'},</p><p>I've attached the updated Q4 roadmap. Please review and share feedback by Friday.</p><p>Best,<br/>Sarah</p>`,
      read: false,
      folder: 'inbox',
      starred: false,
    },
    {
      from: { name: 'Alex Rivera', email: 'alex@startup.io' },
      to: userEmail,
      subject: 'Design tokens v3.2',
      body: '<p>Hey,</p><p>The new design tokens are ready for review in Figma. Let me know if you have questions.</p><p>— Alex</p>',
      read: true,
      folder: 'inbox',
      starred: false,
    },
  ];

  const docs = samples.map((s) => ({
    userId,
    from: s.from,
    to: s.to,
    subject: s.subject,
    body: s.body,
    preview: htmlToPreview(s.body),
    date: new Date(),
    read: s.read,
    folder: s.folder,
    starred: s.starred,
  }));

  await Email.insertMany(docs);
}
