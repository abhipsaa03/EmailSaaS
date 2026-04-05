import mongoose from 'mongoose';

const fromSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true },
  },
  { _id: false }
);

const emailSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    from: { type: fromSchema, required: true },
    to: { type: String, required: true },
    subject: { type: String, required: true },
    body: { type: String, required: true },
    preview: { type: String, required: true },
    date: { type: Date, default: Date.now },
    read: { type: Boolean, default: false },
    folder: {
      type: String,
      enum: ['inbox', 'sent', 'drafts', 'trash'],
      default: 'inbox',
    },
    starred: { type: Boolean, default: false },
  },
  { timestamps: true }
);

emailSchema.index({ userId: 1, folder: 1, date: -1 });

export const Email = mongoose.model('Email', emailSchema);
