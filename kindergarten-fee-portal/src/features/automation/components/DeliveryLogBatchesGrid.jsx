import EmptyState from '../../../shared/components/EmptyState'
import { filterLogsForBatch } from '../utils/deliveryLogFilters'
import { ArrowRight, List } from 'lucide-react'
import clsx from 'clsx'

export default function DeliveryLogBatchesGrid({
  classes = [],
  batchDetails = {},
  batchesByYear = {},
  academicYears = [],
  selectedYear = 'All',
  logs = [],
  studentsById = {},
  loading,
  onSelectBatch,
}) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="card p-6 h-48 animate-pulse bg-slate-100" />
        ))}
      </div>
    )
  }

  if (classes.length === 0 && academicYears.length === 0) {
    return (
      <div className="card">
        <EmptyState
          icon={List}
          title="No batches found."
          description="Create a batch in Class Details to view delivery logs by batch."
        />
      </div>
    )
  }

  const renderBatchCard = (cls, metaOverride) => {
    const meta = metaOverride || batchDetails[cls] || {}
    const batchLogs = filterLogsForBatch(logs, studentsById, cls, meta)

    const deliveredCount = batchLogs.filter(
      (l) => l.status === 'Delivered' || l.status === 'Opened' || l.status === 'Sent',
    ).length
    const failedCount = batchLogs.filter((l) => l.status === 'Failed').length
    const waCount = batchLogs.filter((l) => l.channel === 'WhatsApp').length
    const smsCount = batchLogs.filter((l) => l.channel === 'SMS').length
    const emailCount = batchLogs.filter((l) => l.channel === 'Email').length

    let pillLabel = 'All Delivered'
    let pillClass = 'bg-green-50 text-green-700'
    let dotClass = 'bg-green-500'

    if (batchLogs.length === 0) {
      pillLabel = 'No Logs'
      pillClass = 'bg-slate-100 text-slate-600'
      dotClass = 'bg-slate-400'
    } else if (failedCount > 0) {
      pillLabel = `${failedCount} Failed`
      pillClass = 'bg-red-50 text-red-700'
      dotClass = 'bg-red-500'
    }

    return (
      <div
        key={`${meta.academicYear || 'default'}-${cls}`}
        className="card p-6 flex flex-col justify-between gap-4 hover:border-slate-300 transition-colors"
      >
        <div className="flex flex-col gap-3">
          {/* Top status pill + Log count */}
          <div className="flex items-center justify-between gap-2">
            <span
              className={clsx(
                'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium',
                pillClass,
              )}
            >
              <span className={clsx('w-1.5 h-1.5 rounded-full', dotClass)} />
              {pillLabel}
            </span>
            <span className="text-xs font-medium text-slate-400 tabular whitespace-nowrap">
              {batchLogs.length} {batchLogs.length === 1 ? 'Log' : 'Logs'}
            </span>
          </div>

          {/* Batch Name */}
          <div>
            <h3 className="text-lg font-bold text-slate-900 leading-snug">
              {cls}
            </h3>
            {meta.classTeacher && (
              <p className="text-xs text-slate-400 mt-0.5">
                Teacher: {meta.classTeacher}
              </p>
            )}
          </div>

          {/* Details body */}
          <div className="text-sm text-slate-600 leading-relaxed flex flex-col gap-1">
            <p className="tabular">
              WhatsApp: <span className="font-medium text-green-600">{waCount}</span>
              {' · '}SMS: <span className="font-medium text-blue-600">{smsCount}</span>
              {' · '}Email: <span className="font-medium text-purple-600">{emailCount}</span>
            </p>
            <p className="text-xs text-slate-400 tabular">
              Delivered / Sent: {deliveredCount} · Failed: {failedCount}
            </p>
          </div>
        </div>

        {/* Card Footer Action */}
        <div className="flex items-center justify-between pt-1">
          <button
            type="button"
            onClick={() => onSelectBatch(cls, meta)}
            className="btn-brand"
          >
            View Logs
            <ArrowRight size={14} />
          </button>
        </div>
      </div>
    )
  }

  if (academicYears.length > 0) {
    const visibleYears =
      selectedYear && selectedYear !== 'All'
        ? academicYears.filter((y) => y === selectedYear)
        : academicYears

    return (
      <div className="flex flex-col gap-6">
        {visibleYears.map((year, idx) => {
          const yearBatches = batchesByYear[year] || {}
          const entries = Object.entries(yearBatches)
          if (entries.length === 0) return null

          const yearLogs = entries.flatMap(([cls, meta]) =>
            filterLogsForBatch(logs, studentsById, cls, meta),
          )
          const yearDelivered = yearLogs.filter(
            (l) => l.status === 'Delivered' || l.status === 'Opened' || l.status === 'Sent',
          ).length
          const yearFailed = yearLogs.filter((l) => l.status === 'Failed').length
          const isLatest = idx === 0 && selectedYear === 'All'

          return (
            <section
              key={year}
              className="rounded-2xl border border-slate-200/90 bg-slate-50/60 p-5 flex flex-col gap-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200/80">
                <div className="flex items-center gap-2.5">
                  <span
                    className={clsx(
                      'px-3 py-1 rounded-full text-xs font-bold tracking-wide',
                      isLatest
                        ? 'bg-[#0565FF] text-white'
                        : 'bg-slate-200/80 text-slate-700',
                    )}
                  >
                    AY {year}
                  </span>
                  <span className="text-xs font-medium text-slate-500 tabular">
                    {entries.length}{' '}
                    {entries.length === 1 ? 'Batch' : 'Batches'} ·{' '}
                    {yearLogs.length}{' '}
                    {yearLogs.length === 1 ? 'Log' : 'Logs'}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-xs tabular text-slate-500">
                  <span>
                    Delivered:{' '}
                    <strong className="text-green-600">{yearDelivered}</strong>
                  </span>
                  <span>
                    Failed:{' '}
                    <strong
                      className={
                        yearFailed > 0 ? 'text-red-600' : 'text-slate-600'
                      }
                    >
                      {yearFailed}
                    </strong>
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {entries.map(([cls, meta]) => renderBatchCard(cls, meta))}
              </div>
            </section>
          )
        })}
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
      {classes.map((cls) => renderBatchCard(cls))}
    </div>
  )
}
