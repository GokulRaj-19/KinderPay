import { useState, useEffect, useCallback, useMemo } from 'react'
import { paymentsApi } from '../../../services/api/paymentsApi'
import { studentsApi } from '../../../services/api/studentsApi'
import { useClasses } from '../../../shared/hooks/useClasses'
import { useDebounce } from '../../../shared/hooks/useDebounce'
import { formatCurrency } from '../../../shared/utils/formatCurrency'
import { formatDate } from '../../../shared/utils/formatDate'
import { exportPdf } from '../../../shared/utils/exportPdf'
import Modal from '../../../shared/components/Modal'
import EmptyState from '../../../shared/components/EmptyState'
import DatePickerInput from '../../../shared/components/DatePickerInput'
import StatusBadge from '../../../shared/components/StatusBadge'
import PaymentBatchesGrid from '../components/PaymentBatchesGrid'
import { filterPaymentsForBatch } from '../utils/paymentFilters'
import {
  CreditCard,
  Download,
  Search,
  Pencil,
  Trash2,
  X,
  ArrowLeft,
  AlertTriangle,
} from 'lucide-react'
import toast from 'react-hot-toast'
import clsx from 'clsx'

const CHANNELS = ['All Channels', 'UPI', 'Cash', 'Bank Transfer', 'Cheque', 'Card']
const PAYMENT_MODES = ['UPI', 'Cash', 'Bank Transfer', 'Cheque', 'Card']

