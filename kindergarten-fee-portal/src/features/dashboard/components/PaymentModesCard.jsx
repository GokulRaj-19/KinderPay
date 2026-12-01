import { Link } from 'react-router-dom'
import { formatCurrency } from '../../../shared/utils/formatCurrency'

const MODE_BAR_COLORS = {
  UPI: 'bg-[#0565FF]',
  Cash: 'bg-emerald-600',
  'Bank Transfer': 'bg-indigo-600',
  Card: 'bg-slate-700',
  Cheque: 'bg-amber-600',
}

export default function PaymentModesCard({ data = [] }) {
  const totalAmount = data.reduce((sum, item) => sum + (item.amount || 0), 0)

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-sm font-semibold text-slate-800">Collection by Payment Mode</h3>
          <p className="text-xs text-slate-400 mt-0.5">Channel distribution across recorded payments</p>
        </div>
        <Link to="/payments" className="text-xs text-[#0565FF] font-medium hover:underline">
          View Ledger
        </Link>
      </div>

      {data.length === 0 ? (
        <p className="text-xs text-slate-400 py-6 text-center">
          No payments recorded for the selected filters.
        </p>
      ) : (
        <div className="flex flex-col gap-3.5">
          {data.map((item) => {
            const pct = totalAmount > 0 ? Math.round((item.amount / totalAmount) * 100) : 0
            return (
              <div key={item.channel} className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-700">{item.channel}</span>
                    <span className="text-slate-400">· {item.count} txn</span>
                  </div>
                  <div className="flex items-center gap-2.5 tabular">
                    <span className="font-semibold text-slate-800">
                      {formatCurrency(item.amount, { compact: true })}
                    </span>
                    <span className="text-slate-400 w-9 text-right">{pct}%</span>
                  </div>
                </div>
                <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${MODE_BAR_COLORS[item.channel] || 'bg-slate-500'}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
