import { useLocation } from 'react-router-dom'
import clsx from 'clsx'

const ROUTE_TITLES = {
  dashboard: 'Dashboard',
  defaulters: 'Defaulter Management',
  classes: 'Class Details',
  students: 'Class Details',
  payments: 'Payment Records',
  automation: 'Reminder Automation',
  checkout: 'Parent Checkout',
  settings: 'Settings',
}

export default function TopHeader({ sidebarCollapsed }) {
  const location = useLocation()
  const path = location.pathname.split('/')[1]
  const title = ROUTE_TITLES[path] || 'KinderPay'

  return (
    <header
      className={clsx(
        'fixed top-0 right-0 z-20 h-16 bg-white border-b border-gray-200 flex items-center px-6 transition-all duration-300',
        sidebarCollapsed ? 'left-16' : 'left-60',
      )}
    >
      {/* Highlighted Page Heading */}
      <div className="flex-1 min-w-0 flex items-center gap-3">
        <span className="w-1 h-6 rounded-full bg-[#0565FF] shrink-0" aria-hidden="true" />
        <h1 className="text-lg font-bold tracking-tight text-slate-900 truncate">
          {title}
        </h1>
      </div>
    </header>
  )
}
