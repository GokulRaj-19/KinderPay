import { useEffect, useState } from 'react'
import SlideDrawer from '../../../shared/components/SlideDrawer'
import StatusBadge from '../../../shared/components/StatusBadge'
import { defaultersApi } from '../../../services/api/defaultersApi'
import { formatCurrency } from '../../../shared/utils/formatCurrency'
import { formatDate } from '../../../shared/utils/formatDate'
import { Phone, Mail, MessageSquare, MessageCircle } from 'lucide-react'
import { buildFeeReminderText, buildWhatsAppUrl } from '../../../shared/utils/whatsappLink'

export default function StudentLedgerDrawer({ isOpen, onClose, student, onSendReminder }) {
  const [ledger, setLedger] = useState(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (isOpen && student?.id) {
      setLoading(true)
      defaultersApi.getLedger(student.id).then((data) => {
        setLedger(data)
        setLoading(false)
      })
    }
  }, [isOpen, student?.id])

  return (
    <SlideDrawer
      isOpen={isOpen}
      onClose={onClose}
      title={student ? `Ledger — ${student.name}` : 'Student Ledger'}
    >
      {loading ? (
        <div className="flex flex-col gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-14 rounded-xl bg-gray-100 animate-pulse" />
          ))}
        </div>
      ) : ledger ? (
        <div className="flex flex-col gap-6">
          {/* Student header */}
          <div className="flex items-start gap-3 p-4 bg-[#FFF3E6] rounded-xl border border-[#FFE8CC]">
            <div className="w-10 h-10 rounded-full bg-[#F77F00] flex items-center justify-center shrink-0">
              <span className="text-sm font-bold text-white">
                {ledger.studentName.charAt(0)}
              </span>
            </div>
            <div className="flex-1">
              <p className="text-sm font-bold text-slate-800">{ledger.studentName}</p>
              <p className="text-xs text-slate-500 tabular">{ledger.admissionId} · {ledger.class}</p>
              <p className="text-xs text-slate-400">AY {ledger.academic}</p>
            </div>
            <div className="text-right tabular">
              <p className="text-xs text-slate-400">Outstanding</p>
              <p className="text-lg font-bold text-red-600">{formatCurrency(ledger.totalDue)}</p>
            </div>
          </div>

          {/* Contact */}
          {student && (
            <div className="flex items-center gap-2">
              <a
                href={`tel:${student.parentPhone}`}
                className="flex-1 flex items-center gap-2 p-2.5 bg-green-50 border border-green-100 rounded-xl text-xs font-medium text-green-700 hover:bg-green-100 transition-colors"
              >
                <Phone size={13} /> {student.parentPhone}
              </a>
              <a
                href={`mailto:${student.parentEmail}`}
                className="flex-1 flex items-center gap-2 p-2.5 bg-purple-50 border border-purple-100 rounded-xl text-xs font-medium text-purple-700 hover:bg-purple-100 transition-colors truncate"
              >
                <Mail size={13} /> {student.parentEmail}
              </a>
              <a
                href={buildWhatsAppUrl(student.parentPhone, buildFeeReminderText(student))}
                className="p-2.5 bg-green-50 border border-green-200 rounded-xl text-green-600 hover:bg-green-100 transition-colors"
                title="Send via WhatsApp App"
              >
                <MessageCircle size={14} />
              </a>
              <button
                onClick={() => onSendReminder(student)}
                className="p-2.5 bg-[#FFF3E6] border border-[#FFE8CC] rounded-xl text-[#F77F00] hover:bg-[#FFE8CC] transition-colors"
                title="Send reminder"
              >
                <MessageSquare size={14} />
              </button>
            </div>
          )}

          {/* Fee breakdown */}
          <div>
            <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">
              Fee Breakdown
            </h4>
            <div className="card overflow-hidden">
              <table className="w-full">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-100">
                    <th className="table-header px-4 py-2.5 text-left">Term / Description</th>
                    <th className="table-header px-4 py-2.5 text-right">Amount</th>
                    <th className="table-header px-4 py-2.5 text-right">Paid</th>
                    <th className="table-header px-4 py-2.5 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {ledger.fees.map((fee, i) => (
                    <tr key={i} className="hover:bg-gray-50/50">
                      <td className="px-4 py-3">
                        <p className="text-xs font-semibold text-slate-600">{fee.term}</p>
                        <p className="text-xs text-slate-400">{fee.description}</p>
                      </td>
                      <td className="px-4 py-3 text-right text-sm font-medium text-slate-700 tabular">
                        {formatCurrency(fee.amount)}
                      </td>
                      <td className="px-4 py-3 text-right text-sm font-medium text-green-600 tabular">
                        {formatCurrency(fee.paid)}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <StatusBadge status={fee.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="border-t-2 border-gray-200 bg-gray-50">
                  <tr>
                    <td className="px-4 py-3 text-sm font-bold text-slate-700">Total</td>
                    <td className="px-4 py-3 text-right text-sm font-bold text-slate-700 tabular">
                      {formatCurrency(ledger.totalDue + ledger.totalPaid)}
                    </td>
                    <td className="px-4 py-3 text-right text-sm font-bold text-green-700 tabular">
                      {formatCurrency(ledger.totalPaid)}
                    </td>
                    <td />
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Payment history */}
          <div>
            <h4 className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">
              Payment History
            </h4>
            <div className="flex flex-col gap-2">
              {ledger.payments.map((pmt) => (
                <div
                  key={pmt.txnId}
                  className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl"
                >
                  <div className="flex-1">
                    <p className="text-xs font-semibold text-slate-700 tabular">{pmt.txnId}</p>
                    <p className="text-xs text-slate-400 tabular">
                      {formatDate(pmt.date)} · {pmt.channel}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-green-600 tabular">
                      {formatCurrency(pmt.amount)}
                    </p>
                    <StatusBadge status={pmt.status} showDot={false} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="text-center py-16 text-slate-400 text-sm">
          No ledger data available.
        </div>
      )}
    </SlideDrawer>
  )
}
