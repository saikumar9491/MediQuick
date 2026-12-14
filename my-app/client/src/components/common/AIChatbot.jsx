import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Sparkles,
  Send,
  X,
  RotateCcw,
  Pill,
  FlaskConical,
  Stethoscope,
  ArrowUpRight,
  Loader2,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getAiChatConfig, sendAiChatMessage, sendAiVoiceMessage } from '../../api/aiChat';
import { useAuth } from '../../context/AuthContext';
import MediQuickAILogo from './MediQuickAILogo';

const DEFAULT_STARTERS = [
  'Find medicines for fever or pain',
  'What lab tests are available?',
  'How can I consult a doctor?',
  'Any active coupon codes?',
];

const FormattedMessageText = ({ text }) => {
  if (!text) return null;
  const lines = String(text).split('\n');

  const renderInlineBold = (line) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        return (
          <strong key={idx} className="font-bold">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
  };

  return (
    <div className="space-y-1 text-[13px] leading-relaxed break-words">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} className="h-1" />;
        return <p key={i}>{renderInlineBold(line)}</p>;
      })}
    </div>
  );
};

const AIChatbot = ({ isMobile = false }) => {
  const navigate = useNavigate();
  const { user, token } = useAuth();

  const [isOpen, setIsOpen] = useState(false);
  const [botConfig, setBotConfig] = useState({
    botName: 'MediQuick AI Assistant',
    welcomeMessage:
      'Hi! I am MediQuick AI, trained on our medicines, lab tests, doctors, care plans, and store policies. How can I help you today?',
    starterPrompts: DEFAULT_STARTERS,
    geminiConfigured: true,
  });

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState('');
  const [voiceReplyEnabled, setVoiceReplyEnabled] = useState(true);
  const [speakingMsgId, setSpeakingMsgId] = useState(null);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const btnRef = useRef(null);
  const recognitionRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const mediaChunksRef = useRef([]);
  const speechBlockedRef = useRef(false);
  const handleSendRef = useRef(null);
  const [recordingMode, setRecordingMode] = useState('idle'); // 'idle' | 'speech' | 'recorder'

  const dragData = useRef({
    dragging: false,
    startX: 0,
    startY: 0,
    startLeft: 0,
    startTop: 0,
    moved: false,
  });

  const [position, setPosition] = useState({
    left: null,
    top: null,
    right: isMobile ? 16 : 20,
    bottom: isMobile ? 88 : 90,
  });

  // Load config & seed welcome message
  useEffect(() => {
    let active = true;
    getAiChatConfig()
      .then((cfg) => {
        if (!active) return;
        setBotConfig((prev) => ({
          ...prev,
          botName: cfg.botName || prev.botName,
          welcomeMessage: cfg.welcomeMessage || prev.welcomeMessage,
          starterPrompts:
            Array.isArray(cfg.starterPrompts) && cfg.starterPrompts.length > 0
              ? cfg.starterPrompts
              : prev.starterPrompts,
          geminiConfigured: Boolean(cfg.geminiConfigured),
        }));
      })
      .catch(() => {
        // Keep defaults silently if offline
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (messages.length === 0) {
      setMessages([
        {
          id: 'welcome',
          role: 'assistant',
          text: botConfig.welcomeMessage,
          references: null,
        },
      ]);
    }
  }, [botConfig.welcomeMessage, messages.length]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      setTimeout(() => inputRef.current?.focus(), 120);
    }
  }, [isOpen, messages, isSending]);

  // Draggable floating launcher logic (preserved from WhatsAppSupport)
  useEffect(() => {
    const handleMove = (clientX, clientY) => {
      if (!dragData.current.dragging) return;
      const dx = clientX - dragData.current.startX;
      const dy = clientY - dragData.current.startY;

      if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
        dragData.current.moved = true;
      }

      const size = btnRef.current?.offsetWidth || 60;
      const maxLeft = window.innerWidth - size - 8;
      const maxTop = window.innerHeight - size - 8;

      const newLeft = Math.max(8, Math.min(dragData.current.startLeft + dx, maxLeft));
      const newTop = Math.max(8, Math.min(dragData.current.startTop + dy, maxTop));

      setPosition({
        left: newLeft,
        top: newTop,
        right: 'auto',
        bottom: 'auto',
      });
    };

    const onMouseMove = (e) => handleMove(e.clientX, e.clientY);
    const onTouchMove = (e) => {
      if (e.touches[0]) handleMove(e.touches[0].clientX, e.touches[0].clientY);
    };

    const stopDrag = () => {
      dragData.current.dragging = false;
      setTimeout(() => {
        dragData.current.moved = false;
      }, 0);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', stopDrag);
    window.addEventListener('touchmove', onTouchMove, { passive: false });
    window.addEventListener('touchend', stopDrag);

    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', stopDrag);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', stopDrag);
    };
  }, []);

  const startDragMouse = (e) => {
    if (!btnRef.current) return;
    const rect = btnRef.current.getBoundingClientRect();
    dragData.current = {
      dragging: true,
      startX: e.clientX,
      startY: e.clientY,
      startLeft: rect.left,
      startTop: rect.top,
      moved: false,
    };
  };

  const startDragTouch = (e) => {
    if (!btnRef.current || !e.touches[0]) return;
    const rect = btnRef.current.getBoundingClientRect();
    dragData.current = {
      dragging: true,
      startX: e.touches[0].clientX,
      startY: e.touches[0].clientY,
      startLeft: rect.left,
      startTop: rect.top,
      moved: false,
    };
  };

  const handleToggleOpen = (e) => {
    if (dragData.current.moved) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    setIsOpen((prev) => !prev);
  };

  const stopVoiceListening = () => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore stop errors
    }
    try {
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
    } catch {
      // Ignore stop errors
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    setIsListening(false);
    setRecordingMode('idle');
  };

  const pickFemaleVoice = () => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    if (voices.length === 0) return null;

    const englishVoices = voices.filter((v) => /^en/i.test(v.lang || ''));
    const pool = englishVoices.length > 0 ? englishVoices : voices;

    const preferredPatterns = [
      /microsoft\s+(aria|jenny|neerja|sonia|libby|natasha|clara).*natural/i,
      /google\s+(uk|us)\s+english\s+female/i,
      /\b(aria|jenny|neerja|samantha|victoria|karen|moira|tessa|serena|sara|hazel|zira|eva|female|woman)\b/i,
      /natural/i,
    ];

    for (const pattern of preferredPatterns) {
      const match = pool.find((v) => pattern.test(v.name || ''));
      if (match) return match;
    }

    return pool.find((v) => !/\b(david|mark|george|rishi|ryan|male|man)\b/i.test(v.name || '')) || pool[0];
  };

  useEffect(() => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return undefined;
    window.speechSynthesis.getVoices();
    const onVoicesChanged = () => window.speechSynthesis.getVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', onVoicesChanged);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', onVoicesChanged);
    };
  }, []);

  const speakText = (text, msgId = null) => {
    if (typeof window === 'undefined' || !window.speechSynthesis || !text) return;
    try {
      window.speechSynthesis.cancel();
      const cleanText = String(text)
        .replace(/\*\*/g, '')
        .replace(/mediquick\++/gi, 'MediQuick')
        .replace(/[•`#]/g, '')
        .replace(/\(\/[^)]+\)/g, '')
        .replace(/\bRs\./g, 'Rupees ')
        .replace(/₹/g, 'Rupees ')
        .replace(/\n+/g, '. ');

      const utterance = new SpeechSynthesisUtterance(cleanText);
      const femaleVoice = pickFemaleVoice();
      if (femaleVoice) {
        utterance.voice = femaleVoice;
        utterance.lang = femaleVoice.lang || 'en-US';
      } else {
        utterance.lang = 'en-US';
      }
      utterance.pitch = 1.08;
      utterance.rate = 1.0;

      utterance.onstart = () => setSpeakingMsgId(msgId);
      utterance.onend = () => setSpeakingMsgId(null);
      utterance.onerror = () => setSpeakingMsgId(null);

      window.speechSynthesis.speak(utterance);
    } catch {
      setSpeakingMsgId(null);
    }
  };

  useEffect(() => {
    if (!isOpen) {
      stopVoiceListening();
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    }
  }, [isOpen]);

  useEffect(() => {
    return () => {
      stopVoiceListening();
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleResetChat = () => {
    stopVoiceListening();
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        role: 'assistant',
        text: botConfig.welcomeMessage,
        references: null,
      },
    ]);
  };

  const handleSend = async (overrideText) => {
    const text = (typeof overrideText === 'string' ? overrideText : input).trim();
    if (!text || isSending) return;

    const userMsg = {
      id: `user-${Date.now()}`,
      role: 'user',
      text,
    };

    const historyForApi = messages
      .filter((m) => m.id !== 'welcome' && !m.isError)
      .slice(-8)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setVoiceError('');
    setIsSending(true);

    try {
      const data = await sendAiChatMessage({
        message: text,
        history: historyForApi,
        token,
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `bot-${Date.now()}`,
          role: 'assistant',
          text: data.reply,
          references: data.references || null,
          aiMode: data.aiMode,
        },
      ]);

      if (voiceReplyEnabled) {
        speakText(data.reply);
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: err.message || 'Sorry, I could not reach the MediQuick AI server right now. Please try again.',
          isError: true,
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  handleSendRef.current = handleSend;

  const startMediaRecorderVoice = async () => {
    if (!navigator?.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setVoiceError('Microphone recording is not supported in this browser.');
      return;
    }

    setVoiceError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;
      mediaChunksRef.current = [];

      const mimeType = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
        ? 'audio/mp4'
        : '';
      const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          mediaChunksRef.current.push(e.data);
        }
      };

      recorder.onstop = async () => {
        if (mediaStreamRef.current) {
          mediaStreamRef.current.getTracks().forEach((t) => t.stop());
          mediaStreamRef.current = null;
        }
        setIsListening(false);
        setRecordingMode('idle');

        const blob = new Blob(mediaChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });
        mediaChunksRef.current = [];
        if (blob.size < 400) {
          setVoiceError('Recording was too short. Tap the mic and speak clearly.');
          return;
        }

        const reader = new FileReader();
        reader.onloadend = async () => {
          const dataUrl = String(reader.result || '');
          const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
          if (!base64) return;

          setIsSending(true);
          try {
            const historyForApi = messages
              .filter((m) => m.id !== 'welcome' && !m.isError)
              .slice(-8)
              .map((m) => ({ role: m.role, text: m.text }));

            const res = await sendAiVoiceMessage({
              audioBase64: base64,
              mimeType: recorder.mimeType || 'audio/webm',
              history: historyForApi,
              token,
            });

            setMessages((prev) => [
              ...prev,
              { id: `user-${Date.now()}`, role: 'user', text: res.transcript || 'Voice message' },
              {
                id: `bot-${Date.now()}`,
                role: 'assistant',
                text: res.reply,
                references: res.references || null,
                aiMode: res.aiMode,
              },
            ]);

            if (voiceReplyEnabled) {
              speakText(res.reply);
            }
          } catch (err) {
            setVoiceError(err.message || 'Voice processing failed. Please type your question.');
          } finally {
            setIsSending(false);
          }
        };
        reader.readAsDataURL(blob);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsListening(true);
      setRecordingMode('recorder');
    } catch (err) {
      setIsListening(false);
      setRecordingMode('idle');
      if (err?.name === 'NotAllowedError' || err?.name === 'PermissionDeniedError') {
        setVoiceError('Microphone permission denied. Please allow mic access in your browser.');
      } else {
        setVoiceError('Could not access microphone. Please check your mic device.');
      }
    }
  };

  const handleToggleVoiceMic = () => {
    if (isSending) return;

    if (isListening) {
      if (recordingMode === 'recorder') {
        try {
          if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
            mediaRecorderRef.current.stop();
          }
        } catch {
          stopVoiceListening();
        }
      } else {
        stopVoiceListening();
      }
      return;
    }

    const SpeechRecognition =
      typeof window !== 'undefined' &&
      (window.SpeechRecognition || window.webkitSpeechRecognition);

    if (!SpeechRecognition || speechBlockedRef.current) {
      startMediaRecorderVoice();
      return;
    }

    setVoiceError('');
    try {
      if (typeof window !== 'undefined' && window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
      const recognition = new SpeechRecognition();
      recognition.lang = navigator.language || 'en-US';
      recognition.interimResults = true;
      recognition.continuous = false;
      recognition.maxAlternatives = 1;

      let finalTranscript = '';
      let switchedToRecorder = false;

      recognition.onstart = () => {
        setIsListening(true);
        setRecordingMode('speech');
      };

      recognition.onresult = (event) => {
        let interim = '';
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const transcript = event.results[i][0]?.transcript || '';
          if (event.results[i].isFinal) {
            finalTranscript += transcript;
          } else {
            interim += transcript;
          }
        }
        const combined = (finalTranscript || interim).trim();
        if (combined) {
          setInput(combined);
        }
      };

      recognition.onerror = (event) => {
        setIsListening(false);
        setRecordingMode('idle');
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setVoiceError('Microphone permission denied. Please allow mic access in your browser.');
        } else if (event.error === 'audio-capture') {
          setVoiceError('No microphone detected. Please connect or enable your microphone.');
        } else if (event.error === 'no-speech') {
          setVoiceError('No speech detected. Tap the mic and speak clearly.');
        } else if (event.error === 'network' || event.error === 'language-not-supported') {
          speechBlockedRef.current = true;
          switchedToRecorder = true;
          startMediaRecorderVoice();
        } else if (event.error !== 'aborted') {
          setVoiceError(`Voice error (${event.error}). Please try again.`);
        }
      };

      recognition.onend = () => {
        if (switchedToRecorder) return;
        setIsListening(false);
        setRecordingMode('idle');
        const spoken = finalTranscript.trim();
        if (spoken) {
          handleSendRef.current?.(spoken);
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      speechBlockedRef.current = true;
      startMediaRecorderVoice();
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const hasReferences = (refs) =>
    refs &&
    ((refs.medicines && refs.medicines.length > 0) ||
      (refs.labTests && refs.labTests.length > 0) ||
      (refs.doctors && refs.doctors.length > 0));

  if (!user || !token) return null;

  return (
    <>
      {/* Chat Board Panel */}
      {isOpen && (
        <div
          className={`fixed z-[9999] bg-white border border-slate-200 shadow-2xl flex flex-col overflow-hidden ${
            isMobile
              ? 'inset-x-3 bottom-20 top-16 rounded-2xl'
              : 'bottom-6 right-5 w-[380px] max-w-[calc(100vw-24px)] h-[540px] max-h-[calc(100vh-100px)] rounded-2xl'
          }`}
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-[#0039A6] via-[#0057FF] to-[#0EA5E9] text-white px-4 py-3 flex items-center justify-between shrink-0 border-b border-sky-300/30">
            <div className="flex items-center gap-2.5 min-w-0">
              <MediQuickAILogo size={44} isThinking={isSending} className="shrink-0" />
              <div className="min-w-0">
                <h3 className="text-sm font-bold truncate leading-tight text-white">{botConfig.botName}</h3>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="w-2 h-2 rounded-full bg-sky-300 animate-pulse" />
                  <span className="text-[10px] font-medium text-sky-100 truncate">
                    Trained on MediQuick Website Data
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => {
                  const next = !voiceReplyEnabled;
                  setVoiceReplyEnabled(next);
                  if (!next && typeof window !== 'undefined' && window.speechSynthesis) {
                    window.speechSynthesis.cancel();
                  }
                }}
                title={voiceReplyEnabled ? 'Mute voice replies' : 'Speak AI replies aloud'}
                className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                  voiceReplyEnabled
                    ? 'bg-white/25 text-white'
                    : 'text-sky-100 hover:text-white hover:bg-white/15'
                }`}
              >
                {voiceReplyEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={handleResetChat}
                title="Start new chat"
                className="p-1.5 rounded-lg text-sky-100 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Close chat"
                className="p-1.5 rounded-lg text-sky-100 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages Body */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-slate-50">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div key={msg.id} className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 shadow-xs ${
                      isUser
                        ? 'bg-[#0057FF] text-white rounded-br-sm'
                        : msg.isError
                        ? 'bg-rose-50 text-rose-800 border border-rose-200 rounded-bl-sm'
                        : 'bg-white text-slate-800 border border-slate-200/80 rounded-bl-sm'
                    }`}
                  >
                    <FormattedMessageText text={msg.text} />
                    {!isUser && !msg.isError && (
                      <div className="mt-1.5 flex justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            if (speakingMsgId === msg.id) {
                              window.speechSynthesis?.cancel();
                              setSpeakingMsgId(null);
                            } else {
                              speakText(msg.text, msg.id);
                            }
                          }}
                          title={speakingMsgId === msg.id ? 'Stop voice' : 'Listen with female AI voice'}
                          className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-400 hover:text-[#0057FF] transition-colors cursor-pointer"
                        >
                          {speakingMsgId === msg.id ? (
                            <>
                              <VolumeX className="w-3 h-3 text-red-500" />
                              <span className="text-red-500">Stop</span>
                            </>
                          ) : (
                            <>
                              <Volume2 className="w-3 h-3" />
                              <span>Listen</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Clickable Website Reference Cards */}
                  {!isUser && hasReferences(msg.references) && (
                    <div className="mt-2 w-[92%] space-y-1.5">
                      {msg.references.medicines?.map((med) => (
                        <button
                          key={med._id}
                          type="button"
                          onClick={() => {
                            navigate(med.url);
                            if (isMobile) setIsOpen(false);
                          }}
                          className="w-full flex items-center justify-between gap-2 bg-white hover:bg-blue-50/60 border border-slate-200 rounded-xl p-2 text-left transition-colors cursor-pointer group"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#0057FF] flex items-center justify-center shrink-0">
                              <Pill className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-800 truncate">{med.name}</p>
                              <p className="text-[10px] text-slate-500 truncate">
                                {med.brand} • ₹{med.price}
                                {med.needsRx ? ' • Rx' : ''}
                              </p>
                            </div>
                          </div>
                          <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#0057FF] shrink-0" />
                        </button>
                      ))}

                      {msg.references.labTests?.map((test) => (
                        <button
                          key={test._id}
                          type="button"
                          onClick={() => {
                            navigate(test.url);
                            if (isMobile) setIsOpen(false);
                          }}
                          className="w-full flex items-center justify-between gap-2 bg-white hover:bg-blue-50/60 border border-slate-200 rounded-xl p-2 text-left transition-colors cursor-pointer group"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                              <FlaskConical className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-800 truncate">{test.name}</p>
                              <p className="text-[10px] text-slate-500 truncate">
                                Lab Test • ₹{test.price} • {test.turnaroundHours}h report
                              </p>
                            </div>
                          </div>
                          <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 shrink-0" />
                        </button>
                      ))}

                      {msg.references.doctors?.map((doc) => (
                        <button
                          key={doc._id}
                          type="button"
                          onClick={() => {
                            navigate(doc.url);
                            if (isMobile) setIsOpen(false);
                          }}
                          className="w-full flex items-center justify-between gap-2 bg-white hover:bg-emerald-50/60 border border-slate-200 rounded-xl p-2 text-left transition-colors cursor-pointer group"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                              <Stethoscope className="w-4 h-4" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-800 truncate">Dr. {doc.name}</p>
                              <p className="text-[10px] text-slate-500 truncate">
                                {doc.specialization} • ₹{doc.fee}
                              </p>
                            </div>
                          </div>
                          <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-700 shrink-0" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Starter Quick Prompts */}
            {messages.length <= 1 && !isSending && (
              <div className="pt-1 flex flex-wrap gap-1.5">
                {botConfig.starterPrompts.map((prompt, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleSend(prompt)}
                    className="text-[11px] font-semibold bg-white hover:bg-sky-50 text-[#0057FF] border border-sky-200 rounded-full px-3 py-1.5 transition-colors cursor-pointer text-left"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}

            {/* Typing indicator */}
            {isSending && (
              <div className="flex items-center gap-2 text-slate-500 text-xs bg-white border border-slate-200/80 rounded-2xl rounded-bl-sm px-3.5 py-2.5 w-fit shadow-xs">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-[#0057FF]" />
                <span>Searching MediQuick data...</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input Footer */}
          <div className="p-3 bg-white border-t border-slate-200 shrink-0">
            {isListening && (
              <div className="mb-2 flex items-center justify-between px-3 py-1.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-[11px] font-bold">
                <span className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-red-600 animate-ping" />
                  {recordingMode === 'recorder'
                    ? 'Recording voice... Tap Stop & Send when done'
                    : 'Listening... Speak your question'}
                </span>
                <button
                  type="button"
                  onClick={handleToggleVoiceMic}
                  className="text-[10px] underline font-extrabold cursor-pointer"
                >
                  {recordingMode === 'recorder' ? 'Stop & Send' : 'Stop'}
                </button>
              </div>
            )}

            {voiceError && !isListening && (
              <p className="mb-2 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-semibold">
                {voiceError}
              </p>
            )}

            <div className="flex items-end gap-1.5">
              <textarea
                ref={inputRef}
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={isListening ? 'Listening to your voice...' : 'Ask or tap mic to speak...'}
                className="flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-[#0057FF] focus:bg-white max-h-24"
              />
              <button
                type="button"
                disabled={isSending}
                onClick={handleToggleVoiceMic}
                title={isListening ? 'Stop listening' : 'Speak with voice mic'}
                aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
                className={`h-9 w-9 rounded-xl flex items-center justify-center transition-all shrink-0 cursor-pointer ${
                  isListening
                    ? 'bg-red-600 hover:bg-red-700 text-white ring-4 ring-red-200 animate-pulse'
                    : 'bg-slate-100 hover:bg-blue-50 text-slate-700 hover:text-[#0057FF] border border-slate-200'
                } disabled:opacity-50`}
              >
                {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>
              <button
                type="button"
                disabled={!input.trim() || isSending}
                onClick={() => handleSend()}
                className="h-9 w-9 rounded-xl bg-[#0057FF] hover:bg-[#0046CC] disabled:bg-slate-200 disabled:text-slate-400 text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                aria-label="Send message"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
            <p className="mt-1.5 text-[10px] text-slate-400 text-center">
              AI answers use live MediQuick catalog & policies. Consult a doctor for medical advice.
            </p>
          </div>
        </div>
      )}

      {/* Draggable Floating AI Launcher Button (hidden while chat panel is open) */}
      {!isOpen && (
        <div
          className="fixed z-[9999]"
          style={{
            left: position.left,
            top: position.top,
            right: position.right,
            bottom: position.bottom,
          }}
        >
          <button
            ref={btnRef}
            type="button"
            onMouseDown={startDragMouse}
            onTouchStart={startDragTouch}
            onClick={handleToggleOpen}
            aria-label="Open MediQuick AI Chat"
            className="rounded-full hover:scale-105 transition-transform flex items-center justify-center group relative touch-none select-none cursor-grab active:cursor-grabbing p-0 bg-transparent"
          >
            <MediQuickAILogo size={isMobile ? 68 : 80} isThinking={isSending} />

            <span className="absolute right-20 sm:right-24 bg-[#0057FF] text-white px-3 py-2 rounded-lg text-xs sm:text-sm font-bold shadow-xl border border-sky-300/40 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none hidden sm:flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-sky-200" />
              Ask MediQuick AI
            </span>
          </button>
        </div>
      )}
    </>
  );
};

export default AIChatbot;
