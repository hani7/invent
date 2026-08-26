import { useState } from 'react'
import axios from 'axios'
import { User, Lock, ChevronRight } from 'lucide-react'

export function LoginPage({ onLogin }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading]   = useState(false)
  const [error, setError]       = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const res = await axios.post('http://192.168.1.71:8000/api/auth/token/', { username, password })
      localStorage.setItem('access_token', res.data.access)
      localStorage.setItem('refresh_token', res.data.refresh)
      onLogin()
    } catch (err) {
      setError('Identifiants incorrects.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-[#F8F9FA] relative overflow-hidden font-sans">
      
      {/* Premium Background Orbs */}
      <div className="absolute top-[-20%] left-[-10%] w-[800px] h-[800px] bg-gradient-to-br from-[#cc0000]/10 to-transparent rounded-full mix-blend-multiply blur-[120px] animate-pulse-dot" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[600px] h-[600px] bg-gradient-to-tl from-[#990000]/10 to-transparent rounded-full mix-blend-multiply blur-[100px]" style={{ animationDelay: '1s' }} />

      <div className="w-full max-w-md relative z-10 animate-fade-in px-4">
        <div className="bg-white/95 backdrop-blur-xl border border-white shadow-[0_24px_80px_rgba(0,0,0,0.07)] rounded-[32px] p-10 overflow-hidden relative">
          
          {/* Subtle top accent line */}
          <div className="absolute top-0 left-0 w-full h-1.5 bg-gradient-to-r from-[#990000] via-[#cc0000] to-[#e60000]"></div>

          <div className="flex flex-col items-center text-center mb-10 mt-2">
            <div className="bg-white shadow-[0_8px_20px_rgba(0,0,0,0.04)] border border-gray-100 p-5 rounded-[24px] mb-6 hover:scale-105 transition-transform duration-300">
               <img src="/logo-air-algerie.jpg" alt="Air Algérie" className="h-[50px] object-contain" style={{ mixBlendMode: 'multiply' }} />
            </div>
            <h1 className="text-[26px] font-black text-gray-900 tracking-tight uppercase">Air Algérie</h1>
            <h2 className="text-[14px] font-bold text-[#cc0000] tracking-[0.2em] mt-1">INVENTORY SYSTEM</h2>
          </div>

          {error && (
            <div className="mb-6 p-4 rounded-2xl bg-red-50 border border-red-100 text-sm text-[#cc0000] font-medium text-center flex items-center justify-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#cc0000] animate-pulse"></span>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none text-gray-400 group-focus-within:text-[#cc0000] transition-colors">
                <User size={20} />
              </div>
              <input
                type="text"
                placeholder="Nom d'utilisateur"
                className="w-full pl-[52px] pr-5 py-4 rounded-[20px] bg-gray-50/80 border border-gray-200 text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#cc0000] focus:ring-4 focus:ring-[#cc0000]/10 transition-all font-medium text-[15px]"
                value={username}
                onChange={e => setUsername(e.target.value)}
                required
              />
            </div>
            
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none text-gray-400 group-focus-within:text-[#cc0000] transition-colors">
                <Lock size={20} />
              </div>
              <input
                type="password"
                placeholder="Mot de passe"
                className="w-full pl-[52px] pr-5 py-4 rounded-[20px] bg-gray-50/80 border border-gray-200 text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#cc0000] focus:ring-4 focus:ring-[#cc0000]/10 transition-all font-medium text-[15px]"
                value={password}
                onChange={e => setPassword(e.target.value)}
                required
              />
            </div>

            <div className="pt-4">
              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 rounded-[20px] bg-gradient-to-r from-[#990000] to-[#cc0000] text-white font-bold text-[16px] shadow-[0_8px_25px_rgba(204,0,0,0.3)] hover:shadow-[0_12px_35px_rgba(204,0,0,0.4)] hover:-translate-y-0.5 disabled:opacity-70 disabled:cursor-not-allowed transition-all duration-300 flex items-center justify-center gap-2"
              >
                {loading ? 'Connexion...' : 'Se connecter'}
                {!loading && <ChevronRight size={20} />}
              </button>
            </div>
          </form>
          
          <div className="mt-10 text-center">
             <p className="text-[11px] text-gray-400 font-semibold tracking-wider">© 2026 AIR ALGERIE. TOUS DROITS RÉSERVÉS.</p>
          </div>
          
        </div>
      </div>
    </div>
  )
}
