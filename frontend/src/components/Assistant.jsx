import { useState, useRef, useEffect } from 'react';
import { X, Send, Bot } from 'lucide-react';
import { analyticsAPI } from '../api/client';

export default function Assistant({ onClose }) {
  const [messages, setMessages] = useState([
    { role: 'bot', text: "Hi! I'm your StockWise AI assistant. Ask me about low stock, reorder recommendations, stockouts, health scores, anomalies, or inventory value." }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const send = async () => {
    if (!input.trim() || loading) return;
    const userMsg = input.trim();
    setInput('');
    setMessages((m) => [...m, { role: 'user', text: userMsg }]);
    setLoading(true);
    try {
      const res = await analyticsAPI.assistant(userMsg);
      setMessages((m) => [...m, { role: 'bot', text: res.data.reply }]);
    } catch {
      setMessages((m) => [...m, { role: 'bot', text: 'Sorry, something went wrong. Please try again.' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="assistant-panel">
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '0.85rem 1rem', borderBottom: '1px solid var(--border)',
        background: 'var(--bg-tertiary)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600 }}>
          <Bot size={18} color="var(--accent)" /> AI Inventory Assistant
        </div>
        <button className="btn btn-ghost btn-sm" onClick={onClose}><X size={18} /></button>
      </div>
      <div className="assistant-messages">
        {messages.map((m, i) => (
          <div key={i} className={`msg ${m.role === 'user' ? 'msg-user' : 'msg-bot'}`}>
            {m.text}
          </div>
        ))}
        {loading && <div className="msg msg-bot"><div className="spinner" /></div>}
        <div ref={endRef} />
      </div>
      <div style={{ display: 'flex', gap: '0.5rem', padding: '0.75rem', borderTop: '1px solid var(--border)' }}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && send()}
          placeholder="Ask about inventory..."
          style={{ flex: 1 }}
        />
        <button className="btn btn-primary btn-sm" onClick={send} disabled={loading}>
          <Send size={16} />
        </button>
      </div>
    </div>
  );
}
