import clsx from 'clsx'
import { ChevronUp, ChevronDown, ChevronsUpDown } from 'lucide-react'

/**
 * Generic sortable data table.
 *
 * Props:
 *  - columns: Array<{ key, label, render?, sortable?, align?, width? }>
 *  - data: Array<Object>
 *  - sortKey: string
 *  - sortDir: 'asc' | 'desc'
 *  - onSort: (key) => void
 *  - onRowClick: (row) => void
 *  - loading: boolean
 *  - emptyMessage: string
 *  - selectedRows: Set<string>
 *  - onSelectRow: (id) => void
 *  - onSelectAll: () => void
 *  - rowKey: string (default 'id')
 */
export default function DataTable({
  columns = [],
  data = [],
  sortKey,
  sortDir,
  onSort,
  onRowClick,
  loading = false,
  emptyMessage = 'No records found.',
  selectedRows,
  onSelectRow,
  onSelectAll,
  rowKey = 'id',
}) {
  const allSelected = data.length > 0 && selectedRows && data.every((r) => selectedRows.has(r[rowKey]))
  const someSelected = selectedRows && data.some((r) => selectedRows.has(r[rowKey]))

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse">
        <thead>
          <tr className="bg-gray-50/80 border-b border-gray-200">
            {/* Checkbox column */}
            {selectedRows !== undefined && (
              <th className="pl-4 pr-2 py-3 w-10">
                <input
                  type="checkbox"
                  className="rounded border-gray-300 accent-[#0565FF]"
                  checked={allSelected}
                  ref={(el) => el && (el.indeterminate = !allSelected && someSelected)}
                  onChange={onSelectAll}
                />
              </th>
            )}

            {columns.map((col) => (
              <th
                key={col.key}
                className={clsx(
                  'table-header px-4 py-3 select-none whitespace-nowrap',
                  col.align === 'right' ? 'text-right' : 'text-left',
                  col.width,
                  col.sortable && 'cursor-pointer hover:text-slate-700',
                )}
                onClick={() => col.sortable && onSort?.(col.key)}
              >
                <span
                  className={clsx(
                    'inline-flex items-center gap-1',
                    col.align === 'right' && 'justify-end',
                  )}
                >
                  {col.label}
                  {col.sortable &&
                    (sortKey === col.key ? (
                      sortDir === 'asc' ? (
                        <ChevronUp size={13} className="text-[#0565FF]" />
                      ) : (
                        <ChevronDown size={13} className="text-[#0565FF]" />
                      )
                    ) : (
                      <ChevronsUpDown size={13} className="opacity-30" />
                    ))}
                </span>
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {loading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <tr key={i} className="border-b border-gray-100">
                {selectedRows !== undefined && (
                  <td className="pl-4 pr-2 py-3">
                    <div className="w-4 h-4 rounded bg-gray-200 animate-pulse" />
                  </td>
                )}
                {columns.map((col) => (
                  <td key={col.key} className="px-4 py-3">
                    <div
                      className="h-4 rounded bg-gray-200 animate-pulse"
                      style={{ width: `${60 + Math.random() * 40}%` }}
                    />
                  </td>
                ))}
              </tr>
            ))
          ) : data.length === 0 ? (
            <tr>
              <td
                colSpan={columns.length + (selectedRows !== undefined ? 1 : 0)}
                className="px-4 py-12 text-center text-sm text-slate-400"
              >
                {emptyMessage}
              </td>
            </tr>
          ) : (
            data.map((row) => (
              <tr
                key={row[rowKey]}
                className={clsx(
                  'table-row',
                  onRowClick && 'cursor-pointer',
                  selectedRows?.has(row[rowKey]) && 'bg-[#EFF6FF]',
                )}
                onClick={() => onRowClick?.(row)}
              >
                {selectedRows !== undefined && (
                  <td
                    className="pl-4 pr-2 py-3"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <input
                      type="checkbox"
                      className="rounded border-gray-300 accent-[#0565FF]"
                      checked={selectedRows.has(row[rowKey])}
                      onChange={() => onSelectRow?.(row[rowKey])}
                    />
                  </td>
                )}
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={clsx('table-cell', col.align === 'right' && 'text-right')}
                  >
                    {col.render ? col.render(row[col.key], row) : row[col.key] ?? '—'}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}
