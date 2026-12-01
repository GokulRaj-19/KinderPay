import { Navigate, createBrowserRouter } from 'react-router-dom'
import AdminLayout from './layout/AdminLayout'

import DashboardPage from '../features/dashboard/pages/DashboardPage'
import DefaultersPage from '../features/defaulters/pages/DefaultersPage'
import StudentsPage from '../features/students/pages/StudentsPage'
import PaymentsPage from '../features/payments/pages/PaymentsPage'
import AutomationPage from '../features/automation/pages/AutomationPage'
import SettingsPage from '../features/settings/pages/SettingsPage'

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Navigate to="/dashboard" replace />,
  },
  {
    path: '/',
    element: <AdminLayout />,
    children: [
      { path: 'dashboard', element: <DashboardPage /> },
      { path: 'defaulters', element: <DefaultersPage /> },
      { path: 'classes', element: <StudentsPage /> },
      { path: 'students', element: <StudentsPage /> },
      { path: 'payments', element: <PaymentsPage /> },
      { path: 'automation', element: <AutomationPage /> },
      { path: 'settings', element: <SettingsPage /> },
    ],
  },
  {
    path: '*',
    element: (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-gray-50">
        <div className="text-6xl font-black text-gray-200">404</div>
        <p className="text-slate-500 text-sm">Page not found.</p>
        <a href="/dashboard" className="btn-brand">Go to Dashboard</a>
      </div>
    ),
  },
])
