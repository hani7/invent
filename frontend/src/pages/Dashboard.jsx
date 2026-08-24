import { useEffect, useState } from 'react'
import { iOSCard } from '../components/iOSCard'
import api from '../api/axios'
import {
  Package, DollarSign, AlertTriangle, Layers,
  TrendingUp, BarChart2, RefreshCw, Activity, PieChart as PieChartIcon
} from 'lucide-react'
import {
  PieChart, Pie, Cell, Tooltip as RechartsTooltip, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Legend
} from 'recharts'

const STORE_COLORS = {
  BO1: '#007AFF', CO1: '#34C759', EO1: '#FF9500', TO1: '#AF52DE',
}

const STORE_TARGETS = {
  BO1: 49257,
  CO1: 3234,
  EO1: 6535,
  TO1: 2501,
}
const COND_COLORS = {
  NEW: '#34C759', INSPECTED: '#007AFF', REPAIRED: '#FF9500',
  OVERHAUL: '#AF52DE', SV: '#5AC8FA', US: '#FF3B30', SCRAP: '#8E8E93',
}

const dictStoreLabel = (storeCode) => {
  const map = {
    'BO1': 'Base Operations',
    'CO1': 'Component Overhaul',
    'EO1': 'Engine Overhaul',
    'TO1': 'Technical Operations'
  }
  return map[storeCode] || storeCode
}

function StatCard({ icon: Icon, label, value, sub, color = '#007AFF', loading }) {
  return (
    <iOSCard>
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-ios-gray uppercase tracking-wide mb-1">{label}</p>
          {loading
            ? <div className="h-7 w-24 bg-gray-200 animate-pulse rounded-lg" />
            : <p className="text-2xl font-bold text-gray-900 tracking-tight">{value}</p>
          }
          {sub && <p className="text-xs text-ios-gray mt-1 truncate">{sub}</p>}
        </div>
        <div className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ml-3"
             style={{ background: `${color}20` }}>
          <Icon size={22} style={{ color }} strokeWidth={2} />
        </div>
      </div>
    </iOSCard>
  )
}

function TargetBreakdownBar({ store, count, color }) {
  const target = STORE_TARGETS[store] || 1
  const pct = Math.min(Math.round((count / target) * 100), 100)
  
  const fmtStr = (n) => new Intl.NumberFormat('fr-FR').format(n).replace(/,/g, ' ')

  return (
    <div>
      <div className="flex justify-between text-sm mb-1.5">
        <span className="font-bold text-gray-900">{store}</span>
        <span className="text-ios-gray font-medium text-[13px]">
          <span className="text-gray-900 font-bold">{fmtStr(count)}</span> articles scannés / {fmtStr(target)}
        </span>
      </div>
      <div className="h-2.5 bg-gray-200 rounded-full overflow-hidden relative">
        <div
          className="h-full rounded-full transition-all duration-1000 ease-out"
          style={{ width: `${pct}%`, background: color }}
        />
      </div>
    </div>
  )
}

