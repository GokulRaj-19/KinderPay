import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  AlertTriangle,
  BookOpen,
  CreditCard,
  Bot,
  GraduationCap,
  Settings,
  ChevronRight,
} from 'lucide-react'
import clsx from 'clsx'

const navItems = [
  {
    section: 'Main',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/classes', label: 'Class Details', icon: BookOpen },
      { to: '/defaulters', label: 'Defaulters', icon: AlertTriangle },
      { to: '/payments', label: 'Payment Records', icon: CreditCard },
      { to: '/automation', label: 'Automation', icon: Bot },
    ],
  },
]

export default function Sidebar({ collapsed, onToggle }) {
  return (
    <aside
      className={clsx(
        'fixed left-0 top-0 h-full z-30 bg-white border-r border-slate-200 flex flex-col transition-all duration-300',
        collapsed ? 'w-16' : 'w-60',
      )}
    >
      {/* Logo */}
      <div className="h-16 flex items-center px-4 border-b border-slate-200 shrink-0">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className="w-8 h-8 rounded-lg bg-[#0565FF] shadow-sm flex items-center justify-center shrink-0">
            <GraduationCap size={16} className="text-white" />
          </div>
          {!collapsed && (
            <div className="overflow-hidden">
              <p className="text-sm font-bold font-display text-slate-900 leading-tight truncate">KinderPay</p>
              <p className="text-[10px] text-slate-500 font-medium tracking-wide uppercase truncate">Fee Management</p>
            </div>
          )}
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto scrollbar-thin py-4 px-2">
        {navItems.map((section) => (
          <div key={section.section} className="mb-5">
            {!collapsed && (
              <p className="text-[10px] font-semibold text-slate-400 uppercase tracking-widest px-3 mb-2">
                {section.section}
              </p>
            )}
            <ul className="flex flex-col gap-0.5">
              {section.items.map(({ to, label, icon: Icon }) => (
                <li key={to}>
                  <NavLink
                    to={to}
                    className={({ isActive }) =>
                      clsx(
                        'nav-link',
                        collapsed && 'justify-center px-2',
                        isActive && 'active',
                      )
                    }
                    title={collapsed ? label : undefined}
                  >
                    <Icon size={18} className="shrink-0" />
                    {!collapsed && <span className="truncate">{label}</span>}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      {/* Bottom */}
      <div className="px-2 pb-4 flex flex-col gap-0.5">
        <NavLink
          to="/settings"
          className={({ isActive }) =>
            clsx('nav-link', collapsed && 'justify-center px-2', isActive && 'active')
          }
          title={collapsed ? 'Settings' : undefined}
        >
          <Settings size={18} className="shrink-0" />
          {!collapsed && <span>Settings</span>}
        </NavLink>
        <button
          onClick={onToggle}
          className="nav-link justify-center mt-1"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <ChevronRight
            size={16}
            className={clsx('transition-transform duration-300', !collapsed && 'rotate-180')}
          />
        </button>
      </div>
    </aside>
  )
}
