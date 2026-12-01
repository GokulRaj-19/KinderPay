import { Link } from 'react-router-dom'
import { Bell, Mail, Clock, CheckCircle2 } from 'lucide-react'

export default function ReminderPipelineCard({ summary }) {
  const overdueReminders = summary?.overdueReminders ?? 0
  const dueSoonReminders = summary?.dueSoonReminders ?? 0
  const totalRemindersSent = summary?.totalRemindersSent ?? 0

  const rows = [
    {
      label: 'Overdue Reminders',
      value: overdueReminders,
      icon: Mail,
      iconColor: 'text-[#0565FF]',
      bg: 'bg-blue-50/70 border-blue-100',
    },
    {
      label: 'Due Soon Reminders',
      value: dueSoonReminders,
      icon: Clock,
      iconColor: 'text-amber-600',
      bg: 'bg-amber-50/70 border-amber-100',
    },
    {
      label: 'Total Reminders Sent',
      value: totalRemindersSent,
      icon: CheckCircle2,
      iconColor: 'text-emerald-600',
      bg: 'bg-emerald-50/70 border-emerald-100',
    },
  ]

  return (
    <div className="bg-white rounded-xl border border-slate-200/90 p-5 h-full flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between gap-2 min-h-[28px] mb-3">
          <div className="flex items-center gap-2">
            <Bell size={16} className="text-[#0B3B75]" />
            <h3 className="text-sm font-semibold text-slate-800">Fee Reminders</h3>
          </div>
          <Link
            to="/automation?tab=logs"
            className="text-xs text-[#0565FF] font-medium hover:underline"
          >
            Logs
          </Link>
        </div>

        <div className="flex flex-col gap-2.5">
          {rows.map(({ label, value, icon: Icon, iconColor, bg }) => (
            <Link
              key={label}
              to="/automation?tab=logs"
              className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border transition-colors hover:border-slate-300 ${bg}`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Icon size={16} className={`${iconColor} shrink-0`} />
                <span className="text-xs font-semibold text-slate-700 truncate">{label}</span>
              </div>
              <span className="text-base font-bold text-slate-900 tabular">{value}</span>
            </Link>
          ))}
        </div>
      </div>

      <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
        <span>
          {summary?.queuedCount > 0
            ? `${summary.queuedCount} queued (1/min)`
            : 'Email & SMS paced at 1/min'}
        </span>
        <Link to="/automation" className="text-[#0565FF] font-medium hover:underline">
          Manage Rules →
        </Link>
      </div>
    </div>
  )
}
