import express from 'express';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { verifyToken, isAdmin } from '../middleware/authMiddleware.js';
import AiKnowledge from '../models/AiKnowledge.js';
import {
  generateAiChatResponse,
  getOrCreateAiConfig,
  invalidateKnowledgeCache,
  loadWebsiteSnapshot,
  maskGeminiApiKey,
  resolveGeminiApiKey,
  seedDefaultKnowledgeIfEmpty,
  syncWebsiteKnowledge,
  transcribeAndAnswerVoice,
} from '../services/aiKnowledgeService.js';

const router = express.Router();

const chatLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many chat requests. Please wait a moment and try again.' },
});

function extractOptionalUserId(req) {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.split(' ')[1] : authHeader;
    if (!token || !process.env.JWT_SECRET) return null;
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    return decoded?.id || null;
  } catch {
    return null;
  }
}

// GET /api/ai-chat/config (Public widget configuration)
router.get('/config', async (req, res) => {
  try {
    await seedDefaultKnowledgeIfEmpty();
    const config = await getOrCreateAiConfig();
    res.json({
      botName: config.botName,
      welcomeMessage: config.welcomeMessage,
      starterPrompts: config.starterPrompts,
      geminiConfigured: Boolean(resolveGeminiApiKey(config)),
      lastSyncedAt: config.lastSyncedAt,
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load AI chatbot config', error: err.message });
  }
});

// POST /api/ai-chat/message (Public chat endpoint with optional user token for order queries)
router.post('/message', chatLimiter, async (req, res) => {
  try {
    const { message, history } = req.body || {};
    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ message: 'Please enter a message.' });
    }
    if (message.length > 1500) {
      return res.status(400).json({ message: 'Message is too long (max 1500 characters).' });
    }

    const userId = extractOptionalUserId(req);
    const result = await generateAiChatResponse({
      message: message.trim(),
      history: Array.isArray(history) ? history : [],
      userId,
    });

    res.json({
      reply: result.reply,
      references: result.references,
      aiMode: result.aiMode,
      modelUsed: result.modelUsed,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error('AI Chat route error:', err);
    res.status(500).json({ message: 'AI assistant encountered an error', error: err.message });
  }
});

// POST /api/ai-chat/voice (Fallback voice audio transcription + AI reply)
router.post('/voice', chatLimiter, async (req, res) => {
  try {
    const { audioBase64, mimeType, history } = req.body || {};
    if (!audioBase64 || typeof audioBase64 !== 'string') {
      return res.status(400).json({ message: 'Audio data is required.' });
    }
    if (audioBase64.length > 6_000_000) {
      return res.status(400).json({ message: 'Audio clip is too large. Please keep voice messages brief.' });
    }

    const userId = extractOptionalUserId(req);
    const result = await transcribeAndAnswerVoice({
      audioBase64,
      mimeType,
      history: Array.isArray(history) ? history : [],
      userId,
    });

    if (result.error) {
      return res.status(result.requiresGeminiKey ? 503 : 400).json({
        message: result.error,
        requiresGeminiKey: Boolean(result.requiresGeminiKey),
      });
    }

    res.json({
      transcript: result.transcript,
      reply: result.reply,
      references: result.references,
      aiMode: result.aiMode,
      modelUsed: result.modelUsed,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error('AI Voice route error:', err);
    res.status(500).json({ message: 'Voice processing failed', error: err.message });
  }
});

// ================= ADMIN ROUTES =================

// GET /api/ai-chat/admin/knowledge
router.get('/admin/knowledge', verifyToken, isAdmin, async (req, res) => {
  try {
    await seedDefaultKnowledgeIfEmpty();
    const [entries, config, snapshot] = await Promise.all([
      AiKnowledge.find().sort({ updatedAt: -1 }).lean(),
      getOrCreateAiConfig(),
      loadWebsiteSnapshot(false),
    ]);

    const liveCounts = {
      medicines: snapshot.medicines.length,
      labTests: snapshot.labTests.length,
      doctors: snapshot.doctors.length,
      carePlans: snapshot.carePlans.length,
      coupons: snapshot.coupons.length,
      pages: snapshot.pageContents.length,
      customEntries: entries.length,
    };

    const activeKey = resolveGeminiApiKey(config);
    const safeConfig = config.toObject();
    delete safeConfig.geminiApiKey;
    safeConfig.maskedApiKey = maskGeminiApiKey(activeKey);

    res.json({
      entries,
      config: safeConfig,
      liveCounts,
      geminiConfigured: Boolean(activeKey),
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load AI training knowledge', error: err.message });
  }
});

// POST /api/ai-chat/admin/knowledge
router.post('/admin/knowledge', verifyToken, isAdmin, async (req, res) => {
  try {
    const { title, category, question, content, keywords, isActive } = req.body || {};
    if (!title?.trim() || !content?.trim()) {
      return res.status(400).json({ message: 'Title and training content are required.' });
    }

    const parsedKeywords = Array.isArray(keywords)
      ? keywords.map((k) => String(k).trim()).filter(Boolean)
      : String(keywords || '')
          .split(',')
          .map((k) => k.trim())
          .filter(Boolean);

    const entry = await AiKnowledge.create({
      title: title.trim(),
      category: category || 'custom',
      question: (question || '').trim(),
      content: content.trim(),
      keywords: parsedKeywords,
      isActive: isActive !== undefined ? Boolean(isActive) : true,
      updatedBy: req.user?.name || 'Admin',
    });

    invalidateKnowledgeCache();
    res.status(201).json(entry);
  } catch (err) {
    res.status(400).json({ message: 'Failed to add training entry', error: err.message });
  }
});

// PUT /api/ai-chat/admin/knowledge/:id
router.put('/admin/knowledge/:id', verifyToken, isAdmin, async (req, res) => {
  try {
    const { title, category, question, content, keywords, isActive } = req.body || {};
    const entry = await AiKnowledge.findById(req.params.id);
    if (!entry) {
      return res.status(404).json({ message: 'Training entry not found' });
    }

    if (title !== undefined) entry.title = String(title).trim();
    if (category !== undefined) entry.category = category;
    if (question !== undefined) entry.question = String(question).trim();
    if (content !== undefined) entry.content = String(content).trim();
    if (keywords !== undefined) {
      entry.keywords = Array.isArray(keywords)
        ? keywords.map((k) => String(k).trim()).filter(Boolean)
        : String(keywords)
            .split(',')
            .map((k) => k.trim())
            .filter(Boolean);
    }
    if (isActive !== undefined) entry.isActive = Boolean(isActive);
    entry.updatedBy = req.user?.name || 'Admin';

    await entry.save();
    invalidateKnowledgeCache();
    res.json(entry);
  } catch (err) {
    res.status(400).json({ message: 'Failed to update training entry', error: err.message });
  }
});

// DELETE /api/ai-chat/admin/knowledge/:id
router.delete('/admin/knowledge/:id', verifyToken, isAdmin, async (req, res) => {
  try {
    const deleted = await AiKnowledge.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'Training entry not found' });
    }
    invalidateKnowledgeCache();
    res.json({ message: 'Training entry deleted', id: req.params.id });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete training entry', error: err.message });
  }
});

// POST /api/ai-chat/admin/bulk-train
router.post('/admin/bulk-train', verifyToken, isAdmin, async (req, res) => {
  try {
    const { rawText, category = 'custom' } = req.body || {};
    if (!rawText || typeof rawText !== 'string' || !rawText.trim()) {
      return res.status(400).json({ message: 'Please provide text or Q&A pairs to train.' });
    }

    const blocks = rawText
      .split(/\n\s*\n+/)
      .map((b) => b.trim())
      .filter(Boolean);

    const docs = blocks.map((block, index) => {
      const qMatch = block.match(/^(?:Q|Question)\s*:\s*(.+)$/im);
      const aMatch = block.match(/^(?:A|Answer)\s*:\s*([\s\S]+)$/im);

      if (qMatch && aMatch) {
        const q = qMatch[1].trim();
        const a = aMatch[1].trim();
        return {
          title: q.slice(0, 80),
          category,
          question: q,
          content: a,
          keywords: q
            .toLowerCase()
            .split(/\s+/)
            .filter((w) => w.length > 3)
            .slice(0, 6),
          updatedBy: req.user?.name || 'Admin',
        };
      }

      const firstLine = block.split('\n')[0].trim();
      return {
        title: firstLine.slice(0, 80) || `Website Knowledge #${index + 1}`,
        category,
        question: '',
        content: block,
        keywords: firstLine
          .toLowerCase()
          .replace(/[^a-z0-9\s]/g, '')
          .split(/\s+/)
          .filter((w) => w.length > 3)
          .slice(0, 6),
        updatedBy: req.user?.name || 'Admin',
      };
    });

    const inserted = await AiKnowledge.insertMany(docs);
    invalidateKnowledgeCache();
    res.status(201).json({
      message: `Successfully trained ${inserted.length} knowledge entries.`,
      count: inserted.length,
      entries: inserted,
    });
  } catch (err) {
    res.status(400).json({ message: 'Bulk training failed', error: err.message });
  }
});

// POST /api/ai-chat/admin/sync
router.post('/admin/sync', verifyToken, isAdmin, async (req, res) => {
  try {
    const syncResult = await syncWebsiteKnowledge();
    res.json({
      message: 'Website data synchronized with AI knowledge index.',
      ...syncResult,
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to sync website data', error: err.message });
  }
});

// PUT /api/ai-chat/admin/config
router.put('/admin/config', verifyToken, isAdmin, async (req, res) => {
  try {
    const {
      botName,
      welcomeMessage,
      systemInstructions,
      geminiModel,
      geminiApiKey,
      clearApiKey,
      temperature,
      starterPrompts,
    } = req.body || {};
    const config = await getOrCreateAiConfig();

    if (botName !== undefined) config.botName = String(botName).trim() || config.botName;
    if (welcomeMessage !== undefined) config.welcomeMessage = String(welcomeMessage).trim();
    if (systemInstructions !== undefined) config.systemInstructions = String(systemInstructions).trim();
    if (geminiModel !== undefined) config.geminiModel = String(geminiModel).trim() || 'gemini-2.5-flash';
    if (clearApiKey) {
      config.geminiApiKey = '';
    } else if (typeof geminiApiKey === 'string' && geminiApiKey.trim()) {
      config.geminiApiKey = geminiApiKey.trim();
    }
    if (temperature !== undefined) {
      const t = Number(temperature);
      if (!Number.isNaN(t)) config.temperature = Math.max(0, Math.min(1, t));
    }
    if (Array.isArray(starterPrompts)) {
      config.starterPrompts = starterPrompts.map((p) => String(p).trim()).filter(Boolean).slice(0, 6);
    }

    await config.save();
    const activeKey = resolveGeminiApiKey(config);
    const safeConfig = config.toObject();
    delete safeConfig.geminiApiKey;
    safeConfig.maskedApiKey = maskGeminiApiKey(activeKey);
    res.json({ ...safeConfig, geminiConfigured: Boolean(activeKey) });
  } catch (err) {
    res.status(400).json({ message: 'Failed to update AI settings', error: err.message });
  }
});

// POST /api/ai-chat/admin/test
router.post('/admin/test', verifyToken, isAdmin, async (req, res) => {
  try {
    const { message } = req.body || {};
    if (!message?.trim()) {
      return res.status(400).json({ message: 'Test prompt is required.' });
    }
    const result = await generateAiChatResponse({
      message: message.trim(),
      history: [],
      userId: req.user?._id || null,
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: 'AI test failed', error: err.message });
  }
});

export default router;
