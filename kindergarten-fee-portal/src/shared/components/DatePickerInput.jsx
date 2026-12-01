import { useState, useEffect, useRef } from 'react'
import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react'
import clsx from 'clsx'

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

function isoToDisplay(iso) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return ''
  const [y, m, d] = iso.split('-')
  return `${d}-${m}-${y}`
}

function displayToIso(display) {
  const match = display.trim().match(/^(\d{2})-(\d{2})-(\d{4})$/)
  if (!match) return ''
  const [, d, m, y] = match
  const day = Number(d)
  const month = Number(m)
  const year = Number(y)
  if (month < 1 || month > 12 || day < 1 || day > 31) return ''
  const dt = new Date(year, month - 1, day)
  if (
    dt.getFullYear() !== year ||
    dt.getMonth() !== month - 1 ||
    dt.getDate() !== day
  ) {
    return ''
  }
  return `${y}-${m}-${d}`
}

export default function DatePickerInput({
  value = '',
  onChange,
  placeholder = 'DD-MM-YYYY',
  maxDate,
  error,
}) {
  const [text, setText] = useState(() => isoToDisplay(value))
  const [open, setOpen] = useState(false)
  const wrapperRef = useRef(null)

  const initialDate = value && /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Date(`${value}T00:00:00`)
    : new Date()
  const [viewYear, setViewYear] = useState(initialDate.getFullYear())
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth())

  useEffect(() => {
    setText(isoToDisplay(value))
    if (value && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
      const [y, m] = value.split('-').map(Number)
      setViewYear(y)
      setViewMonth(m - 1)
    }
  }, [value])

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    if (open) document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [open])

  const emit = (isoVal) => {
    onChange?.({ target: { value: isoVal } })
  }

  const handleTextChange = (e) => {
    const digits = e.target.value.replace(/[^\d]/g, '').slice(0, 8)
    let formatted = digits
    if (digits.length > 4) {
      formatted = `${digits.slice(0, 2)}-${digits.slice(2, 4)}-${digits.slice(4)}`
    } else if (digits.length > 2) {
      formatted = `${digits.slice(0, 2)}-${digits.slice(2)}`
    }
    setText(formatted)

    if (digits.length === 0) {
      emit('')
    } else if (digits.length === 8) {
      const iso = displayToIso(formatted)
      if (iso) {
        emit(iso)
      }
    }
  }

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate()
  const firstWeekday = new Date(viewYear, viewMonth, 1).getDay()
  const currentYear = new Date().getFullYear()
  const years = Array.from({ length: 40 }, (_, i) => currentYear + 5 - i)
  const todayIso = new Date().toISOString().split('T')[0]

  const selectDay = (day) => {
    const mStr = String(viewMonth + 1).padStart(2, '0')
    const dStr = String(day).padStart(2, '0')
    const iso = `${viewYear}-${mStr}-${dStr}`
    if (maxDate && iso > maxDate) return
    setText(`${dStr}-${mStr}-${viewYear}`)
    emit(iso)
    setOpen(false)
  }

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11)
      setViewYear((y) => y - 1)
    } else {
      setViewMonth((m) => m - 1)
    }
  }

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0)
      setViewYear((y) => y + 1)
    } else {
      setViewMonth((m) => m + 1)
    }
  }

  return (
    <div ref={wrapperRef} className="relative">
      <div
        className={clsx(
          'input flex items-center gap-2 pr-2',
          error && 'border-red-400 ring-red-200',
        )}
      >
        <input
          type="text"
          value={text}
          onChange={handleTextChange}
          placeholder={placeholder}
          autoComplete="off"
          maxLength={10}
          className="bg-transparent outline-none w-full text-sm text-slate-700 placeholder-slate-400 tabular"
        />
        {text && (
          <button
            type="button"
            onClick={() => {
              setText('')
              emit('')
            }}
            className="p-0.5 text-slate-400 hover:text-slate-600"
            title="Clear date"
          >
            <X size={13} />
          </button>
        )}
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          className="p-1 rounded-md text-slate-400 hover:text-[#0565FF] hover:bg-slate-100 transition-colors"
          title="Open calendar"
        >
          <Calendar size={15} />
        </button>
      </div>

      {open && (
        <div className="absolute left-0 mt-1.5 w-72 bg-white rounded-xl border border-slate-200 shadow-xl p-3 z-50">
          {/* Month / Year quick selectors */}
          <div className="flex items-center justify-between gap-1.5 mb-2.5">
            <button
              type="button"
              onClick={prevMonth}
              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
            >
              <ChevronLeft size={15} />
            </button>
            <div className="flex items-center gap-1.5 flex-1 justify-center">
              <select
                value={viewMonth}
                onChange={(e) => setViewMonth(Number(e.target.value))}
                className="text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 outline-none"
              >
                {MONTHS.map((m, idx) => (
                  <option key={m} value={idx}>
                    {m}
                  </option>
                ))}
              </select>
              <select
                value={viewYear}
                onChange={(e) => setViewYear(Number(e.target.value))}
                className="text-xs font-semibold text-slate-700 bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 outline-none tabular"
              >
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              onClick={nextMonth}
              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500"
            >
              <ChevronRight size={15} />
            </button>
          </div>

          {/* Weekday labels */}
          <div className="grid grid-cols-7 text-center text-[10px] font-semibold text-slate-400 mb-1">
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          {/* Days grid */}
          <div className="grid grid-cols-7 gap-0.5 text-center text-xs tabular">
            {Array.from({ length: firstWeekday }).map((_, i) => (
              <div key={`empty-${i}`} />
            ))}
            {Array.from({ length: daysInMonth }, (_, i) => {
              const day = i + 1
              const mStr = String(viewMonth + 1).padStart(2, '0')
              const dStr = String(day).padStart(2, '0')
              const iso = `${viewYear}-${mStr}-${dStr}`
              const isSelected = value === iso
              const isToday = todayIso === iso
              const disabled = Boolean(maxDate && iso > maxDate)

              return (
                <button
                  key={day}
                  type="button"
                  disabled={disabled}
                  onClick={() => selectDay(day)}
                  className={clsx(
                    'py-1.5 rounded-lg font-medium transition-colors',
                    isSelected
                      ? 'bg-[#0565FF] text-white font-semibold'
                      : isToday
                        ? 'bg-[#EFF6FF] text-[#0565FF] font-semibold'
                        : 'text-slate-700 hover:bg-slate-100',
                    disabled && 'opacity-30 cursor-not-allowed hover:bg-transparent',
                  )}
                >
                  {day}
                </button>
              )
            })}
          </div>

          {/* Footer shortcuts */}
          <div className="flex items-center justify-between pt-2 mt-2 border-t border-slate-100 text-xs">
            <button
              type="button"
              onClick={() => {
                if (!maxDate || todayIso <= maxDate) {
                  setText(isoToDisplay(todayIso))
                  emit(todayIso)
                  setOpen(false)
                }
              }}
              className="text-[#0565FF] font-medium hover:underline"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => {
                setText('')
                emit('')
                setOpen(false)
              }}
              className="text-slate-400 hover:text-slate-600"
            >
              Clear
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
