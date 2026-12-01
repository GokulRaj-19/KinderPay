import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CreditCard } from 'lucide-react'
import clsx from 'clsx'

export default function FeeStatusDonutCard({
  distribution,
  statusFilter = 'all',
  onStatusChange,
}) {
  const [hovered, setHovered] = useState(null)

  const total = distribution?.totalStudents || 0
  const paidCount = distribution?.paidCount || 0
  const outstandingCount = distribution?.outstandingCount || 0
  const paidPct = distribution?.paidPct ?? 0
  const outstandingPct = distribution?.outstandingPct ?? 0

  const radius = 42
  const circumference = 2 * Math.PI * radius
  const paidDash = (paidPct / 100) * circumference

  const activeSlice = hovered || (statusFilter !== 'all' ? statusFilter : null)

  const toggleStatus = (target) => {
    if (!onStatusChange) return
    onStatusChange(statusFilter === target ? 'all' : target)
  }

  const centerPrimary =
    activeSlice === 'paid'
      ? `${paidPct}%`
      : activeSlice === 'outstanding'
        ? `${outstandingPct}%`
        : String(total)

  const centerSecondary =
    activeSlice === 'paid'
      ? `${paidCount} Paid`
      : activeSlice === 'outstanding'
        ? `${outstandingCount} Due`
        : 'Students'

  return (
    <div className="bg-white rounded-xl border border-slate-200/90 p-5 h-full flex flex-col justify-between">
      <div className="flex items-center justify-between gap-2 min-h-[28px] mb-2">
        <div className="flex items-center gap-2">
          <CreditCard size={16} className="text-[#0B3B75]" />
          <h3 className="text-sm font-semibold text-slate-800">Fee Status</h3>
        </div>
        {statusFilter !== 'all' && onStatusChange && (
          <button
            type="button"
            onClick={() => onStatusChange('all')}
            className="text-[11px] font-semibold text-[#0565FF] hover:underline"
          >
            Reset
          </button>
        )}
      </div>

      {/* Centered Donut */}
      <div className="flex flex-col items-center justify-center gap-3 my-auto py-1">
        <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
          <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90 overflow-visible">
            <circle
              cx="60"
              cy="60"
              r={radius}
              fill="none"
              stroke="#F59E0B"
              strokeWidth={activeSlice === 'outstanding' ? 20 : 16}
              opacity={activeSlice === 'paid' ? 0.28 : 1}
              className="cursor-pointer transition-all duration-200"
              onMouseEnter={() => setHovered('outstanding')}
              onMouseLeave={() => setHovered(null)}
              onClick={() => toggleStatus('outstanding')}
            />
            <circle
              cx="60"
              cy="60"
              r={radius}
              fill="none"
              stroke="#0B5ED7"
              strokeWidth={activeSlice === 'paid' ? 20 : 16}
              strokeDasharray={`${paidDash} ${circumference}`}
              strokeLinecap="butt"
              opacity={activeSlice === 'outstanding' ? 0.28 : 1}
              className="cursor-pointer transition-all duration-200"
              onMouseEnter={() => setHovered('paid')}
              onMouseLeave={() => setHovered(null)}
              onClick={() => toggleStatus('paid')}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
            <span className="text-lg font-bold text-slate-900 tabular leading-none">
              {centerPrimary}
            </span>
            <span className="text-[11px] text-slate-500 mt-0.5 font-medium">
              {centerSecondary}
            </span>
          </div>
        </div>

        {/* Equal 2-column Legend (zero text clipping) */}
        <div className="grid grid-cols-2 gap-2 w-full">
          <button
            type="button"
            onMouseEnter={() => setHovered('paid')}
            onMouseLeave={() => setHovered(null)}
            onClick={() => toggleStatus('paid')}
            className={clsx(
              'flex items-center gap-2 text-left px-2.5 py-2 rounded-xl border transition-all min-w-0',
              activeSlice === 'paid'
                ? 'bg-blue-50 border-blue-200 shadow-xs'
                : 'bg-slate-50/70 border-slate-100 hover:bg-slate-100/70',
            )}
          >
            <span className="w-2.5 h-2.5 rounded-xs bg-[#0B5ED7] shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-700">Paid</p>
              <p className="text-[11px] text-slate-500 tabular whitespace-nowrap">
                {paidCount} ({Math.round(paidPct)}%)
              </p>
            </div>
          </button>

          <button
            type="button"
            onMouseEnter={() => setHovered('outstanding')}
            onMouseLeave={() => setHovered(null)}
            onClick={() => toggleStatus('outstanding')}
            className={clsx(
              'flex items-center gap-2 text-left px-2.5 py-2 rounded-xl border transition-all min-w-0',
              activeSlice === 'outstanding'
                ? 'bg-amber-50 border-amber-200 shadow-xs'
                : 'bg-slate-50/70 border-slate-100 hover:bg-slate-100/70',
            )}
          >
            <span className="w-2.5 h-2.5 rounded-xs bg-[#F59E0B] shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-700">Due</p>
              <p className="text-[11px] text-slate-500 tabular whitespace-nowrap">
                {outstandingCount} ({Math.round(outstandingPct)}%)
              </p>
            </div>
          </button>
        </div>
      </div>

      <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] min-h-[24px]">
        <span className="text-slate-400">
          {statusFilter === 'all'
            ? 'Hover or click slice to filter'
            : `Filtered: ${statusFilter === 'paid' ? 'Paid' : 'Outstanding'}`}
        </span>
        {statusFilter !== 'all' && (
          <Link
            to={statusFilter === 'paid' ? '/payments' : '/defaulters'}
            className="font-semibold text-[#0565FF] hover:underline"
          >
            Open {statusFilter === 'paid' ? 'Payments' : 'Defaulters'} →
          </Link>
        )}
      </div>
    </div>
  )
}
