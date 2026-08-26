import { useState, useEffect, useCallback, useMemo } from 'react'
import { Capacitor } from '@capacitor/core'
import { iOSNotificationBanner } from './components/iOSNotificationBanner'
import { QRScannerModal } from './components/QRScannerModal'
import { Dashboard } from './pages/Dashboard'
import { InventoryPage } from './pages/InventoryPage'
import { UnitsPage } from './pages/UnitsPage'
import { ExcelViewerPage } from './pages/ExcelViewerPage'
import { ItemsZonesPage } from './pages/ItemsZonesPage'
import { LoginPage } from './pages/LoginPage'
import { UsersPage } from './pages/UsersPage'
import { TeamLoginPage } from './pages/TeamLoginPage'
import { TeamApp } from './pages/TeamApp'
import { TeamAmortissableApp } from './pages/TeamAmortissableApp'
import { AmortissablePage } from './pages/AmortissablePage'
import { EmplacementPage } from './pages/EmplacementPage'
import { useWebSocket } from './hooks/useWebSocket'
import api from './api/axios'
import { LogOut, LayoutDashboard, FileSpreadsheet, Scale, Building2, Map, Users, TrendingDown, MapPin } from 'lucide-react'

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [activeTab, setActiveTab] = useState(() => localStorage.getItem('activeTab') || 'dashboard')
  const [scanModalOpen, setScanModalOpen]     = useState(false)
  // Scanned Code State (passes to Inventory)
  const [scannedCode, setScannedCode] = useState(null)

  // Store Selection State (passes to Inventory & Excel Viewer)
  const [selectedStore, setSelectedStore] = useState(
    () => localStorage.getItem('selectedStore') || 'BO1'
  )

  // Real-time notifications
  const [notification, setNotification] = useState(null)
  const [alertHistory, setAlertHistory] = useState([])
  const [unreadAlerts, setUnreadAlerts] = useState(0)

  // Check auth on load + fetch real username
  const [username, setUsername] = useState('')
  useEffect(() => {
    if (localStorage.getItem('access_token')) {
      setIsAuthenticated(true)
      api.get('/users/me/').then(r => {
        const u = r.data
        setUsername(u.first_name ? `${u.first_name} ${u.last_name}`.trim() : u.username)
      }).catch(() => setUsername('Admin'))
    }
  }, [])

  const [currentTime, setCurrentTime] = useState(new Date())

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  const formattedDate = new Intl.DateTimeFormat('fr-DZ', {
    weekday: 'long', 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric'
  }).format(currentTime)

  const formattedTime = new Intl.DateTimeFormat('fr-DZ', {
    hour: '2-digit', 
    minute: '2-digit', 
    second: '2-digit',
    hour12: false
  }).format(currentTime)

  const handleLogout = () => {
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')
    localStorage.removeItem('selectedStore')
    localStorage.removeItem('activeTab')
    setIsAuthenticated(false)
    setUsername('')
  }

  const [refreshTrigger, setRefreshTrigger] = useState(0)
  
  // WebSocket Integration
  const onWsMessage = useCallback((data) => {
    if (data.type === 'inventory_update') {
      const alertItem = {
        id: Date.now(),
        ...data,
        timestamp: new Date(),
      }
      setNotification(data)
      setAlertHistory(prev => [alertItem, ...prev].slice(0, 50)) // Keep last 50
      
      // Trigger a reload in active views
      setRefreshTrigger(prev => prev + 1)
      
      // Only increment unread if not on alerts tab
      if (activeTab !== 'alerts') {
         setUnreadAlerts(prev => prev + 1)
      }
    }
  }, [activeTab])

  // Clear unread when visiting alerts tab
  useEffect(() => {
    if (activeTab === 'alerts') setUnreadAlerts(0)
  }, [activeTab])

  const wsUrl = `ws://${window.location.host}/ws/inventory/`
  // We only connect if authenticated
  const { status: wsStatus } = useWebSocket(isAuthenticated ? wsUrl : null, onWsMessage)

  const handleStoreChange = useCallback((store) => {
    setSelectedStore(store)
    localStorage.setItem('selectedStore', store)
  }, [])

  // Memoized nav tab config to avoid rebuilding on every render
  const NAV_TABS = useMemo(() => [
    { id: 'dashboard',    icon: LayoutDashboard, label: 'TABLEAU DE BORD' },
    { id: 'inventory',    icon: Building2,        label: 'MAGASINS' },
    { id: 'sent',         icon: FileSpreadsheet,  label: 'SITUATION MAGASINS' },
    { id: 'units',        icon: Scale,            label: 'UNITE DE MESURE' },
    { id: 'items-zones',  icon: Map,              label: 'ITEMS / ZONES' },
    { id: 'users',        icon: Users,            label: 'UTILISATEURS' },
    { id: 'amortissable', icon: TrendingDown,     label: 'AMORTISSABLE' },
    { id: 'bureaux',      icon: MapPin,           label: 'BUREAUX' },
  ], [])

  const handleTabChange = useCallback((tabId) => {
    setActiveTab(tabId)
    localStorage.setItem('activeTab', tabId)
  }, [])

  const isTeamRoute = window.location.pathname.startsWith('/team') || Capacitor.isNativePlatform()

  if (!isAuthenticated) {
    if (isTeamRoute) {
      return <TeamLoginPage onLogin={() => setIsAuthenticated(true)} />
    }
    return <LoginPage onLogin={() => setIsAuthenticated(true)} />
  }

  // If authenticated but on /team, show correct TeamApp based on team_type
  if (isTeamRoute) {
    const teamType = localStorage.getItem('team_type') || 'stock'
    if (teamType === 'amortissable') {
      return <TeamAmortissableApp />
    }
    return <TeamApp />
  }

  return (
    <div className="h-screen flex flex-col bg-[#F4F5F7] overflow-hidden">
      {/* Global WebSocket Notification */}
      <iOSNotificationBanner 
        notification={notification} 
        onDismiss={() => setNotification(null)} 
      />

      {/* Top Header */}
      <header className="flex items-center justify-between px-8 py-2.5 mx-[20px] mt-[10px] rounded-[20px] shrink-0 safe-top z-40 relative bg-gradient-to-r from-[#990000] via-[#cc0000] to-[#e60000] shadow-[0_4px_20px_rgba(204,0,0,0.25)]">
        
        {/* Left: Logo */}
        <div className="flex justify-start z-10 pt-1.5">
          <img 
            src="/air.png" 
            alt="Air Algérie Logo" 
            className="h-[46px] object-contain drop-shadow-sm" 
          />
        </div>
        
        {/* Center: Title (Absolute Center) */}
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap z-0">
          <span className="text-white font-semibold tracking-wider text-[20px] leading-none drop-shadow-sm">AIR ALGERIE INVENTORY (DMRA) - 2026</span>
        </div>

        {/* Right: Clock & User */}
        <div className="flex justify-end items-center gap-4 text-white z-10">
          <div className="flex flex-col items-end opacity-90 leading-tight mr-2">
            <span className="text-[11px] uppercase tracking-wider font-semibold">{formattedDate}</span>
            <span className="text-sm font-bold tracking-widest">{formattedTime}</span>
          </div>
          <div className="h-6 w-px bg-white/30 hidden md:block"></div>
          <div className="flex items-center gap-3">
            <span className="text-sm font-medium">Hi, <b>{username || 'Admin'}</b></span>
            <button 
              onClick={handleLogout} 
              className="p-1.5 hover:bg-white/20 rounded-full transition-colors"
              title="Déconnexion"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </header>

      {/* Secondary Menu Bar */}
      <nav className="flex items-center justify-center gap-3 px-5 py-3.5 mx-[20px] mt-[10px] rounded-[20px] shrink-0 bg-white shadow-sm z-30 relative font-bold text-[12px] uppercase tracking-wider">
        {NAV_TABS.map(({ id, icon: Icon, label }) => (
          <button
            key={id}
            onClick={() => handleTabChange(id)}
            className={`px-6 py-2.5 rounded-full transition-all duration-300 flex items-center gap-2 ${
              activeTab === id
                ? 'bg-gradient-to-r from-gray-900 to-black text-white shadow-md shadow-gray-900/20 transform scale-105'
                : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
            }`}
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
      </nav>

      {/* Main Content Area (Scrollable) */}
      <main className="flex-1 overflow-y-auto relative bg-[#F4F5F7] mx-[40px]" style={{ paddingBottom: 'calc(4.5rem + env(safe-area-inset-bottom))' }}>
        {activeTab === 'dashboard' && <Dashboard />}
        {activeTab === 'inventory' && (
          <InventoryPage 
            scannedCode={scannedCode} 
            onScanConsumed={() => setScannedCode(null)} 
            refreshTrigger={refreshTrigger}
            activeTab={selectedStore}
            setActiveTab={handleStoreChange}
          />
        )}
        {activeTab === 'sent' && (
          <ExcelViewerPage 
            activeTab={selectedStore} 
            setActiveTab={handleStoreChange} 
          />
        )}
        {activeTab === 'units' && <UnitsPage />}
        {activeTab === 'items-zones' && <ItemsZonesPage />}
        {activeTab === 'users'        && <UsersPage />}
        {activeTab === 'amortissable' && <AmortissablePage />}
        {activeTab === 'bureaux'      && <EmplacementPage />}
      </main>



      {/* Fixed Bottom Tab Bar (Hidden for Desktop Admin) 
      <iOSTabBar 
        active={activeTab} 
        onChange={handleTabChange} 
        alertCount={unreadAlerts} 
      />
      */}
    </div>
  )
}
