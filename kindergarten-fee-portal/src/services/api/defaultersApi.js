import { httpClient } from './httpClient'
import { defaultersMock, ledgerMock } from '../mock/defaultersMock'
import { USE_MOCK, MOCK_DELAY } from '../mock/mockConfig'

const delay = (ms) => new Promise((r) => setTimeout(r, ms))
let mockDefaulters = [...defaultersMock]

export const defaultersApi = {
  getDefaulters: async (params = {}) => {
    if (USE_MOCK) {
      await delay(MOCK_DELAY)
      let list = [...mockDefaulters]
      if (params.class) list = list.filter((d) => d.class === params.class)
      if (params.status) list = list.filter((d) => d.status === params.status)
      if (params.search) {
        const q = params.search.toLowerCase()
        list = list.filter(
          (d) =>
            d.name.toLowerCase().includes(q) ||
            d.id.toLowerCase().includes(q) ||
            d.parentName.toLowerCase().includes(q),
        )
      }
      return { data: list, total: list.length }
    }
    return httpClient.get('/defaulters', { params })
  },

  getLedger: async (studentId) => {
    if (USE_MOCK) {
      await delay(MOCK_DELAY)
      if (ledgerMock[studentId]) return ledgerMock[studentId]
      const student = mockDefaulters.find((d) => d.id === studentId)
      if (!student) return null
      return {
        studentName: student.name,
        class: `${student.class} ${student.section}`,
        admissionId: student.id,
        academic: '2024-25',
        fees: [
          { term: 'Term 1', description: 'Tuition Fee', amount: 24000, paid: 24000, status: 'Paid', paidOn: '2024-07-10' },
          { term: 'Term 2', description: 'Tuition & Activity Fee', amount: student.amountDue, paid: 0, status: student.status, paidOn: null },
        ],
        totalDue: student.amountDue,
        totalPaid: 24000,
        payments: [
          { txnId: `TXN-${student.id.slice(-3)}01`, date: '2024-07-10', amount: 24000, channel: 'UPI', status: 'Success' },
        ],
      }
    }
    return httpClient.get(`/students/${studentId}/ledger`)
  },

  sendReminder: async (payload) => {
    if (USE_MOCK) {
      await delay(MOCK_DELAY)
      return { success: true, messageId: `MSG-${Date.now()}`, ...payload }
    }
    return httpClient.post('/reminders/send', payload)
  },

  bulkSendReminder: async (payload) => {
    if (USE_MOCK) {
      await delay(MOCK_DELAY)
      const today = new Date().toISOString().split('T')[0]
      const channel = payload.channels?.[0] || 'WhatsApp'
      const formattedChannel = channel === 'sms' ? 'SMS' : channel === 'email' ? 'Email' : 'WhatsApp'
      mockDefaulters = mockDefaulters.map((d) =>
        payload.studentIds.includes(d.id)
          ? { ...d, lastReminderSent: today, lastReminderChannel: formattedChannel }
          : d,
      )
      return { success: true, sent: payload.studentIds.length, failed: 0 }
    }
    return httpClient.post('/reminders/bulk-send', payload)
  },

  recordOfflinePayment: async (payload) => {
    if (USE_MOCK) {
      await delay(MOCK_DELAY)
      mockDefaulters = mockDefaulters
        .map((d) => {
          if (d.id !== payload.studentId) return d
          const remaining = Math.max(0, d.amountDue - payload.amount)
          return { ...d, amountDue: remaining, status: remaining === 0 ? 'Paid' : d.status }
        })
        .filter((d) => d.amountDue > 0)
      return { success: true, receiptId: `RCP-CASH-${Date.now()}`, ...payload }
    }
    return httpClient.post('/payments/offline', payload)
  },

  updateDefaulter: async (id, payload) => {
    if (USE_MOCK) {
      await delay(MOCK_DELAY)
      mockDefaulters = mockDefaulters.map((d) => (d.id === id ? { ...d, ...payload } : d))
      return { id, ...payload }
    }
    return httpClient.put(`/defaulters/${id}`, payload)
  },
}
