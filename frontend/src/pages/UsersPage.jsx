import React, { useState, useEffect } from 'react';
import { Users, Search, Plus, ShieldAlert, Smartphone, Key, Edit, RefreshCw, Trash2 } from 'lucide-react';
import api from '../api/axios';

export function UsersPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  
  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    email: '',
    role: 'team'
  });
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res = await api.get('/users/', { params: { search } });
      setUsers(res.data.results || res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [search]);

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setFormLoading(true);
    setFormError('');
    try {
      const payload = {
        username: formData.username,
        password: formData.password,
        email: formData.email,
        is_staff: formData.role === 'admin',
        is_superuser: formData.role === 'admin'
      };
      await api.post('/users/', payload);
      setShowModal(false);
      setFormData({ username: '', password: '', email: '', role: 'team' });
      load(); // refresh list
    } catch (err) {
      console.error(err);
      setFormError(err.response?.data?.username?.[0] || 'Erreur lors de la création');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDeleteUser = async (user) => {
    if (!window.confirm(`Supprimer le compte "${user.username}" ? Cette action est irréversible.`)) return;
    try {
      await api.delete(`/users/${user.id}/`);
      load();
    } catch (err) {
      alert(err.response?.data?.detail || 'Erreur lors de la suppression.');
    }
  };

  return (
    <div className="w-full h-full flex flex-col p-[40px] space-y-6">
      
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[28px] font-bold text-gray-900 tracking-tight flex items-center gap-3">
            <Users className="text-gray-900" size={28} />
            Gestion des Utilisateurs
          </h1>
          <p className="text-sm text-gray-500 font-medium mt-1">
            Gérez les accès à l'application mobile et au tableau de bord.
          </p>
        </div>
        <button 
          onClick={() => setShowModal(true)}
          className="bg-gray-900 text-white px-5 py-2.5 rounded-full flex items-center gap-2 font-bold shadow-sm hover:shadow-md hover:bg-black hover:-translate-y-0.5 transition-all"
        >
          <Plus size={18} />
          Ajouter un compte
        </button>
      </div>

      {/* Toolbar */}
      <div className="bg-white border border-gray-100 shadow-[0_4px_20px_rgb(0,0,0,0.03)] p-4 rounded-[20px] flex items-center justify-between">
        <div className="relative w-72">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input 
            type="text"
            placeholder="Rechercher un utilisateur..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-gray-50 border-none rounded-xl pl-9 pr-4 py-2 text-sm font-medium outline-none focus:ring-2 focus:ring-gray-200 transition-all"
          />
        </div>
        <div className="flex gap-2">
          <button onClick={load} className="ios-btn bg-gray-50 text-gray-600 hover:bg-gray-100 px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2">
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            Actualiser
          </button>
        </div>
      </div>

      {/* Users Data Table */}
      <div className="bg-white border border-gray-100 shadow-[0_8px_30px_rgb(0,0,0,0.04)] rounded-[24px] overflow-hidden flex-1 flex flex-col">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50/50 border-b border-gray-100">
                <th className="py-4 px-6 text-xs font-bold text-gray-400 uppercase tracking-wider">Utilisateur</th>
                <th className="py-4 px-6 text-xs font-bold text-gray-400 uppercase tracking-wider">Rôle</th>
                <th className="py-4 px-6 text-xs font-bold text-gray-400 uppercase tracking-wider">Type Équipe</th>
                <th className="py-4 px-6 text-xs font-bold text-gray-400 uppercase tracking-wider">Email</th>
                <th className="py-4 px-6 text-xs font-bold text-gray-400 uppercase tracking-wider">Statut</th>
                <th className="py-4 px-6 text-xs font-bold text-gray-400 uppercase tracking-wider">Dernière Connexion</th>
                <th className="py-4 px-6 text-xs font-bold text-gray-400 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {users.map(user => (
                <tr key={user.id} className="hover:bg-gray-50/50 transition-colors group">
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-gray-50 to-gray-200 flex items-center justify-center shadow-inner border border-gray-200/50">
                        {user.is_superuser ? <ShieldAlert className="text-gray-800" size={18} /> : <Smartphone className="text-gray-800" size={18} />}
                      </div>
                      <div>
                        <p className="text-sm font-bold text-gray-900">{user.username}</p>
                        <p className="text-xs font-medium text-gray-400">ID: {user.id}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-6">
                    <span className={`text-xs font-bold px-2.5 py-1 rounded-md ${
                      user.is_superuser
                        ? 'bg-red-50 text-red-600'
                        : 'bg-blue-50 text-blue-600'
                    }`}>
                      {user.is_superuser ? 'Admin' : 'Team'}
                    </span>
                  </td>
                  <td className="py-4 px-6">
                    {!user.is_superuser && (
                      <select
                        value={user.team_type || 'stock'}
                        onChange={async (e) => {
                          const newType = e.target.value;
                          try {
                            await api.post(`/users/${user.id}/set_team_type/`, { team_type: newType });
                            setUsers(prev => prev.map(u => u.id === user.id ? {...u, team_type: newType} : u));
                          } catch(err) { alert('Erreur'); }
                        }}
                        className="text-xs font-bold px-2 py-1 rounded-lg border border-gray-200 bg-gray-50 focus:outline-none focus:border-gray-400 cursor-pointer"
                      >
                        <option value="stock">📦 Stock</option>
                        <option value="amortissable">📉 Amortissable</option>
                      </select>
                    )}
                    {user.is_superuser && <span className="text-xs text-gray-300">—</span>}
                  </td>
                  <td className="py-4 px-6">
                    <span className="text-sm font-medium text-gray-600">{user.email || '—'}</span>
                  </td>
                  <td className="py-4 px-6">
                    <span className={`text-xs font-bold px-2.5 py-1 rounded-md ${
                      user.is_active ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'
                    }`}>
                      {user.is_active ? 'Actif' : 'Inactif'}
                    </span>
                  </td>
                  <td className="py-4 px-6">
                    <span className="text-sm font-semibold text-gray-700">
                      {user.last_login ? new Date(user.last_login).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : 'Jamais'}
                    </span>
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => {}}
                        className="p-2 text-gray-700 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
                        title="Modifier"
                      >
                        <Edit size={16} />
                      </button>
                      <button
                        onClick={() => {}}
                        className="p-2 text-gray-700 hover:text-orange-500 hover:bg-orange-50 rounded-lg transition-colors"
                        title="Réinitialiser mot de passe"
                      >
                        <Key size={16} />
                      </button>
                      <button
                        onClick={() => handleDeleteUser(user)}
                        className="p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
                        title="Supprimer"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {users.length === 0 && !loading && (
                <tr>
                  <td colSpan="6" className="py-12 text-center text-gray-400 text-sm font-medium">
                    Aucun utilisateur trouvé.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create User Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-8 w-full max-w-md shadow-2xl animate-in fade-in zoom-in duration-200">
            <h2 className="text-xl font-black text-gray-900 tracking-tight uppercase mb-6 flex items-center gap-2">
              <Plus className="text-gray-900" />
              Nouveau Compte
            </h2>
            
            <form onSubmit={handleCreateUser} className="space-y-4">
              {formError && (
                <div className="bg-red-50 text-red-600 px-4 py-3 rounded-xl text-sm font-bold text-center border border-red-100">
                  {formError}
                </div>
              )}
              
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider pl-1">Nom d'utilisateur</label>
                <input 
                  type="text" 
                  value={formData.username}
                  onChange={e => setFormData({...formData, username: e.target.value})}
                  className="w-full bg-gray-50 border-2 border-gray-100 rounded-2xl py-3 px-4 font-bold text-gray-900 placeholder-gray-300 focus:outline-none focus:border-gray-900 transition-all"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider pl-1">Email (Optionnel)</label>
                <input 
                  type="email" 
                  value={formData.email}
                  onChange={e => setFormData({...formData, email: e.target.value})}
                  className="w-full bg-gray-50 border-2 border-gray-100 rounded-2xl py-3 px-4 font-bold text-gray-900 placeholder-gray-300 focus:outline-none focus:border-gray-900 transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider pl-1">Mot de passe</label>
                <input 
                  type="password" 
                  value={formData.password}
                  onChange={e => setFormData({...formData, password: e.target.value})}
                  className="w-full bg-gray-50 border-2 border-gray-100 rounded-2xl py-3 px-4 font-bold text-gray-900 placeholder-gray-300 focus:outline-none focus:border-gray-900 transition-all"
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider pl-1">Rôle</label>
                <select
                  value={formData.role}
                  onChange={e => setFormData({...formData, role: e.target.value})}
                  className="w-full bg-gray-50 border-2 border-gray-100 rounded-2xl py-3 px-4 font-bold text-gray-900 focus:outline-none focus:border-gray-900 transition-all appearance-none cursor-pointer"
                >
                  <option value="team">Team</option>
                  <option value="admin">Admin</option>
                </select>
              </div>

              <div className="flex items-center gap-3 mt-8">
                <button 
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 bg-gray-100 text-gray-600 font-bold py-3.5 rounded-2xl hover:bg-gray-200 transition-all"
                >
                  Annuler
                </button>
                <button 
                  type="submit"
                  disabled={formLoading}
                  className="flex-1 bg-gray-900 text-white font-bold py-3.5 rounded-2xl hover:bg-black transition-all flex justify-center items-center gap-2 shadow-lg shadow-gray-900/30"
                >
                  {formLoading ? <RefreshCw size={18} className="animate-spin" /> : 'Créer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
