import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  RefreshCw,
  Plus,
  Trash2,
  Edit3,
  Save,
  CheckCircle2,
  AlertTriangle,
  Database,
  Send,
  BookOpen,
  Sliders,
  FlaskConical,
  Loader2,
  FileText,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../../context/AuthContext';
import {
  addAiKnowledgeAdmin,
  bulkTrainAiAdmin,
  deleteAiKnowledgeAdmin,
  getAiKnowledgeAdmin,
  syncAiKnowledgeAdmin,
  testAiPromptAdmin,
  updateAiConfigAdmin,
  updateAiKnowledgeAdmin,
} from '../../../api/aiChat';

const CATEGORIES = [
  { value: 'faq', label: 'FAQ' },
  { value: 'policy', label: 'Store Policy' },
  { value: 'medicine', label: 'Medicine Info' },
  { value: 'service', label: 'Service Guide' },
  { value: 'custom', label: 'Custom Website Info' },
];

const AITrainingAdmin = () => {
  const { token } = useAuth();

  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [activeTab, setActiveTab] = useState('knowledge');

  const [entries, setEntries] = useState([]);
  const [liveCounts, setLiveCounts] = useState({
    medicines: 0,
    labTests: 0,
    doctors: 0,
    carePlans: 0,
    coupons: 0,
    pages: 0,
    customEntries: 0,
  });
  const [geminiConfigured, setGeminiConfigured] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState(null);

  // Form for Add / Edit Knowledge
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    title: '',
    category: 'custom',
    question: '',
    content: '',
    keywords: '',
    isActive: true,
  });
  const [savingEntry, setSavingEntry] = useState(false);

  // Bulk training
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bulkCategory, setBulkCategory] = useState('faq');
  const [bulkText, setBulkText] = useState('');
  const [bulkLoading, setBulkLoading] = useState(false);

  // Bot Config
  const [configForm, setConfigForm] = useState({
    botName: 'MediQuick AI Assistant',
    welcomeMessage: '',
    systemInstructions: '',
    geminiModel: 'gemini-3-flash-preview',
    geminiApiKey: '',
    maskedApiKey: '',
    temperature: 0.3,
    starterPromptsText: '',
  });
  const [savingConfig, setSavingConfig] = useState(false);

  // Test Playground
  const [testPrompt, setTestPrompt] = useState('');
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);

  const [searchFilter, setSearchFilter] = useState('');

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await getAiKnowledgeAdmin(token);
      setEntries(data.entries || []);
      setLiveCounts(data.liveCounts || {});
      setGeminiConfigured(Boolean(data.geminiConfigured));
      if (data.config) {
        setLastSyncedAt(data.config.lastSyncedAt || null);
        setConfigForm({
          botName: data.config.botName || 'MediQuick AI Assistant',
          welcomeMessage: data.config.welcomeMessage || '',
          systemInstructions: data.config.systemInstructions || '',
          geminiModel: data.config.geminiModel || 'gemini-2.5-flash',
          geminiApiKey: '',
          maskedApiKey: data.config.maskedApiKey || '',
          temperature: data.config.temperature ?? 0.3,
          starterPromptsText: (data.config.starterPrompts || []).join('\n'),
        });
      }
    } catch (err) {
      toast.error(err.message || 'Failed to load AI training data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [token]);

  const handleSyncWebsite = async () => {
    setSyncing(true);
    try {
      const res = await syncAiKnowledgeAdmin(token);
      setLiveCounts(res.stats || {});
      setLastSyncedAt(res.lastSyncedAt || new Date().toISOString());
      toast.success('Website catalog & policies synced with AI!');
    } catch (err) {
      toast.error(err.message || 'Sync failed');
    } finally {
      setSyncing(false);
    }
  };

  const resetEntryForm = () => {
    setEditingId(null);
    setFormData({
      title: '',
      category: 'custom',
      question: '',
      content: '',
      keywords: '',
      isActive: true,
    });
  };

  const handleSaveEntry = async (e) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.content.trim()) {
      toast.error('Title and training content are required');
      return;
    }
    setSavingEntry(true);
    try {
      if (editingId) {
        await updateAiKnowledgeAdmin(token, editingId, formData);
        toast.success('Training entry updated');
      } else {
        await addAiKnowledgeAdmin(token, formData);
        toast.success('Training entry added to AI knowledge');
      }
      resetEntryForm();
      await loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to save entry');
    } finally {
      setSavingEntry(false);
    }
  };

  const handleEditClick = (entry) => {
    setEditingId(entry._id);
    setFormData({
      title: entry.title || '',
      category: entry.category || 'custom',
      question: entry.question || '',
      content: entry.content || '',
      keywords: (entry.keywords || []).join(', '),
      isActive: entry.isActive !== false,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleActive = async (entry) => {
    try {
      await updateAiKnowledgeAdmin(token, entry._id, { isActive: !entry.isActive });
      setEntries((prev) =>
        prev.map((item) => (item._id === entry._id ? { ...item, isActive: !item.isActive } : item))
      );
      toast.success(entry.isActive ? 'Entry paused' : 'Entry activated');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeleteEntry = async (id) => {
    try {
      await deleteAiKnowledgeAdmin(token, id);
      setEntries((prev) => prev.filter((item) => item._id !== id));
      toast.success('Training entry deleted');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleBulkTrain = async () => {
    if (!bulkText.trim()) {
      toast.error('Paste Q&As or website paragraphs first');
      return;
    }
    setBulkLoading(true);
    try {
      const res = await bulkTrainAiAdmin(token, {
        rawText: bulkText,
        category: bulkCategory,
      });
      toast.success(res.message || 'Bulk training completed');
      setBulkText('');
      setShowBulkModal(false);
      await loadData();
    } catch (err) {
      toast.error(err.message || 'Bulk training failed');
    } finally {
      setBulkLoading(false);
    }
  };

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    setSavingConfig(true);
    try {
      const starterPrompts = configForm.starterPromptsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      const updated = await updateAiConfigAdmin(token, {
        botName: configForm.botName,
        welcomeMessage: configForm.welcomeMessage,
        systemInstructions: configForm.systemInstructions,
        geminiModel: configForm.geminiModel,
        geminiApiKey: configForm.geminiApiKey.trim() || undefined,
        temperature: Number(configForm.temperature),
        starterPrompts,
      });
      setGeminiConfigured(Boolean(updated.geminiConfigured));
      setConfigForm((prev) => ({
        ...prev,
        geminiApiKey: '',
        maskedApiKey: updated.maskedApiKey || prev.maskedApiKey,
      }));
      toast.success('AI Chatbot settings saved');
    } catch (err) {
      toast.error(err.message || 'Failed to save settings');
    } finally {
      setSavingConfig(false);
    }
  };

  const handleRunTest = async (e) => {
    e.preventDefault();
    if (!testPrompt.trim()) return;
    setTesting(true);
    try {
      const res = await testAiPromptAdmin(token, testPrompt.trim());
      setTestResult(res);
    } catch (err) {
      toast.error(err.message || 'Test failed');
    } finally {
      setTesting(false);
    }
  };

  const filteredEntries = entries.filter((item) => {
    if (!searchFilter.trim()) return true;
    const q = searchFilter.toLowerCase();
    return (
      item.title?.toLowerCase().includes(q) ||
      item.question?.toLowerCase().includes(q) ||
      item.content?.toLowerCase().includes(q) ||
      (item.keywords || []).some((k) => k.toLowerCase().includes(q))
    );
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-black text-slate-900">AI Chatbot & Website Training</h1>
              <p className="text-xs text-slate-500">
                Train Google Gemini on MediQuick medicines, lab tests, doctors, policies, and custom Q&As.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {geminiConfigured ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Gemini API Active
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200">
              <AlertTriangle className="w-3.5 h-3.5" />
              Add GEMINI_API_KEY in server/.env
            </span>
          )}

          <button
            type="button"
            onClick={handleSyncWebsite}
            disabled={syncing}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0057FF] hover:bg-[#0046CC] text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
            {syncing ? 'Syncing Data...' : 'Sync Website Data'}
          </button>
        </div>
      </div>

      {/* Live Website Index Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {[
          { label: 'Medicines', value: liveCounts.medicines || 0 },
          { label: 'Lab Tests', value: liveCounts.labTests || 0 },
          { label: 'Doctors', value: liveCounts.doctors || 0 },
          { label: 'Care Plans', value: liveCounts.carePlans || 0 },
          { label: 'Coupons', value: liveCounts.coupons || 0 },
          { label: 'Page FAQs', value: liveCounts.pages || 0 },
          { label: 'Custom Trained', value: entries.length },
        ].map((stat) => (
          <div key={stat.label} className="bg-white rounded-xl border border-slate-200 p-3.5 shadow-xs">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{stat.label}</p>
            <p className="text-xl font-black text-slate-800 mt-1">{stat.value}</p>
          </div>
        ))}
      </div>

      {lastSyncedAt && (
        <p className="text-[11px] text-slate-500 flex items-center gap-1.5 -mt-3 px-1">
          <Database className="w-3.5 h-3.5 text-blue-600" />
          Last synced: {new Date(lastSyncedAt).toLocaleString()} (Live MongoDB changes are also retrieved automatically)
        </p>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: 'knowledge', label: 'Knowledge Base & Training', icon: BookOpen },
          { id: 'settings', label: 'Gemini & Bot Settings', icon: Sliders },
          { id: 'test', label: 'Test Playground', icon: FlaskConical },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                active
                  ? 'bg-[#0057FF] text-white shadow-xs'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: KNOWLEDGE BASE */}
      {activeTab === 'knowledge' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Add / Edit Form */}
          <form
            onSubmit={handleSaveEntry}
            className="lg:col-span-5 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4 h-fit"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-black text-slate-800">
                {editingId ? 'Edit Training Entry' : 'Add Website Training Data'}
              </h2>
              <button
                type="button"
                onClick={() => setShowBulkModal(true)}
                className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:text-blue-900 bg-blue-50 px-2.5 py-1.5 rounded-lg cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                Bulk Paste
              </button>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Topic / Title *</label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="e.g., Amritsar Express Delivery Time"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Category</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600 bg-white"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Sample Customer Question (Optional)
              </label>
              <input
                type="text"
                value={formData.question}
                onChange={(e) => setFormData({ ...formData, question: e.target.value })}
                placeholder="e.g., How fast do you deliver in Amritsar?"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Trained Knowledge / Answer *
              </label>
              <textarea
                rows={4}
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                placeholder="Write the exact facts, policy, or answer the AI should learn..."
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">
                Keywords (comma-separated)
              </label>
              <input
                type="text"
                value={formData.keywords}
                onChange={(e) => setFormData({ ...formData, keywords: e.target.value })}
                placeholder="delivery, amritsar, fast, shipping"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600"
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="submit"
                disabled={savingEntry}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0057FF] hover:bg-[#0046CC] text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
              >
                {editingId ? <Save className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                {savingEntry ? 'Saving...' : editingId ? 'Update Knowledge' : 'Train AI'}
              </button>
              {editingId && (
                <button
                  type="button"
                  onClick={resetEntryForm}
                  className="px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>

          {/* Trained Entries List */}
          <div className="lg:col-span-7 bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <h2 className="text-sm font-black text-slate-800">
                Trained Knowledge Entries ({filteredEntries.length})
              </h2>
              <input
                type="text"
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                placeholder="Filter entries..."
                className="px-3 py-1.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600 w-full sm:w-56"
              />
            </div>

            {filteredEntries.length === 0 ? (
              <div className="text-center py-12 text-xs text-slate-400">
                No custom training entries yet. Add one on the left or use Bulk Paste.
              </div>
            ) : (
              <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
                {filteredEntries.map((entry) => (
                  <div
                    key={entry._id}
                    className={`p-4 rounded-xl border transition-all ${
                      entry.isActive !== false
                        ? 'border-slate-200 bg-slate-50/50'
                        : 'border-slate-200 bg-slate-100/70 opacity-60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200">
                            {entry.category}
                          </span>
                          <h3 className="text-xs font-bold text-slate-900">{entry.title}</h3>
                        </div>
                        {entry.question && (
                          <p className="text-[11px] font-semibold text-slate-600 mt-1.5">
                            Q: {entry.question}
                          </p>
                        )}
                        <p className="text-xs text-slate-700 mt-1 whitespace-pre-line">{entry.content}</p>
                        {entry.keywords?.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {entry.keywords.map((kw, i) => (
                              <span
                                key={i}
                                className="text-[10px] px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-500"
                              >
                                #{kw}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleActive(entry)}
                          className="text-[10px] font-bold px-2 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 cursor-pointer"
                        >
                          {entry.isActive !== false ? 'Active' : 'Paused'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleEditClick(entry)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-blue-700 hover:bg-blue-50 cursor-pointer"
                          title="Edit"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteEntry(entry._id)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: BOT SETTINGS */}
      {activeTab === 'settings' && (
        <form
          onSubmit={handleSaveConfig}
          className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-5 max-w-3xl"
        >
          <h2 className="text-sm font-black text-slate-800">Gemini Model & Chatbot Persona</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Bot Display Name</label>
              <input
                type="text"
                value={configForm.botName}
                onChange={(e) => setConfigForm({ ...configForm, botName: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 mb-1">Gemini Model</label>
              <select
                value={configForm.geminiModel}
                onChange={(e) => setConfigForm({ ...configForm, geminiModel: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600 bg-white"
              >
                <option value="gemini-3-flash-preview">gemini-3-flash-preview (Recommended)</option>
                <option value="gemini-3.1-flash-lite-preview">gemini-3.1-flash-lite-preview</option>
                <option value="gemini-2.5-flash">gemini-2.5-flash</option>
                <option value="gemini-2.5-pro">gemini-2.5-pro</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              Google Gemini API Key {configForm.maskedApiKey ? `(Active: ${configForm.maskedApiKey})` : '(Required for Gemini AI & Voice Mic)'}
            </label>
            <input
              type="password"
              value={configForm.geminiApiKey}
              onChange={(e) => setConfigForm({ ...configForm, geminiApiKey: e.target.value })}
              placeholder={configForm.maskedApiKey ? 'Leave blank to keep existing key, or paste a new key' : 'Paste AIza... Gemini API Key here'}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600"
            />
            <p className="mt-1 text-[10px] text-slate-400">
              Enables both Google Gemini conversational answers and voice mic transcription. You can also set GEMINI_API_KEY in server/.env.
            </p>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              Temperature ({configForm.temperature}) — Lower is more factual
            </label>
            <input
              type="range"
              min="0"
              max="1"
              step="0.1"
              value={configForm.temperature}
              onChange={(e) => setConfigForm({ ...configForm, temperature: e.target.value })}
              className="w-full accent-blue-600"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Welcome Message</label>
            <textarea
              rows={2}
              value={configForm.welcomeMessage}
              onChange={(e) => setConfigForm({ ...configForm, welcomeMessage: e.target.value })}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              System Instructions & Rules
            </label>
            <textarea
              rows={4}
              value={configForm.systemInstructions}
              onChange={(e) => setConfigForm({ ...configForm, systemInstructions: e.target.value })}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">
              Quick Starter Prompts (one per line)
            </label>
            <textarea
              rows={4}
              value={configForm.starterPromptsText}
              onChange={(e) => setConfigForm({ ...configForm, starterPromptsText: e.target.value })}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600"
            />
          </div>

          <button
            type="submit"
            disabled={savingConfig}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0057FF] hover:bg-[#0046CC] text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            {savingConfig ? 'Saving...' : 'Save Settings'}
          </button>
        </form>
      )}

      {/* TAB 3: TEST PLAYGROUND */}
      {activeTab === 'test' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4 max-w-3xl">
          <h2 className="text-sm font-black text-slate-800">Test Website-Trained AI Response</h2>
          <p className="text-xs text-slate-500">
            Ask a question below to see the AI reply along with which live database records and trained entries were retrieved.
          </p>

          <form onSubmit={handleRunTest} className="flex gap-2">
            <input
              type="text"
              value={testPrompt}
              onChange={(e) => setTestPrompt(e.target.value)}
              placeholder="e.g., Do you have Paracetamol or CBC blood test?"
              className="flex-1 px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600"
            />
            <button
              type="submit"
              disabled={testing || !testPrompt.trim()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0057FF] hover:bg-[#0046CC] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
            >
              {testing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              Test
            </button>
          </form>

          {testResult && (
            <div className="space-y-3 pt-2">
              <div className="flex flex-wrap gap-2 text-[11px]">
                <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-800 font-bold border border-blue-200">
                  Mode: {testResult.aiMode}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-bold">
                  Model: {testResult.modelUsed}
                </span>
              </div>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 whitespace-pre-line leading-relaxed">
                {testResult.reply}
              </div>

              {testResult.matchedSources && (
                <div className="p-4 rounded-xl bg-white border border-slate-200 space-y-1.5 text-[11px] text-slate-600">
                  <p className="font-bold text-slate-800">Retrieved Website Sources:</p>
                  <p>Custom Knowledge: {(testResult.matchedSources.customKnowledge || []).join(', ') || 'None'}</p>
                  <p>Medicines: {(testResult.matchedSources.medicines || []).join(', ') || 'None'}</p>
                  <p>Lab Tests: {(testResult.matchedSources.labTests || []).join(', ') || 'None'}</p>
                  <p>Doctors: {(testResult.matchedSources.doctors || []).join(', ') || 'None'}</p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Bulk Paste Modal */}
      {showBulkModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-800">Bulk Train Website Data / Q&As</h3>
              <button
                type="button"
                onClick={() => setShowBulkModal(false)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-500">
              Separate each entry with a blank line. You can use <code className="bg-slate-100 px-1 rounded">Q: ...</code> and{' '}
              <code className="bg-slate-100 px-1 rounded">A: ...</code> format or plain paragraphs.
            </p>
            <select
              value={bulkCategory}
              onChange={(e) => setBulkCategory(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
            >
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
            <textarea
              rows={8}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              placeholder={`Q: What are your pharmacy hours?\nA: MediQuick+ accepts online orders 24/7 and dispatches from Amritsar Hub daily.\n\nQ: Can I cancel an order?\nA: Yes, orders can be cancelled before dispatch from My Orders.`}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-600"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowBulkModal(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleBulkTrain}
                disabled={bulkLoading}
                className="px-4 py-2 rounded-xl bg-[#0057FF] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
              >
                {bulkLoading ? 'Training...' : 'Import & Train'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AITrainingAdmin;
