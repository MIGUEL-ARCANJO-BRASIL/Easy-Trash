import React from 'react'
import { Map, Gift, User, LogOut, Leaf, FileText, Globe } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useAuth } from '../context/AuthContext'

export const Sidebar: React.FC = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const { signOut, profile } = useAuth()

  const canManage = profile?.role === 'employee' || profile?.role === 'operator' || profile?.role === 'admin'

  const menuItems = [
    { id: 'mapa', label: 'Mapa de Coleta', icon: <Map size={20} />, path: '/app/mapa' },
    { id: 'recompensas', label: 'Ganhar', icon: <Gift size={20} />, path: '/app/recompensas' },
    { id: 'perfil', label: 'Meu Perfil', icon: <User size={20} />, path: '/app/perfil' },
  ]

  if (canManage) {
    menuItems.splice(2, 0, { id: 'relatorios', label: 'Relatórios', icon: <FileText size={20} />, path: '/app/relatorios' })
  }

  const handleLogout = async () => {
    await signOut()
    navigate('/')
  }

  return (
    <aside className="hidden md:flex flex-col w-64 bg-white border-r border-slate-100 h-screen sticky top-0 shrink-0 z-50 p-6 justify-between shadow-[4px_0_24px_rgba(0,0,0,0.015)]">
      <div className="flex flex-col gap-8">
        {/* Brand Logo */}
        <div className="flex items-center gap-3 px-2">
          <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center text-[#10b981] shadow-inner shadow-emerald-500/10">
            <Leaf size={20} className="fill-emerald-100/30" />
          </div>
          <div>
            <h1 className="font-black text-slate-800 text-lg leading-tight">Easy Life</h1>
            <span className="text-[10px] font-bold text-[#10b981] uppercase tracking-widest">Resident App</span>
          </div>
        </div>

        {/* Menu Items */}
        <nav className="flex flex-col gap-2">
          {menuItems.map((item) => {
            const isActive = location.pathname === item.path
            return (
              <Link
                key={item.id}
                to={item.path}
                className="relative group"
              >
                <div className={`flex items-center gap-3 px-4 py-3.5 rounded-2xl font-bold text-sm transition-all duration-300 relative z-10 ${isActive
                    ? 'text-[#10b981] bg-emerald-50/60 shadow-sm shadow-emerald-500/5'
                    : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50/50'
                  }`}>
                  <div className={`transition-transform group-hover:scale-110 duration-300 ${isActive ? 'text-[#10b981]' : 'text-slate-400'}`}>
                    {item.icon}
                  </div>
                  <span>{item.label}</span>
                </div>
                {isActive && (
                  <motion.div
                    layoutId="activeSidebarIndicator"
                    className="absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-8 bg-[#10b981] rounded-r-full z-20"
                    transition={{ type: "spring", stiffness: 300, damping: 30 }}
                  />
                )}
              </Link>
            )
          })}
        </nav>
      </div>

      {/* Footer / User Session */}
      <div className="flex flex-col gap-2 border-t border-slate-50 pt-4">
        {/* Botão para Voltar ao Site institucional */}
        <Link
          to="/"
          className="flex items-center gap-3 px-4 py-3.5 rounded-2xl font-bold text-sm text-slate-500 hover:text-slate-800 hover:bg-slate-50 transition-all group w-full"
        >
          <Globe size={20} className="text-slate-400 transition-transform group-hover:scale-110 duration-300" />
          <span>Voltar ao Site</span>
        </Link>

        {/* Botão de Sair */}
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-4 py-3.5 rounded-2xl font-bold text-sm text-red-500 hover:bg-red-50 transition-all group w-full"
        >
          <LogOut size={20} className="text-red-400 transition-transform group-hover:translate-x-0.5 duration-300" />
          <span>Sair da Conta</span>
        </button>
      </div>
    </aside>
  )
}
