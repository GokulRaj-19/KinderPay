import { Smartphone, Signal, Battery, Wifi } from 'lucide-react'

export default function MobileMessagePreview({ message = '', channel = 'whatsapp' }) {
  // Replace template variables with sample data
  const preview = message
    .replace(/{parent_name}/g, 'Rahul Sharma')
    .replace(/{student_name}/g, 'Aryan Sharma')
    .replace(/{class}/g, 'UKG-A')
    .replace(/{amount}/g, '18,500')
    .replace(/{due_date}/g, '05 Dec 2024')
    .replace(/{payment_link}/g, 'kinderpay.in/pay/ADM-001')

  const channelColors = {
    whatsapp: { header: 'bg-[#128C7E]', bubble: 'bg-[#DCF8C6]' },
    sms: { header: 'bg-blue-600', bubble: 'bg-white border border-gray-200' },
    email: { header: 'bg-purple-600', bubble: 'bg-white border border-gray-200' },
  }
  const cfg = channelColors[channel] || channelColors.whatsapp

  return (
    <div className="card p-5">
      <h3 className="text-sm font-semibold text-slate-700 mb-4">Live Preview</h3>

      {/* Phone frame */}
      <div className="mx-auto w-56 flex flex-col rounded-3xl overflow-hidden border-4 border-slate-800 shadow-xl bg-white">
        {/* Status bar */}
        <div className="bg-slate-800 flex items-center justify-between px-4 py-1">
          <span className="text-white text-[9px] font-bold tabular">9:41</span>
          <div className="flex items-center gap-1">
            <Signal size={9} className="text-white" />
            <Wifi size={9} className="text-white" />
            <Battery size={9} className="text-white" />
          </div>
        </div>

        {/* App header */}
        <div className={`${cfg.header} px-3 py-2 flex items-center gap-2`}>
          <div className="w-6 h-6 rounded-full bg-white/20 flex items-center justify-center">
            <Smartphone size={12} className="text-white" />
          </div>
          <div>
            <p className="text-white text-[10px] font-bold">KinderPay School</p>
            <p className="text-white/70 text-[8px]">online</p>
          </div>
        </div>

        {/* Chat area */}
        <div className="flex-1 bg-[#ECE5DD] min-h-48 p-3 overflow-y-auto">
          {/* Timestamp */}
          <div className="flex justify-center mb-2">
            <span className="text-[8px] text-slate-500 bg-white/60 px-2 py-0.5 rounded-full">Today</span>
          </div>

          {/* Message bubble */}
          <div className="flex justify-end">
            <div className={`max-w-[85%] rounded-xl rounded-tr-sm px-3 py-2 shadow-sm ${cfg.bubble}`}>
              <pre className="text-[9px] text-slate-800 whitespace-pre-wrap font-sans leading-relaxed break-words">
                {preview || 'Your message will appear here…'}
              </pre>
              <div className="flex justify-end mt-1">
                <span className="text-[8px] text-slate-400 tabular">9:41 AM ✓✓</span>
              </div>
            </div>
          </div>
        </div>

        {/* Input bar */}
        <div className="bg-[#F0F0F0] border-t border-gray-200 px-2 py-1.5 flex items-center gap-1">
          <div className="flex-1 bg-white rounded-full px-3 py-1">
            <span className="text-[9px] text-slate-400">Type a message…</span>
          </div>
        </div>
      </div>
    </div>
  )
}
