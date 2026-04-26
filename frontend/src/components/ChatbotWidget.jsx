import React, { useEffect, useMemo, useRef, useState } from 'react';
import { MessageCircle, Send, X, Trash2 } from 'lucide-react';
import Button from './ui/Button.jsx';
import { Card, CardBody, CardHeader, CardTitle } from './ui/Card.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { createApiClient } from '../lib/api.js';

const CHAT_HISTORY_KEY = 'vs_chat_history';

function loadHistory() {
  try {
    const raw = localStorage.getItem(CHAT_HISTORY_KEY);
    const parsed = raw ? JSON.parse(raw) : [];

    if (!Array.isArray(parsed)) return [];

    return parsed.filter(
      (item) =>
        item &&
        typeof item.text === 'string' &&
        ['user', 'assistant'].includes(item.role)
    );
  } catch {
    return [];
  }
}

function saveHistory(items) {
  localStorage.setItem(CHAT_HISTORY_KEY, JSON.stringify(items.slice(-50)));
}

export default function ChatbotWidget() {
  const { token } = useAuth();
  const api = useMemo(() => createApiClient({ token }), [token]);

  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState(() => loadHistory());
  const [loading, setLoading] = useState(false);

  const endRef = useRef(null);

  useEffect(() => {
    saveHistory(messages);
  }, [messages]);

  useEffect(() => {
    if (!open) return;
    setTimeout(() => {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 50);
  }, [open, messages.length, loading]);

  function clearChat() {
    localStorage.removeItem(CHAT_HISTORY_KEY);
    setMessages([]);
  }

  async function send() {
    const text = input.trim();
    if (!text || loading) return;

    if (!token) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: 'Please login as NGO to use the assistant.' },
      ]);
      setInput('');
      return;
    }

    setMessages((prev) => [...prev, { role: 'user', text }]);
    setInput('');
    setLoading(true);

    try {
      const res = await api.post('/api/chat', { message: text });

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: res?.data?.answer || 'I could not generate a response.',
          meta: res?.data?.meta,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: err?.response?.data?.message || 'Chat failed. Try again.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed bottom-5 right-5 z-50">
      {open ? (
        <div className="w-[360px] max-w-[90vw]">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle>NGO Assistant</CardTitle>

                <div className="flex items-center gap-1">
                  {messages.length > 0 && (
                    <button
                      className="p-2 rounded-lg hover:bg-slate-100"
                      onClick={clearChat}
                      title="Clear chat"
                      aria-label="Clear chat"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}

                  <button
                    className="p-2 rounded-lg hover:bg-slate-100"
                    onClick={() => setOpen(false)}
                    aria-label="Close chatbot"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </CardHeader>

            <CardBody>
              <div className="h-80 overflow-auto border rounded-xl p-3 bg-slate-50">
                <div className="grid gap-2">
                  {messages.length === 0 && (
                    <div className="text-sm text-slate-600">
                      <p className="font-medium text-slate-800">Ask me about NGO operations.</p>
                      <div className="mt-2 grid gap-1">
                        <button
                          className="text-left text-xs rounded-lg bg-white border px-3 py-2 hover:bg-slate-100"
                          onClick={() => setInput('Show high urgency tasks')}
                        >
                          Show high urgency tasks
                        </button>

                        <button
                          className="text-left text-xs rounded-lg bg-white border px-3 py-2 hover:bg-slate-100"
                          onClick={() => setInput('Which city has shortage?')}
                        >
                          Which city has shortage?
                        </button>

                        <button
                          className="text-left text-xs rounded-lg bg-white border px-3 py-2 hover:bg-slate-100"
                          onClick={() =>
                            setInput('Which volunteers are best for the task titled "Lake Cleanup Drive"?')
                          }
                        >
                          Best volunteers for “Lake Cleanup Drive”
                        </button>
                      </div>
                    </div>
                  )}

                  {messages.map((m, idx) => (
                    <Bubble key={`${m.role}-${idx}`} role={m.role} text={m.text} />
                  ))}

                  {loading && <Bubble role="assistant" text="AI is typing..." />}

                  <div ref={endRef} />
                </div>
              </div>

              <div className="mt-3 flex items-center gap-2">
                <input
                  className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-300"
                  value={input}
                  placeholder={token ? 'Ask NGO insights…' : 'Login as NGO to use AI…'}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') send();
                  }}
                  disabled={loading}
                />

                <Button className="gap-2" onClick={send} disabled={loading || !input.trim()}>
                  <Send className="w-4 h-4" />
                  Send
                </Button>
              </div>
            </CardBody>
          </Card>
        </div>
      ) : (
        <button
          className="w-12 h-12 rounded-2xl bg-slate-900 text-white shadow-soft flex items-center justify-center hover:bg-slate-800"
          onClick={() => setOpen(true)}
          aria-label="Open chatbot"
        >
          <MessageCircle className="w-5 h-5" />
        </button>
      )}
    </div>
  );
}

function Bubble({ role, text }) {
  const isUser = role === 'user';

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`${
          isUser ? 'bg-slate-900 text-white' : 'bg-white text-slate-900'
        } max-w-[85%] rounded-2xl px-3 py-2 text-sm border`}
      >
        <pre className="whitespace-pre-wrap font-sans">{text}</pre>
      </div>
    </div>
  );
}