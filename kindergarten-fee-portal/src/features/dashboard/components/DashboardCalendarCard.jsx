import { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react'
import Modal from '../../../shared/components/Modal'
import { formatCurrency } from '../../../shared/utils/formatCurrency'
import { formatDate } from '../../../shared/utils/formatDate'
import clsx from 'clsx'

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export default function DashboardCalendarCard({ dueDates = [] }) {
  const today = useMemo(() => new Date(), [])
  const [cursor, setCursor] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1),
  )
  const [selectedIso, setSelectedIso] = useState(null)

  const dueMap = useMemo(() => {
    const map = {}
    dueDates.forEach((d) => {
      map[d.date] = d
    })
    return map
  }, [dueDates])

  const year = cursor.getFullYear()
  const month = cursor.getMonth()
  const monthLabel = cursor.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  })

  const firstDayOfWeek = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const todayIso = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`

  const cells = []
  for (let i = 0; i < firstDayOfWeek; i++) cells.push(null)
  for (let d = 1; d <= daysInMonth; d++) cells.push(d)

  const selectedDue = selectedIso ? dueMap[selectedIso] : null

  const changeMonth = (delta) => {
    setSelectedIso(null)
    setCursor(new Date(year, month + delta, 1))
  }

  return (
    <div className="bg-white rounded-xl border border-slate-200/90 p-5 h-full flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between min-h-[28px] mb-2">
          <div className="flex items-center gap-2">
            <CalendarIcon size={15} className="text-[#0B3B75]" />
            <h3 className="text-sm font-semibold text-slate-800">{monthLabel}</h3>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => changeMonth(-1)}
              className="p-1 rounded-lg hover:bg-slate-100 text-slate-500"
              aria-label="Previous month"
            >
              <ChevronLeft size={14} />
            </button>
            <button
              type="button"
              onClick={() => changeMonth(1)}
              className="p-1 rounded-lg hover:bg-slate-100 text-slate-500"
              aria-label="Next month"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-y-1 text-center text-[11px] font-medium text-slate-400 mb-1">
          {WEEKDAYS.map((w) => (
            <span key={w}>{w}</span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-y-1 text-center text-xs tabular">
          {cells.map((day, idx) => {
            if (!day) return <span key={`empty-${idx}`} />
            const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`
            const isToday = iso === todayIso
            const dueInfo = dueMap[iso]
            const dueCount = dueInfo?.count || 0
            const hasDue = dueCount > 0
            const isSelected = iso === selectedIso

            return (
              <button
                key={iso}
                type="button"
                onClick={() => hasDue && setSelectedIso(iso)}
                className={clsx(
                  'relative mx-auto w-7 h-7 rounded-full flex items-center justify-center transition-colors',
                  isToday
                    ? 'bg-[#0B3B75] text-white font-bold'
                    : isSelected
                      ? 'bg-rose-100 text-rose-700 font-bold ring-1 ring-rose-300'
                      : hasDue
                        ? 'bg-rose-50/70 text-slate-800 font-semibold hover:bg-rose-100 cursor-pointer'
                        : 'text-slate-600 cursor-default',
                )}
                title={hasDue ? `${dueCount} student(s) due · ${formatCurrency(dueInfo.amount)}` : undefined}
              >
                {day}
                {hasDue && dueCount === 1 && !isToday && (
                  <span className="absolute bottom-0.5 w-1 h-1 rounded-full bg-red-500" />
                )}
                {hasDue && dueCount > 1 && (
                  <span className="absolute -top-1 -right-1 min-w-[14px] h-[14px] px-0.5 rounded-full bg-rose-600 text-white text-[9px] font-bold leading-[14px] text-center">
                    {dueCount}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* Fixed single-line footer */}
      <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] min-h-[24px]">
        <span className="text-slate-400 truncate">
          Click any marked date to view dues
        </span>
      </div>

      {/* Modal for inspecting 1 or multiple dues on a date without covering the calendar */}
      <Modal
        isOpen={!!selectedDue}
        onClose={() => setSelectedIso(null)}
        title={
          selectedDue
            ? `Due on ${formatDate(selectedIso)} (${selectedDue.count} student${selectedDue.count === 1 ? '' : 's'})`
            : 'Due Details'
        }
        size="md"
        footer={
          <div className="flex items-center justify-between w-full">
            <span className="text-xs font-semibold text-slate-700 tabular">
              Total Due: {formatCurrency(selectedDue?.amount || 0)}
            </span>
            <div className="flex items-center gap-2">
              <Link
                to={selectedIso ? `/defaulters?dueDate=${selectedIso}` : '/defaulters'}
                onClick={() => setSelectedIso(null)}
                className="btn-outline"
              >
                Open Defaulters
              </Link>
              <button
                type="button"
                onClick={() => setSelectedIso(null)}
                className="btn-brand"
              >
                Close
              </button>
            </div>
          </div>
        }
      >
        <div className="flex flex-col gap-2 max-h-72 overflow-y-auto pr-1">
          {(selectedDue?.students || []).map((st) => (
            <div
              key={st.id}
              className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50/70"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-slate-800 truncate">{st.name}</p>
                <p className="text-xs text-slate-400 tabular">
                  {st.id} · {st.class}
                </p>
              </div>
              <span className="text-sm font-bold text-rose-600 tabular shrink-0">
                {formatCurrency(st.amountDue)}
              </span>
            </div>
          ))}
        </div>
      </Modal>
    </div>
  )
}
