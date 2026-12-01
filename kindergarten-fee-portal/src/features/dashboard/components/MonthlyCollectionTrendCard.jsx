import { useState } from 'react'
import { TrendingUp } from 'lucide-react'
import { formatCurrency } from '../../../shared/utils/formatCurrency'
import clsx from 'clsx'

function formatShort(val) {
  if (!val) return '0'
  if (val >= 100000) return `${(val / 100000).toFixed(1).replace(/\.0$/, '')}L`
  if (val >= 1000) return `${(val / 1000).toFixed(1).replace(/\.0$/, '')}K`
  return String(val)
}

export default function MonthlyCollectionTrendCard({
  data = [],
  months = 6,
  onMonthsChange,
}) {
  const [hoveredIdx, setHoveredIdx] = useState(null)

  const maxVal = Math.max(
    10000,
    ...data.flatMap((d) => [d.collected || 0, d.due || 0]),
  )
  const chartHeight = 148
  const chartWidth = 540
  const padLeft = 38
  const padRight = 14
  const padTop = 22
  const padBottom = 26
  const innerW = chartWidth - padLeft - padRight
  const innerH = chartHeight - padTop - padBottom
  const count = Math.max(1, data.length)
  const slotW = innerW / count

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(maxVal * t))

  const linePoints = data
    .map((d, i) => {
      const cx = padLeft + i * slotW + slotW * 0.36
      const cy = padTop + innerH - ((d.collected || 0) / maxVal) * innerH
      return `${cx},${cy}`
    })
    .join(' ')

  const hoveredItem = hoveredIdx !== null ? data[hoveredIdx] : null

  return (
    <div className="bg-white rounded-xl border border-slate-200/90 p-5 h-full flex flex-col justify-between">
      <div className="flex flex-wrap items-center justify-between gap-2 min-h-[28px] mb-2">
        <div className="flex items-center gap-2">
          <TrendingUp size={16} className="text-[#0B3B75]" />
          <h3 className="text-sm font-semibold text-slate-800">Monthly Fee Collection Trend</h3>
        </div>
        <div className="flex items-center gap-3 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#0B3B75]" />
            Collected
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#60A5FA]" />
            Due
          </span>
          {onMonthsChange && (
            <div className="flex items-center bg-slate-100 rounded-lg p-0.5 ml-1">
              {[3, 6, 12].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onMonthsChange(m)}
                  className={clsx(
                    'px-2 py-0.5 rounded-md text-[11px] font-semibold transition-colors',
                    months === m
                      ? 'bg-white text-[#0B3B75] shadow-xs'
                      : 'text-slate-500 hover:text-slate-700',
                  )}
                >
                  {m}M
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Live hover readout */}
      <div className="h-5 mb-1 flex items-center text-[11px] text-slate-500 tabular">
        {hoveredItem ? (
          <span>
            <strong className="text-slate-800">{hoveredItem.month}:</strong> Collected{' '}
            <strong className="text-[#0B3B75]">{formatCurrency(hoveredItem.collected)}</strong> · Due{' '}
            <strong className="text-blue-600">{formatCurrency(hoveredItem.due)}</strong>
          </span>
        ) : (
          <span className="text-slate-400">Hover over any month to inspect exact amounts</span>
        )}
      </div>

      <div className="w-full overflow-x-auto">
        <svg viewBox={`0 0 ${chartWidth} ${chartHeight}`} className="w-full min-w-[400px] h-44">
          {yTicks.map((tick, idx) => {
            const y = padTop + innerH - (tick / maxVal) * innerH
            return (
              <g key={idx}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={chartWidth - padRight}
                  y2={y}
                  stroke="#E2E8F0"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 6}
                  y={y + 3}
                  textAnchor="end"
                  className="fill-slate-400 text-[9px]"
                >
                  {formatShort(tick)}
                </text>
              </g>
            )
          })}

          {data.map((d, i) => {
            const baseX = padLeft + i * slotW
            const barW = Math.min(20, slotW * 0.28)
            const colH = ((d.collected || 0) / maxVal) * innerH
            const dueH = ((d.due || 0) / maxVal) * innerH
            const colX = baseX + slotW * 0.22
            const dueX = colX + barW + 4
            const colY = padTop + innerH - colH
            const dueY = padTop + innerH - dueH
            const isHovered = hoveredIdx === i

            return (
              <g
                key={d.month}
                onMouseEnter={() => setHoveredIdx(i)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                <rect
                  x={baseX + 2}
                  y={padTop}
                  width={Math.max(10, slotW - 4)}
                  height={innerH}
                  rx="4"
                  fill={isHovered ? '#F1F5F9' : 'transparent'}
                />
                <rect
                  x={colX}
                  y={colY}
                  width={barW}
                  height={Math.max(2, colH)}
                  rx="3"
                  fill="#0B3B75"
                />
                {d.collected > 0 && (
                  <text
                    x={colX + barW / 2}
                    y={colY - 4}
                    textAnchor="middle"
                    className="fill-slate-700 text-[8px] font-semibold"
                  >
                    {formatShort(d.collected)}
                  </text>
                )}

                <rect
                  x={dueX}
                  y={dueY}
                  width={barW}
                  height={Math.max(2, dueH)}
                  rx="3"
                  fill="#60A5FA"
                />
                {d.due > 0 && (
                  <text
                    x={dueX + barW / 2}
                    y={dueY - 4}
                    textAnchor="middle"
                    className="fill-slate-500 text-[8px] font-medium"
                  >
                    {formatShort(d.due)}
                  </text>
                )}

                <text
                  x={baseX + slotW / 2}
                  y={chartHeight - 6}
                  textAnchor="middle"
                  className="fill-slate-500 text-[9px] font-medium"
                >
                  {d.month}
                </text>
              </g>
            )
          })}

          {data.length > 1 && (
            <polyline
              fill="none"
              stroke="#16A34A"
              strokeWidth="1.75"
              points={linePoints}
            />
          )}
          {data.map((d, i) => {
            const cx = padLeft + i * slotW + slotW * 0.36
            const cy = padTop + innerH - ((d.collected || 0) / maxVal) * innerH
            return (
              <circle
                key={`${d.month}-pt`}
                cx={cx}
                cy={cy}
                r="2.8"
                fill="#FFFFFF"
                stroke="#16A34A"
                strokeWidth="1.75"
              />
            )
          })}
        </svg>
      </div>
    </div>
  )
}
