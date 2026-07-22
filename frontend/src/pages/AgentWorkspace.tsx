import { useCallback, useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { api } from '../lib/api'
import { useTranslation } from 'react-i18next'
import i18n from '../i18n'

// ── Types ──────────────────────────────────────────────────────────────────

interface AgentInfo {
  id: string
  name: string
  description: string
}

interface Message {
  id: number
  role: 'user' | 'assistant'
  content: string
  structured_output: Record<string, unknown> | null
  created_at: string
}

// ── Shared sub-components ─────────────────────────────────────────────────

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }
  return (
    <button
      onClick={copy}
      className="text-[11px] px-2.5 py-1 rounded-md border border-[#E5E7EB] text-[#6B7280] hover:text-[#1C2333] hover:border-[#C9A227]/40 transition-colors font-medium"
    >
      {copied ? '✓ Copied' : 'Copy'}
    </button>
  )
}

// ── Email card ─────────────────────────────────────────────────────────────

function EmailCard({ data }: { data: Record<string, unknown> }) {
  const subject = String(data.subject ?? '')
  const body = String(data.body ?? '')
  const copyText = `Subject: ${subject}\n\n${body}`
  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-white overflow-hidden text-sm" style={{ boxShadow: '0 1px 3px rgba(0,0,0,0.05), 0 1px 2px rgba(0,0,0,0.04)' }}>
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#E5E7EB] bg-[#F7F8FA]">
        <div className="flex items-center gap-2 text-[#1C2333] font-semibold text-xs">
          <svg className="h-3.5 w-3.5 text-[#C9A227]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
          </svg>
          New Message
        </div>
        <CopyButton text={copyText} />
      </div>
      <div className="flex items-center gap-3 px-4 py-2.5 border-b border-[#E5E7EB]">
        <span className="text-xs font-medium text-[#6B7280] w-14 shrink-0">Subject</span>
        <span className="font-medium text-[#1C2333] text-sm">{subject}</span>
      </div>
      <div className="px-4 py-4 text-[13px] leading-relaxed text-[#1C2333] markdown-body">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{body}</ReactMarkdown>
      </div>
    </div>
  )
}

// ── Ticket card ────────────────────────────────────────────────────────────

const PRIORITY_BADGE: Record<string, { cls: string; dot: string }> = {
  low:      { cls: 'bg-gray-100 text-[#6B7280]',    dot: 'bg-gray-400' },
  medium:   { cls: 'bg-amber-50 text-amber-700',    dot: 'bg-amber-400' },
  high:     { cls: 'bg-orange-50 text-orange-700',  dot: 'bg-orange-500' },
  critical: { cls: 'bg-red-50 text-red-700',        dot: 'bg-red-500' },
}

