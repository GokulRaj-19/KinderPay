import { useState, useEffect, useCallback } from 'react'
import { Search, RefreshCw, Download, X } from 'lucide-react'
import { dashboardApi } from '../../../services/api/dashboardApi'
import { defaultersApi } from '../../../services/api/defaultersApi'
import { exportPdf } from '../../../shared/utils/exportPdf'
import { onDataChanged } from '../../../shared/utils/dataSync'
import { useDebounce } from '../../../shared/hooks/useDebounce'
import KpiSummaryGrid from '../components/KpiSummaryGrid'
import MonthlyCollectionTrendCard from '../components/MonthlyCollectionTrendCard'
import FeeStatusDonutCard from '../components/FeeStatusDonutCard'
import DashboardCalendarCard from '../components/DashboardCalendarCard'
import ClassCollectionBreakdown from '../components/ClassCollectionBreakdown'
import PriorityDefaultersCard from '../components/PriorityDefaultersCard'
import ReminderPipelineCard from '../components/ReminderPipelineCard'
import SendReminderModal from '../../defaulters/components/SendReminderModal'
import toast from 'react-hot-toast'
import clsx from 'clsx'

export default function DashboardPage() {
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [year, setYear] = useState('All')
  const [cls, setCls] = useState('All')
  const [statusFilter, setStatusFilter] = useState('all')
  const [months, setMonths] = useState(6)
  const [search, setSearch] = useState('')
  const [reminderModal, setReminderModal] = useState({ open: false, students: [] })
  const debouncedSearch = useDebounce(search, 300)

  const fetchSummary = useCallback(async () => {
    setLoading(true)
    try {
      const res = await dashboardApi.getSummary({
        year,
        class: cls,
        status: statusFilter,
        months,
        search: debouncedSearch,
      })
      setSummary(res)
    } finally {
      setLoading(false)
    }
  }, [year, cls, statusFilter, months, debouncedSearch])

  useEffect(() => {
    fetchSummary()
  }, [fetchSummary])

  // Auto-sync immediately when any section updates data (same tab or another tab), on focus, and every 30s
  useEffect(() => {
    const unsubscribe = onDataChanged(() => {
      fetchSummary()
    })
    const onFocus = () => fetchSummary()
    const onVisibility = () => {
      if (document.visibilityState === 'visible') fetchSummary()
    }
    window.addEventListener('focus', onFocus)
    document.addEventListener('visibilitychange', onVisibility)
    const timer = setInterval(fetchSummary, 30000)
    return () => {
      unsubscribe()
      window.removeEventListener('focus', onFocus)
      document.removeEventListener('visibilitychange', onVisibility)
      clearInterval(timer)
    }
  }, [fetchSummary])

  const handleExportPdf = () => {
    const rows = summary?.classBreakdown || []
    if (rows.length === 0) {
      toast.error('No class summary data to export.')
      return
    }
    exportPdf(
      rows,
      'dashboard-summary',
      ['class', 'students', 'totalFee', 'collected', 'outstanding', 'collectionPct'],
      { title: `Fee Management Summary (${year === 'All' ? 'All Years' : `AY ${year}`})` },
    )
    toast.success('Exported dashboard summary to PDF')
  }

  const availableYears = summary?.filters?.availableYears || []
  const availableClasses = summary?.filters?.availableClasses || []
  const hasActiveFilters =
    year !== 'All' || cls !== 'All' || statusFilter !== 'all' || search.trim() !== ''

  const clearAllFilters = () => {
    setYear('All')
    setCls('All')
    setStatusFilter('all')
    setSearch('')
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Header & Dynamic Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Fee Management Dashboard</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Monitor fee collection, outstanding, defaulters and reminders
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search
              size={14}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student by name or ID…"
              className="input pl-8 w-56 text-xs"
            />
          </div>

          <select
            value={year}
            onChange={(e) => setYear(e.target.value)}
            className="input w-32 text-xs"
            aria-label="Filter by academic year"
          >
            <option value="All">All Years</option>
            {availableYears.map((yr) => (
              <option key={yr} value={yr}>
                AY {yr}
              </option>
            ))}
          </select>

          <select
            value={cls}
            onChange={(e) => setCls(e.target.value)}
            className="input w-32 text-xs"
            aria-label="Filter by class"
          >
            <option value="All">All Classes</option>
            {availableClasses.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={fetchSummary}
            disabled={loading}
            className="btn-outline"
            title="Refresh metrics"
          >
            <RefreshCw size={14} className={clsx(loading && 'animate-spin')} />
          </button>

          <button type="button" onClick={handleExportPdf} className="btn-outline">
            <Download size={14} />
            Export PDF
          </button>
        </div>
      </div>

      {/* Active Cross-Filter Chips */}
      {hasActiveFilters && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-400 font-medium">Active filters:</span>
          {year !== 'All' && (
            <button
              type="button"
              onClick={() => setYear('All')}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-50 text-[#0565FF] font-semibold"
            >
              AY {year} <X size={12} />
            </button>
          )}
          {cls !== 'All' && (
            <button
              type="button"
              onClick={() => setCls('All')}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-50 text-[#0565FF] font-semibold"
            >
              Class: {cls} <X size={12} />
            </button>
          )}
          {statusFilter !== 'all' && (
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 font-semibold capitalize"
            >
              Status: {statusFilter} <X size={12} />
            </button>
          )}
          {search.trim() !== '' && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-semibold"
            >
              Search: &ldquo;{search.trim()}&rdquo; <X size={12} />
            </button>
          )}
          <button
            type="button"
            onClick={clearAllFilters}
            className="text-slate-500 hover:text-slate-800 underline ml-1"
          >
            Clear all
          </button>
        </div>
      )}

      {/* Top Row: 4 KPI Cards */}
      <KpiSummaryGrid kpi={summary?.kpi} />

      {/* Middle Row: Monthly Trend (6) + Donut (3) + Calendar (3) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-12 xl:col-span-6">
          <MonthlyCollectionTrendCard
            data={summary?.monthlyTrend || []}
            months={months}
            onMonthsChange={setMonths}
          />
        </div>
        <div className="lg:col-span-6 xl:col-span-3">
          <FeeStatusDonutCard
            distribution={summary?.statusDistribution}
            statusFilter={statusFilter}
            onStatusChange={setStatusFilter}
          />
        </div>
        <div className="lg:col-span-6 xl:col-span-3">
          <DashboardCalendarCard dueDates={summary?.dueDates || []} />
        </div>
      </div>

      {/* Row 3: Class Collection (7) + Fee Reminders (5) — balanced, zero horizontal scroll */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-7">
          <ClassCollectionBreakdown
            data={summary?.classBreakdown || []}
            selectedClass={cls}
            onSelectClass={setCls}
          />
        </div>
        <div className="lg:col-span-5">
          <ReminderPipelineCard summary={summary?.remindersSummary} />
        </div>
      </div>

      {/* Row 4: Full-Width Defaulters Table */}
      <PriorityDefaultersCard
        data={summary?.priorityDefaulters || []}
        overdueCount={summary?.kpi?.overdueCount ?? 0}
        totalOutstanding={summary?.kpi?.totalOutstanding ?? 0}
        onSendReminder={(st) => setReminderModal({ open: true, students: [st] })}
      />

      <SendReminderModal
        isOpen={reminderModal.open}
        onClose={() => setReminderModal({ open: false, students: [] })}
        students={reminderModal.students}
        onSend={async (payload) => {
          await defaultersApi.bulkSendReminder(payload)
          toast.success(`Reminder sent to ${payload.studentIds.length} student(s)!`)
          fetchSummary()
        }}
      />
    </div>
  )
}
