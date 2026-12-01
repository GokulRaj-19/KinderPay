import EmptyState from '../../../shared/components/EmptyState'
import { filterPaymentsForBatch } from '../utils/paymentFilters'
import { formatCurrency } from '../../../shared/utils/formatCurrency'
import { formatDate } from '../../../shared/utils/formatDate'
import { ArrowRight, CreditCard } from 'lucide-react'
import clsx from 'clsx'

export default function PaymentBatchesGrid({
  classes = [],
  batchDetails = {},
  batchesByYear = {},
  academicYears = [],
  selectedYear = 'All',
  records = [],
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
          icon={CreditCard}
          title="No batches found."
          description="Create a batch in Class Details to view payment records by batch."
        />
      </div>
    )
  }

  const renderBatchCard = (cls, metaOverride) => {
    const meta = metaOverride || batchDetails[cls] || {}
    const batchRecords = filterPaymentsForBatch(records, cls, meta)
    const collected = batchRecords.reduce((sum, r) => sum + (r.amount || 0), 0)
    const latestDate = batchRecords[0]?.date || null
    const modes = [...new Set(batchRecords.map((r) => r.channel).filter(Boolean))]

    const hasPayments = batchRecords.length > 0
    const pillLabel = hasPayments
      ? `${batchRecords.length} ${batchRecords.length === 1 ? 'Payment' : 'Payments'}`
      : 'No Payments'

    return (
      <div
        key={`${meta.academicYear || 'default'}-${cls}`}
        className="card p-6 flex flex-col justify-between gap-4 hover:border-slate-300 transition-colors"
      >
        <div className="flex flex-col gap-3">
          {/* Top status pill + Collected total */}
          <div className="flex items-center justify-between gap-2">
            <span
              className={clsx(
                'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium',
                hasPayments
                  ? 'bg-green-50 text-green-700'
                  : 'bg-slate-100 text-slate-600',
              )}
            >
              <span
                className={clsx(
                  'w-1.5 h-1.5 rounded-full',
                  hasPayments ? 'bg-green-500' : 'bg-slate-400',
                )}
              />
              {pillLabel}
            </span>
            <span className="text-xs font-semibold text-green-600 tabular whitespace-nowrap">
              {formatCurrency(collected)} collected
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
            <p>
              Modes:{' '}
              <span className="font-medium text-slate-700">
                {modes.length > 0 ? modes.join(', ') : 'None'}
              </span>
            </p>
            <p className="text-xs text-slate-400 tabular">
              {latestDate ? `Latest payment on ${formatDate(latestDate)}` : 'No transactions recorded yet'}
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
            View Payments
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

          const yearRecords = entries.flatMap(([cls, meta]) =>
            filterPaymentsForBatch(records, cls, meta),
          )
          const yearCollected = yearRecords.reduce(
            (sum, r) => sum + (r.amount || 0),
            0,
          )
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
                    {yearRecords.length}{' '}
                    {yearRecords.length === 1 ? 'Transaction' : 'Transactions'}
                  </span>
                </div>
                <div className="text-xs tabular text-slate-500">
                  Total Collected:{' '}
                  <strong className="text-green-600">
                    {formatCurrency(yearCollected)}
                  </strong>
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
