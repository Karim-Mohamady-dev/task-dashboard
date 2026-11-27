import { useEffect, useMemo, useState, type DragEvent } from 'react'
import {
  ArrowCounterClockwise,
  ArrowLeft,
  ArrowRight,
  CalendarBlank,
  Check,
  CheckCircle,
  Checks,
  Clock,
  Flag,
  Globe,
  ListChecks,
  MagnifyingGlass,
  Plus,
  Trash,
  Warning,
  X,
} from '@phosphor-icons/react'
import { detectLang, useDict, type Lang } from './i18n'

type Status = 'todo' | 'inProgress' | 'done'
type Priority = 'high' | 'medium' | 'low'

interface Subtask {
  id: string
  title: string
  done: boolean
}

interface Task {
  id: string
  title: string
  project: string
  priority: Priority
  due: string // YYYY-MM-DD
  status: Status
  assignee: string
  subtasks: Subtask[]
  completedAt: string | null // YYYY-MM-DD when marked done
}

const STORE_KEY = 'taskdash-state-v1'
const STATUSES: Status[] = ['todo', 'inProgress', 'done']
const PROJECTS = ['Website Redesign', 'Mobile App', 'Marketing']
const PRIORITIES: Priority[] = ['high', 'medium', 'low']

const AVATAR_COLORS: Record<string, string> = {
  SA: 'bg-violet-100 text-violet-700',
  OM: 'bg-sky-100 text-sky-700',
  LE: 'bg-amber-100 text-amber-700',
  KA: 'bg-emerald-100 text-emerald-700',
  MA: 'bg-rose-100 text-rose-700',
  AD: 'bg-indigo-100 text-indigo-700',
}

const PRIORITY_STYLE: Record<Priority, string> = {
  high: 'bg-red-50 text-red-700 border-red-200',
  medium: 'bg-amber-50 text-amber-700 border-amber-200',
  low: 'bg-slate-100 text-slate-600 border-slate-200',
}

function iso(offsetDays: number): string {
  const d = new Date()
  d.setDate(d.getDate() + offsetDays)
  return d.toISOString().slice(0, 10)
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10)
}

function demoTasks(): Task[] {
  return [
    {
      id: 't-01',
      title: 'Design new landing page hero',
      project: 'Website Redesign',
      priority: 'high',
      due: iso(1),
      status: 'todo',
      assignee: 'SA',
      subtasks: [
        { id: 't-01-s1', title: 'Sketch three layout options', done: true },
        { id: 't-01-s2', title: 'Pick final headline copy', done: false },
        { id: 't-01-s3', title: 'Export hero assets', done: false },
      ],
      completedAt: null,
    },
    {
      id: 't-02',
      title: 'Fix checkout form validation',
      project: 'Mobile App',
      priority: 'high',
      due: iso(-1),
      status: 'todo',
      assignee: 'LE',
      subtasks: [
        { id: 't-02-s1', title: 'Reproduce the card-number bug', done: true },
        { id: 't-02-s2', title: 'Add inline error messages', done: false },
      ],
      completedAt: null,
    },
    {
      id: 't-03',
      title: 'Write onboarding email sequence',
      project: 'Marketing',
      priority: 'medium',
      due: iso(3),
      status: 'todo',
      assignee: 'OM',
      subtasks: [
        { id: 't-03-s1', title: 'Draft welcome email', done: false },
        { id: 't-03-s2', title: 'Draft day-3 tips email', done: false },
      ],
      completedAt: null,
    },
    {
      id: 't-04',
      title: 'Build pricing page components',
      project: 'Website Redesign',
      priority: 'medium',
      due: iso(0),
      status: 'inProgress',
      assignee: 'KA',
      subtasks: [
        { id: 't-04-s1', title: 'Pricing table layout', done: true },
        { id: 't-04-s2', title: 'Monthly / yearly toggle', done: true },
        { id: 't-04-s3', title: 'FAQ accordion', done: false },
      ],
      completedAt: null,
    },
    {
      id: 't-05',
      title: 'Refactor auth module',
      project: 'Mobile App',
      priority: 'high',
      due: iso(4),
      status: 'inProgress',
      assignee: 'AD',
      subtasks: [
        { id: 't-05-s1', title: 'Extract token refresh logic', done: true },
        { id: 't-05-s2', title: 'Add unit tests', done: false },
        { id: 't-05-s3', title: 'Update login screen', done: false },
      ],
      completedAt: null,
    },
    {
      id: 't-06',
      title: 'Set up analytics dashboard',
      project: 'Marketing',
      priority: 'low',
      due: iso(2),
      status: 'inProgress',
      assignee: 'MA',
      subtasks: [
        { id: 't-06-s1', title: 'Connect data source', done: true },
        { id: 't-06-s2', title: 'Build weekly report view', done: false },
      ],
      completedAt: null,
    },
    {
      id: 't-07',
      title: 'Publish blog post: Q4 roadmap',
      project: 'Marketing',
      priority: 'low',
      due: iso(-2),
      status: 'done',
      assignee: 'SA',
      subtasks: [
        { id: 't-07-s1', title: 'Write draft', done: true },
        { id: 't-07-s2', title: 'Add screenshots', done: true },
      ],
      completedAt: iso(0),
    },
    {
      id: 't-08',
      title: 'Review user feedback survey',
      project: 'Website Redesign',
      priority: 'medium',
      due: iso(-1),
      status: 'done',
      assignee: 'OM',
      subtasks: [{ id: 't-08-s1', title: 'Summarize top 5 themes', done: true }],
      completedAt: iso(-1),
    },
    {
      id: 't-09',
      title: 'Update app store screenshots',
      project: 'Mobile App',
      priority: 'low',
      due: iso(-3),
      status: 'done',
      assignee: 'LE',
      subtasks: [
        { id: 't-09-s1', title: 'Capture new screens', done: true },
        { id: 't-09-s2', title: 'Upload to store listing', done: true },
      ],
      completedAt: iso(-2),
    },
  ]
}

