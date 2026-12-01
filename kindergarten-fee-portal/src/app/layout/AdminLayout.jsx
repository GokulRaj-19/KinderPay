import { useState, useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import Sidebar from './Sidebar'
import TopHeader from './TopHeader'
import clsx from 'clsx'

export default function AdminLayout() {
  const { pathname, search } = useLocation()
  const [collapsed, setCollapsed] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 768,
  )

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' })
  }, [pathname, search])

  return (
    <div className="min-h-screen bg-[#F7F9FC] overflow-x-hidden">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
      <TopHeader sidebarCollapsed={collapsed} />

      <main
        className={clsx(
          'pt-16 min-h-screen min-w-0 transition-all duration-300',
          collapsed ? 'pl-16' : 'pl-60',
        )}
      >
        <div className="p-4 sm:p-6 min-w-0">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
