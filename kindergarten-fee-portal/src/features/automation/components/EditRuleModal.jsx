import { useEffect, useState } from 'react'
import Modal from '../../../shared/components/Modal'
import { MessageSquare, Phone, Mail } from 'lucide-react'
import clsx from 'clsx'

const CHANNELS = [
  { id: 'WhatsApp', label: 'WhatsApp', icon: MessageSquare },
  { id: 'SMS', label: 'SMS', icon: Phone },
  { id: 'Email', label: 'Email', icon: Mail },
]

export default function EditRuleModal({ isOpen, onClose, rule, onSave }) {
  const [name, setName] = useState('')
  const [trigger, setTrigger] = useState('')
  const [channels, setChannels] = useState(['WhatsApp'])
  const [studentsTargeted, setStudentsTargeted] = useState('0')
  const [lastRun, setLastRun] = useState('')
  const [nextRun, setNextRun] = useState('')
  const [status, setStatus] = useState('Active')
  const [saving, setSaving] = useState(false)

  const isEditing = Boolean(rule?.id)

  useEffect(() => {
    if (isOpen) {
      if (rule?.id) {
        setName(rule.name || '')
        setTrigger(rule.trigger || '')
        setChannels(rule.channels || ['WhatsApp'])
        setStudentsTargeted(String(rule.studentsTargeted ?? 0))
        setLastRun(rule.lastRun || '')
        setNextRun(rule.nextRun || '')
        setStatus(rule.status || 'Active')
      } else {
        setName('')
        setTrigger('')
        setChannels(['WhatsApp'])
        setStudentsTargeted('0')
        setLastRun(new Date().toISOString().split('T')[0])
        setNextRun('')
        setStatus('Active')
      }
    }
  }, [isOpen, rule])

  const toggleChannel = (ch) => {
    setChannels((prev) =>
      prev.includes(ch) ? prev.filter((c) => c !== ch) : [...prev, ch],
    )
  }

  const handleSave = async () => {
    if (!name.trim() || !trigger.trim() || channels.length === 0) return
    setSaving(true)
    try {
      await onSave(rule?.id || null, {
        name: name.trim(),
        trigger: trigger.trim(),
        channels,
        studentsTargeted: Number(studentsTargeted) || 0,
        lastRun: lastRun || null,
        nextRun: nextRun || null,
        status,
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
      title={isEditing ? `Edit Rule — ${rule.name}` : 'Add Schedule Rule'}
      size="md"
      footer={
        <>
          <button onClick={onClose} className="btn-outline">Cancel</button>
          <button
            onClick={handleSave}
            disabled={!name.trim() || !trigger.trim() || channels.length === 0 || saving}
            className="btn-brand disabled:opacity-50"
          >
            {saving ? 'Saving…' : isEditing ? 'Save Rule' : 'Add Rule'}
          </button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
            Rule Name
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. 5-Day Pre-Due Reminder"
            className="input"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
            Trigger Condition
          </label>
          <input
            type="text"
            value={trigger}
            onChange={(e) => setTrigger(e.target.value)}
            placeholder="e.g. 5 days before due date"
            className="input"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-600 mb-2 uppercase tracking-wide">
            Channels
          </label>
          <div className="flex flex-wrap gap-2">
            {CHANNELS.map((ch) => {
              const Icon = ch.icon
              const active = channels.includes(ch.id)
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => toggleChannel(ch.id)}
                  className={clsx(
                    'flex items-center gap-1.5 px-3 py-2 rounded-lg border text-sm font-medium transition-all',
                    active
                      ? 'bg-[#FFF3E6] border-[#F77F00] text-[#F77F00]'
                      : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50',
                  )}
                >
                  <Icon size={14} />
                  {ch.label}
                </button>
              )
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
              Targeted Students
            </label>
            <input
              type="number"
              min="0"
              value={studentsTargeted}
              onChange={(e) => setStudentsTargeted(e.target.value)}
              className="input tabular"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
              Status
            </label>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="select">
              <option value="Active">Active</option>
              <option value="Paused">Paused</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
              Last Run
            </label>
            <input
              type="date"
              value={lastRun}
              onChange={(e) => setLastRun(e.target.value)}
              className="input tabular"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
              Next Run
            </label>
            <input
              type="date"
              value={nextRun}
              onChange={(e) => setNextRun(e.target.value)}
              className="input tabular"
            />
          </div>
        </div>
      </div>
    </Modal>
  )
}
