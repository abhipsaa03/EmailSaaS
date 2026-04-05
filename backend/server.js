import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import authRoutes from './routes/auth.js';
import emailRoutes from './routes/emails.js';
import chatRoutes from './routes/chat.js';
import gmailRoutes from './routes/gmail.js';

const PORT = Number(process.env.PORT) || 5000;
const MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
  console.error('Missing MONGO_URI in environment');
  process.exit(1);
}
if (!process.env.JWT_SECRET) {
  console.error('Missing JWT_SECRET in environment');
  process.exit(1);
}

const app = express();
app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));

app.get('/health', (_req, res) => res.json({ ok: true }));

app.use('/api/auth', authRoutes);
app.use('/api/emails', emailRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/mail/google', gmailRoutes);

app.use((_req, res) => res.status(404).json({ message: 'Not found' }));

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ message: 'Internal server error' });
});

const dbName = process.env.MONGO_DB_NAME || 'emailsaas';
await mongoose.connect(MONGO_URI, { dbName });
console.log(`MongoDB connected (database: ${dbName})`);

// Bind all IPv4 interfaces so http://localhost:5000 and http://127.0.0.1:5000 both work (avoids Windows ECONNREFUSED with the Vite proxy).
app.listen(PORT, '0.0.0.0', () => {
  console.log(`API listening on http://localhost:${PORT}`);
});
