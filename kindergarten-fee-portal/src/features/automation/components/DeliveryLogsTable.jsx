import { useState, useMemo } from 'react'
import EmptyState from '../../../shared/components/EmptyState'
import { formatDateTime } from '../../../shared/utils/formatDate'
import { List, Search, X, Check } from 'lucide-react'
import clsx from 'clsx'

function getRuleBadgeStyle(rule = '') {
  const r = rule.toLowerCase()
  if (r.includes('overdue') || r.includes('escalation')) {
    return 'bg-red-50 text-red-700 border-red-200'
  }
  if (r.includes('due date') || r.includes('due today')) {
    return 'bg-amber-50 text-amber-700 border-amber-200'
  }
  if (r.includes('pre-due') || r.includes('before')) {
    return 'bg-blue-50 text-blue-700 border-blue-200'
  }
  return 'bg-slate-100 text-slate-600 border-slate-200'
}

function parseStudentLabel(raw) {
  const match = String(raw || '').match(/^(.*?)\s*\(([^)]+)\)\s*$/)
  if (!match) return { name: raw || '—', id: '' }
  return { name: match[1].trim(), id: match[2].trim() }
}

const CHANNEL_ORDER = { WhatsApp: 0, SMS: 1, Email: 2 }

function groupLogs(logs) {
  const groups = []
  const byKey = new Map()

  logs.forEach((log) => {
    const minuteKey = String(log.sentAt || '').slice(0, 16)
    const key = `${log.student}|${log.rule}|${minuteKey}`
    if (!byKey.has(key)) {
      const entry = {
        id: log.id,
        rule: log.rule,
        student: log.student,
        parent: log.parent,
        sentAt: log.sentAt,
        messagePreview: log.messagePreview,
        deliveries: [],
      }
      byKey.set(key, entry)
      groups.push(entry)
    }
    const existing = byKey.get(key)
    if (!existing.deliveries.some((d) => d.channel === log.channel)) {
      existing.deliveries.push({
        id: log.id,
        channel: log.channel,
        status: log.status,
      })
      existing.deliveries.sort(
        (a, b) => (CHANNEL_ORDER[a.channel] ?? 9) - (CHANNEL_ORDER[b.channel] ?? 9),
      )
    }
  })

  return groups
}

