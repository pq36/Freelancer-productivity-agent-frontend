import { useEffect, useMemo, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import {
  Bot,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock3,
  GitBranch,
  Inbox,
  Link2,
  Loader2,
  Mic,
  MoonStar,
  PenSquare,
  Search,
  Sparkles,
  SquareKanban,
  SunMedium,
  Zap,
  MessagesSquare,
  WandSparkles,
  BookMarked,
  PanelRightOpen,
  Send,
} from "lucide-react"
import SpeechRecognition, { useSpeechRecognition } from "react-speech-recognition"
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import { fetchHistory, sendMessage } from "./lib/api"

const CALENDAR_URL = "https://calendar.google.com"
const GITHUB_URL = "https://github.com/pq36"

const QUICK_ACTIONS = [
  "Create a high priority task to fix login bug",
  "Schedule a client meeting tomorrow at 4 PM",
  "There is holiday tomorrow",
  "Scan my unread emails and extract action items",
  "Summarize my latest messages and note anything important",
]

const SUGGESTIONS = [
  "Plan my day",
  "Scan emails",
  "Show latest tasks",
  "Add a note about tomorrow's holiday",
  "Schedule interview at 5 PM",
]

const RESULT_META = {
  github: {
    title: "Task routed to GitHub",
    subtitle: "A new issue was created or updated in your workspace.",
    icon: GitBranch,
    ring: "from-indigo-500 to-violet-500",
  },
  calendar: {
    title: "Event scheduled",
    subtitle: "Added to Google Calendar with the correct time block.",
    icon: CalendarDays,
    ring: "from-cyan-500 to-blue-500",
  },
  note: {
    title: "Saved as note",
    subtitle: "Stored as informational memory instead of a work task.",
    icon: PenSquare,
    ring: "from-emerald-500 to-teal-500",
  },
  task: {
    title: "Task workspace opened",
    subtitle: "Your task queue was retrieved from GitHub.",
    icon: SquareKanban,
    ring: "from-fuchsia-500 to-pink-500",
  },
  info: {
    title: "Information processed",
    subtitle: "The agent understood the input without creating a task.",
    icon: Inbox,
    ring: "from-slate-500 to-slate-700",
  },
}

function cn(...classes) {
  return classes.filter(Boolean).join(" ")
}

function GlassCard({ children, className = "" }) {
  return (
    <div
      className={cn(
        "group relative overflow-hidden rounded-[30px] border border-white/10 bg-slate-950/55 shadow-[0_24px_120px_rgba(0,0,0,0.45)] backdrop-blur-2xl transition-all duration-300 hover:-translate-y-0.5 hover:border-cyan-400/30 hover:shadow-[0_24px_120px_rgba(34,211,238,0.14)]",
        className
      )}
    >
      <div className="pointer-events-none absolute inset-0 rounded-[30px] bg-[linear-gradient(135deg,rgba(255,255,255,0.12),transparent_34%,rgba(34,211,238,0.08),transparent_72%)] opacity-80" />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/60 to-transparent opacity-70" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-px bg-gradient-to-b from-transparent via-cyan-300/20 to-transparent opacity-60" />
      <div className="relative">{children}</div>
    </div>
  )
}

function Pill({ active = false, onClick, children, className = "" }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm transition-all",
        active
          ? "bg-white text-slate-950 shadow-lg shadow-cyan-500/20"
          : "bg-white/5 text-slate-300 hover:bg-white/10",
        className
      )}
    >
      {children}
    </button>
  )
}

function Stat({ label, value, icon: Icon, hint }) {
  return (
    <GlassCard className="p-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.3em] text-slate-400">{label}</p>
          <h3 className="mt-2 text-3xl font-semibold">{value}</h3>
          <p className="mt-2 text-sm text-slate-400">{hint}</p>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/5 p-3">
          <Icon className="h-5 w-5 text-cyan-300" />
        </div>
      </div>
    </GlassCard>
  )
}

