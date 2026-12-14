import { API_BASE } from '../utils/apiConfig';

const getAuthToken = (token) =>
  token || localStorage.getItem('userToken') || localStorage.getItem('token') || '';

export const getAiChatConfig = async () => {
  const res = await fetch(`${API_BASE}/api/ai-chat/config`);
  if (!res.ok) throw new Error('Failed to load AI chat config');
  return res.json();
};

export const sendAiChatMessage = async ({ message, history = [], token }) => {
  const authToken = getAuthToken(token);
  const headers = { 'Content-Type': 'application/json' };
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  const res = await fetch(`${API_BASE}/api/ai-chat/message`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ message, history }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || 'Failed to get AI response');
  }
  return data;
};

export const sendAiVoiceMessage = async ({ audioBase64, mimeType, history = [], token }) => {
  const authToken = getAuthToken(token);
  const headers = { 'Content-Type': 'application/json' };
  if (authToken) {
    headers.Authorization = `Bearer ${authToken}`;
  }

  const res = await fetch(`${API_BASE}/api/ai-chat/voice`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ audioBase64, mimeType, history }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.message || 'Failed to process voice message');
    err.requiresGeminiKey = Boolean(data.requiresGeminiKey);
    throw err;
  }
  return data;
};

// ================= ADMIN API =================

export const getAiKnowledgeAdmin = async (token) => {
  const authToken = getAuthToken(token);
  const res = await fetch(`${API_BASE}/api/ai-chat/admin/knowledge`, {
    headers: { Authorization: `Bearer ${authToken}` },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Failed to load AI knowledge base');
  return data;
};

export const addAiKnowledgeAdmin = async (token, payload) => {
  const authToken = getAuthToken(token);
  const res = await fetch(`${API_BASE}/api/ai-chat/admin/knowledge`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Failed to add training entry');
  return data;
};

export const updateAiKnowledgeAdmin = async (token, id, payload) => {
  const authToken = getAuthToken(token);
  const res = await fetch(`${API_BASE}/api/ai-chat/admin/knowledge/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Failed to update training entry');
  return data;
};

export const deleteAiKnowledgeAdmin = async (token, id) => {
  const authToken = getAuthToken(token);
  const res = await fetch(`${API_BASE}/api/ai-chat/admin/knowledge/${id}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${authToken}` },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Failed to delete training entry');
  return data;
};

export const bulkTrainAiAdmin = async (token, payload) => {
  const authToken = getAuthToken(token);
  const res = await fetch(`${API_BASE}/api/ai-chat/admin/bulk-train`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Bulk training failed');
  return data;
};

export const syncAiKnowledgeAdmin = async (token) => {
  const authToken = getAuthToken(token);
  const res = await fetch(`${API_BASE}/api/ai-chat/admin/sync`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${authToken}` },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Failed to sync website data');
  return data;
};

export const updateAiConfigAdmin = async (token, payload) => {
  const authToken = getAuthToken(token);
  const res = await fetch(`${API_BASE}/api/ai-chat/admin/config`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Failed to update AI settings');
  return data;
};

export const testAiPromptAdmin = async (token, message) => {
  const authToken = getAuthToken(token);
  const res = await fetch(`${API_BASE}/api/ai-chat/admin/test`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    },
    body: JSON.stringify({ message }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'AI test failed');
  return data;
};
