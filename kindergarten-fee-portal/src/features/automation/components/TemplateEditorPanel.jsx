import { useEffect, useState } from 'react'
import { MessageSquare, Phone, Mail } from 'lucide-react'
import clsx from 'clsx'

const CHANNELS = [
  { id: 'whatsapp', label: 'WhatsApp', icon: MessageSquare, color: 'text-green-600', bg: 'bg-green-50 border-green-200' },
  { id: 'sms', label: 'SMS', icon: Phone, color: 'text-blue-600', bg: 'bg-blue-50 border-blue-200' },
  { id: 'email', label: 'Email', icon: Mail, color: 'text-purple-600', bg: 'bg-purple-50 border-purple-200' },
]

export default function TemplateEditorPanel({ template, onSave, onPreviewChange }) {
  const [activeChannel, setActiveChannel] = useState('whatsapp')
  const [name, setName] = useState('')
  const [text, setText] = useState('')
  const [saving, setSaving] = useState(false)

  const getChannelText = (tmpl, ch) => {
    if (!tmpl) return ''
    return typeof tmpl[ch] === 'string' ? tmpl[ch] : tmpl[ch]?.body || ''
  }

  useEffect(() => {
    setName(template?.name || '')
    const nextText = getChannelText(template, activeChannel)
    setText(nextText)
    onPreviewChange?.(nextText, activeChannel)
  }, [template, activeChannel, onPreviewChange])

  const handleChannelSwitch = (ch) => {
    setActiveChannel(ch)
  }

  const handleTextChange = (val) => {
    setText(val)
    onPreviewChange?.(val, activeChannel)
  }

  const handleSave = async () => {
    setSaving(true)
    try {
      await onSave({
        name: name.trim() || template?.name || 'Untitled Template',
        channel: activeChannel,
        body: text,
      })
    } finally {
      setSaving(false)
    }
  }

  const VARIABLES = ['{parent_name}', '{student_name}', '{class}', '{amount}', '{due_date}', '{payment_link}']

  return (
    <div className="card p-5 flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-700">Template Editor</h3>
        <span className="text-xs text-slate-400 bg-gray-100 px-2 py-1 rounded-lg truncate">
          {name || template?.name || 'No template selected'}
        </span>
      </div>

      {/* Editable Template Name */}
      <div>
        <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-1">
          Template Name
        </label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Enter template name"
          className="input text-sm"
        />
      </div>

      {/* Channel tabs */}
      <div className="flex gap-2">
        {CHANNELS.map((ch) => {
          const Icon = ch.icon
          return (
            <button
              key={ch.id}
              onClick={() => handleChannelSwitch(ch.id)}
              className={clsx(
                'flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium transition-all',
                activeChannel === ch.id
                  ? clsx(ch.bg, ch.color)
                  : 'bg-white border-gray-200 text-slate-500 hover:bg-gray-50',
              )}
            >
              <Icon size={13} />
              {ch.label}
            </button>
          )
        })}
      </div>

      {/* Variables reference */}
      <div>
        <p className="text-xs font-semibold text-slate-500 mb-2">Available Variables</p>
        <div className="flex flex-wrap gap-1.5">
          {VARIABLES.map((v) => (
            <button
              key={v}
              onClick={() => handleTextChange(text + v)}
              className="px-2 py-0.5 rounded-lg bg-gray-100 text-xs font-mono text-slate-600 hover:bg-[#FFE8CC] hover:text-[#F77F00] transition-colors"
            >
              {v}
            </button>
          ))}
        </div>
      </div>

      {/* Textarea */}
      <textarea
        value={text}
        onChange={(e) => handleTextChange(e.target.value)}
        rows={8}
        className="input resize-none font-mono text-xs leading-relaxed"
        placeholder="Write your message template here…"
      />

      <div className="flex items-center justify-between">
        <span className="text-xs text-slate-400 tabular">{text.length} chars</span>
        <button onClick={handleSave} disabled={saving} className="btn-brand">
          {saving ? 'Saving…' : 'Save Template'}
        </button>
      </div>
    </div>
  )
}
