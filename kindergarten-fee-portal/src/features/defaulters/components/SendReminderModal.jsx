import { useState, useEffect, useRef } from 'react'
import Modal from '../../../shared/components/Modal'
import { automationApi } from '../../../services/api/automationApi'
import { formatCurrency } from '../../../shared/utils/formatCurrency'
import { formatDate } from '../../../shared/utils/formatDate'
import { MessageSquare, Phone, Mail, CheckCircle2, ExternalLink, ChevronRight } from 'lucide-react'
import {
  buildFeeReminderText,
  openWhatsAppApp,
} from '../../../shared/utils/whatsappLink'
import clsx from 'clsx'

const WHATSAPP_BATCH_SIZE = 5

const CHANNELS = [
  { id: 'whatsapp', label: 'WhatsApp', icon: MessageSquare, color: 'text-green-600', bg: 'bg-green-50 border-green-200' },
  { id: 'sms', label: 'SMS', icon: Phone, color: 'text-blue-600', bg: 'bg-blue-50 border-blue-200' },
  { id: 'email', label: 'Email', icon: Mail, color: 'text-purple-600', bg: 'bg-purple-50 border-purple-200' },
]

const FALLBACK_TEMPLATES = [
  { id: 'friendly_reminder', name: 'Friendly Reminder' },
  { id: 'due_today', name: 'Due Today Alert' },
  { id: 'gentle_followup', name: 'Gentle Follow-up' },
  { id: 'escalation', name: 'Escalation Notice' },
]

function renderCustomTemplate(body, student, customNote) {
  if (!body || !student) return ''
  const cls = student.section ? `${student.class}-${student.section}` : student.class
  const due = student.dueDate ? formatDate(student.dueDate) : 'soon'
  const amount = Number(student.amountDue ?? student.outstanding ?? 0).toLocaleString('en-IN')
  let rendered = body
    .replace(/\{parent_name\}/g, student.parentName || 'Parent')
    .replace(/\{student_name\}/g, student.name || '')
    .replace(/\{class\}/g, cls || '')
    .replace(/\{amount\}/g, amount)
    .replace(/\{due_date\}/g, due)
    .replace(/\{payment_link\}/g, `https://kinderpay.in/pay/${student.id}`)
  if (customNote?.trim()) {
    rendered += `\n\nNote: ${customNote.trim()}`
  }
  return rendered
}

