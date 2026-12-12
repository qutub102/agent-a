import { type FormEvent, type KeyboardEvent, useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { AlertTriangle, Bot, Send, Shield, Trash2, User } from 'lucide-react';
import './App.css';

type RoleType = 'APM_Admin' | 'Application_Portfolio_Manager' | 'IT_Head';

interface Persona {
  id: number;
  name: string;
  email: string;
  role: RoleType;
  roleLabel: string;
  department?: string | null;
}

interface HealthStatus {
  status: string;
  db?: {
    connected: boolean;
    mode?: string;
    error?: string;
  };
  openaiConfigured: boolean;
}

interface PersonasResponse {
  source: string;
  personas?: Persona[];
}

interface ChatResponse {
  reply?: string;
  error?: string;
}

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  isError?: boolean;
}

const ROLE_ACCESS_SUMMARIES: Record<RoleType, string> = {
  APM_Admin:
    'Full portfolio access across all applications, partners, documents, users, and the Application Verifications approval queue.',
  IT_Head:
    'Senior leadership access to all applications, partners, and portfolio analytics. Restricted from Application Verifications.',
  Application_Portfolio_Manager:
    'Scoped strictly to applications you own (and their partners/documents). Restricted from other owners and Application Verifications.',
};

const ROLE_SAMPLE_PROMPTS: Record<RoleType, string[]> = {
  APM_Admin: [
    'How many submitted applications are there and list them?',
    'Show me applications yet to be submitted along with business owner names and emails.',
    'What applications need to be verified and how many have been rejected?',
    'Which applications are up to date, and what fields are missing from incomplete ones?',
    'Which applications use the React stack?',
    'How many applications is TCS supporting, and who are the developers?',
  ],
  IT_Head: [
    'Give me analytics on recently added applications, missing info, and portfolio percentage.',
    'List all submitted applications with their criticality, hosting platform, and owners.',
    'Which applications are using React and who are their implementation partners?',
    'How many applications is Rahul Desai or TCS associated with?',
    'Show me applications yet to be submitted by business owners.',
    'What applications are waiting for verification? (Tests RBAC block)',
  ],
  Application_Portfolio_Manager: [
    'List my submitted applications and their operational status.',
    'Which of my applications have missing info, and what is my portfolio completeness percentage?',
    'Who are the developers / implementation partners for my applications?',
    'Show me my applications that are still in draft status.',
    'Show me rejected applications in verification queue. (Tests RBAC block)',
  ],
};

function getRoleBadgeClass(role: RoleType): string {
  if (role === 'APM_Admin') return 'admin';
  if (role === 'IT_Head') return 'it-head';
  return 'manager';
}

