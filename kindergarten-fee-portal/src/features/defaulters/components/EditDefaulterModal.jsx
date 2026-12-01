import { useEffect, useState } from 'react'
import Modal from '../../../shared/components/Modal'

const STATUS_OPTIONS = ['Overdue', 'Due Soon', 'Upcoming']

export default function EditDefaulterModal({ isOpen, onClose, student, onSave }) {
  const [amountDue, setAmountDue] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [status, setStatus] = useState('Overdue')
  const [parentPhone, setParentPhone] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (isOpen && student) {
      setAmountDue(student.amountDue ?? '')
      setDueDate(student.dueDate || '')
      setStatus(student.status || 'Overdue')
      setParentPhone(student.parentPhone || '')
    }
  }, [isOpen, student])

  const handleSave = async () => {
    if (!amountDue || !dueDate) return
    setSaving(true)
    try {
      await onSave(student.id, {
        amountDue: Number(amountDue),
        dueDate,
        status,
        parentPhone: parentPhone.trim(),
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
      title={`Edit Due Record — ${student?.name || ''}`}
      size="md"
      footer={
        <>
          <button onClick={onClose} className="btn-outline">Cancel</button>
          <button
            onClick={handleSave}
            disabled={!amountDue || !dueDate || saving}
            className="btn-brand disabled:opacity-50"
          >
            {saving ? 'Saving…' : 'Save Changes'}
          </button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {student && (
          <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
            <p className="text-sm font-semibold text-slate-800">{student.name}</p>
            <p className="text-xs text-slate-400 tabular">
              {student.id} · {student.class}-{student.section} · {student.parentName}
            </p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
              Amount Due (₹)
            </label>
            <input
              type="number"
              value={amountDue}
              onChange={(e) => setAmountDue(e.target.value)}
              className="input tabular"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
              Due Date
            </label>
            <input
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="input tabular"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
              Status
            </label>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="select">
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
              Parent Phone
            </label>
            <input
              type="text"
              value={parentPhone}
              onChange={(e) => setParentPhone(e.target.value)}
              className="input tabular"
            />
          </div>
        </div>
      </div>
    </Modal>
  )
}