export default function SendReminderModal({
  isOpen,
  onClose,
  students = [],
  channelMode = null,
  onSend,
}) {
  const [templates, setTemplates] = useState(FALLBACK_TEMPLATES)
  const [selectedChannels, setSelectedChannels] = useState(['whatsapp'])
  const [selectedTemplate, setSelectedTemplate] = useState('friendly_reminder')
  const [sending, setSending] = useState(false)
  const [customNote, setCustomNote] = useState('')
  const [waQueueStep, setWaQueueStep] = useState(false)
  const [waSentIds, setWaSentIds] = useState(new Set())
  const [waBatchIndex, setWaBatchIndex] = useState(0)
  const [openingBatch, setOpeningBatch] = useState(false)
  const cancelledRef = useRef(false)

  useEffect(() => {
    cancelledRef.current = !isOpen
    if (isOpen) {
      setWaQueueStep(false)
      setWaSentIds(new Set())
      setWaBatchIndex(0)
      setOpeningBatch(false)
      if (channelMode === 'whatsapp') {
        setSelectedChannels(['whatsapp'])
      } else if (channelMode === 'sms_email') {
        setSelectedChannels(['sms', 'email'])
      } else {
        setSelectedChannels(['whatsapp'])
      }
      automationApi
        .getTemplates()
        .then((res) => {
          const list = Object.values(res || {})
          if (list.length > 0) {
            setTemplates(list)
            if (!list.some((t) => t.id === selectedTemplate)) {
              setSelectedTemplate(list[0].id)
            }
          }
        })
        .catch(() => {})
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen])

  const isBulk = students.length > 1

  const toggleChannel = (id) => {
    setSelectedChannels((prev) =>
      prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id],
    )
  }

  const buildStudentWaText = (st) => {
    const tmpl = templates.find((t) => t.id === selectedTemplate)
    if (tmpl?.whatsapp) {
      return renderCustomTemplate(tmpl.whatsapp, st, customNote)
    }
    return buildFeeReminderText(st, customNote, selectedTemplate)
  }

  const handleSend = async () => {
    if (selectedChannels.length === 0) return
    setSending(true)
    try {
      await onSend({
        studentIds: students.map((s) => s.id),
        channels: selectedChannels,
        template: selectedTemplate,
        customNote,
      })

      if (selectedChannels.includes('whatsapp')) {
        if (!isBulk && students[0]) {
          openWhatsAppApp(students[0].parentPhone, buildStudentWaText(students[0]))
          onClose()
        } else {
          setWaQueueStep(true)
        }
      } else {
        onClose()
      }
    } finally {
      setSending(false)
    }
  }

  const totalWaBatches = Math.max(1, Math.ceil(students.length / WHATSAPP_BATCH_SIZE))
  const currentWaBatch = students.slice(
    waBatchIndex * WHATSAPP_BATCH_SIZE,
    (waBatchIndex + 1) * WHATSAPP_BATCH_SIZE,
  )
  const pendingInBatch = currentWaBatch.filter((st) => !waSentIds.has(st.id))

  const handleOpenParentWhatsApp = (student) => {
    openWhatsAppApp(student.parentPhone, buildStudentWaText(student))
    setWaSentIds((prev) => new Set(prev).add(student.id))
  }

  const handleOpenBatchWhatsApp = async () => {
    if (pendingInBatch.length === 0 || openingBatch) return
    setOpeningBatch(true)
    try {
      for (let i = 0; i < pendingInBatch.length; i++) {
        if (cancelledRef.current) break
        const st = pendingInBatch[i]
        openWhatsAppApp(st.parentPhone, buildStudentWaText(st))
        setWaSentIds((prev) => new Set(prev).add(st.id))
        if (i < pendingInBatch.length - 1) {
          await new Promise((r) => setTimeout(r, 650))
        }
      }
    } finally {
      setOpeningBatch(false)
    }
  }

  const visibleChannels =
    channelMode === 'whatsapp'
      ? CHANNELS.filter((c) => c.id === 'whatsapp')
      : channelMode === 'sms_email'
        ? CHANNELS.filter((c) => c.id === 'sms' || c.id === 'email')
        : CHANNELS

  const hasWhatsApp = selectedChannels.includes('whatsapp')
  const hasServerChannels =
    selectedChannels.includes('sms') || selectedChannels.includes('email')

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        waQueueStep
          ? `Send via WhatsApp (${waSentIds.size}/${students.length})`
          : isBulk
            ? `Send Reminder — ${students.length} Students`
            : `Send Reminder — ${students[0]?.name}`
      }
      size="md"
      footer={
        waQueueStep ? (
          <div className="flex items-center justify-between w-full gap-2">
            <div className="text-xs text-slate-400">
              {totalWaBatches > 1 &&
                `Batch ${waBatchIndex + 1} of ${totalWaBatches} (max ${WHATSAPP_BATCH_SIZE} at a time)`}
            </div>
            <div className="flex items-center gap-2">
              {waBatchIndex < totalWaBatches - 1 && (
                <button
                  type="button"
                  onClick={() => setWaBatchIndex((i) => Math.min(totalWaBatches - 1, i + 1))}
                  className="btn-outline inline-flex items-center gap-1"
                >
                  Next Batch ({Math.min(WHATSAPP_BATCH_SIZE, students.length - (waBatchIndex + 1) * WHATSAPP_BATCH_SIZE)})
                  <ChevronRight size={14} />
                </button>
              )}
              <button onClick={onClose} className="btn-brand">
                Done
              </button>
            </div>
          </div>
        ) : (
          <>
            <button onClick={onClose} className="btn-outline">
              Cancel
            </button>
            <button
              onClick={handleSend}
              disabled={selectedChannels.length === 0 || sending}
              className="btn-brand disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {sending
                ? 'Sending…'
                : `Send via ${selectedChannels.length} channel${selectedChannels.length > 1 ? 's' : ''}`}
            </button>
          </>
        )
      }
    >
      {waQueueStep ? (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-slate-500">
              {totalWaBatches > 1
                ? `WhatsApp supports ${WHATSAPP_BATCH_SIZE} recipients at a time. Open Batch ${waBatchIndex + 1} below, then proceed to the next batch.`
                : 'Click each parent below (or open all) to launch WhatsApp with their pre-filled fee reminder:'}
            </p>
            <button
              type="button"
              onClick={handleOpenBatchWhatsApp}
              disabled={pendingInBatch.length === 0 || openingBatch}
              className="btn-brand text-xs px-3 py-1.5 shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {openingBatch
                ? 'Opening…'
                : pendingInBatch.length === 0
                  ? 'Batch Sent'
                  : `Open Batch (${pendingInBatch.length})`}
            </button>
          </div>

          {totalWaBatches > 1 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {Array.from({ length: totalWaBatches }, (_, idx) => {
                const slice = students.slice(
                  idx * WHATSAPP_BATCH_SIZE,
                  (idx + 1) * WHATSAPP_BATCH_SIZE,
                )
                const done = slice.every((s) => waSentIds.has(s.id))
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setWaBatchIndex(idx)}
                    className={clsx(
                      'inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors',
                      idx === waBatchIndex
                        ? 'bg-[#0565FF] text-white border-[#0565FF]'
                        : done
                          ? 'bg-green-50 text-green-700 border-green-200'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50',
                    )}
                  >
                    {done && <CheckCircle2 size={12} />}
                    Batch {idx + 1} ({slice.length})
                  </button>
                )
              })}
            </div>
          )}

          <div className="flex flex-col gap-2 max-h-72 overflow-y-auto pr-1">
            {currentWaBatch.map((st) => {
              const opened = waSentIds.has(st.id)
              return (
                <div
                  key={st.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50/70"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-800 truncate">
                      {st.parentName} <span className="font-normal text-slate-400">({st.name})</span>
                    </p>
                    <p className="text-xs text-slate-400 tabular">
                      {st.parentPhone} · {formatCurrency(st.amountDue)} due
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleOpenParentWhatsApp(st)}
                    className={clsx(
                      'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 transition-colors',
                      opened
                        ? 'bg-green-100 text-green-700'
                        : 'bg-green-600 text-white hover:bg-green-700',
                    )}
                  >
                    {opened ? (
                      <>
                        <CheckCircle2 size={14} />
                        Opened
                      </>
                    ) : (
                      <>
                        <ExternalLink size={13} />
                        Open WhatsApp
                      </>
                    )}
                  </button>
                </div>
              )
            })}
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-5">
          {/* Student info */}
          {!isBulk && students[0] && (
            <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
              <div className="w-9 h-9 rounded-full bg-[#FFE8CC] flex items-center justify-center">
                <span className="text-sm font-bold text-[#F77F00]">
                  {students[0].name.charAt(0)}
                </span>
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-700">
                  {students[0].name}
                </p>
                <p className="text-xs text-slate-400 tabular">
                  {students[0].id} · {students[0].class}-{students[0].section} ·{' '}
                  <span className="text-red-500 font-medium">
                    {formatCurrency(students[0].amountDue)} due
                  </span>
                </p>
              </div>
            </div>
          )}

          {isBulk && (
            <div className="p-3 bg-amber-50 border border-amber-100 rounded-xl">
              <p className="text-xs font-medium text-amber-700">
                Sending bulk reminder to <strong>{students.length} students</strong> and their parents.
              </p>
            </div>
          )}

          {/* Channel selection */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-2 uppercase tracking-wide">
              Delivery Channels
            </label>
            <div className="flex flex-wrap gap-2">
              {visibleChannels.map((ch) => {
                const Icon = ch.icon
                const selected = selectedChannels.includes(ch.id)
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => toggleChannel(ch.id)}
                    className={clsx(
                      'flex items-center gap-2 px-3 py-2 rounded-xl border text-sm font-medium transition-all',
                      selected
                        ? clsx(ch.bg, ch.color, 'ring-2 ring-offset-1 ring-current')
                        : 'bg-white border-gray-200 text-slate-500 hover:bg-gray-50',
                    )}
                  >
                    <Icon size={15} />
                    {ch.label}
                  </button>
                )
              })}
            </div>

            {selectedChannels.length > 0 && (
              <div className="mt-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200/70 text-xs text-slate-500 flex flex-col gap-1">
                {hasWhatsApp && (
                  <p>
                    <strong className="text-green-700">WhatsApp:</strong> Opens your logged-in WhatsApp app with the pre-filled message to send directly to the parent.
                    {students.length > WHATSAPP_BATCH_SIZE && (
                      <> Selected {students.length} students will be split into {totalWaBatches} batches of {WHATSAPP_BATCH_SIZE} (WhatsApp limit).</>
                    )}
                  </p>
                )}
                {hasServerChannels && (
                  <p>
                    <strong className="text-slate-700">
                      {[
                        selectedChannels.includes('sms') && 'SMS',
                        selectedChannels.includes('email') && 'Email',
                      ]
                        .filter(Boolean)
                        .join(' & ')}
                      :
                    </strong>{' '}
                    Dispatched automatically via the server.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Template selection */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-2 uppercase tracking-wide">
              Message Template
            </label>
            <div className="flex flex-col gap-1.5">
              {templates.map((t) => (
                <label
                  key={t.id}
                  className={clsx(
                    'flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all',
                    selectedTemplate === t.id
                      ? 'bg-[#FFF3E6] border-[#F77F00] text-[#F77F00]'
                      : 'bg-white border-gray-200 text-slate-700 hover:bg-gray-50',
                  )}
                >
                  <input
                    type="radio"
                    name="template"
                    value={t.id}
                    checked={selectedTemplate === t.id}
                    onChange={() => setSelectedTemplate(t.id)}
                    className="accent-[#F77F00]"
                  />
                  <span className="text-sm font-medium">{t.name}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Custom note */}
          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5 uppercase tracking-wide">
              Custom Note (Optional)
            </label>
            <textarea
              rows={2}
              value={customNote}
              onChange={(e) => setCustomNote(e.target.value)}
              placeholder="Add any extra note for the parent…"
              className="input resize-none"
            />
          </div>
        </div>
      )}
    </Modal>
  )
}