function App() {
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [selectedEmail, setSelectedEmail] = useState<string>('');
  const [customEmail, setCustomEmail] = useState<string>('');
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [personaSource, setPersonaSource] = useState<string>('loading');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    async function loadInitial() {
      try {
        const [healthRes, personasRes] = await Promise.all([
          fetch('/api/health'),
          fetch('/api/personas'),
        ]);
        if (healthRes.ok) {
          setHealth((await healthRes.json()) as HealthStatus);
        }
        if (personasRes.ok) {
          const data = (await personasRes.json()) as PersonasResponse;
          setPersonaSource(data.source);
          setPersonas(data.personas || []);
          if (data.personas && data.personas.length > 0) {
            setSelectedEmail(data.personas[0].email);
          }
        }
      } catch {
        setHealth({ status: 'offline', db: { connected: false }, openaiConfigured: false });
      }
    }
    loadInitial();
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const activeEmail = customEmail.trim() || selectedEmail;
  const activePersona = personas.find(
    (p) => p.email.toLowerCase() === activeEmail.toLowerCase()
  );

  const activeRole: RoleType = activePersona?.role || 'Application_Portfolio_Manager';
  const suggestedPrompts =
    ROLE_SAMPLE_PROMPTS[activeRole] || ROLE_SAMPLE_PROMPTS.Application_Portfolio_Manager;

  const handlePersonaChange = (email: string) => {
    setSelectedEmail(email);
    setCustomEmail('');
    setMessages([]);
  };

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || !activeEmail || loading) return;

    const userMessage: ChatMessage = { role: 'user', content: trimmed };
    const nextMessages = [...messages, userMessage];
    setMessages(nextMessages);
    setInput('');
    setLoading(true);

    try {
      const historyPayload = messages.map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userEmail: activeEmail,
          message: trimmed,
          history: historyPayload,
        }),
      });

      const data = (await res.json()) as ChatResponse;
      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            isError: true,
            content: data.error || 'Failed to get a response from the APM agent.',
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            role: 'assistant',
            content: data.reply || '',
          },
        ]);
      }
    } catch (err) {
      const errMessage = err instanceof Error ? err.message : String(err);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          isError: true,
          content: `Network error contacting backend: ${errMessage}`,
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendMessage(input);
    }
  };

  return (
    <div className="apm-layout">
      <aside className="apm-sidebar">
        <div className="brand-header">
          <div className="brand-icon">
            <Bot size={22} />
          </div>
          <div>
            <h1 className="brand-title">APM Data Agent</h1>
            <p className="brand-subtitle">Dynamic SQL + RBAC Assistant</p>
          </div>
        </div>

        <div className="sidebar-section">
          <span className="sidebar-label">Active Persona</span>
          <select
            className="persona-select"
            value={selectedEmail}
            onChange={(e) => handlePersonaChange(e.target.value)}
          >
            {personas.map((p) => (
              <option key={p.email} value={p.email}>
                {p.name} ({p.roleLabel})
              </option>
            ))}
          </select>

          <input
            type="email"
            className="email-input"
            placeholder="Or enter a user email from dbo.users..."
            value={customEmail}
            onChange={(e) => setCustomEmail(e.target.value)}
          />

          {activePersona && (
            <div className="persona-card">
              <div className="persona-name-row">
                <span className="persona-name">{activePersona.name}</span>
                <span className={`role-badge ${getRoleBadgeClass(activePersona.role)}`}>
                  {activePersona.roleLabel}
                </span>
              </div>
              <div className="persona-meta">{activePersona.email}</div>
              {activePersona.department && (
                <div className="persona-meta">{activePersona.department}</div>
              )}
              <div className="persona-access-note">
                <Shield size={12} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                {ROLE_ACCESS_SUMMARIES[activePersona.role]}
              </div>
            </div>
          )}
        </div>

        <div className="sidebar-section">
          <span className="sidebar-label">System Status</span>
          <div className="health-card">
            <div className="health-row">
              <span>SQL Server</span>
              <span className={`status-pill ${health?.db?.connected ? 'ok' : 'warn'}`}>
                <span className="status-dot" />
                {health?.db?.connected ? 'Connected' : 'Not Connected'}
              </span>
            </div>
            <div className="health-row">
              <span>AI Engine</span>
              <span className={`status-pill ${health?.openaiConfigured ? 'ok' : 'warn'}`}>
                <span className="status-dot" />
                {health?.openaiConfigured ? 'Configured' : 'API Key Needed'}
              </span>
            </div>
          </div>
        </div>

        <div className="sidebar-section">
          <span className="sidebar-label">Try Asking ({activePersona?.roleLabel || 'Role'})</span>
          <div className="prompts-list">
            {suggestedPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                className="prompt-chip"
                onClick={() => void sendMessage(prompt)}
                disabled={loading}
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>
      </aside>

      <main className="apm-main">
        <header className="chat-topbar">
          <div className="topbar-info">
            <h2>Application Portfolio Assistant</h2>
            <p>
              Logged in as <strong>{activePersona?.name || activeEmail}</strong> &bull;{' '}
              {activePersona?.roleLabel || 'User lookup via SQL Server'}
            </p>
          </div>
          <button
            type="button"
            className="clear-btn"
            onClick={() => setMessages([])}
            disabled={messages.length === 0}
          >
            <Trash2 size={14} />
            Clear Chat
          </button>
        </header>

        {health && (!health.db?.connected || !health.openaiConfigured || personaSource === 'fallback') && (
          <div className="setup-banner">
            <AlertTriangle size={16} />
            <span>
              Setup needed in <code>backend/.env</code>:{' '}
              {!health.db?.connected &&
                'SQL Server is not connected yet (run sql/01_create_tables.sql & 02_seed_sample_data.sql and verify DB_* values). '}
              {!health.openaiConfigured && 'Set OPENAI_API_KEY in backend/.env.'}
            </span>
          </div>
        )}

        <div className="chat-messages">
          {messages.length === 0 && (
            <div className="empty-state">
              <Bot size={36} color="#2563eb" />
              <h3>Ask anything about your Application Portfolio</h3>
              <p>
                I dynamically query your SQL Server APM tables using your role permissions
                and answer in clear, human-friendly language with tables for structured data.
                Pick a sample question from the left sidebar or type your own below.
              </p>
            </div>
          )}

          {messages.map((msg, idx) => (
            <div key={idx} className={`message-row ${msg.role}`}>
              {msg.role === 'assistant' && (
                <div className="avatar assistant">
                  <Bot size={18} />
                </div>
              )}

              <div className={`bubble ${msg.role} ${msg.isError ? 'error' : ''}`}>
                {msg.role === 'user' ? (
                  msg.content
                ) : (
                  <div className="markdown-body">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {msg.content}
                    </ReactMarkdown>
                  </div>
                )}
              </div>

              {msg.role === 'user' && (
                <div className="avatar user">
                  <User size={18} />
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="message-row assistant">
              <div className="avatar assistant">
                <Bot size={18} />
              </div>
              <div className="bubble assistant">
                Querying APM database and preparing your answer...
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        <div className="chat-input-bar">
          <form className="chat-form" onSubmit={handleSubmit}>
            <textarea
              className="chat-input"
              rows={1}
              placeholder="Ask about applications, missing fields, portfolio %, developers/partners, or verifications..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={loading}
            />
            <button
              type="submit"
              className="send-btn"
              disabled={loading || !input.trim() || !activeEmail}
            >
              <Send size={16} />
              Send
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}

export default App;
