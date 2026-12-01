import DataTable from '../../../shared/components/DataTable'
import StatusBadge from '../../../shared/components/StatusBadge'
import { formatCurrency } from '../../../shared/utils/formatCurrency'
import { formatDate } from '../../../shared/utils/formatDate'
import { Edit, Trash2 } from 'lucide-react'
import clsx from 'clsx'

export default function StudentsTable({
  data,
  loading,
  onEdit,
  onDelete,
  sortKey,
  sortDir,
  onSort,
}) {
  const columns = [
    {
      key: 'name',
      label: 'Student',
      sortable: true,
      render: (val, row) => (
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-full bg-[#DBEAFE] flex items-center justify-center shrink-0">
            <span className="text-xs font-bold text-[#0565FF]">{val.charAt(0)}</span>
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-700">{val}</p>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-xs text-slate-400 tabular whitespace-nowrap">{row.id}</span>
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'class',
      label: 'Class',
      sortable: true,
      render: (val, row) => (
        <span className="whitespace-nowrap text-sm font-medium text-slate-700">
          {val}-{row.section}
        </span>
      ),
    },
    {
      key: 'parentName',
      label: 'Parent / Guardian',
      render: (val, row) => (
        <div>
          <p className="text-sm text-slate-700">{val}</p>
          <p className="text-xs text-slate-400 tabular">{row.parentPhone}</p>
        </div>
      ),
    },
    {
      key: 'totalFeeAnnual',
      label: 'Annual Fee',
      sortable: true,
      align: 'right',
      render: (val) => (
        <span className="text-sm font-medium text-slate-700 tabular">{formatCurrency(val)}</span>
      ),
    },
    {
      key: 'totalPaid',
      label: 'Paid',
      align: 'right',
      render: (val) => (
        <span className="text-sm font-medium text-green-600 tabular">{formatCurrency(val)}</span>
      ),
    },
    {
      key: 'outstanding',
      label: 'Outstanding',
      align: 'right',
      render: (val) => (
        <span className={clsx('text-sm font-semibold tabular', val > 0 ? 'text-red-600' : 'text-green-600')}>
          {formatCurrency(val)}
        </span>
      ),
    },
    {
      key: 'feeStatus',
      label: 'Status',
      render: (val) => <StatusBadge status={val} />,
    },
    {
      key: 'enrolledOn',
      label: 'Enrolled',
      render: (val) => (
        <span className="text-sm text-slate-500 tabular whitespace-nowrap">{formatDate(val)}</span>
      ),
    },
    {
      key: 'id',
      label: 'Actions',
      render: (val, row) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <button
            onClick={() => onEdit(row)}
            className="p-1.5 rounded-lg hover:bg-blue-50 text-slate-400 hover:text-blue-600 transition-colors"
            title="Edit"
          >
            <Edit size={14} />
          </button>
          <button
            onClick={() => onDelete(row)}
            className="p-1.5 rounded-lg hover:bg-red-50 text-slate-400 hover:text-red-500 transition-colors"
            title="Delete"
          >
            <Trash2 size={14} />
          </button>
        </div>
      ),
    },
  ]

  return (
    <DataTable
      columns={columns}
      data={data}
      loading={loading}
      sortKey={sortKey}
      sortDir={sortDir}
      onSort={onSort}
      emptyMessage="No students found. Add your first student!"
    />
  )
}