export default function DeliveryLogsTable({ logs = [], loading }) {
  const [search, setSearch] = useState('')
  const [ruleFilter, setRuleFilter] = useState('All')
  const [channelFilter, setChannelFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')

  const ruleOptions = useMemo(
    () => ['All', ...new Set(logs.map((l) => l.rule).filter(Boolean))],
    [logs],
  )

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase()
    return logs.filter((log) => {
      if (ruleFilter !== 'All' && log.rule !== ruleFilter) return false
      if (channelFilter !== 'All' && log.channel !== channelFilter) return false
      if (statusFilter === 'Delivered' && (log.status === 'Failed' || log.status === 'Queued')) return false
      if (statusFilter === 'Queued' && log.status !== 'Queued') return false
      if (statusFilter === 'Failed' && log.status !== 'Failed') return false
      if (q) {
        const hay = `${log.student} ${log.parent} ${log.rule}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
  }, [logs, search, ruleFilter, channelFilter, statusFilter])

  const channelSummary = useMemo(() => {
    const channels = ['WhatsApp', 'SMS', 'Email']
    return channels.map((ch) => {
      const chLogs = logs.filter((l) => l.channel === ch)
      const ok = chLogs.filter((l) => l.status !== 'Failed').length
      const failed = chLogs.filter((l) => l.status === 'Failed').length
      return { channel: ch, total: chLogs.length, ok, failed }
    })
  }, [logs])

  if (loading) {
    return (
      <div className="p-5 flex flex-col gap-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-14 rounded-xl bg-gray-100 animate-pulse" />
        ))}
      </div>
    )
  }

  if (logs.length === 0) {
    return (
      <EmptyState
        icon={List}
        title="No delivery logs yet."
        description="Reminders sent to students in this batch will appear here."
      />
    )
  }

  const grouped = groupLogs(filteredLogs)
  const hasActiveFilters =
    search || ruleFilter !== 'All' || channelFilter !== 'All' || statusFilter !== 'All'

  return (
    <div>
      {/* Structured Channel Summary Strip */}
      <div className="px-5 py-3.5 border-b border-gray-100 grid grid-cols-1 sm:grid-cols-3 gap-3 bg-white">
        {channelSummary.map((item) => {
          const active = channelFilter === item.channel
          return (
            <button
              key={item.channel}
              type="button"
              onClick={() =>
                setChannelFilter((prev) =>
                  prev === item.channel ? 'All' : item.channel,
                )
              }
              className={clsx(
                'flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-left transition-all',
                active
                  ? 'border-[#0565FF] bg-[#EFF6FF]/60 ring-1 ring-[#0565FF]/30'
                  : 'border-slate-200/80 bg-slate-50/50 hover:bg-slate-50',
              )}
            >
              <div>
                <p className="text-xs font-bold text-slate-800">{item.channel}</p>
                <p className="text-[11px] text-slate-400 tabular">
                  {item.total} {item.total === 1 ? 'message' : 'messages'}
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs font-semibold tabular">
                <span className="inline-flex items-center gap-1 text-green-700 bg-green-50 px-2 py-0.5 rounded-md">
                  <Check size={11} className="stroke-[2.5]" />
                  {item.ok}
                </span>
                {item.failed > 0 && (
                  <span className="inline-flex items-center gap-1 text-red-600 bg-red-50 px-2 py-0.5 rounded-md">
                    <X size={11} className="stroke-[2.5]" />
                    {item.failed}
                  </span>
                )}
              </div>
            </button>
          )
        })}
      </div>

      {/* Structured single-row filter bar */}
      <div className="px-5 py-3.5 bg-gray-50/60 border-b border-gray-100 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
        <div className="lg:col-span-4 flex items-center gap-2 bg-white border border-gray-200 rounded-xl px-3 h-9 focus-within:border-[#0565FF] transition-colors">
          <Search size={14} className="text-slate-400 shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search student, parent, ID…"
            className="bg-transparent text-xs text-slate-700 placeholder-slate-400 outline-none w-full"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="text-slate-400 hover:text-slate-600"
            >
              <X size={12} />
            </button>
          )}
        </div>

        <div className="lg:col-span-3">
          <select
            value={ruleFilter}
            onChange={(e) => setRuleFilter(e.target.value)}
            className="select w-full h-9 py-0 px-3 text-xs bg-white border border-gray-200 rounded-xl"
          >
            {ruleOptions.map((r) => (
              <option key={r} value={r}>
                {r === 'All' ? 'All Rules / Stages' : r}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-2">
          <select
            value={channelFilter}
            onChange={(e) => setChannelFilter(e.target.value)}
            className="select w-full h-9 py-0 px-3 text-xs bg-white border border-gray-200 rounded-xl"
          >
            <option value="All">All Channels</option>
            <option value="WhatsApp">WhatsApp</option>
            <option value="SMS">SMS</option>
            <option value="Email">Email</option>
          </select>
        </div>

        <div className="lg:col-span-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="select w-full h-9 py-0 px-3 text-xs bg-white border border-gray-200 rounded-xl"
          >
            <option value="All">All Statuses</option>
            <option value="Delivered">Delivered</option>
            <option value="Queued">Queued (1/min)</option>
            <option value="Failed">Failed</option>
          </select>
        </div>

        <div className="lg:col-span-1 flex justify-end">
          {hasActiveFilters && (
            <button
              type="button"
              onClick={() => {
                setSearch('')
                setRuleFilter('All')
                setChannelFilter('All')
                setStatusFilter('All')
              }}
              className="text-xs font-medium text-slate-500 hover:text-red-500 whitespace-nowrap"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {grouped.length === 0 ? (
        <EmptyState
          icon={List}
          title="No matching delivery logs."
          description="Try clearing or adjusting your rule, channel, or status filters."
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-gray-50/80 border-b border-gray-200">
                <th className="table-header px-5 py-3 text-left">Student / Parent</th>
                <th className="table-header px-4 py-3 text-left">Rule / Stage</th>
                <th className="table-header px-4 py-3 text-left">Channels & Status</th>
                <th className="table-header px-4 py-3 text-left tabular">Sent At</th>
                <th className="table-header px-5 py-3 text-left">Message Preview</th>
              </tr>
            </thead>
            <tbody>
              {grouped.map((row) => {
                const { name, id } = parseStudentLabel(row.student)
                return (
                  <tr key={row.id} className="table-row">
                    <td className="table-cell px-5">
                      <p className="text-sm font-semibold text-slate-800 whitespace-nowrap">
                        {name}
                      </p>
                      <p className="text-xs text-slate-400 tabular whitespace-nowrap">
                        {[row.parent, id].filter(Boolean).join(' · ')}
                      </p>
                    </td>
                    <td className="table-cell whitespace-nowrap">
                      <span
                        className={clsx(
                          'inline-flex items-center px-2.5 py-0.5 rounded-full border text-xs font-medium',
                          getRuleBadgeStyle(row.rule),
                        )}
                      >
                        {row.rule}
                      </span>
                    </td>
                    <td className="table-cell">
                      <div className="flex items-center gap-2 flex-nowrap">
                        {row.deliveries.map((d) => {
                          const isFailed = d.status === 'Failed'
                          const isQueued = d.status === 'Queued'
                          return (
                            <span
                              key={d.id}
                              className={clsx(
                                'inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium whitespace-nowrap',
                                isFailed
                                  ? 'bg-red-50 text-red-600'
                                  : isQueued
                                    ? 'bg-amber-50 text-amber-700'
                                    : 'bg-green-50 text-green-700',
                              )}
                              title={`${d.channel}: ${d.status}`}
                            >
                              {isFailed ? (
                                <X size={12} className="stroke-[2.5]" />
                              ) : isQueued ? (
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                              ) : (
                                <Check size={12} className="stroke-[2.5]" />
                              )}
                              <span>{d.channel}</span>
                            </span>
                          )
                        })}
                      </div>
                    </td>
                    <td className="table-cell text-xs text-slate-500 tabular whitespace-nowrap">
                      {formatDateTime(row.sentAt)}
                    </td>
                    <td className="table-cell px-5">
                      <p
                        className="text-xs text-slate-500 max-w-sm line-clamp-2"
                        title={row.messagePreview}
                      >
                        {row.messagePreview}
                      </p>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
