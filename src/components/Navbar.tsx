import React, { useState } from 'react'
import { Recycle, User, LogOut, ChevronDown, LayoutDashboard } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { motion, AnimatePresence } from 'framer-motion'

export const Navbar: React.FC = () => {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, profile, signOut } = useAuth()
  const [dropdownOpen, setDropdownOpen] = useState(false)

  const institutionalLinks = [
    { path: '/', label: 'Início', type: 'link' },
    { path: '/#como-funciona', label: 'Como funciona', type: 'anchor' },
    { path: '/#sobre-nos', label: 'Sobre nós', type: 'anchor' },
  ]

  const functionalLinks = [
    { path: '/pontos', label: 'Pontos de Coleta' },
    { path: '/recompensas', label: 'Recompensas' },
  ]

  const isActive = (path: string) => location.pathname === path

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-100 px-6">
      <div className="max-w-7xl mx-auto h-20 flex items-center justify-between">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 shrink-0">
          <Recycle className="text-[#10b981] w-8 h-8" />
          <span className="text-2xl font-bold text-slate-800 tracking-tight">EasyLife</span>
        </Link>

        {/* Navegação Agrupada */}
        <div className="hidden md:flex items-center">
          {/* Grupo 1: Institucional */}
          <div className="flex items-center gap-6 text-sm font-medium">
            {institutionalLinks.map(link => (
              link.type === 'link' ? (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`transition-all duration-300 pb-1 border-b-2 flex items-center h-7 ${isActive(link.path)
                    ? 'text-[#10b981] border-[#10b981]'
                    : 'text-slate-500 border-transparent hover:text-[#10b981]'
                    }`}
                >
                  {link.label}
                </Link>
              ) : (
                <a
                  key={link.path}
                  href={link.path}
                  className="text-slate-500 border-b-2 border-transparent hover:text-[#10b981] transition-all pb-1 flex items-center h-7"
                >
                  {link.label}
                </a>
              )
            ))}
          </div>

          {/* Separador */}
          <div className="w-[1px] h-6 bg-slate-200 mx-8" />

          {/* Grupo 2: Funcional (Novas Páginas) */}
          <div className="flex items-center gap-6 text-sm font-bold">
            {functionalLinks.map(link => (
              <Link
                key={link.path}
                to={link.path}
                className={`transition-all duration-300 pb-1 border-b-2 flex items-center h-7 ${isActive(link.path)
                  ? 'text-[#10b981] border-[#10b981]'
                  : 'text-slate-500 border-transparent hover:text-[#10b981]'
                  }`}
              >
                {link.label}
              </Link>
            ))}
          </div>
        </div>

        {/* Ações de Autenticação / Perfil do Usuário */}
        <div className="flex items-center gap-4 shrink-0 relative">
          {user ? (
            <div className="relative">
              <button
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="flex items-center gap-2 p-1.5 pr-3 bg-slate-50 hover:bg-slate-100/80 border border-slate-200/50 rounded-2xl transition-all active:scale-95 group"
              >
                {/* Avatar Icon */}
                <div className="w-9 h-9 bg-emerald-50 text-[#10b981] rounded-xl flex items-center justify-center font-bold shadow-inner">
                  <User size={18} className="group-hover:scale-105 transition-transform" />
                </div>
                <div className="hidden sm:flex flex-col text-left">
                  <span className="text-xs font-extrabold text-slate-800 leading-tight">
                    {profile?.name || 'Usuário'}
                  </span>
                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider leading-none">
                    {profile?.role === 'resident' ? 'Morador' : profile?.role === 'employee' ? 'Funcionário' : profile?.role === 'operator' ? 'Operador' : 'Equipe'}
                  </span>
                </div>
                <ChevronDown size={14} className={`text-slate-400 ml-1 transition-transform duration-300 ${dropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              {/* Dropdown Menu Glassmorphism */}
              <AnimatePresence>
                {dropdownOpen && (
                  <>
                    {/* Click Outside overlay */}
                    <div 
                      className="fixed inset-0 z-30" 
                      onClick={() => setDropdownOpen(false)}
                    />
                    
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      className="absolute right-0 mt-2 w-56 bg-white/95 backdrop-blur-md border border-slate-200/50 rounded-2xl shadow-xl shadow-slate-200/40 z-40 p-2 py-2 flex flex-col gap-1"
                    >
                      <div className="px-4 py-2 border-b border-slate-50 mb-1">
                        <p className="text-xs font-bold text-slate-400 uppercase tracking-widest leading-none">Minha Conta</p>
                        <p className="text-sm font-black text-slate-800 truncate mt-1">{profile?.name || 'Usuário'}</p>
                      </div>

                      {/* Botão Ir para o APP */}
                      <Link
                        to="/app"
                        onClick={() => setDropdownOpen(false)}
                        className="flex items-center gap-3 px-3 py-2.5 rounded-xl font-bold text-sm text-[#10b981] hover:bg-emerald-50/60 transition-all group"
                      >
                        <LayoutDashboard size={18} className="text-[#10b981] group-hover:scale-110 transition-transform" />
                        <span>Entrar no App</span>
                      </Link>

                      {/* Botão Sair */}
                      <button
                        onClick={async () => {
                          setDropdownOpen(false)
                          await signOut()
                          navigate('/')
                        }}
                        className="flex items-center gap-3 px-3 py-2.5 rounded-xl font-bold text-sm text-red-500 hover:bg-red-50 transition-all group w-full text-left"
                      >
                        <LogOut size={18} className="text-red-400 group-hover:translate-x-0.5 transition-transform" />
                        <span>Sair da Conta</span>
                      </button>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <>
              <Link to="/login" className="px-6 py-2 text-sm font-bold text-slate-500 hover:text-[#10b981] transition-all">Entrar</Link>
              <Link to="/register" className="px-6 py-2 text-sm font-bold text-white bg-[#10b981] hover:bg-[#059669] rounded-xl shadow-lg shadow-emerald-100 transition-all active:scale-95">Cadastrar</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  )
}
