import { httpClient } from './httpClient'
import { studentsMock } from '../mock/studentsMock'
import { USE_MOCK, MOCK_DELAY } from '../mock/mockConfig'

const delay = (ms) => new Promise((r) => setTimeout(r, ms))
let mockStudents = [...studentsMock]

export const studentsApi = {
  getStudents: async (params = {}) => {
    if (USE_MOCK) {
      await delay(MOCK_DELAY)
      let list = [...mockStudents]
      if (params.class) list = list.filter((s) => s.class === params.class)
      if (params.status) list = list.filter((s) => s.feeStatus === params.status)
      if (params.search) {
        const q = params.search.toLowerCase()
        list = list.filter(
          (s) =>
            s.name.toLowerCase().includes(q) ||
            s.id.toLowerCase().includes(q) ||
            s.parentName.toLowerCase().includes(q),
        )
      }
      return { data: list, total: list.length }
    }
    return httpClient.get('/students', { params })
  },

  getStudent: async (id) => {
    if (USE_MOCK) {
      await delay(MOCK_DELAY)
      return mockStudents.find((s) => s.id === id) || null
    }
    return httpClient.get(`/students/${id}`)
  },

  createStudent: async (payload) => {
    if (USE_MOCK) {
      await delay(MOCK_DELAY)
      const annual = payload.class === 'Pre-KG' ? 42000 : payload.class === 'LKG' ? 48000 : 54000
      const created = {
        ...payload,
        id: `ADM-2024-${String(mockStudents.length + 100).padStart(3, '0')}`,
        feeStatus: 'Upcoming',
        totalFeeAnnual: annual,
        totalPaid: 0,
        outstanding: annual,
        photoUrl: null,
      }
      mockStudents = [created, ...mockStudents]
      return created
    }
    return httpClient.post('/students', payload)
  },

  updateStudent: async (id, payload) => {
    if (USE_MOCK) {
      await delay(MOCK_DELAY)
      mockStudents = mockStudents.map((s) => (s.id === id ? { ...s, ...payload, id } : s))
      return { ...payload, id }
    }
    return httpClient.put(`/students/${id}`, payload)
  },

  deleteStudent: async (id) => {
    if (USE_MOCK) {
      await delay(MOCK_DELAY)
      mockStudents = mockStudents.filter((s) => s.id !== id)
      return { success: true }
    }
    return httpClient.delete(`/students/${id}`)
  },
}
