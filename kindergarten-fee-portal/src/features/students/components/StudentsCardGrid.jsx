import StatusBadge from '../../../shared/components/StatusBadge'
import EmptyState from '../../../shared/components/EmptyState'
import { formatCurrency } from '../../../shared/utils/formatCurrency'
import { formatDate } from '../../../shared/utils/formatDate'
import { Trash2, Users } from 'lucide-react'
import clsx from 'clsx'

export default function StudentsCardGrid({ data = [], loading, onEdit, onDelete }) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="card p-6 h-52 animate-pulse bg-slate-100" />
        ))}
      </div>
    )
  }

  if (data.length === 0) {
    return (
      <div className="card">
        <EmptyState
          icon={Users}
          title="No students found. Add your first student!"
          description="Try adjusting your class tab or search query."
        />
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
      {data.map((student) => (
        <div
          key={student.id}
          className="card p-6 flex flex-col justify-between gap-4 hover:border-slate-300 transition-colors"
        >
          <div className="flex flex-col gap-3">
            {/* Top status pill + Class / ID */}
            <div className="flex items-center justify-between gap-2">
              <StatusBadge status={student.feeStatus} />
              <span className="text-xs font-medium text-slate-400 tabular whitespace-nowrap">
                {student.class}-{student.section} · {student.id}
              </span>
            </div>

            {/* Student Name (card heading) */}
            <h3 className="text-lg font-bold text-slate-900 leading-snug">
              {student.name}
            </h3>

            {/* Details body */}
            <div className="text-sm text-slate-600 leading-relaxed flex flex-col gap-1">
              <p>
                Parent: <span className="font-medium text-slate-700">{student.parentName}</span>
                <span className="text-slate-400 tabular"> · {student.parentPhone}</span>
              </p>
              <p className="tabular">
                Annual Fee: <span className="font-medium text-slate-700">{formatCurrency(student.totalFeeAnnual)}</span>
                {' · '}Paid: <span className="font-medium text-green-600">{formatCurrency(student.totalPaid)}</span>
                {' · '}Due:{' '}
                <span className={clsx('font-semibold', student.outstanding > 0 ? 'text-red-600' : 'text-green-600')}>
                  {formatCurrency(student.outstanding)}
                </span>
              </p>
              <p className="text-xs text-slate-400 tabular">
                Enrolled on {formatDate(student.enrolledOn)}
              </p>

              {/* Visual payment progress bar */}
              {(() => {
                const annual = Number(student.totalFeeAnnual || 0)
                const paid = Number(student.totalPaid || 0)
                const pct = annual > 0 ? Math.min(100, Math.round((paid / annual) * 100)) : 0
                return (
                  <div className="pt-1">
                    <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 mb-1 tabular">
                      <span>Fee Progress</span>
                      <span className={pct === 100 ? 'text-green-600 font-semibold' : 'text-slate-600'}>
                        {pct}% Paid
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={clsx(
                          'h-full rounded-full transition-all duration-300',
                          pct === 100 ? 'bg-green-500' : 'bg-[#0565FF]',
                        )}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                )
              })()}
            </div>
          </div>

          {/* Card Footer Action (matches "Manage course" button style) */}
          <div className="flex items-center justify-between pt-1">
            <button
              onClick={() => onEdit(student)}
              className="btn-brand"
            >
              Manage student
            </button>
            <button
              onClick={() => onDelete(student)}
              className="p-2 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors"
              title="Remove student"
            >
              <Trash2 size={16} />
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}
