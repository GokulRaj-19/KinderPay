import { useEffect, useState } from 'react'
import Modal from '../../../shared/components/Modal'
import { formatCurrency } from '../../../shared/utils/formatCurrency'
import { Banknote, CreditCard, Smartphone, Building2 } from 'lucide-react'
import clsx from 'clsx'

const PAYMENT_METHODS = [
  { id: 'cash', label: 'Cash', icon: Banknote },
  { id: 'upi', label: 'UPI / QR', icon: Smartphone },
  { id: 'card', label: 'Card', icon: CreditCard },
  { id: 'netbanking', label: 'Net Banking', icon: Building2 },
  { id: 'cheque', label: 'Cheque', icon: Building2 },
]

export default function OfflinePaymentModal({ isOpen, onClose, student, onSave }) {
  const [amount, setAmount] = useState(student?.amountDue || '')
  const [method, setMethod] = useState('cash')
  const [reference, setReference] = useState('')
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0])
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (isOpen) {
      setAmount(student?.amountDue ?? '')
      setMethod('cash')
      setReference('')
      setPaymentDate(new Date().toISOString().split('T')[0])
      setNote('')
    }
  }, [isOpen, student])

  const handleSave = async () => {
    if (!amount || !method) return
    setSaving(true)
    try {
      await onSave({
        studentId: student.id,
        amount: Number(amount),
        method,
        reference,
        paymentDate,
        note,
      })
      onClose()
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Record Payment — ${student?.name}`}
      size="md"
      footer={
        <>
          <button onClick={onClose} className="btn-outline">Cancel</button>
          <button
            onClick={handleSave}
            disabled={!amount || saving}
            className="btn-brand disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? 'Recording…' : 'Record Payment'}
          </button>
        </>
      }
    >
      <div className="flex flex-col gap-5">
        {student && (
          <div className="p-3 bg-gray-50 rounded-xl flex items-center justify-between tabular">
            <div>
              <p className="text-sm font-semibold text-slate-700">{student.name}</p>
              <p className="text-xs text-slate-400">{student.id} · {student.class}-{student.section}</p>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-400">Outstanding</p>
              <p className="text-base font-bold text-red-600">{formatCurrency(student.amountDue)}</p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
              Amount (₹)
            </label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Enter amount"
              className="input tabular"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
              Payment Date
            </label>
            <input
              type="date"
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
              className="input tabular"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-2 uppercase tracking-wide">
            Payment Method
          </label>
          <div className="flex flex-wrap gap-2">
            {PAYMENT_METHODS.map((m) => {
              const Icon = m.icon
              return (
                <button
                  key={m.id}
                  onClick={() => setMethod(m.id)}
                  className={clsx(
                    'flex items-center gap-2 px-3 py-2 rounded-xl border text-sm font-medium transition-all',
                    method === m.id
                      ? 'bg-[#FFF3E6] border-[#F77F00] text-[#F77F00]'
                      : 'bg-white border-gray-200 text-slate-500 hover:bg-gray-50',
                  )}
                >
                  <Icon size={14} />
                  {m.label}
                </button>
              )
            })}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
            Reference / Receipt No.
          </label>
          <input
            type="text"
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            placeholder="UPI TXN ID, cheque no., etc."
            className="input"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
            Remarks (Optional)
          </label>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            placeholder="Any notes about this payment…"
            className="input resize-none"
          />
        </div>
      </div>
    </Modal>
  )
}