function loadTasks(): Task[] {
  try {
    const raw = localStorage.getItem(STORE_KEY)
    if (!raw) return demoTasks()
    const parsed = JSON.parse(raw) as Task[]
    if (!Array.isArray(parsed) || parsed.length === 0) return demoTasks()
    return parsed
  } catch {
    return demoTasks()
  }
}

export default function App() {
  const [lang, setLang] = useState<Lang>(() => detectLang())
  const { t } = useDict(lang)
  const [tasks, setTasks] = useState<Task[]>(() => loadTasks())
  const [query, setQuery] = useState('')
  const [projectFilter, setProjectFilter] = useState('all')
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [selectedDay, setSelectedDay] = useState<string | null>(null)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [newSubtask, setNewSubtask] = useState('')
  const [dragId, setDragId] = useState<string | null>(null)
  const [toast, setToast] = useState<string | null>(null)

  // Add-task form state
  const [formTitle, setFormTitle] = useState('')
  const [formProject, setFormProject] = useState(PROJECTS[0])
  const [formPriority, setFormPriority] = useState<Priority>('medium')
  const [formDue, setFormDue] = useState(iso(1))
  const [formError, setFormError] = useState(false)

  useEffect(() => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(tasks))
    } catch {
      // storage unavailable
    }
  }, [tasks])

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
    try {
      localStorage.setItem('taskdash-lang', lang)
    } catch {
      // storage unavailable
    }
  }, [lang])

  useEffect(() => {
    if (!toast) return
    const id = window.setTimeout(() => setToast(null), 2600)
    return () => window.clearTimeout(id)
  }, [toast])

  const today = todayIso()
  const locale = lang === 'ar' ? 'ar-EG' : 'en-US'

  const todayLabel = new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date())

  const hour = new Date().getHours()
  const greetingKey = hour < 12 ? 'header.greetingMorning' : hour < 18 ? 'header.greetingAfternoon' : 'header.greetingEvening'

  // Current week, Monday first
  const weekDays = useMemo(() => {
    const now = new Date()
    const day = now.getDay() // 0 Sun .. 6 Sat
    const mondayOffset = (day + 6) % 7
    const monday = new Date(now)
    monday.setDate(now.getDate() - mondayOffset)
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday)
      d.setDate(monday.getDate() + i)
      return d
    })
  }, [])

  const visibleTasks = useMemo(() => {
    const q = query.trim().toLowerCase()
    return tasks.filter((task) => {
      if (projectFilter !== 'all' && task.project !== projectFilter) return false
      if (priorityFilter !== 'all' && task.priority !== priorityFilter) return false
      if (selectedDay && task.due !== selectedDay) return false
      if (q && !task.title.toLowerCase().includes(q)) return false
      return true
    })
  }, [tasks, query, projectFilter, priorityFilter, selectedDay])

  const completedToday = tasks.filter((task) => task.completedAt === today).length
  const overdue = tasks.filter((task) => task.due < today && task.status !== 'done').length
  const doneCount = tasks.filter((task) => task.status === 'done').length
  const completionPct = tasks.length === 0 ? 0 : Math.round((doneCount / tasks.length) * 100)

  function moveTask(id: string, status: Status, silent = false) {
    setTasks((prev) =>
      prev.map((task) =>
        task.id === id
          ? { ...task, status, completedAt: status === 'done' ? today : null }
          : task,
      ),
    )
    if (!silent) setToast(status === 'done' ? t('toast.markedDone') : t('toast.moved'))
  }

  function stepTask(task: Task, dir: 1 | -1) {
    const idx = STATUSES.indexOf(task.status)
    const next = STATUSES[idx + dir]
    if (next) moveTask(task.id, next)
  }

  function deleteTask(id: string) {
    setTasks((prev) => prev.filter((task) => task.id !== id))
    if (expandedId === id) setExpandedId(null)
    setToast(t('toast.deleted'))
  }

  function toggleSubtask(taskId: string, subtaskId: string) {
    setTasks((prev) =>
      prev.map((task) =>
        task.id === taskId
          ? {
              ...task,
              subtasks: task.subtasks.map((s) => (s.id === subtaskId ? { ...s, done: !s.done } : s)),
            }
          : task,
      ),
    )
  }

  function addSubtask(taskId: string) {
    const title = newSubtask.trim()
    if (!title) return
    setTasks((prev) =>
      prev.map((task) =>
        task.id === taskId
          ? { ...task, subtasks: [...task.subtasks, { id: `${taskId}-s${Date.now()}`, title, done: false }] }
          : task,
      ),
    )
    setNewSubtask('')
  }

  function addTask() {
    if (!formTitle.trim()) {
      setFormError(true)
      return
    }
    setFormError(false)
    const task: Task = {
      id: `t-${Date.now()}`,
      title: formTitle.trim(),
      project: formProject,
      priority: formPriority,
      due: formDue,
      status: 'todo',
      assignee: 'KA',
      subtasks: [],
      completedAt: null,
    }
    setTasks((prev) => [task, ...prev])
    setFormTitle('')
    setToast(t('toast.added'))
  }

  function resetDemo() {
    setTasks(demoTasks())
    setQuery('')
    setProjectFilter('all')
    setPriorityFilter('all')
    setSelectedDay(null)
    setExpandedId(null)
    setToast(t('toast.reset'))
  }

  function onDragStart(e: DragEvent, id: string) {
    setDragId(id)
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', id)
  }

  function onDropColumn(e: DragEvent, status: Status) {
    e.preventDefault()
    const id = e.dataTransfer.getData('text/plain') || dragId
    if (id) {
      const task = tasks.find((tk) => tk.id === id)
      if (task && task.status !== status) moveTask(id, status)
    }
    setDragId(null)
  }

  function fmtDue(dateStr: string): string {
    const d = new Date(`${dateStr}T12:00:00`)
    return new Intl.DateTimeFormat(locale, { month: 'short', day: 'numeric' }).format(d)
  }

  const filtersActive = projectFilter !== 'all' || priorityFilter !== 'all' || query.trim() !== '' || selectedDay !== null

  const statCards = [
    {
      icon: <CheckCircle size={22} className="text-emerald-600" weight="duotone" />,
      label: t('stats.completedToday'),
      value: String(completedToday),
      hint: t('stats.tasksTotal') + ': ' + tasks.length,
    },
    {
      icon: <Warning size={22} className="text-red-600" weight="duotone" />,
      label: t('stats.overdue'),
      value: String(overdue),
      hint: t('task.overdueLabel'),
    },
    {
      icon: <ListChecks size={22} className="text-violet-600" weight="duotone" />,
      label: t('stats.completion'),
      value: `${completionPct}%`,
      hint: `${doneCount} / ${tasks.length} ${t('stats.ofTasksDone')}`,
    },
  ]

  return (
    <div className="min-h-screen bg-[#F8F7FF] text-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {/* Header */}
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-violet-600 flex items-center justify-center text-white shadow-md shadow-violet-200">
              <Checks size={26} weight="bold" />
            </div>
            <div>
              <p className="font-extrabold text-xl leading-none text-slate-900">{t('app.name')}</p>
              <p className="text-xs text-slate-500 mt-1">{t('app.tagline')}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-xs font-bold px-3 py-1.5">
              <Warning size={14} weight="fill" />
              {t('app.demoBadge')}
            </span>
            <button
              onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}
              className="inline-flex items-center gap-1.5 rounded-full bg-white border border-slate-200 text-sm font-bold text-slate-700 px-3 py-1.5 hover:border-violet-300 hover:text-violet-700 transition-colors duration-200"
            >
              <Globe size={16} />
              {t('header.langToggle')}
            </button>
            <button
              onClick={resetDemo}
              className="inline-flex items-center gap-1.5 rounded-full bg-white border border-slate-200 text-sm font-bold text-slate-700 px-3 py-1.5 hover:border-red-300 hover:text-red-600 transition-colors duration-200"
            >
              <ArrowCounterClockwise size={16} />
              {t('actions.reset')}
            </button>
          </div>
        </header>

        {/* Greeting */}
        <div className="mt-6">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            {t(greetingKey)}, Sara
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {todayLabel} · {t('header.subtitle')}
          </p>
        </div>

        {/* Stat cards */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
          {statCards.map((s) => (
            <div key={s.label} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm flex items-start gap-3">
              <div className="w-11 h-11 shrink-0 rounded-xl bg-violet-50 flex items-center justify-center">{s.icon}</div>
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500">{s.label}</p>
                <p className="text-3xl font-extrabold text-slate-900 mt-1">{s.value}</p>
                <p className="text-xs text-slate-400 mt-0.5">{s.hint}</p>
              </div>
            </div>
          ))}
        </section>

        {/* Week strip */}
        <section className="mt-6 bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <CalendarBlank size={18} className="text-violet-600" />
              {t('week.title')}
            </h2>
            {selectedDay && (
              <button
                onClick={() => setSelectedDay(null)}
                className="inline-flex items-center gap-1 text-xs font-bold text-violet-700 hover:text-violet-900 transition-colors"
              >
                <X size={14} weight="bold" />
                {t('week.clearDay')}
              </button>
            )}
          </div>
          <div className="grid grid-cols-7 gap-2 mt-3">
            {weekDays.map((d) => {
              const isoDay = d.toISOString().slice(0, 10)
              const isToday = isoDay === today
              const active = selectedDay === isoDay
              const count = tasks.filter((task) => task.due === isoDay).length
              return (
                <button
                  key={isoDay}
                  onClick={() => setSelectedDay(active ? null : isoDay)}
                  className={`rounded-xl border px-1 py-2.5 text-center transition-all duration-200 active:scale-95 ${
                    active
                      ? 'bg-violet-600 border-violet-600 text-white shadow-md shadow-violet-200'
                      : isToday
                        ? 'bg-violet-50 border-violet-300 text-violet-800'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-violet-300'
                  }`}
                >
                  <span className="block text-[11px] font-bold uppercase opacity-70">
                    {new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(d)}
                  </span>
                  <span className="block text-lg font-extrabold leading-tight mt-0.5">{d.getDate()}</span>
                  <span className={`block text-[11px] font-bold ${active ? 'text-violet-200' : 'text-slate-400'}`}>
                    {count > 0 ? `${count} ${t('misc.tasks')}` : '·'}
                  </span>
                </button>
              )
            })}
          </div>
        </section>

        {/* Filters + add task */}
        <section className="mt-6 bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-56">
              <MagnifyingGlass size={16} className="absolute start-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('filters.searchPlaceholder')}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 ps-9 pe-3 text-sm font-semibold text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-200 focus:border-violet-600 transition-all duration-200"
              />
            </div>
            <select
              value={projectFilter}
              onChange={(e) => setProjectFilter(e.target.value)}
              aria-label={t('filters.projectLabel')}
              className="rounded-xl border border-slate-200 bg-white py-2.5 px-3 text-sm font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-violet-200 focus:border-violet-600"
            >
              <option value="all">{t('filters.allProjects')}</option>
              {PROJECTS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              aria-label={t('filters.priorityLabel')}
              className="rounded-xl border border-slate-200 bg-white py-2.5 px-3 text-sm font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-violet-200 focus:border-violet-600"
            >
              <option value="all">{t('filters.allPriorities')}</option>
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {t(`priority.${p}`)}
                </option>
              ))}
            </select>
            {filtersActive && (
              <button
                onClick={() => {
                  setQuery('')
                  setProjectFilter('all')
                  setPriorityFilter('all')
                  setSelectedDay(null)
                }}
                className="inline-flex items-center gap-1 rounded-xl bg-slate-100 text-slate-600 text-sm font-bold px-3 py-2.5 hover:bg-slate-200 transition-colors duration-200"
              >
                <X size={15} weight="bold" />
                {t('filters.clearFilters')}
              </button>
            )}
          </div>

          {/* Add task form */}
          <form
            className="mt-4 pt-4 border-t border-slate-100"
            onSubmit={(e) => {
              e.preventDefault()
              addTask()
            }}
          >
            <p className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <Plus size={17} weight="bold" className="text-violet-600" />
              {t('form.addTask')}
            </p>
            <div className="flex flex-wrap items-end gap-3 mt-3">
              <div className="flex-1 min-w-56">
                <label className="block text-xs font-bold text-slate-500 mb-1">{t('form.title')}</label>
                <input
                  value={formTitle}
                  onChange={(e) => {
                    setFormTitle(e.target.value)
                    setFormError(false)
                  }}
                  placeholder={t('form.titlePlaceholder')}
                  className={`w-full rounded-xl border bg-slate-50 py-2.5 px-3 text-sm font-semibold text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-200 focus:border-violet-600 ${
                    formError ? 'border-red-400' : 'border-slate-200'
                  }`}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">{t('form.project')}</label>
                <select
                  value={formProject}
                  onChange={(e) => setFormProject(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white py-2.5 px-3 text-sm font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-violet-200 focus:border-violet-600"
                >
                  {PROJECTS.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">{t('form.priority')}</label>
                <select
                  value={formPriority}
                  onChange={(e) => setFormPriority(e.target.value as Priority)}
                  className="rounded-xl border border-slate-200 bg-white py-2.5 px-3 text-sm font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-violet-200 focus:border-violet-600"
                >
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {t(`priority.${p}`)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1">{t('form.dueDate')}</label>
                <input
                  type="date"
                  value={formDue}
                  onChange={(e) => setFormDue(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white py-2.5 px-3 text-sm font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-violet-200 focus:border-violet-600"
                />
              </div>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-violet-600 text-white text-sm font-bold px-4 py-2.5 hover:bg-violet-700 active:scale-[0.98] transition-all duration-200 shadow-sm shadow-violet-200"
              >
                <Plus size={16} weight="bold" />
                {t('form.submit')}
              </button>
            </div>
            {formError && <p className="text-xs font-bold text-red-600 mt-2">{t('form.titleRequired')}</p>}
          </form>
        </section>

        {/* Kanban board */}
        <section className="grid md:grid-cols-3 gap-4 mt-6 items-start">
          {STATUSES.map((status) => {
            const columnTasks = visibleTasks.filter((task) => task.status === status)
            const headerColor =
              status === 'todo' ? 'bg-slate-100 text-slate-700' : status === 'inProgress' ? 'bg-violet-100 text-violet-700' : 'bg-emerald-100 text-emerald-700'
            return (
              <div
                key={status}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => onDropColumn(e, status)}
                className="bg-white/70 rounded-2xl border border-slate-200 p-3 min-h-64"
              >
                <div className={`flex items-center justify-between rounded-xl px-3 py-2 ${headerColor}`}>
                  <h2 className="text-sm font-extrabold">{t(`board.${status}`)}</h2>
                  <span className="min-w-6 h-6 px-1.5 rounded-full bg-white/80 text-xs font-extrabold flex items-center justify-center">
                    {columnTasks.length}
                  </span>
                </div>
                {columnTasks.length === 0 ? (
                  <p className="text-sm text-slate-400 font-semibold text-center py-8">{t('board.emptyColumn')}</p>
                ) : (
                  <ul className="space-y-3 mt-3">
                    {columnTasks.map((task) => {
                      const doneSubs = task.subtasks.filter((s) => s.done).length
                      const totalSubs = task.subtasks.length
                      const pct = totalSubs === 0 ? 0 : Math.round((doneSubs / totalSubs) * 100)
                      const isOverdue = task.due < today && task.status !== 'done'
                      const isDueToday = task.due === today
                      const allSubsDone = totalSubs > 0 && doneSubs === totalSubs
                      const expanded = expandedId === task.id
                      return (
                        <li
                          key={task.id}
                          draggable
                          onDragStart={(e) => onDragStart(e, task.id)}
                          onDragEnd={() => setDragId(null)}
                          className={`bg-white rounded-2xl border border-slate-200 shadow-sm p-4 cursor-grab active:cursor-grabbing transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 animate-fade-slide ${
                            dragId === task.id ? 'opacity-50' : ''
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <button onClick={() => setExpandedId(expanded ? null : task.id)} className="text-start flex-1 min-w-0">
                              <p className={`font-bold text-slate-900 leading-snug ${task.status === 'done' ? 'line-through text-slate-400' : ''}`}>
                                {task.title}
                              </p>
                            </button>
                            <button
                              onClick={() => deleteTask(task.id)}
                              aria-label={t('task.delete')}
                              className="text-slate-300 hover:text-red-600 transition-colors shrink-0 p-0.5"
                            >
                              <Trash size={16} />
                            </button>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5 mt-2.5">
                            <span className="rounded-full bg-violet-50 text-violet-700 text-[11px] font-bold px-2 py-0.5">{task.project}</span>
                            <span className={`inline-flex items-center gap-1 rounded-full border text-[11px] font-bold px-2 py-0.5 ${PRIORITY_STYLE[task.priority]}`}>
                              <Flag size={11} weight="fill" />
                              {t(`priority.${task.priority}`)}
                            </span>
                          </div>

                          <div className="flex items-center justify-between gap-2 mt-3">
                            <span
                              className={`inline-flex items-center gap-1 text-xs font-bold ${
                                isOverdue ? 'text-red-600' : isDueToday ? 'text-amber-600' : 'text-slate-500'
                              }`}
                            >
                              <Clock size={14} />
                              {t('task.due')}: {fmtDue(task.due)}
                              {isOverdue ? ` · ${t('task.overdueLabel')}` : isDueToday ? ` · ${t('task.dueToday')}` : ''}
                            </span>
                            <span
                              className={`w-7 h-7 rounded-full text-[11px] font-extrabold flex items-center justify-center ${AVATAR_COLORS[task.assignee] ?? 'bg-slate-100 text-slate-600'}`}
                              title={task.assignee}
                            >
                              {task.assignee}
                            </span>
                          </div>

                          {/* Subtask progress */}
                          <div className="mt-3">
                            <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
                              <span className="inline-flex items-center gap-1">
                                <ListChecks size={13} />
                                {t('task.subtasks')}: {doneSubs}/{totalSubs}
                              </span>
                              <span>{pct}%</span>
                            </div>
                            <div className="h-1.5 rounded-full bg-slate-100 mt-1.5 overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all duration-500 ${pct === 100 ? 'bg-emerald-500' : 'bg-violet-500'}`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>

                          {/* Subtasks (expandable) */}
                          {expanded && (
                            <div className="mt-3 pt-3 border-t border-slate-100 animate-fade-slide">
                              {task.subtasks.length === 0 ? (
                                <p className="text-xs text-slate-400 font-semibold">{t('task.noSubtasks')}</p>
                              ) : (
                                <ul className="space-y-1.5">
                                  {task.subtasks.map((s) => (
                                    <li key={s.id}>
                                      <label className="flex items-center gap-2 cursor-pointer group">
                                        <input
                                          type="checkbox"
                                          checked={s.done}
                                          onChange={() => toggleSubtask(task.id, s.id)}
                                          className="w-4 h-4 accent-violet-600 cursor-pointer"
                                        />
                                        <span className={`text-sm font-semibold ${s.done ? 'line-through text-slate-400' : 'text-slate-700'}`}>
                                          {s.title}
                                        </span>
                                      </label>
                                    </li>
                                  ))}
                                </ul>
                              )}
                              <div className="flex gap-2 mt-2.5">
                                <input
                                  value={expandedId === task.id ? newSubtask : ''}
                                  onChange={(e) => setNewSubtask(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault()
                                      addSubtask(task.id)
                                    }
                                  }}
                                  placeholder={t('task.subtaskPlaceholder')}
                                  className="flex-1 min-w-0 rounded-lg border border-slate-200 bg-slate-50 py-1.5 px-2.5 text-sm font-semibold text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-violet-200 focus:border-violet-600"
                                />
                                <button
                                  onClick={() => addSubtask(task.id)}
                                  className="rounded-lg bg-violet-600 text-white text-xs font-bold px-3 py-1.5 hover:bg-violet-700 active:scale-95 transition-all"
                                >
                                  {t('task.addSubtask')}
                                </button>
                              </div>
                            </div>
                          )}

                          {/* Move buttons */}
                          <div className="flex items-center gap-2 mt-3.5">
                            {task.status !== 'todo' && (
                              <button
                                onClick={() => stepTask(task, -1)}
                                aria-label={t('board.moveLeft')}
                                className="inline-flex items-center gap-1 rounded-lg bg-slate-100 text-slate-600 text-xs font-bold px-2.5 py-1.5 hover:bg-slate-200 active:scale-95 transition-all"
                              >
                                <ArrowLeft size={13} weight="bold" />
                                {t('board.moveLeft')}
                              </button>
                            )}
                            {task.status !== 'done' && (
                              <button
                                onClick={() => stepTask(task, 1)}
                                aria-label={t('board.moveRight')}
                                className="inline-flex items-center gap-1 rounded-lg bg-violet-50 text-violet-700 text-xs font-bold px-2.5 py-1.5 hover:bg-violet-100 active:scale-95 transition-all"
                              >
                                {t('board.moveRight')}
                                <ArrowRight size={13} weight="bold" />
                              </button>
                            )}
                            {task.status !== 'done' && allSubsDone && (
                              <button
                                onClick={() => moveTask(task.id, 'done')}
                                className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 text-white text-xs font-bold px-2.5 py-1.5 hover:bg-emerald-700 active:scale-95 transition-all ms-auto"
                              >
                                <Check size={13} weight="bold" />
                                {t('board.markDone')}
                              </button>
                            )}
                          </div>
                          {task.status !== 'done' && allSubsDone && (
                            <p className="text-[11px] font-bold text-emerald-600 mt-2 flex items-center gap-1">
                              <CheckCircle size={13} weight="fill" />
                              {t('board.allSubtasksDone')}
                            </p>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>
            )
          })}
        </section>

        <p className="text-center text-xs text-slate-400 font-semibold mt-8">
          {t('app.name')} · {t('app.demoBadge')} · {tasks.length} {t('misc.tasks')}
        </p>
      </div>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 start-1/2 -translate-x-1/2 rtl:translate-x-1/2 z-50 animate-fade-slide">
          <div className="flex items-center gap-2 rounded-full bg-slate-900 text-white text-sm font-bold px-4 py-2.5 shadow-lg">
            <CheckCircle size={18} className="text-emerald-400" weight="fill" />
            {toast}
          </div>
        </div>
      )}
    </div>
  )
}
