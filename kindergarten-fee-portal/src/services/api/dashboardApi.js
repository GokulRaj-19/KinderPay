import { httpClient } from './httpClient'
import { dashboardMock } from '../mock/dashboardMock'
import { USE_MOCK, MOCK_DELAY } from '../mock/mockConfig'

const delay = (ms) => new Promise((r) => setTimeout(r, ms))

export const dashboardApi = {
  getSummary: async (params = {}) => {
    if (USE_MOCK) {
      await delay(MOCK_DELAY)
      return dashboardMock
    }
    return httpClient.get('/dashboard/summary', { params })
  },
}