export function Dashboard() {
  const [data, setData]       = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)

  const load = async () => {
    try {
      setLoading(true)
      setError(null)
      const res = await api.get('/inventory/dashboard/')
      setData(res.data)
    } catch (e) {
      setError('Failed to load dashboard data.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  const fmt = (n) => new Intl.NumberFormat('fr-DZ', { minimumFractionDigits: 2 }).format(n)

  return (
    <div className="w-full px-[20px] py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-gray-200">
        <div>
          <h1 className="text-[28px] font-bold text-gray-900 tracking-tight">TABLEAU DE BORD</h1>
          <p className="text-sm text-gray-500 font-medium">Vue d'ensemble de l'inventaire aéronautique</p>
        </div>
        <button onClick={load} disabled={loading}
          className="px-5 py-2.5 rounded-full bg-white border border-gray-200 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all text-gray-700 text-sm font-bold flex items-center justify-center gap-2">
          <RefreshCw size={16} className={`${loading ? 'animate-spin text-red-600' : 'text-gray-400'}`} />
          Actualiser
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-100 p-4 rounded-2xl text-red-600 text-sm font-medium flex items-center gap-2">
          <AlertTriangle size={18} />
          {error}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total Value */}
        <div className="bg-white border border-gray-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_12px_40px_rgb(0,0,0,0.08)] hover:-translate-y-1 transition-all duration-300 p-6 rounded-[24px] relative overflow-hidden group">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 to-blue-400 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          <div className="flex justify-between items-start mb-4">
            <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center shadow-sm group-hover:bg-blue-600 group-hover:text-white transition-colors duration-300">
              <DollarSign size={24} />
            </div>
          </div>
          <p className="text-[12px] font-bold text-gray-400 uppercase tracking-widest mb-1">Valeur Totale (DZD)</p>
          {loading ? <div className="h-8 w-32 bg-gray-100 animate-pulse rounded-lg mt-1" /> : <p className="text-gray-900 font-black text-[24px] tracking-tight">{data ? `${fmt(data.total_value)}` : '—'}</p>}
        </div>

        {/* Total Items */}
        <div className="bg-white border border-gray-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_12px_40px_rgb(0,0,0,0.08)] hover:-translate-y-1 transition-all duration-300 p-6 rounded-[24px] relative overflow-hidden group">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-green-500 to-green-400 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          <div className="flex justify-between items-start mb-4">
            <div className="w-12 h-12 bg-green-50 text-green-600 rounded-2xl flex items-center justify-center shadow-sm group-hover:bg-green-600 group-hover:text-white transition-colors duration-300">
              <Package size={24} />
            </div>
          </div>
          <p className="text-[12px] font-bold text-gray-400 uppercase tracking-widest mb-1">Total Articles</p>
          {loading ? <div className="h-8 w-24 bg-gray-100 animate-pulse rounded-lg mt-1" /> : <p className="text-gray-900 font-black text-[24px] tracking-tight">{data?.total_items ?? '—'}</p>}
        </div>

        {/* Low Stock */}
        <div className="bg-white border border-gray-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_12px_40px_rgb(0,0,0,0.08)] hover:-translate-y-1 transition-all duration-300 p-6 rounded-[24px] relative overflow-hidden group">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-red-500 to-red-400 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          <div className="flex justify-between items-start mb-4">
            <div className="w-12 h-12 bg-red-50 text-red-600 rounded-2xl flex items-center justify-center shadow-sm group-hover:bg-red-600 group-hover:text-white transition-colors duration-300">
              <AlertTriangle size={24} />
            </div>
          </div>
          <p className="text-[12px] font-bold text-gray-400 uppercase tracking-widest mb-1">Stock Faible</p>
          {loading ? <div className="h-8 w-16 bg-gray-100 animate-pulse rounded-lg mt-1" /> : <div className="flex items-end gap-2"><p className="text-gray-900 font-black text-[24px] tracking-tight">{data?.low_stock_count ?? '—'}</p><p className="text-[12px] font-medium text-red-500 mb-1.5">qty ≤ 1</p></div>}
        </div>

        {/* Warehouses */}
        <div className="bg-white border border-gray-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] hover:shadow-[0_12px_40px_rgb(0,0,0,0.08)] hover:-translate-y-1 transition-all duration-300 p-6 rounded-[24px] relative overflow-hidden group">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-purple-500 to-purple-400 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          <div className="flex justify-between items-start mb-4">
            <div className="w-12 h-12 bg-purple-50 text-purple-600 rounded-2xl flex items-center justify-center shadow-sm group-hover:bg-purple-600 group-hover:text-white transition-colors duration-300">
              <Layers size={24} />
            </div>
          </div>
          <p className="text-[12px] font-bold text-gray-400 uppercase tracking-widest mb-1">Magasins Actifs</p>
          {loading ? <div className="h-8 w-16 bg-gray-100 animate-pulse rounded-lg mt-1" /> : <p className="text-gray-900 font-black text-[24px] tracking-tight">{data ? Object.keys(data.store_breakdown).length : '—'}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Analytics Chart - Value by Store */}
        {data && (
          <div className="bg-white border border-gray-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-8 rounded-[24px]">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h2 className="text-[20px] font-bold text-gray-900 tracking-tight">Valeur par Magasin (DZD)</h2>
                <p className="text-[13px] font-medium text-gray-500 mt-1">Analyse financière de la répartition du stock</p>
              </div>
              <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center shadow-sm">
                <BarChart2 size={20} />
              </div>
            </div>
            
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={Object.entries(data.store_breakdown).map(([k, v]) => ({ name: k, value: Number(v.value) }))} margin={{ top: 10, right: 10, left: 20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6B7280', fontWeight: 600 }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6B7280' }} tickFormatter={(val) => `${(val / 1000000).toFixed(1)}M`} />
                  <RechartsTooltip cursor={{ fill: '#F3F4F6' }} contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.1)' }} formatter={(val) => [fmt(val) + ' DZD', 'Valeur']} />
                  <Bar dataKey="value" fill="#007AFF" radius={[6, 6, 0, 0]} maxBarSize={50}>
                    {Object.keys(data.store_breakdown).map((key, index) => (
                      <Cell key={`cell-${index}`} fill={STORE_COLORS[key] || '#007AFF'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Analytics Chart - Conditions Pie */}
        {data && (
          <div className="bg-white border border-gray-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-8 rounded-[24px]">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h2 className="text-[20px] font-bold text-gray-900 tracking-tight">Répartition par Condition</h2>
                <p className="text-[13px] font-medium text-gray-500 mt-1">État de navigabilité des articles en stock</p>
              </div>
              <div className="w-10 h-10 bg-green-50 text-green-600 rounded-xl flex items-center justify-center shadow-sm">
                <PieChartIcon size={20} />
              </div>
            </div>
            
            <div className="flex flex-col md:flex-row items-center gap-6 h-[300px]">
              <div className="h-[250px] flex-1 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={Object.entries(data.condition_breakdown).map(([k, v]) => ({ name: v.label, value: v.count, colorKey: k }))}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={90}
                      paddingAngle={5}
                      dataKey="value"
                      stroke="none"
                    >
                      {Object.entries(data.condition_breakdown).map(([k, v], index) => (
                        <Cell key={`cell-${index}`} fill={COND_COLORS[k] || '#8E8E93'} />
                      ))}
                    </Pie>
                    <RechartsTooltip contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 30px rgba(0,0,0,0.1)' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex-1 w-full flex flex-col justify-center gap-4">
                {Object.entries(data.condition_breakdown).map(([k, v]) => (
                  <div key={k} className="flex items-center justify-between group p-2 hover:bg-gray-50 rounded-xl transition-colors cursor-default">
                    <div className="flex items-center gap-3">
                      <div className="w-3 h-3 rounded-full shadow-sm" style={{ background: COND_COLORS[k] || '#8E8E93' }} />
                      <span className="text-[13px] font-bold text-gray-700">{v.label}</span>
                    </div>
                    <span className="text-[15px] font-black text-gray-900">{v.count}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Progress Bars for Warehouses Volume */}
      {data && (
        <div className="bg-white border border-gray-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] p-8 rounded-[24px]">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-[20px] font-bold text-gray-900 tracking-tight">Capacité des Magasins (Volume d'Articles)</h2>
              <p className="text-[13px] font-medium text-gray-500 mt-1">Progression des articles inventoriés par rapport aux objectifs</p>
            </div>
            <div className="w-10 h-10 bg-purple-50 text-purple-600 rounded-xl flex items-center justify-center shadow-sm">
              <Activity size={20} />
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8">
            {['BO1', 'CO1', 'EO1', 'TO1'].map((store) => {
              const info = data.store_breakdown[store] || { count: 0, value: 0 }
              const target = STORE_TARGETS[store] || 1
              const pct = Math.min(Math.round((info.count / target) * 100), 100)
              const colorStr = STORE_COLORS[store] ?? '#cc0000'
              const fmtStr = (n) => new Intl.NumberFormat('fr-FR').format(n).replace(/,/g, ' ')
              
              return (
                <div key={store} className="relative group">
                  <div className="flex justify-between items-end mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-[11px] shadow-sm" style={{ backgroundColor: colorStr }}>
                        {store}
                      </div>
                      <span className="text-[16px] font-black text-gray-900">{dictStoreLabel(store)}</span>
                    </div>
                    <span className="text-gray-500 font-medium text-[13px] bg-gray-50 px-3 py-1 rounded-full border border-gray-100">
                      <span className="text-gray-900 font-bold">{fmtStr(info.count)}</span> / {fmtStr(target)}
                    </span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden shadow-inner relative">
                    <div className="absolute top-0 left-0 h-full rounded-full transition-all duration-1000 ease-out" style={{ width: `${pct}%`, backgroundColor: colorStr }}></div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
