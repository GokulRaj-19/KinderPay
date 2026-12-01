import { Layers } from 'lucide-react'
import clsx from 'clsx'

function fmtNum(val) {
  return Number(val || 0).toLocaleString('en-IN')
}

export default function ClassCollectionBreakdown({
  data = [],
  selectedClass = 'All',
  onSelectClass,
}) {
  const totals = data.reduce(
    (acc, c) => ({
      students: acc.students + (c.students || 0),
      totalFee: acc.totalFee + (c.totalFee || 0),
      collected: acc.collected + (c.collected || 0),
      outstanding: acc.outstanding + (c.outstanding || 0),
    }),
    { students: 0, totalFee: 0, collected: 0, outstanding: 0 },
  )
  const totalBilled = totals.collected + totals.outstanding
  const totalPct = totalBilled > 0 ? ((totals.collected / totalBilled) * 100).toFixed(2) : '0.00'

  return (
    <div className="bg-white rounded-xl border border-slate-200/90 p-5 h-full flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between gap-2 min-h-[28px] mb-3">
          <div className="flex items-center gap-2">
            <Layers size={16} className="text-[#0B3B75]" />
            <h3 className="text-sm font-semibold text-slate-800">Class-wise Fee Collection</h3>
          </div>
          {onSelectClass && (
            <span className="text-[11px] text-slate-400">
              {selectedClass === 'All'
                ? `${data.length} class${data.length === 1 ? '' : 'es'} · Click row to filter`
                : `Filtered: ${selectedClass} (click to reset)`}
            </span>
          )}
        </div>

        {data.length === 0 ? (
          <p className="text-xs text-slate-400 py-8 text-center">
            No class data available.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <th className="text-left font-semibold px-3 py-2.5">Class</th>
                  <th className="text-right font-semibold px-2.5 py-2.5">Students</th>
                  <th className="text-right font-semibold px-2.5 py-2.5">Total Fee (₹)</th>
                  <th className="text-right font-semibold px-2.5 py-2.5">Collected (₹)</th>
                  <th className="text-right font-semibold px-2.5 py-2.5">Outstanding (₹)</th>
                  <th className="text-right font-semibold px-3 py-2.5">Collection %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 tabular">
                {data.map((cls) => {
                  const pct = Number(cls.collectionPct ?? 0)
                  const isActive = selectedClass === cls.class
                  return (
                    <tr
                      key={cls.class}
                      onClick={() =>
                        onSelectClass?.(isActive ? 'All' : cls.class)
                      }
                      className={clsx(
                        'transition-colors',
                        onSelectClass && 'cursor-pointer',
                        isActive ? 'bg-blue-50/90' : 'hover:bg-slate-50/70',
                      )}
                    >
                      <td className="px-3 py-2.5 font-semibold text-slate-800">{cls.class}</td>
                      <td className="px-2.5 py-2.5 text-right text-slate-600">{cls.students}</td>
                      <td className="px-2.5 py-2.5 text-right text-slate-700">{fmtNum(cls.totalFee)}</td>
                      <td className="px-2.5 py-2.5 text-right text-slate-700">{fmtNum(cls.collected)}</td>
                      <td className="px-2.5 py-2.5 text-right text-slate-700">{fmtNum(cls.outstanding)}</td>
                      <td className="px-3 py-2.5 text-right">
                        <span
                          className={clsx(
                            'inline-block px-2 py-0.5 rounded-md text-[11px] font-semibold',
                            pct >= 75
                              ? 'bg-emerald-100 text-emerald-700'
                              : 'bg-amber-100 text-amber-800',
                          )}
                        >
                          {pct.toFixed(2)}%
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
              <tfoot>
                <tr className="bg-[#0B3B75] text-white font-semibold tabular">
                  <td className="px-3 py-2.5">Total</td>
                  <td className="px-2.5 py-2.5 text-right">{totals.students}</td>
                  <td className="px-2.5 py-2.5 text-right">{fmtNum(totals.totalFee)}</td>
                  <td className="px-2.5 py-2.5 text-right">{fmtNum(totals.collected)}</td>
                  <td className="px-2.5 py-2.5 text-right">{fmtNum(totals.outstanding)}</td>
                  <td className="px-3 py-2.5 text-right">{totalPct}%</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
