import { MessageSquare, Mail, Download, X } from 'lucide-react'

export default function BulkActionsBar({
  selectedCount,
  onSendWhatsApp,
  onSendSmsEmail,
  onExport,
  onClear,
}) {
  if (selectedCount === 0) return null

  return (
    <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2.5 bg-slate-800 text-white px-5 py-3 rounded-2xl shadow-xl border border-slate-700">
      <span className="text-sm font-medium tabular">
        <span className="font-bold text-[#F77F00]">{selectedCount}</span> selected
      </span>

      <div className="w-px h-5 bg-slate-600" />

      <button
        onClick={onSendWhatsApp}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-green-600 hover:bg-green-700 text-xs font-semibold transition-colors whitespace-nowrap"
      >
        <MessageSquare size={13} />
        WhatsApp
      </button>

      <button
        onClick={onSendSmsEmail}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0565FF] hover:bg-[#0452D6] text-xs font-semibold transition-colors whitespace-nowrap"
      >
        <Mail size={13} />
        SMS &amp; Email
      </button>

      <button
        onClick={onExport}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-xs font-semibold transition-colors whitespace-nowrap"
      >
        <Download size={13} />
        Export PDF
      </button>

      <button
        onClick={onClear}
        className="p-1.5 rounded-lg hover:bg-slate-600 text-slate-400 hover:text-white transition-colors"
      >
        <X size={15} />
      </button>
    </div>
  )
}
