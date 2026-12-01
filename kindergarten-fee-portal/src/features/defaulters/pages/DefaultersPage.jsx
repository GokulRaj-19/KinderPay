import { useState, useEffect, useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import { defaultersApi } from '../../../services/api/defaultersApi'
import DefaulterFilters from '../components/DefaulterFilters'
import BulkActionsBar from '../components/BulkActionsBar'
import DefaulterTable from '../components/DefaulterTable'
import SendReminderModal from '../components/SendReminderModal'
import OfflinePaymentModal from '../components/OfflinePaymentModal'
import StudentLedgerDrawer from '../components/StudentLedgerDrawer'
import EditDefaulterModal from '../components/EditDefaulterModal'
import { Download, MessageSquare, Mail, X } from 'lucide-react'
import { exportPdf } from '../../../shared/utils/exportPdf'
import { formatDate } from '../../../shared/utils/formatDate'
import toast from 'react-hot-toast'

export default function DefaultersPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const dueDateFilter = searchParams.get('dueDate') || ''
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)
  const [filters, setFilters] = useState({})
  const [sortKey, setSortKey] = useState('overdueDays')
  const [sortDir, setSortDir] = useState('desc')
  const [selectedRows, setSelectedRows] = useState(new Set())

  // Modal / drawer state
  const [reminderModal, setReminderModal] = useState({ open: false, students: [] })
  const [paymentModal, setPaymentModal] = useState({ open: false, student: null })
  const [ledgerDrawer, setLedgerDrawer] = useState({ open: false, student: null })
  const [editModal, setEditModal] = useState({ open: false, student: null })

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const res = await defaultersApi.getDefaulters({
        search: filters.search,
        class: filters.class,
        section: filters.section,
        status: filters.status,
      })
      let sorted = [...res.data]
      if (filters.academicYear) {
        const yrMatch = filters.academicYear.match(/^(\d{4})/)
        const startYear = yrMatch ? Number(yrMatch[1]) : null
        if (startYear) {
          sorted = sorted.filter((s) => {
            if (!s.enrolledOn) return true
            const [y, m] = s.enrolledOn.split('-').map(Number)
            if (!y || !m) return true
            return (y === startYear && m >= 4) || (y === startYear + 1 && m <= 3)
          })
        }
      }
      if (dueDateFilter) {
        sorted = sorted.filter((s) => s.dueDate === dueDateFilter)
      }
      sorted.sort((a, b) => {
        const av = a[sortKey] ?? 0
        const bv = b[sortKey] ?? 0
        return sortDir === 'asc' ? (av > bv ? 1 : -1) : (av < bv ? 1 : -1)
      })
      setData(sorted)
    } finally {
      setLoading(false)
    }
  }, [filters, dueDateFilter, sortKey, sortDir])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const handleSort = (key) => {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    else { setSortKey(key); setSortDir('asc') }
  }

  const handleSelectRow = (id) => {
    setSelectedRows((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  const handleSelectAll = () => {
    if (data.every((r) => selectedRows.has(r.id))) {
      setSelectedRows(new Set())
    } else {
      setSelectedRows(new Set(data.map((r) => r.id)))
    }
  }

  const getSelectedStudents = () =>
    data.filter((d) => selectedRows.has(d.id))

  const handleSendReminder = async (payload) => {
    await defaultersApi.bulkSendReminder(payload)
    toast.success(`Reminder sent to ${payload.studentIds.length} student(s)!`)
    fetchData()
  }

  const handleRecordPayment = async (payload) => {
    await defaultersApi.recordOfflinePayment(payload)
    toast.success('Payment recorded successfully!')
    fetchData()
  }

  const handleExport = () => {
    const rows = selectedRows.size > 0 ? getSelectedStudents() : data
    exportPdf(
      rows,
      'defaulters-report',
      [
        'id', 'name', 'class', 'section', 'parentName', 'parentPhone',
        'amountDue', 'dueDate', 'overdueDays', 'status', 'lastReminderSent',
      ],
      { title: 'Defaulters Report' },
    )
    toast.success(`Exported ${rows.length} records to PDF`)
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Page header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-slate-800">Defaulter Management</h2>
          <p className="text-sm text-slate-400 mt-0.5 tabular">
            {data.length} records · Filtered view
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() =>
              setReminderModal({
                open: true,
                students: data,
                channelMode: 'whatsapp',
              })
            }
            disabled={data.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-green-600 hover:bg-green-700 text-white text-xs font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <MessageSquare size={14} />
            WhatsApp All
          </button>
          <button
            onClick={() =>
              setReminderModal({
                open: true,
                students: data,
                channelMode: 'sms_email',
              })
            }
            disabled={data.length === 0}
            className="btn-brand disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Mail size={14} />
            SMS &amp; Email All
          </button>
          <button onClick={handleExport} className="btn-outline">
            <Download size={14} />
            Export PDF
          </button>
        </div>
      </div>

      {/* Filters */}
      <DefaulterFilters onFilterChange={setFilters} />

      {dueDateFilter && (
        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-500 font-medium">Filtered by due date:</span>
          <button
            type="button"
            onClick={() => {
              const next = new URLSearchParams(searchParams)
              next.delete('dueDate')
              setSearchParams(next)
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-semibold hover:bg-rose-100 transition-colors"
          >
            {formatDate(dueDateFilter)}
            <X size={12} />
          </button>
          <span className="text-slate-400">Click × to show all defaulters</span>
        </div>
      )}

      {/* Table card */}
      <div className="card overflow-hidden">
        <DefaulterTable
          data={data}
          loading={loading}
          selectedRows={selectedRows}
          onSelectRow={handleSelectRow}
          onSelectAll={handleSelectAll}
          sortKey={sortKey}
          sortDir={sortDir}
          onSort={handleSort}
          onViewLedger={(row) => setLedgerDrawer({ open: true, student: row })}
          onSendReminder={(row) => setReminderModal({ open: true, students: [row] })}
          onRecordPayment={(row) => setPaymentModal({ open: true, student: row })}
          onEdit={(row) => setEditModal({ open: true, student: row })}
        />
      </div>

      {/* Bulk actions bar */}
      <BulkActionsBar
        selectedCount={selectedRows.size}
        onSendWhatsApp={() =>
          setReminderModal({
            open: true,
            students: getSelectedStudents(),
            channelMode: 'whatsapp',
          })
        }
        onSendSmsEmail={() =>
          setReminderModal({
            open: true,
            students: getSelectedStudents(),
            channelMode: 'sms_email',
          })
        }
        onExport={handleExport}
        onClear={() => setSelectedRows(new Set())}
      />

      {/* Modals & Drawer */}
      <SendReminderModal
        isOpen={reminderModal.open}
        onClose={() => setReminderModal({ open: false, students: [], channelMode: null })}
        students={reminderModal.students}
        channelMode={reminderModal.channelMode}
        onSend={handleSendReminder}
      />

      <OfflinePaymentModal
        isOpen={paymentModal.open}
        onClose={() => setPaymentModal({ open: false, student: null })}
        student={paymentModal.student}
        onSave={handleRecordPayment}
      />

      <StudentLedgerDrawer
        isOpen={ledgerDrawer.open}
        onClose={() => setLedgerDrawer({ open: false, student: null })}
        student={ledgerDrawer.student}
        onSendReminder={(row) => {
          setLedgerDrawer({ open: false, student: null })
          setReminderModal({ open: true, students: [row] })
        }}
      />

      <EditDefaulterModal
        isOpen={editModal.open}
        onClose={() => setEditModal({ open: false, student: null })}
        student={editModal.student}
        onSave={async (id, payload) => {
          await defaultersApi.updateDefaulter(id, payload)
          toast.success('Defaulter record updated!')
          fetchData()
        }}
      />
    </div>
  )
}
