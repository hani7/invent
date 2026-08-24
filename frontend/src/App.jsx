import { useState, useEffect, useCallback } from 'react'
import { Capacitor } from '@capacitor/core'
import { iOSTabBar } from './components/iOSTabBar'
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
import { AmortissablePage } from './pages/AmortissablePage'
import { useWebSocket } from './hooks/useWebSocket'
import { Bell, LogOut, LayoutDashboard, PackageSearch, FileSpreadsheet, Scale, Building2, Map, Users, TrendingDown } from 'lucide-react'
import { iOSCard } from './components/iOSCard'

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [activeTab, setActiveTab] = useState(() => localStorage.getItem('activeTab') || 'dashboard')
  const [scanModalOpen, setScanModalOpen]     = useState(false)
  // Scanned Code State (passes to Inventory)
  const [scannedCode, setScannedCode] = useState(null)

  // Store Selection State (passes to Inventory & Excel Viewer)
  const [selectedStore, setSelectedStore] = useState('BOI')

  // Real-time notifications
  const [notification, setNotification] = useState(null)
  const [alertHistory, setAlertHistory] = useState([])
  const [unreadAlerts, setUnreadAlerts] = useState(0)

  // Check auth on load
  useEffect(() => {
    if (localStorage.getItem('access_token')) {
      setIsAuthenticated(true)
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
    setIsAuthenticated(false)
  }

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

  // Handle Tab Change (Intercept Scan tab)
  const handleTabChange = (tabId) => {
    if (tabId === 'scan') {
      setScanModalOpen(true)
    } else {
      setActiveTab(tabId)
      localStorage.setItem('activeTab', tabId)
    }
  }

  const handleScan = (code) => {
    setScannedCode(code)
    setActiveTab('inventory')
  }

  const isTeamRoute = window.location.pathname.startsWith('/team') || Capacitor.isNativePlatform()

  if (!isAuthenticated) {
    if (isTeamRoute) {
      return <TeamLoginPage onLogin={() => setIsAuthenticated(true)} />
    }
    return <LoginPage onLogin={() => setIsAuthenticated(true)} />
  }

  // If authenticated but on /team, show TeamApp
  if (isTeamRoute) {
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
            <span className="text-sm font-medium">Hi, <b>Admin</b></span>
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
        <button 
          onClick={() => { setActiveTab('dashboard'); localStorage.setItem('activeTab', 'dashboard'); }} 
          className={`px-6 py-2.5 rounded-full transition-all duration-300 flex items-center gap-2 ${activeTab === 'dashboard' ? 'bg-gradient-to-r from-gray-900 to-black text-white shadow-md shadow-gray-900/20 transform scale-105' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'}`}
        >
          <LayoutDashboard size={16} />
          TABLEAU DE BORD
        </button>
        <button 
          onClick={() => { setActiveTab('inventory'); localStorage.setItem('activeTab', 'inventory'); }} 
          className={`px-6 py-2.5 rounded-full transition-all duration-300 flex items-center gap-2 ${activeTab === 'inventory' ? 'bg-gradient-to-r from-gray-900 to-black text-white shadow-md shadow-gray-900/20 transform scale-105' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'}`}
        >
          <Building2 size={16} />
          MAGASINS
        </button>
        <button 
          onClick={() => { setActiveTab('sent'); localStorage.setItem('activeTab', 'sent'); }} 
          className={`px-6 py-2.5 rounded-full transition-all duration-300 flex items-center gap-2 ${activeTab === 'sent' ? 'bg-gradient-to-r from-gray-900 to-black text-white shadow-md shadow-gray-900/20 transform scale-105' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'}`}
        >
          <FileSpreadsheet size={16} />
          SITUATION MAGASINS
        </button>
        <button 
          onClick={() => { setActiveTab('units'); localStorage.setItem('activeTab', 'units'); }} 
          className={`px-6 py-2.5 rounded-full transition-all duration-300 flex items-center gap-2 ${activeTab === 'units' ? 'bg-gradient-to-r from-gray-900 to-black text-white shadow-md shadow-gray-900/20 transform scale-105' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'}`}
        >
          <Scale size={16} />
          UNITE DE MESURE
        </button>
        <button 
          onClick={() => { setActiveTab('items-zones'); localStorage.setItem('activeTab', 'items-zones'); }} 
          className={`px-6 py-2.5 rounded-full transition-all duration-300 flex items-center gap-2 ${activeTab === 'items-zones' ? 'bg-gradient-to-r from-gray-900 to-black text-white shadow-md shadow-gray-900/20 transform scale-105' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'}`}
        >
          <Map size={16} />
          ITEMS / ZONES
        </button>
        <button 
          onClick={() => { setActiveTab('users'); localStorage.setItem('activeTab', 'users'); }} 
          className={`px-6 py-2.5 rounded-full transition-all duration-300 flex items-center gap-2 ${activeTab === 'users' ? 'bg-gradient-to-r from-gray-900 to-black text-white shadow-md shadow-gray-900/20 transform scale-105' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'}`}
        >
          <Users size={16} />
          UTILISATEURS
        </button>
        <button 
          onClick={() => { setActiveTab('amortissable'); localStorage.setItem('activeTab', 'amortissable'); }} 
          className={`px-6 py-2.5 rounded-full transition-all duration-300 flex items-center gap-2 ${activeTab === 'amortissable' ? 'bg-gradient-to-r from-gray-900 to-black text-white shadow-md shadow-gray-900/20 transform scale-105' : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'}`}
        >
          <TrendingDown size={16} />
          AMORTISSABLE
        </button>
      </nav>

      {/* Main Content Area (Scrollable) */}
      <main className="flex-1 overflow-y-auto relative bg-[#F4F5F7] mx-[40px]" style={{ paddingBottom: 'calc(4.5rem + env(safe-area-inset-bottom))' }}>
        {activeTab === 'dashboard' && <Dashboard />}
        {activeTab === 'inventory' && (
          <InventoryPage 
            scannedCode={scannedCode} 
            onScanConsumed={() => setScannedCode(null)} 
            activeTab={selectedStore}
            setActiveTab={setSelectedStore}
          />
        )}
        {activeTab === 'sent' && (
          <ExcelViewerPage 
            activeTab={selectedStore} 
            setActiveTab={setSelectedStore} 
          />
        )}
        {activeTab === 'units' && <UnitsPage />}
        {activeTab === 'items-zones' && <ItemsZonesPage />}
        {activeTab === 'users' && <UsersPage />}
        {activeTab === 'amortissable' && <AmortissablePage />}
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
