import mongoose from 'mongoose';

const aiKnowledgeSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    category: {
      type: String,
      enum: ['faq', 'policy', 'medicine', 'service', 'custom'],
      default: 'custom',
    },
    question: {
      type: String,
      default: '',
      trim: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
    },
    keywords: [
      {
        type: String,
        trim: true,
      },
    ],
    isActive: {
      type: Boolean,
      default: true,
    },
    updatedBy: {
      type: String,
      default: 'Admin',
    },
  },
  { timestamps: true }
);

aiKnowledgeSchema.index({ title: 'text', question: 'text', content: 'text', keywords: 'text' });

const AiKnowledge = mongoose.models.AiKnowledge || mongoose.model('AiKnowledge', aiKnowledgeSchema);
export default AiKnowledge;