function TicketCard({ data }: { data: Record<string, unknown> }) {
  const title    = String(data.title ?? '')
  const desc     = String(data.description ?? '')
  const priority = String(data.priority ?? 'medium')
  const assignee = String(data.assignee_suggestion ?? '')
  const labels   = (data.labels as string[]) ?? []
  const jiraKey  = data.jira_key ? String(data.jira_key) : null
  const jiraUrl  = data.jira_url ? String(data.jira_url) : null
  const jiraErr  = data.jira_error ? String(data.jira_error) : null

  const copyText = `[${priority.toUpperCase()}] ${title}\n\n${desc}${assignee ? `\n\nSuggested assignee: ${assignee}` : ''}${jiraKey ? `\n\nJira: ${jiraUrl}` : ''}`
  const badge    = PRIORITY_BADGE[priority] ?? PRIORITY_BADGE.medium

  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-white overflow-hidden text-sm" style={{ boxShadow: '0 1px 3px rgba(0,0,0,0.05), 0 1px 2px rgba(0,0,0,0.04)' }}>
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#E5E7EB] bg-[#F7F8FA]">
        <div className="flex items-center gap-2 text-[#1C2333] font-semibold text-xs">
          <svg className="h-3.5 w-3.5 text-[#C9A227]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25zM6.75 12h.008v.008H6.75V12zm0 3h.008v.008H6.75V15zm0 3h.008v.008H6.75V18z" />
          </svg>
          Jira Ticket
        </div>
        <CopyButton text={copyText} />
      </div>

      {/* Jira success banner */}
      {jiraKey && jiraUrl && (
        <div className="flex items-center gap-2.5 px-4 py-2.5 border-b border-emerald-100 bg-emerald-50 text-emerald-800 text-xs font-medium">
          <svg className="h-4 w-4 text-emerald-500 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>
            Jira ticket created successfully:{' '}
            <a
              href={jiraUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold underline underline-offset-2 hover:text-emerald-900 transition-colors"
            >
              {jiraKey}
            </a>
          </span>
        </div>
      )}

      {/* Jira error banner (non-fatal — ticket still renders) */}
      {jiraErr && !jiraKey && (
        <div className="flex items-start gap-2.5 px-4 py-2.5 border-b border-amber-100 bg-amber-50 text-amber-800 text-xs">
          <svg className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
          </svg>
          <span>
            <span className="font-semibold">Jira sync failed</span> — ticket drafted but not created in Jira.{' '}
            <span className="opacity-75">{jiraErr}</span>
          </span>
        </div>
      )}

      {/* Ticket body */}
      <div className="px-4 py-3.5 space-y-2.5">
        <div className="flex items-start justify-between gap-3">
          <span className="font-semibold text-[#1C2333] leading-snug">{title}</span>
          <span className={`flex items-center gap-1.5 shrink-0 text-[11px] font-semibold px-2 py-0.5 rounded-full ${badge.cls}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
            {priority.charAt(0).toUpperCase() + priority.slice(1)}
          </span>
        </div>
        <div className="text-[13px] text-[#6B7280] leading-relaxed markdown-body">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{desc}</ReactMarkdown>
        </div>

        {/* Labels */}
        {labels.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {labels.map((lbl, i) => (
              <span key={i} className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-[#F7F8FA] text-[#6B7280] border border-[#E5E7EB]">
                {lbl}
              </span>
            ))}
          </div>
        )}

        {/* Assignee suggestion */}
        {assignee && (
          <div className="flex items-center gap-1.5 text-xs text-[#6B7280] pt-1 border-t border-[#E5E7EB]">
            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
            </svg>
            Suggested: {assignee}
          </div>
        )}
      </div>
    </div>
  )
}

// ── Task list card ─────────────────────────────────────────────────────────

function TaskListCard({ data }: { data: Record<string, unknown> }) {
  const title = String(data.title ?? '')
  const tasks = (data.tasks as string[]) ?? []
  const copyText = `${title}\n\n${tasks.map((t, i) => `${i + 1}. ${t}`).join('\n')}`
  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-white overflow-hidden text-sm" style={{ boxShadow: '0 1px 3px rgba(0,0,0,0.05), 0 1px 2px rgba(0,0,0,0.04)' }}>
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#E5E7EB] bg-[#F7F8FA]">
        <div className="flex items-center gap-2 text-[#1C2333] font-semibold text-xs">
          <svg className="h-3.5 w-3.5 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          Task List
        </div>
        <CopyButton text={copyText} />
      </div>
      <div className="px-4 py-3.5">
        <p className="font-semibold text-[#1C2333] mb-3">{title}</p>
        <ol className="space-y-2">
          {tasks.map((task, i) => (
            <li key={i} className="flex items-start gap-2.5 text-[13px] text-[#1C2333]">
              <span className="shrink-0 w-5 h-5 rounded-full bg-emerald-50 text-emerald-600 text-[11px] font-bold flex items-center justify-center mt-0.5 border border-emerald-100">
                {i + 1}
              </span>
              {task}
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}

// ── Summary card ───────────────────────────────────────────────────────────

function SummaryCard({ data }: { data: Record<string, unknown> }) {
  const title   = String(data.title ?? '')
  const content = String(data.content ?? '')
  return (
    <div className="rounded-xl border border-[#E5E7EB] bg-white overflow-hidden text-sm" style={{ boxShadow: '0 1px 3px rgba(0,0,0,0.05), 0 1px 2px rgba(0,0,0,0.04)' }}>
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#E5E7EB] bg-[#F7F8FA]">
        <span className="text-[#1C2333] font-semibold text-xs">Summary</span>
        <CopyButton text={`${title}\n\n${content}`} />
      </div>
      <div className="px-4 py-3.5 space-y-1.5">
        <p className="font-semibold text-[#1C2333]">{title}</p>
        <pre className="whitespace-pre-wrap font-sans text-[13px] text-[#6B7280] leading-relaxed">{content}</pre>
      </div>
    </div>
  )
}

// ── Executive briefing card ────────────────────────────────────────────────

function ExecBriefingCard({ data }: { data: Record<string, unknown> }) {
  const headline  = String(data.headline ?? '')
  const keyPoints = (data.key_points as string[]) ?? []
  const risks     = (data.risks as string[]) ?? []
  const actions   = (data.recommended_actions as string[]) ?? []
  const copyText  = [
    'EXECUTIVE BRIEFING\n',
    `Headline: ${headline}\n`,
    keyPoints.length ? `Key Points:\n${keyPoints.map(p => `• ${p}`).join('\n')}\n` : '',
    risks.length     ? `Risks:\n${risks.map(r => `• ${r}`).join('\n')}\n` : '',
    actions.length   ? `Recommended Actions:\n${actions.map(a => `• ${a}`).join('\n')}` : '',
  ].filter(Boolean).join('\n')

  return (
    <div className="rounded-xl border border-[#C9A227]/30 bg-white overflow-hidden text-sm" style={{ boxShadow: '0 1px 3px rgba(0,0,0,0.05), 0 1px 2px rgba(0,0,0,0.04)' }}>
      <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#C9A227]/20" style={{ backgroundColor: 'rgba(201,162,39,0.06)' }}>
        <div className="flex items-center gap-2 text-[#1C2333] font-semibold text-xs">
          <svg className="h-3.5 w-3.5 text-[#C9A227]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3v11.25A2.25 2.25 0 006 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0118 16.5h-2.25m-7.5 0h7.5m-7.5 0l-1 3m8.5-3l1 3m0 0l.5 1.5m-.5-1.5h-9.5m0 0l-.5 1.5" />
          </svg>
          Executive Briefing
        </div>
        <CopyButton text={copyText} />
      </div>
      <div className="px-4 py-4 space-y-4">
        <p className="font-semibold text-[#1C2333] leading-snug text-[15px]">{headline}</p>

        {keyPoints.length > 0 && (
          <div>
            <p className="text-[11px] font-bold text-[#C9A227] uppercase tracking-wider mb-2">Key Points</p>
            <ul className="space-y-1.5">
              {keyPoints.map((p, i) => (
                <li key={i} className="flex items-start gap-2 text-[13px] text-[#1C2333]">
                  <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#C9A227] shrink-0" />
                  <span className="markdown-body"><ReactMarkdown remarkPlugins={[remarkGfm]}>{p}</ReactMarkdown></span>
                </li>
              ))}
            </ul>
          </div>
        )}
        {risks.length > 0 && (
          <div className="border-t border-[#E5E7EB] pt-3">
            <p className="text-[11px] font-bold text-red-600 uppercase tracking-wider mb-2">Risks</p>
            <ul className="space-y-1.5">
              {risks.map((r, i) => (
                <li key={i} className="flex items-start gap-2 text-[13px] text-[#1C2333]">
                  <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-red-400 shrink-0" />
                  <span className="markdown-body"><ReactMarkdown remarkPlugins={[remarkGfm]}>{r}</ReactMarkdown></span>
                </li>
              ))}
            </ul>
          </div>
        )}
        {actions.length > 0 && (
          <div className="border-t border-[#E5E7EB] pt-3">
            <p className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider mb-2">Recommended Actions</p>
            <ul className="space-y-1.5">
              {actions.map((a, i) => (
                <li key={i} className="flex items-start gap-2 text-[13px] text-[#1C2333]">
                  <span className="shrink-0 w-4 h-4 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-bold flex items-center justify-center mt-0.5 border border-emerald-100">
                    {i + 1}
                  </span>
                  <span className="markdown-body"><ReactMarkdown remarkPlugins={[remarkGfm]}>{a}</ReactMarkdown></span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}

// ── Output card router ─────────────────────────────────────────────────────

function OutputCard({ data }: { data: Record<string, unknown> }) {
  if ('headline' in data)         return <ExecBriefingCard data={data} />
  const type = data.type as string
  if (type === 'email')           return <EmailCard data={data} />
  if (type === 'ticket')          return <TicketCard data={data} />
  if (type === 'task_list')       return <TaskListCard data={data} />
  if (type === 'summary')         return <SummaryCard data={data} />
  return (
    <pre className="text-xs bg-[#F7F8FA] border border-[#E5E7EB] rounded-lg p-3 overflow-auto text-[#1C2333]">
      {JSON.stringify(data, null, 2)}
    </pre>
  )
}

// ── Chat bubble ────────────────────────────────────────────────────────────

function ChatBubble({ msg }: { msg: Message }) {
  const isUser = msg.role === 'user'
  if (isUser) {
    return (
      <div className="flex justify-end">
        <div className="max-w-[75%] text-[#F5F6FA] rounded-2xl rounded-tr-sm px-4 py-2.5 text-sm leading-relaxed" style={{ backgroundColor: '#121A2E' }}>
          {msg.content}
        </div>
      </div>
    )
  }
  return (
    <div className="flex justify-start">
      <div className="max-w-[85%] space-y-2">
        {msg.structured_output ? (
          <OutputCard data={msg.structured_output} />
        ) : (
          <div className="bg-white border border-[#E5E7EB] rounded-2xl rounded-tl-sm px-4 py-2.5 text-sm leading-relaxed text-[#1C2333] markdown-body" style={{ boxShadow: '0 1px 3px rgba(0,0,0,0.05), 0 1px 2px rgba(0,0,0,0.04)' }}>
            <ReactMarkdown>{msg.content}</ReactMarkdown>
          </div>
        )}
      </div>
    </div>
  )
}

// ── Spinner ────────────────────────────────────────────────────────────────

function Spinner({ className = 'h-5 w-5 text-[#6B7280]' }: { className?: string }) {
  return (
    <svg className={`animate-spin ${className}`} viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
    </svg>
  )
}

// ── Main page ──────────────────────────────────────────────────────────────

export default function AgentWorkspace() {
  const { t } = useTranslation()

  const [agents, setAgents]               = useState<AgentInfo[]>([])
  const [selectedId, setSelectedId]       = useState<string | null>(null)
  const [messages, setMessages]           = useState<Message[]>([])
  const [input, setInput]                 = useState('')
  const [loading, setLoading]             = useState(false)
  const [historyLoading, setHistoryLoading] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  const selectedAgent = agents.find(a => a.id === selectedId) ?? null

  useEffect(() => {
    api.get<AgentInfo[]>('/api/agents').then(list => {
      setAgents(list ?? [])
      if (list?.length) setSelectedId(list[0].id)
    })
  }, [])

  useEffect(() => {
    if (!selectedId) return
    setMessages([])
    setHistoryLoading(true)
    api.get<Message[]>(`/api/agents/${selectedId}/history`)
      .then(hist => setMessages(hist ?? []))
      .finally(() => setHistoryLoading(false))
  }, [selectedId])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const send = useCallback(async () => {
    if (!input.trim() || !selectedId || loading) return
    const text = input.trim()
    setInput('')

    const optimistic: Message = {
      id: Date.now(),
      role: 'user',
      content: text,
      structured_output: null,
      created_at: new Date().toISOString(),
    }
    setMessages(prev => [...prev, optimistic])
    setLoading(true)

    try {
      const reply = await api.post<Message>(`/api/agents/${selectedId}/invoke`, {
        message: text,
        language: i18n.language,
      })
      setMessages(prev => [...prev, reply])
    } catch (err) {
      setMessages(prev => [
        ...prev,
        {
          id: Date.now(),
          role: 'assistant',
          content: err instanceof Error ? err.message : 'Something went wrong.',
          structured_output: null,
          created_at: new Date().toISOString(),
        },
      ])
    } finally {
      setLoading(false)
    }
  }, [input, selectedId, loading])

  function handleKey(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      send()
    }
  }

  return (
    <div className="flex-1 flex overflow-hidden rtl:flex-row-reverse">
      {/* Agent list sidebar */}
      <aside className="w-64 shrink-0 bg-white flex flex-col" style={{ borderInlineEnd: '1px solid #E5E7EB', boxShadow: '2px 0 8px rgba(0,0,0,0.04)' }}>
        <div className="px-4 pt-5 pb-3 border-b border-[#E5E7EB]">
          <p className="text-[11px] font-bold text-[#6B7280] uppercase tracking-widest">
            {t('agents.sectionLabel')}
          </p>
        </div>
        <nav className="flex-1 overflow-y-auto p-2 space-y-0.5">
          {agents.map(agent => (
            <button
              key={agent.id}
              onClick={() => setSelectedId(agent.id)}
              className={`w-full text-start rounded-lg px-3 py-2.5 transition-colors ${
                selectedId === agent.id
                  ? 'border border-[#C9A227]/30'
                  : 'hover:bg-[#F7F8FA] border border-transparent'
              }`}
              style={selectedId === agent.id ? { backgroundColor: 'rgba(201,162,39,0.08)' } : {}}
            >
              <p className={`text-sm font-semibold ${selectedId === agent.id ? 'text-[#1C2333]' : 'text-[#1C2333]'}`}>
                {agent.name}
              </p>
              <p className="text-[12px] text-[#6B7280] mt-0.5 leading-snug line-clamp-2">
                {agent.description}
              </p>
            </button>
          ))}
        </nav>
      </aside>

      {/* Chat panel */}
      <main className="flex-1 flex flex-col overflow-hidden bg-transparent">
        {selectedAgent ? (
          <>
            {/* Agent header */}
            <div className="bg-white border-b border-[#E5E7EB] px-6 py-3.5 shrink-0" style={{ boxShadow: '0 1px 6px rgba(0,0,0,0.05)' }}>
              <p className="font-semibold text-[#1C2333] text-sm">{selectedAgent.name}</p>
              <p className="text-xs text-[#6B7280] mt-0.5 leading-snug">{selectedAgent.description}</p>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              {historyLoading ? (
                <div className="flex justify-center pt-10">
                  <Spinner />
                </div>
              ) : messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center pb-16">
                  <div className="w-12 h-12 rounded-2xl border border-[#C9A227]/20 flex items-center justify-center mb-3" style={{ backgroundColor: 'rgba(201,162,39,0.07)' }}>
                    <svg className="h-5 w-5 text-[#C9A227]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 01.865-.501 48.172 48.172 0 003.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" />
                    </svg>
                  </div>
                  <p className="text-sm font-semibold text-[#1C2333]">
                    {t('agents.startConversation', { name: selectedAgent.name })}
                  </p>
                  <p className="text-xs text-[#6B7280] mt-1 max-w-xs leading-relaxed">
                    {selectedAgent.description}
                  </p>
                </div>
              ) : (
                messages.map(msg => <ChatBubble key={msg.id} msg={msg} />)
              )}

              {loading && (
                <div className="flex justify-start">
                  <div className="bg-white border border-[#E5E7EB] rounded-2xl rounded-tl-sm px-4 py-3 flex gap-1.5 items-center">
                    {[0, 120, 240].map(d => (
                      <span
                        key={d}
                        className="w-1.5 h-1.5 rounded-full bg-[#6B7280]/50 animate-bounce"
                        style={{ animationDelay: `${d}ms` }}
                      />
                    ))}
                  </div>
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {/* Input bar */}
            <div className="bg-white border-t border-[#E5E7EB] px-4 py-3 shrink-0">
              <div className="flex items-end gap-2 border border-[#E5E7EB] rounded-xl px-3.5 py-2.5 bg-white focus-within:border-[#C9A227]/60 focus-within:ring-2 focus-within:ring-[#C9A227]/10 transition-all">
                <textarea
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={handleKey}
                  placeholder={t('agents.placeholder', { name: selectedAgent.name })}
                  rows={1}
                  disabled={loading}
                  className="flex-1 resize-none bg-transparent text-sm text-[#1C2333] placeholder-[#9CA3AF] outline-none leading-relaxed disabled:opacity-60 max-h-36"
                  style={{ minHeight: '1.5rem' }}
                />
                <button
                  onClick={send}
                  disabled={!input.trim() || loading}
                  className="shrink-0 w-8 h-8 rounded-lg bg-[#C9A227] text-[#121A2E] flex items-center justify-center hover:bg-[#D4AD3A] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <svg className="h-3.5 w-3.5 rotate-90 rtl:-rotate-90" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M12 19l9-7-9-7v14z" />
                  </svg>
                </button>
              </div>
              <p className="text-[11px] text-[#6B7280] mt-1.5 ms-1">{t('agents.hint')}</p>
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-sm text-[#6B7280]">
            {t('agents.selectAgent')}
          </div>
        )}
      </main>
    </div>
  )
}
