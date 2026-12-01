import EmptyState from '../../../shared/components/EmptyState'
import { formatCurrency } from '../../../shared/utils/formatCurrency'
import { BookOpen, ArrowRight, Plus, Pencil, Trash2 } from 'lucide-react'
import clsx from 'clsx'

export default function ClassesCardGrid({
  classes = [],
  batchDetails = {},
  batchesByYear = {},
  academicYears = [],
  selectedYear = 'All',
  students = [],
  loading,
  onSelectClass,
  onAddStudent,
  onEditBatch,
  onDeleteBatch,
}) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="card p-6 h-52 animate-pulse bg-slate-100" />
        ))}
      </div>
    )
  }

  if (classes.length === 0) {
    return (
      <div className="card">
        <EmptyState
          icon={BookOpen}
          title="No classes configured."
          description="Click the edit button next to the class tabs to add classes."
        />
      </div>
    )
  }

  const matchesAcademicYear = (student, academicYear) => {
    if (!academicYear || academicYear === 'Unassigned') return true
    const yrMatch = academicYear.match(/^(\d{4})/)
    if (!yrMatch) return true
    const startYear = Number(yrMatch[1])
    const enrolled = student.enrolledOn || ''
    if (!enrolled) return true
    const [y, m] = enrolled.split('-').map(Number)
    if (!y || !m) return true
    // Indian academic year runs April (startYear) to March (startYear + 1)
    return (y === startYear && m >= 4) || (y === startYear + 1 && m <= 3)
  }

  const renderBatchCard = (cls, metaOverride) => {
    const meta = metaOverride || batchDetails[cls] || {}
    const classStudents = students.filter(
      (s) =>
        (s.class === cls || `${s.class}-${s.section}` === cls) &&
        matchesAcademicYear(s, meta.academicYear),
    )
    const sections = [
      ...new Set(classStudents.map((s) => `${s.class}-${s.section}`)),
    ].sort()
    const totalFee = classStudents.reduce(
      (sum, s) => sum + (s.totalFeeAnnual || 0),
      0,
    )
    const totalPaid = classStudents.reduce(
      (sum, s) => sum + (s.totalPaid || 0),
      0,
    )
    const totalDue = classStudents.reduce(
      (sum, s) => sum + (s.outstanding || 0),
      0,
    )
    const overdueCount = classStudents.filter(
      (s) => s.feeStatus === 'Overdue',
    ).length
    const dueSoonCount = classStudents.filter(
      (s) => s.feeStatus === 'Due Soon',
    ).length
    const paidCount = classStudents.filter(
      (s) => s.feeStatus === 'Paid',
    ).length

    let pillLabel = 'All Paid'
    let pillClass = 'bg-green-50 text-green-700'
    let dotClass = 'bg-green-500'

    if (classStudents.length === 0) {
      pillLabel = 'No Students'
      pillClass = 'bg-slate-100 text-slate-600'
      dotClass = 'bg-slate-400'
    } else if (overdueCount > 0) {
      pillLabel = `${overdueCount} Overdue`
      pillClass = 'bg-red-50 text-red-700'
      dotClass = 'bg-red-500'
    } else if (dueSoonCount > 0) {
      pillLabel = `${dueSoonCount} Due Soon`
      pillClass = 'bg-amber-50 text-amber-700'
      dotClass = 'bg-amber-500'
    } else if (totalDue > 0) {
      pillLabel = 'Pending'
      pillClass = 'bg-amber-50 text-amber-700'
      dotClass = 'bg-amber-500'
    }

    return (
      <div
        key={`${meta.academicYear || 'default'}-${cls}`}
        className="card p-6 flex flex-col justify-between gap-4 hover:border-slate-300 transition-colors"
      >
        <div className="flex flex-col gap-3">
          {/* Top status pill + Student count */}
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
              {classStudents.length}
              {meta.capacity ? ` / ${meta.capacity}` : ''}{' '}
              {classStudents.length === 1 ? 'Student' : 'Students'}
            </span>
          </div>

          {/* Class Name */}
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
              Sections:{' '}
              <span className="font-medium text-slate-700">
                {sections.length > 0
                  ? sections.join(', ')
                  : meta.section
                    ? `${meta.standard || cls}-${meta.section}`
                    : 'None'}
              </span>
            </p>
            <p className="tabular">
              Total Fee:{' '}
              <span className="font-medium text-slate-700">
                {formatCurrency(totalFee)}
              </span>
              {' · '}Collected:{' '}
              <span className="font-medium text-green-600">
                {formatCurrency(totalPaid)}
              </span>
              {' · '}Due:{' '}
              <span
                className={clsx(
                  'font-semibold',
                  totalDue > 0 ? 'text-red-600' : 'text-green-600',
                )}
              >
                {formatCurrency(totalDue)}
              </span>
            </p>
            <p className="text-xs text-slate-400 tabular">
              Paid: {paidCount} · Due Soon: {dueSoonCount} · Overdue:{' '}
              {overdueCount}
            </p>
          </div>
        </div>

        {/* Card Footer Action */}
        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            onClick={() => onSelectClass(cls, meta)}
            className="btn-brand"
          >
            View Students
            <ArrowRight size={14} />
          </button>
          <div className="flex items-center gap-2">
            {onAddStudent && (
              <button
                onClick={() => onAddStudent(cls, meta)}
                className="btn-outline"
              >
                <Plus size={14} />
                Add Student
              </button>
            )}
            {onEditBatch && (
              <button
                onClick={() => onEditBatch(cls, meta)}
                className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:text-[#0565FF] hover:border-[#0565FF]/40 transition-colors"
                title={`Edit ${cls}`}
              >
                <Pencil size={15} />
              </button>
            )}
            {onDeleteBatch && (
              <button
                onClick={() => onDeleteBatch(cls, meta, classStudents)}
                className="p-2 rounded-lg border border-slate-200 text-slate-400 hover:text-red-500 hover:border-red-200 hover:bg-red-50 transition-colors"
                title={`Delete ${cls}`}
              >
                <Trash2 size={15} />
              </button>
            )}
          </div>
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

          const yearStudents = students.filter((s) =>
            entries.some(
              ([cls]) =>
                (s.class === cls || `${s.class}-${s.section}` === cls) &&
                matchesAcademicYear(s, year),
            ),
          )
          const yearDue = yearStudents.reduce(
            (sum, s) => sum + (s.outstanding || 0),
            0,
          )
          const yearCollected = yearStudents.reduce(
            (sum, s) => sum + (s.totalPaid || 0),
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
                    {yearStudents.length}{' '}
                    {yearStudents.length === 1 ? 'Student' : 'Students'}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-xs tabular text-slate-500">
                  <span>
                    Collected:{' '}
                    <strong className="text-green-600">
                      {formatCurrency(yearCollected)}
                    </strong>
                  </span>
                  <span>
                    Due:{' '}
                    <strong
                      className={
                        yearDue > 0 ? 'text-red-600' : 'text-green-600'
                      }
                    >
                      {formatCurrency(yearDue)}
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
