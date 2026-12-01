import { httpClient } from './httpClient'
import { automationMock } from '../mock/automationMock'
import { USE_MOCK, MOCK_DELAY } from '../mock/mockConfig'

const delay = (ms) => new Promise((r) => setTimeout(r, ms))
let mockRules = [...automationMock.scheduleRules]
let mockTemplates = { ...automationMock.templates }

export const automationApi = {
  getRules: async () => {
    if (USE_MOCK) {
      await delay(MOCK_DELAY)
      return [...mockRules]
    }
    return httpClient.get('/automation/rules')
  },

  toggleRule: async (id, status) => {
    if (USE_MOCK) {
      await delay(MOCK_DELAY)
      mockRules = mockRules.map((r) => (r.id === id ? { ...r, status } : r))
      return { id, status }
    }
    return httpClient.patch(`/automation/rules/${id}`, { status })
  },

  updateRule: async (id, payload) => {
    if (USE_MOCK) {
      await delay(MOCK_DELAY)
      mockRules = mockRules.map((r) => (r.id === id ? { ...r, ...payload } : r))
      return { id, ...payload }
    }
    return httpClient.put(`/automation/rules/${id}`, payload)
  },

  createRule: async (payload) => {
    if (USE_MOCK) {
      await delay(MOCK_DELAY)
      const created = { id: `rule-${Date.now()}`, ...payload }
      mockRules = [created, ...mockRules]
      return created
    }
    return httpClient.post('/automation/rules', payload)
  },

  deleteRule: async (id) => {
    if (USE_MOCK) {
      await delay(MOCK_DELAY)
      mockRules = mockRules.filter((r) => r.id !== id)
      return { success: true }
    }
    return httpClient.delete(`/automation/rules/${id}`)
  },

  getTemplates: async () => {
    if (USE_MOCK) {
      await delay(MOCK_DELAY)
      return { ...mockTemplates }
    }
    return httpClient.get('/automation/templates')
  },

  updateTemplate: async (id, payload) => {
    if (USE_MOCK) {
      await delay(MOCK_DELAY)
      const existing = mockTemplates[id] || {}
      const updated = { ...existing }
      Object.entries(payload).forEach(([channel, body]) => {
        if (channel === 'email' && typeof existing.email === 'object') {
          updated.email = { ...existing.email, body }
        } else {
          updated[channel] = body
        }
      })
      mockTemplates[id] = updated
      return updated
    }
    return httpClient.put(`/automation/templates/${id}`, payload)
  },

  createTemplate: async (payload) => {
    if (USE_MOCK) {
      await delay(MOCK_DELAY)
      const id = `tmpl-${Date.now()}`
      const created = { id, ...payload }
      mockTemplates[id] = created
      return created
    }
    return httpClient.post('/automation/templates', payload)
  },

  deleteTemplate: async (id) => {
    if (USE_MOCK) {
      await delay(MOCK_DELAY)
      delete mockTemplates[id]
      return { success: true }
    }
    return httpClient.delete(`/automation/templates/${id}`)
  },

  getDeliveryLogs: async (params = {}) => {
    if (USE_MOCK) {
      await delay(MOCK_DELAY)
      return { data: automationMock.deliveryLogs, total: automationMock.deliveryLogs.length }
    }
    return httpClient.get('/automation/logs', { params })
  },
}
