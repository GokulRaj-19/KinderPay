import StatusBadge from '../../../shared/components/StatusBadge'
import { formatDate } from '../../../shared/utils/formatDate'
import { MessageSquare, Phone, Mail, Play, Pause, Edit } from 'lucide-react'
import clsx from 'clsx'

const CHANNEL_ICONS = {
  WhatsApp: { icon: MessageSquare, color: 'text-green-600' },
  SMS: { icon: Phone, color: 'text-blue-600' },
  Email: { icon: Mail, color: 'text-purple-600' },
}

export default function ScheduleRulesTable({ rules = [], loading, onToggle, onEdit }) {
  if (loading) {
    return (
      <div className="flex flex-col gap-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-16 rounded-xl bg-gray-100 animate-pulse" />
        ))}
      </div>
    )
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse">
        <thead>
          <tr className="bg-gray-50/80 border-b border-gray-200">
            <th className="table-header px-4 py-3 text-left">Rule Name</th>
            <th className="table-header px-4 py-3 text-left">Trigger</th>
            <th className="table-header px-4 py-3 text-left">Channels</th>
            <th className="table-header px-4 py-3 text-right tabular">Due Today</th>
            <th className="table-header px-4 py-3 text-left tabular">Last Check / Next Trigger</th>
            <th className="table-header px-4 py-3 text-center">Status</th>
            <th className="table-header px-4 py-3 text-center">Actions</th>
          </tr>
        </thead>
        <tbody>
          {rules.map((rule) => (
            <tr key={rule.id} className="table-row">
              <td className="table-cell font-semibold text-slate-700">{rule.name}</td>
              <td className="table-cell text-slate-500 text-xs">{rule.trigger}</td>
              <td className="table-cell">
                <div className="flex items-center gap-1.5">
                  {rule.channels.map((ch) => {
                    const cfg = CHANNEL_ICONS[ch] || {}
                    const Icon = cfg.icon || MessageSquare
                    return (
                      <span
                        key={ch}
                        className={clsx('flex items-center gap-1 text-xs font-medium', cfg.color || 'text-slate-500')}
                        title={ch}
                      >
                        <Icon size={13} />
                        <span className="hidden sm:inline">{ch}</span>
                      </span>
                    )
                  })}
                </div>
              </td>
              <td className="table-cell text-right tabular font-medium text-slate-700">
                {rule.studentsTargeted}
              </td>
              <td className="table-cell tabular">
                <div className="text-xs text-slate-500">
                  <span className="text-slate-400">Last:</span>{' '}
                  {rule.lastRun ? formatDate(rule.lastRun) : 'Daily check'}
                </div>
                <div className="text-xs text-slate-500">
                  <span className="text-slate-400">Next:</span>{' '}
                  {rule.nextRun ? `${formatDate(rule.nextRun)} · 9:00 AM` : 'Daily at 9:00 AM'}
                </div>
              </td>
              <td className="table-cell text-center">
                <StatusBadge status={rule.status} />
              </td>
              <td className="table-cell text-center">
                <div className="flex items-center justify-center gap-1">
                  <button
                    onClick={() => onToggle(rule)}
                    className={clsx(
                      'p-1.5 rounded-lg transition-colors',
                      rule.status === 'Active'
                        ? 'hover:bg-amber-50 text-amber-500 hover:text-amber-700'
                        : 'hover:bg-green-50 text-green-500 hover:text-green-700',
                    )}
                    title={rule.status === 'Active' ? 'Pause rule' : 'Activate rule'}
                  >
                    {rule.status === 'Active' ? <Pause size={14} /> : <Play size={14} />}
                  </button>
                  <button
                    onClick={() => onEdit(rule)}
                    className="p-1.5 rounded-lg hover:bg-blue-50 text-slate-400 hover:text-blue-600 transition-colors"
                    title="Edit rule"
                  >
                    <Edit size={14} />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
