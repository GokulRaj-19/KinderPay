import { httpClient } from './httpClient'

export const paymentsApi = {
  getPayments: (params = {}) => httpClient.get('/payments', { params }),
  recordPayment: (payload) => httpClient.post('/payments/offline', payload),
  updatePayment: (txnId, payload) => httpClient.put(`/payments/${txnId}`, payload),
  deletePayment: (txnId) => httpClient.delete(`/payments/${txnId}`),
}
