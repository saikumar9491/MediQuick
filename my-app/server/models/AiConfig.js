import mongoose from 'mongoose';

const aiConfigSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'default',
      unique: true,
    },
    botName: {
      type: String,
      default: 'MediQuick AI Assistant',
      trim: true,
    },
    welcomeMessage: {
      type: String,
      default:
        'Hi! I am MediQuick AI, trained on our medicines, lab tests, doctors, care plans, and store policies. How can I help you today?',
      trim: true,
    },
    systemInstructions: {
      type: String,
      default:
        'Be warm, concise, and accurate. Only recommend medicines, lab tests, doctors, and coupons present in the MediQuick website data provided. Always mention when a medicine requires a prescription (needsRx). For medical emergencies or personalized dosing, advise consulting a doctor via MediQuick Doctor Consultation.',
      trim: true,
    },
    geminiModel: {
      type: String,
      default: 'gemini-3-flash-preview',
      trim: true,
    },
    geminiApiKey: {
      type: String,
      default: '',
      trim: true,
    },
    temperature: {
      type: Number,
      default: 0.3,
      min: 0,
      max: 1,
    },
    starterPrompts: {
      type: [String],
      default: [
        'Find medicines for fever or pain',
        'What lab tests are available?',
        'How can I consult a doctor?',
        'Any active coupon codes or Care Plan benefits?',
      ],
    },
    lastSyncedAt: {
      type: Date,
      default: null,
    },
    syncStats: {
      medicines: { type: Number, default: 0 },
      labTests: { type: Number, default: 0 },
      doctors: { type: Number, default: 0 },
      carePlans: { type: Number, default: 0 },
      coupons: { type: Number, default: 0 },
      pages: { type: Number, default: 0 },
      customEntries: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

const AiConfig = mongoose.models.AiConfig || mongoose.model('AiConfig', aiConfigSchema);
export default AiConfig;