export default function PaymentsPage() {
  const { classes, batchDetails, batchesByYear, academicYears } = useClasses()
  const [records, setRecords] = useState([])
  const [students, setStudents] = useState([])
  const [loading, setLoading] = useState(true)

  const [selectedYear, setSelectedYear] = useState('All')
  const [selectedBatch, setSelectedBatch] = useState(null)
  const [viewMode, setViewMode] = useState('transactions') // 'transactions' | 'byStudent'
  const [channelFilter, setChannelFilter] = useState('All Channels')
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search, 350)

  const [paymentModal, setPaymentModal] = useState({ open: false, record: null })
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    studentId: '',
    amount: '',
    channel: 'UPI',
    reference: '',
    paidOn: new Date().toISOString().split('T')[0],
    note: '',
  })
  const [formError, setFormError] = useState('')

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const [payRes, studRes] = await Promise.all([
        paymentsApi.getPayments({
          search: debouncedSearch,
          channel: channelFilter === 'All Channels' ? '' : channelFilter,
        }),
        studentsApi.getStudents(),
      ])
      setRecords(payRes.data || [])
      setStudents(studRes.data || [])
    } finally {
      setLoading(false)
    }
  }, [debouncedSearch, channelFilter])

  useEffect(() => {
    fetchData()
  }, [fetchData])

  const displayedRecords = useMemo(() => {
    if (selectedBatch) {
      return filterPaymentsForBatch(records, selectedBatch.cls, selectedBatch.meta)
    }
    return records
  }, [records, selectedBatch])

  const totalCollected = useMemo(
    () => displayedRecords.reduce((sum, r) => sum + (r.amount || 0), 0),
    [displayedRecords],
  )

  const studentsById = useMemo(() => {
    const map = {}
    students.forEach((s) => {
      map[s.id] = s
    })
    return map
  }, [students])

  const groupedByStudent = useMemo(() => {
    const groups = []
    const map = new Map()
    displayedRecords.forEach((r) => {
      if (!map.has(r.studentId)) {
        const st = studentsById[r.studentId] || {}
        const entry = {
          studentId: r.studentId,
          studentName: r.studentName,
          parentName: r.parentName,
          class: r.class,
          section: r.section,
          totalFeeAnnual: st.totalFeeAnnual ?? 0,
          totalPaid: st.totalPaid ?? 0,
          outstanding: st.outstanding ?? 0,
          feeStatus: st.feeStatus || 'Upcoming',
          payments: [],
        }
        map.set(r.studentId, entry)
        groups.push(entry)
      }
      map.get(r.studentId).payments.push(r)
    })
    return groups
  }, [displayedRecords, studentsById])

  const selectedStudent = useMemo(
    () => students.find((s) => s.id === form.studentId),
    [students, form.studentId],
  )

  const handleOpenEdit = (rec) => {
    setForm({
      studentId: rec.studentId,
      amount: String(rec.amount ?? ''),
      channel: rec.channel || 'UPI',
      reference: rec.channel === 'Cash' ? '' : rec.reference || '',
      paidOn: rec.date || new Date().toISOString().split('T')[0],
      note: rec.note || '',
    })
    setFormError('')
    setPaymentModal({ open: true, record: rec })
  }

  const getReferenceMeta = (channel) => {
    if (channel === 'Card') {
      return { label: 'Card Slip / Approval No.', placeholder: 'Enter card slip number' }
    }
    if (channel === 'Cheque') {
      return { label: 'Cheque Number', placeholder: 'Enter cheque number' }
    }
    return { label: 'UTR / Transaction ID', placeholder: 'Enter UTR / transaction ID' }
  }

  const handleSavePayment = async (e) => {
    e.preventDefault()
    if (!paymentModal.record) return
    const amt = Number(form.amount)
    if (!amt || amt <= 0) {
      setFormError('Enter a valid payment amount.')
      return
    }
    if (selectedStudent) {
      const maxAllowed =
        (selectedStudent.outstanding || 0) +
        Number(paymentModal.record.amount || 0)
      if (amt > maxAllowed) {
        setFormError(
          `Amount cannot exceed available fee balance (${formatCurrency(maxAllowed)}).`,
        )
        return
      }
    }
    if (!form.paidOn) {
      setFormError('Payment date is required.')
      return
    }
    const today = new Date().toISOString().split('T')[0]
    if (form.paidOn > today) {
      setFormError('Payment date cannot be in the future.')
      return
    }
    const isCash = form.channel === 'Cash'
    if (!isCash && form.reference.trim().length < 3) {
      setFormError(`${getReferenceMeta(form.channel).label} is required (min 3 characters).`)
      return
    }

    setSaving(true)
    try {
      await paymentsApi.updatePayment(paymentModal.record.txnId, {
        amount: amt,
        channel: form.channel,
        reference: isCash ? '' : form.reference.trim(),
        paidOn: form.paidOn,
        note: form.note.trim(),
      })
      toast.success(`Payment ${paymentModal.record.txnId} updated!`)
      setPaymentModal({ open: false, record: null })
      fetchData()
    } catch (err) {
      setFormError(err?.message || 'Failed to save payment.')
    } finally {
      setSaving(false)
    }
  }

  const confirmDelete = async () => {
    if (!deleteTarget) return
    await paymentsApi.deletePayment(deleteTarget.txnId)
    toast.success(`Payment ${deleteTarget.txnId} removed.`)
    setDeleteTarget(null)
    fetchData()
  }

  const showTableView = Boolean(selectedBatch || debouncedSearch || channelFilter !== 'All Channels')

  return (
    <div className="flex flex-col gap-5">
      {/* Header matching Class Details */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {selectedBatch && (
            <button
              type="button"
              onClick={() => setSelectedBatch(null)}
              className="p-2 rounded-xl border border-gray-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-gray-50 transition-colors"
              title="Back to all batches"
            >
              <ArrowLeft size={16} />
            </button>
          )}
          <div>
            <h2 className="text-xl font-bold text-slate-800">
              {selectedBatch
                ? `Payment Records · ${selectedBatch.cls}`
                : 'Payment Records'}
            </h2>
            <p className="text-sm text-slate-400 mt-0.5 tabular">
              {displayedRecords.length}{' '}
              {displayedRecords.length === 1 ? 'transaction' : 'transactions'} · Total collected:{' '}
              <span className="font-semibold text-green-600">
                {formatCurrency(totalCollected)}
              </span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 bg-white border border-gray-200 rounded-xl px-3 py-2 w-56 focus-within:border-[#0565FF] transition-colors">
            <Search size={14} className="text-slate-400 shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student, TXN ID…"
              className="bg-transparent text-sm text-slate-700 placeholder-slate-400 outline-none w-full"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="text-slate-400 hover:text-slate-600"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <select
            value={channelFilter}
            onChange={(e) => setChannelFilter(e.target.value)}
            className="select !w-auto min-w-[135px] py-2 px-3 text-sm bg-white border border-gray-200 rounded-xl"
          >
            {CHANNELS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <button
            onClick={() =>
              exportPdf(
                displayedRecords,
                'payment-records',
                [
                  'txnId',
                  'date',
                  'studentId',
                  'studentName',
                  'class',
                  'section',
                  'parentName',
                  'channel',
                  'reference',
                  'amount',
                  'status',
                ],
                { title: 'Payment Records' },
              )
            }
            className="btn-outline"
          >
            <Download size={14} />
            Export PDF
          </button>
        </div>
      </div>

      {/* Academic Year pills matching Class Details */}
      {!showTableView && academicYears.length > 1 && (
        <div className="flex items-center gap-1 bg-gray-100 rounded-xl p-1 w-fit">
          {['All', ...academicYears].map((yr) => (
            <button
              key={yr}
              type="button"
              onClick={() => setSelectedYear(yr)}
              className={clsx(
                'px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all',
                selectedYear === yr
                  ? 'bg-white text-[#0565FF] shadow-sm font-semibold'
                  : 'text-slate-500 hover:text-slate-700',
              )}
            >
              {yr === 'All' ? 'All Years' : `AY ${yr}`}
            </button>
          ))}
        </div>
      )}

      {/* View Switcher inside Table View: Transactions vs By Student */}
      {showTableView && displayedRecords.length > 0 && (
        <div className="flex items-center gap-1 bg-gray-100 rounded-xl p-1 w-fit">
          <button
            type="button"
            onClick={() => setViewMode('transactions')}
            className={clsx(
              'px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all',
              viewMode === 'transactions'
                ? 'bg-white text-[#0565FF] shadow-sm font-semibold'
                : 'text-slate-500 hover:text-slate-700',
            )}
          >
            All Transactions
          </button>
          <button
            type="button"
            onClick={() => setViewMode('byStudent')}
            className={clsx(
              'px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all',
              viewMode === 'byStudent'
                ? 'bg-white text-[#0565FF] shadow-sm font-semibold'
                : 'text-slate-500 hover:text-slate-700',
            )}
          >
            By Student (Installments)
          </button>
        </div>
      )}

      {/* Batch Cards Overview or Transactions Table */}
      {!showTableView ? (
        <PaymentBatchesGrid
          classes={classes}
          batchDetails={batchDetails}
          batchesByYear={batchesByYear}
          academicYears={academicYears}
          selectedYear={selectedYear}
          records={records}
          loading={loading}
          onSelectBatch={(cls, meta) => setSelectedBatch({ cls, meta })}
        />
      ) : viewMode === 'byStudent' && displayedRecords.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {groupedByStudent.map((grp) => {
            const annual = Number(grp.totalFeeAnnual || 0)
            const paid = Number(grp.totalPaid || 0)
            const pct = annual > 0 ? Math.min(100, Math.round((paid / annual) * 100)) : 0
            return (
              <div key={grp.studentId} className="card p-5 flex flex-col gap-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      {grp.studentName}
                    </h3>
                    <p className="text-xs text-slate-400 tabular">
                      {grp.parentName} · {grp.class}-{grp.section} · {grp.studentId}
                    </p>
                  </div>
                  <StatusBadge status={grp.feeStatus} />
                </div>

                {/* Visual Fee Progress */}
                <div>
                  <div className="flex items-center justify-between text-xs tabular mb-1.5">
                    <span className="text-slate-600">
                      Paid <strong className="text-green-600">{formatCurrency(paid)}</strong> of{' '}
                      <strong>{formatCurrency(annual)}</strong>
                    </span>
                    <span className="font-semibold text-slate-700">
                      {pct}% · Due:{' '}
                      <span className={grp.outstanding > 0 ? 'text-red-600' : 'text-green-600'}>
                        {formatCurrency(grp.outstanding)}
                      </span>
                    </span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={clsx(
                        'h-full rounded-full transition-all duration-300',
                        pct === 100 ? 'bg-green-500' : 'bg-[#0565FF]',
                      )}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                {/* Installment Timeline */}
                <div className="flex flex-col gap-2 pt-2 border-t border-slate-100">
                  <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                    Payment Levels ({grp.payments.length})
                  </p>
                  {grp.payments.map((p, idx) => (
                    <div
                      key={p.txnId}
                      className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200/70"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-700 tabular">
                          #{grp.payments.length - idx} · {formatCurrency(p.amount)} · {p.channel}
                          {p.reference ? (
                            <span className="font-normal text-slate-500"> · Ref: {p.reference}</span>
                          ) : null}
                        </p>
                        <p className="text-[11px] text-slate-400 tabular truncate">
                          {formatDate(p.date)} · {p.txnId}
                          {p.note ? ` · ${p.note}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(p)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                          title="Edit payment"
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(p)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                          title="Delete payment"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="card overflow-hidden">
          {loading ? (
            <div className="p-5 flex flex-col gap-2">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-14 rounded-xl bg-gray-100 animate-pulse" />
              ))}
            </div>
          ) : displayedRecords.length === 0 ? (
            <EmptyState
              icon={CreditCard}
              title="No payment records found."
              description="Record a payment for a student or clear your active filters."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-gray-50/80 border-b border-gray-200">
                    <th className="table-header px-5 py-3 text-left">TXN ID / Date</th>
                    <th className="table-header px-4 py-3 text-left">Student / Parent</th>
                    <th className="table-header px-4 py-3 text-left">Batch</th>
                    <th className="table-header px-4 py-3 text-left">Mode & Reference</th>
                    <th className="table-header px-4 py-3 text-right tabular">Amount</th>
                    <th className="table-header px-4 py-3 text-center">Status</th>
                    <th className="table-header px-5 py-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {displayedRecords.map((r) => (
                    <tr key={r.txnId} className="table-row">
                      <td className="table-cell px-5 whitespace-nowrap tabular">
                        <p className="text-xs font-semibold text-slate-700">{r.txnId}</p>
                        <p className="text-xs text-slate-400">{formatDate(r.date)}</p>
                      </td>
                      <td className="table-cell">
                        <p className="text-sm font-semibold text-slate-800 whitespace-nowrap">
                          {r.studentName}
                        </p>
                        <p className="text-xs text-slate-400 tabular whitespace-nowrap">
                          {r.parentName} · {r.studentId}
                        </p>
                      </td>
                      <td className="table-cell text-xs font-medium text-slate-600 whitespace-nowrap">
                        {r.class}-{r.section}
                      </td>
                      <td className="table-cell">
                        <p className="text-xs font-semibold text-slate-700">{r.channel}</p>
                        {(r.reference || r.note) && (
                          <p className="text-xs text-slate-400 tabular">
                            {[r.reference, r.note].filter(Boolean).join(' · ')}
                          </p>
                        )}
                      </td>
                      <td className="table-cell text-right tabular font-semibold text-green-600 whitespace-nowrap">
                        {formatCurrency(r.amount)}
                      </td>
                      <td className="table-cell text-center">
                        <StatusBadge status={r.status} />
                      </td>
                      <td className="table-cell px-5 text-center">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(r)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                            title="Edit payment record"
                          >
                            <Pencil size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(r)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 transition-colors"
                            title="Delete payment record"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Edit Payment Modal */}
      <Modal
        isOpen={paymentModal.open}
        onClose={() => setPaymentModal({ open: false, record: null })}
        title={`Edit Payment — ${paymentModal.record?.txnId || ''}`}
        size="md"
        footer={
          <>
            <button
              onClick={() => setPaymentModal({ open: false, record: null })}
              className="btn-outline"
            >
              Cancel
            </button>
            <button
              onClick={handleSavePayment}
              disabled={saving}
              className="btn-brand disabled:opacity-50"
            >
              {saving ? 'Saving…' : 'Save Changes'}
            </button>
          </>
        }
      >
        <form
          autoComplete="off"
          onSubmit={handleSavePayment}
          className="flex flex-col gap-4"
        >
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
              Student
            </label>
            <div className="input bg-slate-50 text-slate-700 font-medium">
              {paymentModal.record?.studentName} ({paymentModal.record?.class}-
              {paymentModal.record?.section}) · {paymentModal.record?.studentId}
            </div>
          </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
                    Amount (₹) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={form.amount}
                    onChange={(e) => {
                      setForm((f) => ({ ...f, amount: e.target.value }))
                      setFormError('')
                    }}
                    placeholder="Enter amount"
                    className="input"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
                    Payment Mode
                  </label>
                  <select
                    value={form.channel}
                    onChange={(e) => {
                      const ch = e.target.value
                      setForm((f) => ({
                        ...f,
                        channel: ch,
                        reference: ch === 'Cash' ? '' : f.reference,
                      }))
                      setFormError('')
                    }}
                    className="select"
                  >
                    {PAYMENT_MODES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
                    Payment Date <span className="text-red-500">*</span>
                  </label>
                  <DatePickerInput
                    value={form.paidOn}
                    maxDate={new Date().toISOString().split('T')[0]}
                    onChange={(e) => {
                      setForm((f) => ({ ...f, paidOn: e.target.value }))
                      setFormError('')
                    }}
                  />
                </div>

                {form.channel !== 'Cash' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
                      {getReferenceMeta(form.channel).label} <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={form.reference}
                      onChange={(e) => {
                        setForm((f) => ({ ...f, reference: e.target.value }))
                        setFormError('')
                      }}
                      placeholder={getReferenceMeta(form.channel).placeholder}
                      className="input"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
                  Note
                </label>
                <input
                  type="text"
                  value={form.note}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, note: e.target.value }))
                  }
                  placeholder="Optional remark"
                  className="input"
                />
              </div>

              {formError && (
                <p className="text-xs text-red-500 font-medium">{formError}</p>
              )}
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Payment Record"
        size="sm"
        footer={
          <>
            <button onClick={() => setDeleteTarget(null)} className="btn-outline">
              Cancel
            </button>
            <button
              onClick={confirmDelete}
              className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold transition-colors"
            >
              Delete Payment
            </button>
          </>
        }
      >
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-full bg-red-50 text-red-600 shrink-0">
            <AlertTriangle size={18} />
          </div>
          <p className="text-sm text-slate-600 leading-relaxed">
            Delete payment <strong>{deleteTarget?.txnId}</strong> of{' '}
            <strong>{formatCurrency(deleteTarget?.amount)}</strong> for{' '}
            <strong>{deleteTarget?.studentName}</strong>? This will restore the
            due balance on the student&apos;s account.
          </p>
        </div>
      </Modal>
    </div>
  )
}