function TimelineItem({ item, index }) {
  const action = item?.metadata?.plan?.action || "memory"
  const source = item?.metadata?.source || "user"
  const timestamp = item?.metadata?.timestamp || ""

  return (
    <div className="flex gap-3 rounded-2xl border border-white/10 bg-white/5 p-4">
      <div className="mt-1 flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-xs font-semibold text-cyan-300">
        {index + 1}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-medium text-slate-100">{item?.user_input || "Untitled input"}</p>
          <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] uppercase tracking-[0.2em] text-slate-400">
            {action}
          </span>
          <span className="rounded-full bg-cyan-500/10 px-2.5 py-0.5 text-[10px] uppercase tracking-[0.2em] text-cyan-200">
            {source}
          </span>
        </div>
        <p className="mt-2 line-clamp-2 text-sm text-slate-400">
          {typeof item?.response === "string"
            ? item.response
            : JSON.stringify(item?.response ?? {}, null, 0)}
        </p>
        {timestamp ? (
          <p className="mt-2 text-[11px] text-slate-500">
            {new Date(timestamp).toLocaleString()}
          </p>
        ) : null}
      </div>
    </div>
  )
}

function ResultCard({ card }) {
  if (!card) return null

  const meta = RESULT_META[card.type] || RESULT_META.info
  const Icon = card.icon || meta.icon

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      className="overflow-hidden"
    >
      <GlassCard className="overflow-hidden">
        <div className={cn("h-1.5 w-full bg-gradient-to-r", meta.ring)} />
        <div className="p-5">
          <div className="flex items-start gap-4">
            <div className={cn("rounded-2xl bg-gradient-to-r p-3", meta.ring)}>
              <Icon className="h-5 w-5 text-white" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-semibold text-white">{card.title || meta.title}</h3>
                <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[10px] uppercase tracking-[0.22em] text-slate-400">
                  {card.type || "info"}
                </span>
              </div>

              <p className="mt-2 text-sm leading-6 text-slate-300">
                {card.subtitle || meta.subtitle}
              </p>

              {card.link ? (
                <a
                  href={card.link}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-white px-4 py-2 text-sm font-semibold text-slate-950 transition hover:scale-[1.01]"
                >
                  Open link <Link2 className="h-4 w-4" />
                </a>
              ) : null}
            </div>
          </div>
        </div>
      </GlassCard>
    </motion.div>
  )
}

function MessageBubble({ role, text }) {
  return (
    <div className={cn("flex", role === "user" ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[88%] rounded-3xl px-4 py-3 text-sm leading-6",
          role === "user"
            ? "bg-gradient-to-r from-cyan-400 to-blue-500 text-slate-950"
            : "border border-white/10 bg-white/5 text-slate-100"
        )}
      >
        {text}
      </div>
    </div>
  )
}

function deriveResultCard(plan, result, inputText) {
  const action = plan?.action
  const data = plan?.data || {}

  if (action === "create_task") {
    return {
      type: "github",
      title: data.title || "GitHub issue created",
      subtitle: data.body || "Task successfully routed to the GitHub workspace.",
      link:
        typeof result === "string"
          ? result
          : result?.html_url || result?.url || result?.issue_url || null,
    }
  }

  if (action === "schedule_event") {
    return {
      type: "calendar",
      title: data.title || "Calendar event created",
      subtitle: data.description || "Your schedule was updated in Google Calendar.",
      link:
        typeof result === "string"
          ? result
          : result?.htmlLink || result?.link || result?.eventLink || null,
    }
  }

  if (action === "get_tasks") {
    return {
      type: "task",
      title: "Task list retrieved",
      subtitle: "Fetched issues from the workspace.",
      link: null,
    }
  }

  if (action === "none") {
    return {
      type: "note",
      title: "Saved as note",
      subtitle: inputText,
      link: null,
    }
  }

  return {
    type: "info",
    title: "Request processed",
    subtitle: "The agent completed the workflow.",
    link: null,
  }
}

