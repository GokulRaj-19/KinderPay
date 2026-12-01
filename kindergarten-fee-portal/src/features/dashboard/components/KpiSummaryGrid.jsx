import { Link } from 'react-router-dom'
import { Users, Coins, IndianRupee, AlertTriangle } from 'lucide-react'
import { formatCurrency } from '../../../shared/utils/formatCurrency'
import clsx from 'clsx'

function KpiCard({ icon: Icon, label, value, badge, badgeTone, iconClass, to }) {
  return (
    <Link
      to={to}
      className="bg-white rounded-xl border border-slate-200/90 p-5 h-full flex items-center justify-between gap-4 hover:border-[#0565FF]/40 hover:shadow-sm transition-all group"
    >
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 truncate">
          {label}
        </p>
        <p className="text-2xl font-bold text-slate-900 tabular mt-1.5 truncate group-hover:text-[#0565FF] transition-colors">
          {value}
        </p>
        {badge !== undefined && (
          <span
            className={clsx(
              'inline-block mt-2 px-2 py-0.5 rounded-md text-[11px] font-semibold tabular',
              badgeTone,
            )}
          >
            {badge}
          </span>
        )}
      </div>

      <div
        className={clsx(
          'w-11 h-11 rounded-xl border flex items-center justify-center shrink-0',
          iconClass,
        )}
      >
        <Icon size={20} />
      </div>
    </Link>
  )
}

export default function KpiSummaryGrid({ kpi }) {
  if (!kpi) return null
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch">
      <KpiCard
        icon={Users}
        label="Total Students"
        value={(kpi.totalStudents || 0).toLocaleString('en-IN')}
        badge="Active roster"
        badgeTone="bg-slate-100 text-slate-600"
        iconClass="bg-slate-50 border-slate-200 text-slate-700"
        to="/classes"
      />
      <KpiCard
        icon={Coins}
        label="Total Annual Fees"
        value={formatCurrency(kpi.totalAnnualFees || 0)}
        badge="Billed total"
        badgeTone="bg-emerald-50 text-emerald-700"
        iconClass="bg-emerald-50 border-emerald-200 text-emerald-700"
        to="/classes"
      />
      <KpiCard
        icon={IndianRupee}
        label="Total Collected"
        value={formatCurrency(kpi.totalCollected || 0)}
        badge={`${kpi.collectionRate ?? 0}% collected`}
        badgeTone="bg-blue-50 text-[#0565FF]"
        iconClass="bg-blue-50 border-blue-200 text-[#0565FF]"
        to="/payments"
      />
      <KpiCard
        icon={AlertTriangle}
        label="Total Outstanding"
        value={formatCurrency(kpi.totalOutstanding || 0)}
        badge={`${kpi.outstandingRate ?? 0}% pending`}
        badgeTone="bg-rose-50 text-rose-700"
        iconClass="bg-rose-50 border-rose-200 text-rose-600"
        to="/defaulters"
      />
    </div>
  )
}
