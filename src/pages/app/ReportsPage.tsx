import React, { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  FileText, Gift, Award, Calendar, Search, Filter,
  Loader2, User, Package, Box, Beer, Newspaper, ChevronRight
} from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'

interface Transaction {
  id: string
  points: number
  material_type: string
  created_at: string
  user_id: string
  resident_name?: string
  resident_cpf?: string
}

export const ReportsPage: React.FC = () => {
  const { user, profile } = useAuth()
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedMaterial, setSelectedMaterial] = useState('all')

  const [pointsConfig, setPointsConfig] = useState({
    plastic: 10,
    metal: 25,
    paper: 5,
    glass: 15,
    customDefault: 15
  })

  useEffect(() => {
    const savedConfig = localStorage.getItem('easy_life_points_config')
    if (savedConfig) {
      try {
        setPointsConfig(JSON.parse(savedConfig))
      } catch (e) {
        console.error('Erro ao ler easy_life_points_config em relatórios:', e)
      }
    }
  }, [])

  const fetchValidatedTransactions = async () => {
    if (!user) return
    setLoading(true)
    try {
      // 1. Busca todas as transações deste funcionário
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .eq('employee_id', user.id)
        .order('created_at', { ascending: false })

      if (error) throw error

      // 2. Mapeia os dados buscando o nome e CPF do residente
      const mapped = await Promise.all(
        (data || []).map(async (tx) => {
          let resident_name = 'Residente'
          let resident_cpf = ''

          if (tx.user_id) {
            const { data: resProfile } = await supabase
              .from('profiles')
              .select('name, cpf')
              .eq('id', tx.user_id)
              .single()
            if (resProfile) {
              resident_name = resProfile.name || 'Residente'
              resident_cpf = resProfile.cpf || ''
            }
          }
          return {
            ...tx,
            resident_name,
            resident_cpf
          }
        })
      )

      setTransactions(mapped)
    } catch (err) {
      console.error('Erro ao carregar relatórios:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchValidatedTransactions()
  }, [user])

  // Função para calcular o peso estimado em Kg
  const getEstimatedWeight = (type: string, points: number) => {
    switch (type) {
      case 'plastic': return points / pointsConfig.plastic
      case 'metal': return points / pointsConfig.metal
      case 'paper': return points / pointsConfig.paper
      case 'glass': return points / pointsConfig.glass
      default: return points / pointsConfig.customDefault // Fallback para materiais customizados
    }
  }

  const getMaterialName = (type: string) => {
    switch (type) {
      case 'plastic': return 'Plástico'
      case 'metal': return 'Metal/Alumínio'
      case 'paper': return 'Papel/Papelão'
      case 'glass': return 'Vidro'
      default: return type
    }
  }

  const getMaterialColor = (type: string) => {
    switch (type) {
      case 'plastic': return 'bg-blue-50 text-blue-600 border-blue-200'
      case 'metal': return 'bg-emerald-50 text-emerald-600 border-emerald-200'
      case 'paper': return 'bg-orange-50 text-orange-600 border-orange-200'
      case 'glass': return 'bg-purple-50 text-purple-600 border-purple-200'
      default: return 'bg-slate-50 text-slate-600 border-slate-200'
    }
  }

  const getMaterialIcon = (type: string) => {
    switch (type) {
      case 'plastic': return <Package size={14} />
      case 'metal': return <Box size={14} />
      case 'paper': return <Newspaper size={14} />
      case 'glass': return <Beer size={14} />
      default: return <Package size={14} />
    }
  }

  // Estatísticas Somadas
  const totalDeliveries = transactions.length
  const totalPoints = transactions.reduce((sum, tx) => sum + tx.points, 0)
  const totalWeight = transactions.reduce((sum, tx) => sum + getEstimatedWeight(tx.material_type, tx.points), 0)

  // Filtros em tempo real
  const filteredTransactions = transactions.filter(tx => {
    const matchesSearch =
      (tx.resident_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
      (tx.resident_cpf || '').replace(/\D/g, '').includes(searchTerm.replace(/\D/g, ''))

    const matchesMaterial = selectedMaterial === 'all' || tx.material_type === selectedMaterial

    return matchesSearch && matchesMaterial
  })

  // Ação de Impressão Nativa formatada em PDF
  const handlePrintPdf = () => {
    window.print()
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center flex-col gap-3 font-sans">
        <Loader2 className="animate-spin text-emerald-500" size={32} />
        <p className="text-sm font-bold text-slate-500">Buscando seu histórico de validações...</p>
      </div>
    )
  }

  return (
    <>
      {/* CSS para Impressão Premium em PDF A4 */}
      <style>{`
        @media print {
          /* Esconder elementos comuns do app */
          aside, nav, .no-print, button, input, select {
            display: none !important;
          }
          body {
            background: white !important;
            color: black !important;
            font-family: 'Inter', sans-serif !important;
          }
          main {
            padding: 0 !important;
            margin: 0 !important;
            background: white !important;
          }
          .print-visible {
            display: block !important;
          }
          .print-border {
            border: 1px solid #e2e8f0 !important;
            border-radius: 8px !important;
          }
        }
        @media screen {
          .print-visible {
            display: none !important;
          }
        }
      `}</style>

      {/* Relatório Imprimível Oculto na Tela (Apenas PDF) */}
      <div className="print-visible print-container p-8 font-sans bg-white text-black">
        <div className="flex justify-between items-start border-b-2 border-emerald-500 pb-6 mb-8">
          <div>
            <h1 className="text-3xl font-black text-slate-800">EASY LIFE</h1>
            <p className="text-xs font-bold text-emerald-600 uppercase tracking-widest mt-1">Plataforma de Incentivo à Reciclagem</p>
          </div>
          <div className="text-right">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Relatório de Validações</span>
            <p className="text-sm font-bold text-slate-800 mt-1">{new Date().toLocaleDateString('pt-BR')}</p>
          </div>
        </div>

        {/* Informações do Operador */}
        <div className="bg-slate-50 p-5 rounded-xl border border-slate-200/60 mb-6 grid grid-cols-2 gap-4">
          <div>
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Funcionário / Operador</span>
            <p className="text-sm font-bold text-slate-800 mt-0.5">{profile?.name}</p>
          </div>
          <div>
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">CPF</span>
            <p className="text-sm font-bold text-slate-800 mt-0.5">{profile?.cpf || 'Não cadastrado'}</p>
          </div>
        </div>

        {/* Resumo Consolidado no PDF */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          <div className="border border-slate-200 p-4 rounded-xl text-center">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Coletas Validadas</span>
            <p className="text-2xl font-black text-slate-800 mt-1">{totalDeliveries}</p>
          </div>
          <div className="border border-slate-200 p-4 rounded-xl text-center">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Pontos Gerados</span>
            <p className="text-2xl font-black text-emerald-600 mt-1">{totalPoints} pts</p>
          </div>
          <div className="border border-slate-200 p-4 rounded-xl text-center">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Peso Total (Est.)</span>
            <p className="text-2xl font-black text-slate-800 mt-1">{totalWeight.toFixed(2)} Kg</p>
          </div>
        </div>

        {/* Tabela do PDF */}
        <table className="w-full text-left border-collapse border border-slate-200 print-border">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="p-3 text-xs font-black text-slate-600 uppercase tracking-wider">Residente</th>
              <th className="p-3 text-xs font-black text-slate-600 uppercase tracking-wider">Material</th>
              <th className="p-3 text-xs font-black text-slate-600 uppercase tracking-wider text-right">Peso Est.</th>
              <th className="p-3 text-xs font-black text-slate-600 uppercase tracking-wider text-right">Pontos</th>
              <th className="p-3 text-xs font-black text-slate-600 uppercase tracking-wider text-right">Data</th>
            </tr>
          </thead>
          <tbody>
            {filteredTransactions.map((tx) => (
              <tr key={tx.id} className="border-b border-slate-100">
                <td className="p-3 text-sm font-bold text-slate-800">{tx.resident_name}</td>
                <td className="p-3 text-sm text-slate-600">{getMaterialName(tx.material_type)}</td>
                <td className="p-3 text-sm font-bold text-slate-800 text-right">{getEstimatedWeight(tx.material_type, tx.points).toFixed(2)} Kg</td>
                <td className="p-3 text-sm font-bold text-emerald-600 text-right">+{tx.points}</td>
                <td className="p-3 text-xs text-slate-500 text-right">{new Date(tx.created_at).toLocaleDateString('pt-BR')}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Linha de Assinatura */}
        <div className="mt-20 flex justify-between items-center text-center">
          <div className="w-64 border-t border-slate-300 pt-3">
            <p className="text-xs font-bold text-slate-700">{profile?.name}</p>
            <span className="text-[10px] text-slate-400 uppercase tracking-widest font-medium">Assinatura do Operador</span>
          </div>
          <div className="w-64 border-t border-slate-300 pt-3">
            <span className="text-[10px] text-slate-400 uppercase tracking-widest font-medium">Carimbo da Easy Life</span>
          </div>
        </div>
      </div>

      {/* Visualização de Tela do App */}
      <div className="no-print min-h-screen bg-slate-50 pb-24 pt-8 px-6 font-sans">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <header className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <motion.h1
                initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}
                className="text-3xl font-extrabold text-slate-900 tracking-tight"
              >
                Relatório de <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#10b981] to-teal-500">Validações</span>
              </motion.h1>
              <motion.p
                initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }}
                className="text-slate-500 text-sm mt-1"
              >
                Histórico completo e emissão de relatórios das coletas que você validou.
              </motion.p>
            </div>
            <motion.button
              initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
              onClick={handlePrintPdf}
              className="px-5 py-3.5 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-2xl flex items-center justify-center gap-2 shadow-lg shadow-slate-200 transition-all active:scale-95 group self-start md:self-auto"
            >
              <FileText size={18} className="text-emerald-400 group-hover:scale-110 transition-transform" />
              <span>Gerar PDF / Relatório</span>
            </motion.button>
          </header>

          {/* Cards de Métricas Consolidada */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            {/* Card 1: Entregas */}
            <motion.div
              initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
              className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm shadow-slate-100/50 flex items-center gap-4"
            >
              <div className="p-4 bg-emerald-50 rounded-2xl text-emerald-500">
                <Calendar size={24} />
              </div>
              <div>
                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Total Validado</span>
                <p className="text-2xl font-black text-slate-800 mt-1">{totalDeliveries} coletas</p>
              </div>
            </motion.div>

            {/* Card 2: Pontos */}
            <motion.div
              initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
              className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm shadow-slate-100/50 flex items-center gap-4"
            >
              <div className="p-4 bg-purple-50 rounded-2xl text-purple-500">
                <Award size={24} />
              </div>
              <div>
                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Pontos Concedidos</span>
                <p className="text-2xl font-black text-purple-600 mt-1">{totalPoints} pts</p>
              </div>
            </motion.div>

            {/* Card 3: Peso */}
            <motion.div
              initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
              className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm shadow-slate-100/50 flex items-center gap-4"
            >
              <div className="p-4 bg-blue-50 rounded-2xl text-blue-500">
                <Gift size={24} />
              </div>
              <div>
                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Peso Total (Est.)</span>
                <p className="text-2xl font-black text-blue-600 mt-1">{totalWeight.toFixed(2)} Kg</p>
              </div>
            </motion.div>
          </div>

          {/* Filtros e Busca */}
          <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            {/* Input de Busca */}
            <div className="relative flex-1">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar residente pelo nome ou CPF..."
                className="w-full bg-slate-50 border border-slate-100 rounded-2xl pl-11 pr-4 py-3.5 text-sm font-bold text-slate-700 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:bg-white transition-all"
              />
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
            </div>

            {/* Dropdown Material */}
            <div className="relative">
              <select
                value={selectedMaterial}
                onChange={(e) => setSelectedMaterial(e.target.value)}
                className="appearance-none bg-slate-50 border border-slate-100 rounded-2xl pl-11 pr-10 py-3.5 text-sm font-bold text-slate-700 focus:outline-none focus:border-emerald-500 focus:bg-white transition-all cursor-pointer min-w-[200px]"
              >
                <option value="all">Todos os Materiais</option>
                <option value="plastic">Plástico</option>
                <option value="metal">Metal / Alumínio</option>
                <option value="paper">Papel / Papelão</option>
                <option value="glass">Vidro</option>
              </select>
              <Filter className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
              <ChevronRight className="absolute right-4 top-1/2 -translate-y-1/2 rotate-90 text-slate-300 pointer-events-none" size={18} />
            </div>
          </div>

          {/* Tabela de Histórico */}
          <div className="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
            {filteredTransactions.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/50 border-b border-slate-100">
                      <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-widest pl-6">Residente</th>
                      <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-widest">Material</th>
                      <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-widest text-right">Peso Estimado</th>
                      <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-widest text-right">Pontos Concedidos</th>
                      <th className="px-6 py-4 text-xs font-black text-slate-400 uppercase tracking-widest text-right pr-6">Data</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredTransactions.map((tx) => (
                      <tr key={tx.id} className="border-b border-slate-50 hover:bg-slate-50/40 transition-colors">
                        {/* Nome Residente */}
                        <td className="px-6 py-5 pl-6">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 bg-slate-100 rounded-full flex items-center justify-center text-slate-500">
                              <User size={16} />
                            </div>
                            <div>
                              <p className="text-sm font-bold text-slate-800">{tx.resident_name}</p>
                              <span className="text-[10px] font-bold text-slate-400 tracking-wide">{tx.resident_cpf || 'Sem CPF'}</span>
                            </div>
                          </div>
                        </td>

                        {/* Material */}
                        <td className="px-6 py-5">
                          <div className={`px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 ${getMaterialColor(tx.material_type)}`}>
                            {getMaterialIcon(tx.material_type)}
                            <span>{getMaterialName(tx.material_type)}</span>
                          </div>
                        </td>

                        {/* Peso */}
                        <td className="px-6 py-5 text-sm font-black text-slate-800 text-right">
                          {getEstimatedWeight(tx.material_type, tx.points).toFixed(2)} Kg
                        </td>

                        {/* Pontos */}
                        <td className="px-6 py-5 text-sm font-black text-emerald-600 text-right">
                          +{tx.points} pts
                        </td>

                        {/* Data */}
                        <td className="px-6 py-5 text-xs font-bold text-slate-400 text-right pr-6">
                          {new Date(tx.created_at).toLocaleDateString('pt-BR')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="py-16 text-center flex flex-col items-center justify-center">
                <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center text-slate-300 mb-4">
                  <FileText size={24} />
                </div>
                <h4 className="text-base font-bold text-slate-700">Nenhuma validação encontrada</h4>
                <p className="text-xs text-slate-400 font-semibold mt-1">Use filtros diferentes ou faça buscas mais genéricas.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