function summarizePlan(plan, resultCard) {
  if (!plan) return "Ready for the next command."

  const action = plan.action || "processed"
  const title = plan?.data?.title

  if (title) return `Action: ${action} · ${title}`
  if (resultCard?.title) return `Action: ${action} · ${resultCard.title}`
  return `Action: ${action}`
}

export default function App() {
  const [mode, setMode] = useState("user")
  const [input, setInput] = useState("")
  const [loading, setLoading] = useState(false)
  const [messages, setMessages] = useState([
    {
      role: "ai",
      text: "FreelanceOS is ready. Type a task, schedule, note, or scan command.",
    },
  ])
  const [plan, setPlan] = useState(null)
  const [result, setResult] = useState(null)
  const [resultCard, setResultCard] = useState(null)
  const [history, setHistory] = useState([])
  const [error, setError] = useState("")
  const [themeDark, setThemeDark] = useState(true)

  const supportsSpeech = SpeechRecognition.browserSupportsSpeechRecognition()

  const { transcript, listening, resetTranscript } = useSpeechRecognition()

  const historyItems = Array.isArray(history) ? history : []

  useEffect(() => {
    loadHistory()
  }, [])

  useEffect(() => {
    if (listening && transcript) {
      setInput(transcript)
    }
  }, [listening, transcript])

  async function loadHistory() {
    try {
      const items = await fetchHistory()
      setHistory(Array.isArray(items) ? items : [])
    } catch {
      setHistory([])
    }
  }

  const stats = useMemo(() => {
    const out = { task: 0, calendar: 0, note: 0, other: 0 }

    for (const item of historyItems) {
      const action = item?.metadata?.plan?.action
      if (action === "create_task" || action === "complete_task" || action === "get_tasks") out.task += 1
      else if (action === "schedule_event") out.calendar += 1
      else if (action === "none" || action === "save_note") out.note += 1
      else out.other += 1
    }

    return out
  }, [historyItems])

  const chartData = useMemo(() => {
    return historyItems.slice(0, 8).reverse().map((item, index) => {
      const action = item?.metadata?.plan?.action
      const value =
        action === "schedule_event"
          ? 4
          : action === "create_task"
            ? 3
            : action === "get_tasks"
              ? 2
              : 1

      return {
        name: `#${index + 1}`,
        value,
      }
    })
  }, [historyItems])

  async function handleSend(presetText = "", forcedMode) {
    const message = (presetText || input).trim()
    if (!message || loading) return

    setLoading(true)
    setError("")
    setMessages((prev) => [...prev, { role: "user", text: message }])
    setInput("")

    try {
      const res = await sendMessage(message, forcedMode || mode)

      const nextPlan = res?.plan || null
      const nextResult = res?.result || null
      const nextCard = res?.result_card || deriveResultCard(nextPlan, nextResult, message)

      setPlan(nextPlan)
      setResult(nextResult)
      setResultCard(nextCard)

      setMessages((prev) => [
        ...prev,
        { role: "ai", text: summarizePlan(nextPlan, nextCard) },
      ])

      await loadHistory()
    } catch (err) {
      setError("Backend request failed. Check the Flask server and API response shape.")
      setMessages((prev) => [
        ...prev,
        {
          role: "ai",
          text: "I could not complete that request. The server likely needs a quick fix.",
        },
      ])
    } finally {
      setLoading(false)
      resetTranscript()
    }
  }

  function startEmailScan() {
    setMode("email")
    handleSend("Scan the latest unread emails and extract tasks, events, and notes.", "email")
  }

  function startMessageScan() {
    setMode("user")
    handleSend("Scan my recent messages and extract tasks, events, and notes.", "user")
  }

  return (
    <div
      className={cn(
        "min-h-screen transition-colors duration-500",
        themeDark ? "text-slate-100" : "text-slate-900"
      )}
    >
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_top_left,rgba(34,211,238,0.18),transparent_30%),radial-gradient(circle_at_top_right,rgba(168,85,247,0.12),transparent_28%),linear-gradient(180deg,#020617_0%,#020617_100%)]" />

      <div className="mx-auto flex min-h-screen max-w-[1680px] gap-6 p-4 lg:p-6">
        <aside className="hidden w-[340px] shrink-0 xl:block">
          <div className="sticky top-6 flex h-[calc(100vh-48px)] flex-col gap-4">
            <GlassCard className="p-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.32em] text-slate-400">
                    FreelanceOS AI
                  </p>
                  <h1 className="mt-2 text-2xl font-bold tracking-tight">
                    Command Center
                  </h1>
                  <p className="mt-3 text-sm leading-6 text-slate-400">
                    A product-style workspace for tasks, schedules, notes, and agent activity.
                  </p>
                </div>

                <button
                  onClick={() => setThemeDark((v) => !v)}
                  className="rounded-2xl border border-white/10 bg-white/5 p-3 text-slate-200 transition hover:bg-white/10"
                  title="Toggle theme"
                >
                  {themeDark ? <SunMedium className="h-5 w-5" /> : <MoonStar className="h-5 w-5" />}
                </button>
              </div>

              <div className="mt-5 grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <p className="text-[11px] uppercase tracking-[0.22em] text-slate-500">Mode</p>
                  <p className="mt-1 text-sm font-semibold capitalize">{mode}</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <p className="text-[11px] uppercase tracking-[0.22em] text-slate-500">Memory</p>
                  <p className="mt-1 text-sm font-semibold">{historyItems.length} items</p>
                </div>
              </div>
            </GlassCard>

            <GlassCard className="p-4">
              <div className="flex items-center gap-2">
                <BookMarked className="h-4 w-4 text-cyan-300" />
                <p className="text-xs uppercase tracking-[0.28em] text-slate-400">
                  Workspace links
                </p>
              </div>

              <div className="mt-4 space-y-3">
                <a
                  href={CALENDAR_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between rounded-2xl border border-white/10 bg-gradient-to-r from-cyan-500/15 to-blue-500/15 px-4 py-3 transition hover:bg-white/10"
                >
                  <div>
                    <p className="text-sm font-semibold">Open Calendar</p>
                    <p className="text-xs text-slate-400">View schedule and events</p>
                  </div>
                  <CalendarDays className="h-4 w-4 text-cyan-300" />
                </a>

                <a
                  href={GITHUB_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between rounded-2xl border border-white/10 bg-gradient-to-r from-indigo-500/15 to-violet-500/15 px-4 py-3 transition hover:bg-white/10"
                >
                  <div>
                    <p className="text-sm font-semibold">Open GitHub Workspace</p>
                    <p className="text-xs text-slate-400">View issues and work items</p>
                  </div>
                  <GitBranch className="h-4 w-4 text-indigo-300" />
                </a>
              </div>
            </GlassCard>

            <GlassCard className="p-4">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-cyan-300" />
                <p className="text-xs uppercase tracking-[0.28em] text-slate-400">
                  System status
                </p>
              </div>

              <div className="mt-4 space-y-3">
                {[
                  ["Planner", "Live"],
                  ["GitHub", "Ready"],
                  ["Calendar", "Ready"],
                  ["Memory", "Persistent"],
                ].map(([label, status]) => (
                  <div
                    key={label}
                    className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm"
                  >
                    <span>{label}</span>
                    <span className="text-emerald-300">{status}</span>
                  </div>
                ))}
              </div>
            </GlassCard>

            <GlassCard className="p-4">
              <div className="flex items-center gap-2">
                <WandSparkles className="h-4 w-4 text-cyan-300" />
                <p className="text-xs uppercase tracking-[0.28em] text-slate-400">
                  AI suggestions
                </p>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {SUGGESTIONS.map((item) => (
                  <button
                    key={item}
                    onClick={() => handleSend(item, mode)}
                    className="rounded-full border border-white/10 bg-white/5 px-3 py-2 text-xs text-slate-200 transition hover:bg-white/10"
                  >
                    {item}
                  </button>
                ))}
              </div>
            </GlassCard>

            <GlassCard className="mt-auto p-4">
              <div className="flex items-center gap-2">
                <MessagesSquare className="h-4 w-4 text-cyan-300" />
                <p className="text-xs uppercase tracking-[0.28em] text-slate-400">
                  Quick actions
                </p>
              </div>

              <div className="mt-4 space-y-3">
                {QUICK_ACTIONS.map((item) => (
                  <button
                    key={item}
                    onClick={() => handleSend(item, mode)}
                    className="flex w-full items-center justify-between rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-left text-sm text-slate-200 transition hover:bg-white/10"
                  >
                    <span>{item}</span>
                    <ChevronRight className="h-4 w-4 text-slate-500" />
                  </button>
                ))}
              </div>
            </GlassCard>
          </div>
        </aside>

        <main className="flex-1 space-y-6">
          <section className="grid gap-4 xl:grid-cols-4">
            <Stat
              label="Tasks"
              value={stats.task}
              icon={SquareKanban}
              hint="Created, listed, or completed"
            />
            <Stat
              label="Calendar"
              value={stats.calendar}
              icon={CalendarDays}
              hint="Meetings and time blocks"
            />
            <Stat
              label="Notes"
              value={stats.note}
              icon={PenSquare}
              hint="Information saved as memory"
            />
            <Stat
              label="History"
              value={historyItems.length}
              icon={Inbox}
              hint="Interactions across sessions"
            />
          </section>

          <section className="grid gap-6 xl:grid-cols-[1.35fr_0.85fr]">
            <GlassCard className="overflow-hidden">
              <div className="border-b border-white/10 p-5">
                <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.28em] text-slate-400">
                      AI workspace
                    </p>
                    <h2 className="mt-2 text-3xl font-bold tracking-tight">
                      Talk to your freelancer OS
                    </h2>
                    <p className="mt-2 text-sm text-slate-400">
                      Type natural language, scan email, scan messages, and route actions to the right agent.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2 rounded-full border border-white/10 bg-white/5 p-2">
                    <Pill active={mode === "user"} onClick={() => setMode("user")}>
                      <Zap className="h-4 w-4" />
                      Text
                    </Pill>
                    <Pill active={mode === "email"} onClick={() => setMode("email")}>
                      <Inbox className="h-4 w-4" />
                      Email
                    </Pill>
                    <Pill active={mode === "scan"} onClick={startMessageScan}>
                      <Search className="h-4 w-4" />
                      Messages
                    </Pill>
                  </div>
                </div>
              </div>

              <div className="grid gap-6 p-5 lg:grid-cols-[1.18fr_0.82fr]">
                <div className="flex min-h-[640px] flex-col rounded-[26px] border border-white/10 bg-black/20 p-4">
                  <div className="mb-4 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Bot className="h-5 w-5 text-cyan-300" />
                      <span className="text-sm font-semibold">Conversation</span>
                    </div>

                    {loading ? (
                      <span className="inline-flex items-center gap-2 rounded-full bg-white/5 px-3 py-1 text-xs text-slate-300">
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        Running agents
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 px-3 py-1 text-xs text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Ready
                      </span>
                    )}
                  </div>

                  <div className="flex-1 space-y-3 overflow-y-auto pr-1">
                    <AnimatePresence initial={false}>
                      {messages.map((msg, idx) => (
                        <motion.div
                          key={`${idx}-${msg.role}`}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -10 }}
                        >
                          <MessageBubble role={msg.role} text={msg.text} />
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>

                  <div className="mt-4 space-y-3">
                    <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
                      {[
                        ["Create task", "Create a high priority task to fix login bug"],
                        ["Schedule", "Schedule a client meeting tomorrow at 4 PM"],
                        ["Scan emails", "Scan my unread emails and extract action items"],
                        ["Add note", "There is holiday tomorrow"],
                      ].map(([label, value]) => (
                        <button
                          key={label}
                          onClick={() => handleSend(value, label === "Scan emails" ? "email" : mode)}
                          className="rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-slate-300 transition hover:bg-white/10"
                        >
                          {label}
                        </button>
                      ))}
                    </div>

                    <div className="rounded-[26px] border border-white/10 bg-white/5 p-3">
                      <div className="flex items-center justify-between gap-3 pb-2">
                        <p className="text-xs uppercase tracking-[0.24em] text-slate-500">
                          Command input
                        </p>
                        <div className="flex items-center gap-2 text-xs text-slate-400">
                          <PanelRightOpen className="h-3.5 w-3.5" />
                          Enter to send • Shift+Enter for new line
                        </div>
                      </div>

                      <textarea
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" && !e.shiftKey) {
                            e.preventDefault()
                            handleSend()
                          }
                        }}
                        placeholder="Type anything... tasks, meetings, notes, email scan commands..."
                        className="min-h-[88px] w-full resize-none bg-transparent px-1 py-2 text-sm outline-none placeholder:text-slate-500"
                      />

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap gap-2">
                          <button
                            onClick={() => handleSend()}
                            disabled={loading}
                            className="inline-flex items-center gap-2 rounded-2xl bg-white px-4 py-2.5 text-sm font-semibold text-slate-950 transition hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            Send <Send className="h-4 w-4" />
                          </button>

                          <button
                            onClick={startEmailScan}
                            disabled={loading}
                            className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-purple-500 to-indigo-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            Scan Emails <Inbox className="h-4 w-4" />
                          </button>

                          <button
                            onClick={startMessageScan}
                            disabled={loading}
                            className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-pink-500 to-rose-500 px-4 py-2.5 text-sm font-semibold text-white transition hover:scale-[1.01] disabled:cursor-not-allowed disabled:opacity-60"
                          >
                            Scan Messages <MessagesSquare className="h-4 w-4" />
                          </button>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setMode("user")}
                            className={cn(
                              "rounded-2xl border px-3 py-2 text-xs transition",
                              mode === "user"
                                ? "border-cyan-400/40 bg-cyan-400/10 text-cyan-200"
                                : "border-white/10 bg-white/5 text-slate-300"
                            )}
                          >
                            Text mode
                          </button>
                          <button
                            onClick={() => setMode("email")}
                            className={cn(
                              "rounded-2xl border px-3 py-2 text-xs transition",
                              mode === "email"
                                ? "border-purple-400/40 bg-purple-400/10 text-purple-200"
                                : "border-white/10 bg-white/5 text-slate-300"
                            )}
                          >
                            Email mode
                          </button>
                        </div>
                      </div>

                      {!supportsSpeech ? (
                        <p className="mt-3 text-xs text-amber-300">
                          Speech recognition is not supported in this browser.
                        </p>
                      ) : null}

                      <button
                        onClick={() =>
                          listening
                            ? SpeechRecognition.stopListening()
                            : SpeechRecognition.startListening({ continuous: true })
                        }
                        className={cn(
                          "mt-3 inline-flex items-center gap-2 rounded-2xl px-4 py-2 text-sm font-medium transition",
                          listening
                            ? "bg-emerald-500 text-white"
                            : "bg-white/5 text-slate-200 hover:bg-white/10"
                        )}
                      >
                        <Mic className="h-4 w-4" />
                        {listening ? "Listening..." : "Voice input"}
                      </button>
                    </div>

                    {error ? (
                      <div className="rounded-2xl border border-red-500/20 bg-red-500/10 px-4 py-3 text-sm text-red-200">
                        {error}
                      </div>
                    ) : null}
                  </div>
                </div>

                <div className="space-y-4">
                  <GlassCard className="p-5">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-[11px] uppercase tracking-[0.28em] text-slate-400">
                          Planner output
                        </p>
                        <h3 className="mt-2 text-lg font-semibold">Gemini plan</h3>
                      </div>
                      <Sparkles className="h-5 w-5 text-cyan-300" />
                    </div>

                    <pre className="mt-4 max-h-[260px] overflow-auto rounded-2xl border border-white/10 bg-black/30 p-4 text-xs leading-6 text-cyan-100">
{plan ? JSON.stringify(plan, null, 2) : "Planner output will appear here after an input is processed."}
                    </pre>
                  </GlassCard>

                  <ResultCard card={resultCard} />

                  <GlassCard className="p-5">
                    <div className="mb-4 flex items-center justify-between">
                      <div>
                        <p className="text-[11px] uppercase tracking-[0.28em] text-slate-400">
                          Execution pulse
                        </p>
                        <h3 className="mt-2 text-lg font-semibold">Agent activity</h3>
                      </div>
                      <Clock3 className="h-5 w-5 text-cyan-300" />
                    </div>

                    <div className="h-52">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={chartData}>
                          <defs>
                            <linearGradient id="trend" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0%" stopColor="#22d3ee" stopOpacity={0.65} />
                              <stop offset="100%" stopColor="#22d3ee" stopOpacity={0.02} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid stroke="rgba(255,255,255,0.08)" strokeDasharray="3 3" />
                          <XAxis dataKey="name" stroke="#64748b" fontSize={12} />
                          <YAxis stroke="#64748b" fontSize={12} />
                          <Tooltip />
                          <Area
                            type="monotone"
                            dataKey="value"
                            stroke="#22d3ee"
                            strokeWidth={3}
                            fill="url(#trend)"
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </GlassCard>
                </div>
              </div>
            </GlassCard>
          </section>

          <section className="grid gap-6 xl:grid-cols-3">
            <GlassCard className="p-5 xl:col-span-2">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.28em] text-slate-400">
                    Memory lane
                  </p>
                  <h3 className="mt-2 text-lg font-semibold">
                    Recent actions stored by the agent
                  </h3>
                </div>
                <Inbox className="h-5 w-5 text-cyan-300" />
              </div>

              <div className="mt-4 space-y-3">
                {historyItems.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-white/10 bg-white/5 p-6 text-sm text-slate-400">
                    Nothing stored yet. Send an input and it will show up here.
                  </div>
                ) : (
                  historyItems.slice(0, 6).map((item, idx) => (
                    <TimelineItem key={item?._id || idx} item={item} index={idx} />
                  ))
                )}
              </div>
            </GlassCard>

            <GlassCard className="p-5">
              <p className="text-[11px] uppercase tracking-[0.28em] text-slate-400">
                Live summary
              </p>

              <div className="mt-4 space-y-4">
                <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <div className="flex items-center gap-2">
                    <GitBranch className="h-4 w-4 text-indigo-300" />
                    <p className="font-semibold">Tasks</p>
                  </div>
                  <p className="mt-2 text-sm text-slate-400">
                    GitHub issues are used as task objects for work tracking.
                  </p>
                </div>

                <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <div className="flex items-center gap-2">
                    <CalendarDays className="h-4 w-4 text-cyan-300" />
                    <p className="font-semibold">Calendar</p>
                  </div>
                  <p className="mt-2 text-sm text-slate-400">
                    Time-based instructions become Google Calendar events.
                  </p>
                </div>

                <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <div className="flex items-center gap-2">
                    <PenSquare className="h-4 w-4 text-emerald-300" />
                    <p className="font-semibold">Notes</p>
                  </div>
                  <p className="mt-2 text-sm text-slate-400">
                    Informational inputs are stored as notes, not tasks.
                  </p>
                </div>
              </div>
            </GlassCard>
          </section>
        </main>
      </div>
    </div>
  )
}