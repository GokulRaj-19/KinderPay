import { Link } from 'react-router-dom'
import { AlertTriangle, Users, MessageSquare } from 'lucide-react'
import { formatCurrency } from '../../../shared/utils/formatCurrency'
import { formatDate } from '../../../shared/utils/formatDate'

export default function PriorityDefaultersCard({
  data = [],
  overdueCount = 0,
  totalOutstanding = 0,
  onSendReminder,
}) {
  return (
    <div className="bg-white rounded-xl border border-slate-200/90 p-5 h-full flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between gap-2 min-h-[28px] mb-3">
          <div className="flex items-center gap-2">
            <AlertTriangle size={16} className="text-red-500" />
            <h3 className="text-sm font-semibold text-slate-800">
              Defaulters <span className="font-normal text-slate-400">(Outstanding Students)</span>
            </h3>
          </div>
          <Link to="/defaulters" className="text-xs text-[#0565FF] font-medium hover:underline">
            View All
          </Link>
        </div>

        {data.length === 0 ? (
          <p className="text-xs text-slate-400 py-8 text-center">
            No pending defaulters for the selected filter.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full table-fixed text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <th className="w-[13%] text-left font-semibold px-3 py-2.5">Student ID</th>
                  <th className="w-[18%] text-left font-semibold px-3 py-2.5">Student Name</th>
                  <th className="w-[20%] text-left font-semibold px-3 py-2.5">Parent</th>
                  <th className="w-[12%] text-left font-semibold px-3 py-2.5">Class</th>
                  <th className="w-[14%] text-right font-semibold px-3 py-2.5">Outstanding (₹)</th>
                  <th className="w-[13%] text-right font-semibold px-3 py-2.5">Due Date</th>
                  {onSendReminder && <th className="w-[10%] text-right font-semibold px-3 py-2.5">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular">
                {data.map((st) => (
                  <tr key={st.id} className="hover:bg-slate-50/70">
                    <td className="px-3 py-2.5 text-slate-500 font-medium truncate">
                      {st.id}
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-slate-800 truncate">
                      {st.name}
                    </td>
                    <td className="px-3 py-2.5 text-slate-600 truncate">
                      {st.parentName || '—'}
                    </td>
                    <td className="px-3 py-2.5 text-slate-600 truncate">
                      {st.section ? `${st.class}-${st.section}` : st.class}
                    </td>
                    <td className="px-3 py-2.5 text-right font-semibold text-slate-800 whitespace-nowrap">
                      {Number(st.amountDue || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="px-3 py-2.5 text-right whitespace-nowrap">
                      <span className="inline-block px-2 py-0.5 rounded-md bg-rose-100 text-rose-700 text-[11px] font-medium">
                        {st.dueDate ? formatDate(st.dueDate) : '—'}
                      </span>
                    </td>
                    {onSendReminder && (
                      <td className="px-3 py-2.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onSendReminder(st)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-[#0565FF] bg-blue-50 hover:bg-blue-100 transition-colors"
                          title={`Send reminder to ${st.name}`}
                        >
                          <MessageSquare size={12} />
                          Remind
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 font-semibold text-red-600">
          <Users size={13} />
          {overdueCount} Student{overdueCount === 1 ? ' is' : 's are'} overdue
        </span>
        <span className="font-semibold text-slate-700 tabular">
          Total Outstanding: {formatCurrency(totalOutstanding)}
        </span>
      </div>
    </div>
  )
}
