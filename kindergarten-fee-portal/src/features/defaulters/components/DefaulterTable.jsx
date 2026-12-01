import DataTable from '../../../shared/components/DataTable'
import StatusBadge from '../../../shared/components/StatusBadge'
import { formatCurrency } from '../../../shared/utils/formatCurrency'
import { formatDate } from '../../../shared/utils/formatDate'
import { MessageSquare, MessageCircle, Wallet, FileText, Users, Edit } from 'lucide-react'
import { buildFeeReminderText, buildWhatsAppUrl } from '../../../shared/utils/whatsappLink'

export default function DefaulterTable({
  data,
  loading,
  selectedRows,
  onSelectRow,
  onSelectAll,
  onViewLedger,
  onSendReminder,
  onRecordPayment,
  onEdit,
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
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-slate-700">{val}</span>
            {row.siblingGroup && (
              <span title="Part of sibling group" className="text-slate-400">
                <Users size={12} />
              </span>
            )}
          </div>
          <span className="text-xs text-slate-400 tabular whitespace-nowrap">{row.id}</span>
        </div>
      ),
    },
    {
      key: 'class',
      label: 'Class',
      render: (val, row) => (
        <span className="whitespace-nowrap text-sm font-medium text-slate-700">
          {val}-{row.section}
        </span>
      ),
    },
    {
      key: 'parentName',
      label: 'Parent',
      render: (val, row) => (
        <div className="flex flex-col gap-0.5">
          <span className="text-sm text-slate-700">{val}</span>
          <span className="text-xs text-slate-400 tabular">{row.parentPhone}</span>
        </div>
      ),
    },
    {
      key: 'amountDue',
      label: 'Amount Due',
      sortable: true,
      align: 'right',
      render: (val) => (
        <span className="font-bold text-slate-800 tabular">{formatCurrency(val)}</span>
      ),
    },
    {
      key: 'dueDate',
      label: 'Due Date',
      sortable: true,
      render: (val, row) => (
        <div className="flex flex-col gap-0.5 tabular whitespace-nowrap">
          <span className="text-sm text-slate-700">{formatDate(val)}</span>
          {row.overdueDays > 0 && (
            <span className="text-xs text-red-500 font-medium">
              {row.overdueDays}d overdue
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      render: (val) => <StatusBadge status={val} />,
    },
    {
      key: 'lastReminderSent',
      label: 'Last Reminder',
      render: (val, row) =>
        val ? (
          <div className="flex flex-col gap-0.5 tabular">
            <span className="text-xs text-slate-600">{formatDate(val)}</span>
            <span className="text-xs text-slate-400">{row.lastReminderChannel}</span>
          </div>
        ) : (
          <span className="text-xs text-slate-400">Never sent</span>
        ),
    },
    {
      key: 'id',
      label: 'Actions',
      render: (val, row) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <a
            href={buildWhatsAppUrl(row.parentPhone, buildFeeReminderText(row))}
            className="p-1.5 rounded-lg hover:bg-green-50 text-green-600 hover:text-green-700 transition-colors"
            title="Send via WhatsApp App"
          >
            <MessageCircle size={14} />
          </a>
          <button
            onClick={() => onSendReminder(row)}
            className="p-1.5 rounded-lg hover:bg-[#FFE8CC] text-slate-400 hover:text-[#F77F00] transition-colors"
            title="Send Reminder"
          >
            <MessageSquare size={14} />
          </button>
          <button
            onClick={() => onRecordPayment(row)}
            className="p-1.5 rounded-lg hover:bg-green-50 text-slate-400 hover:text-green-600 transition-colors"
            title="Record Payment"
          >
            <Wallet size={14} />
          </button>
          <button
            onClick={() => onViewLedger(row)}
            className="p-1.5 rounded-lg hover:bg-blue-50 text-slate-400 hover:text-blue-600 transition-colors"
            title="View Ledger"
          >
            <FileText size={14} />
          </button>
          <button
            onClick={() => onEdit?.(row)}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition-colors"
            title="Edit Due Record"
          >
            <Edit size={14} />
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
      selectedRows={selectedRows}
      onSelectRow={onSelectRow}
      onSelectAll={onSelectAll}
      sortKey={sortKey}
      sortDir={sortDir}
      onSort={onSort}
      onRowClick={onViewLedger}
      emptyMessage="No defaulters match the current filters."
    />
  )
}
