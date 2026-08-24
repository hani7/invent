import { LayoutDashboard, Package, ScanLine, Bell } from 'lucide-react'

const TABS = [
  { id: 'dashboard', icon: LayoutDashboard, label: 'Dashboard' },
  { id: 'inventory', icon: Package,         label: 'Inventory'  },
  { id: 'scan',      icon: ScanLine,        label: 'Scan'       },
  { id: 'alerts',    icon: Bell,            label: 'Alerts'     },
]

export function iOSTabBar({ active, onChange, alertCount = 0 }) {
  return (
    <nav className="glass-nav fixed bottom-0 inset-x-0 z-50 flex justify-around items-center h-[4.5rem] safe-bottom">
      {TABS.map(({ id, icon: Icon, label }) => {
        const isActive = active === id
        return (
          <button
            key={id}
            onClick={() => onChange(id)}
            className="relative flex flex-col items-center justify-center gap-0.5 px-5 py-2 min-w-[60px]"
          >
            {id === 'alerts' && alertCount > 0 && (
              <span className="absolute top-1 right-2 min-w-[16px] h-4 rounded-full bg-ios-red text-white text-[10px] font-bold flex items-center justify-center px-1">
                {alertCount > 9 ? '9+' : alertCount}
              </span>
            )}
            <Icon
              size={26}
              strokeWidth={isActive ? 2.5 : 1.8}
              className={`transition-colors duration-200 ${isActive ? 'text-ios-blue' : 'text-ios-gray'}`}
            />
            <span className={`text-[10px] font-medium transition-colors duration-200 ${isActive ? 'text-ios-blue' : 'text-ios-gray'}`}>
              {label}
            </span>
          </button>
        )
      })}
    </nav>
  )
}
