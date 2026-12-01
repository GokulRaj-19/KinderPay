import { Search, X } from 'lucide-react'
import { useDebounce } from '../../../shared/hooks/useDebounce'
import { useClasses } from '../../../shared/hooks/useClasses'
import { useEffect, useState } from 'react'
import clsx from 'clsx'

const STATUS_OPTIONS = ['All Statuses', 'Overdue', 'Due Soon', 'Upcoming']

export default function DefaulterFilters({ onFilterChange }) {
  const { classes, batchDetails, batchesByYear, academicYears } = useClasses()
  const [yearFilter, setYearFilter] = useState('All')
  const yearBatches =
    yearFilter === 'All'
      ? classes
      : Object.keys(batchesByYear[yearFilter] || {})
  const classTabs = ['All', ...yearBatches]
  const [search, setSearch] = useState('')
  const [classFilter, setClassFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All Statuses')
  const debouncedSearch = useDebounce(search, 350)

  useEffect(() => {
    const meta =
      yearFilter !== 'All'
        ? batchesByYear[yearFilter]?.[classFilter]
        : batchDetails[classFilter]
    onFilterChange({
      search: debouncedSearch,
      class:
        classFilter === 'All'
          ? ''
          : meta?.standard || classFilter,
      section:
        classFilter === 'All' ? '' : meta?.section || '',
      academicYear: yearFilter === 'All' ? '' : yearFilter,
      status: statusFilter === 'All Statuses' ? '' : statusFilter,
    })
  }, [
    debouncedSearch,
    classFilter,
    yearFilter,
    statusFilter,
    batchDetails,
    batchesByYear,
    onFilterChange,
  ])

  const hasFilters =
    search ||
    yearFilter !== 'All' ||
    classFilter !== 'All' ||
    statusFilter !== 'All Statuses'

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      {/* Section / Batch Tabs */}
      <div className="flex items-center gap-1 bg-gray-100 rounded-xl p-1">
        {classTabs.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setClassFilter(tab)}
            className={clsx(
              'px-4 py-1.5 rounded-lg text-sm font-medium transition-all',
              classFilter === tab
                ? 'bg-white text-[#0565FF] shadow-sm font-semibold'
                : 'text-slate-500 hover:text-slate-700',
            )}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Search, Year & Status */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-xl px-3 py-2 w-60 focus-within:border-[#0565FF] transition-colors">
          <Search size={15} className="text-slate-400 shrink-0" />
          <input
            type="text"
            placeholder="Search student, ID, parent…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-transparent text-sm text-slate-700 placeholder-slate-400 outline-none w-full"
          />
          {search && (
            <button onClick={() => setSearch('')} className="text-slate-400 hover:text-slate-600">
              <X size={13} />
            </button>
          )}
        </div>

        {academicYears.length > 0 && (
          <select
            value={yearFilter}
            onChange={(e) => {
              setYearFilter(e.target.value)
              setClassFilter('All')
            }}
            className="select !w-auto min-w-[125px] py-2 px-3 text-sm bg-white border border-gray-200 rounded-xl"
          >
            <option value="All">All Years</option>
            {academicYears.map((yr) => (
              <option key={yr} value={yr}>
                AY {yr}
              </option>
            ))}
          </select>
        )}

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="select !w-auto min-w-[140px] py-2 px-3 text-sm bg-white border border-gray-200 rounded-xl"
        >
          {STATUS_OPTIONS.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>

        {hasFilters && (
          <button
            onClick={() => {
              setSearch('')
              setYearFilter('All')
              setClassFilter('All')
              setStatusFilter('All Statuses')
            }}
            className="btn-ghost text-xs text-slate-500 hover:text-red-500"
          >
            <X size={13} />
            Clear filters
          </button>
        )}
      </div>
    </div>
  )
}
