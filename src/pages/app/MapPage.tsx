import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { CollectionMap } from '../../components/Map'
import { Search, MapPin, X, Filter, Navigation as NavIcon, Package, ExternalLink, Navigation, Plus, Clock, Loader2, Check, MoreVertical, Edit, Trash2, AlertTriangle } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../context/AuthContext'
interface Point {
  id: string
  name: string
  address: string
  latitude: number
  longitude: number
  materials: string[]
  cep?: string
  opening_hours?: string
}
export const MapPage: React.FC = () => {
  const { profile } = useAuth()
  const [points, setPoints] = useState<any[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedPoint, setSelectedPoint] = useState<[number, number] | null>(null)
  const [selectedPointData, setSelectedPointData] = useState<Point | null>(null)
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [userLocation, setUserLocation] = useState<[number, number] | null>(null)

  // Estados para Cadastro de Ecoponto
  const [isAddModalOpen, setIsAddModalOpen] = useState(false)
  const [newPointName, setNewPointName] = useState('')
  const [newPointCep, setNewPointCep] = useState('')
  const [newPointNumber, setNewPointNumber] = useState('')
  const [newPointAddress, setNewPointAddress] = useState('')
  const [streetName, setStreetName] = useState('')
  const [districtName, setDistrictName] = useState('')
  const [cityName, setCityName] = useState('')
  const [stateName, setStateName] = useState('')
  const [newPointStartHour, setNewPointStartHour] = useState('08:00')
  const [newPointEndHour, setNewPointEndHour] = useState('17:00')
  const [newPointMaterials, setNewPointMaterials] = useState<string[]>([])
  const [newPointLat, setNewPointLat] = useState<number | null>(null)
  const [newPointLng, setNewPointLng] = useState<number | null>(null)
  const [isGeocoding, setIsGeocoding] = useState(false)
  const [geocodingError, setGeocodingError] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [saveSuccess, setSaveSuccess] = useState(false)
  const [showCustomMaterialInput, setShowCustomMaterialInput] = useState(false)
  const [customMaterialText, setCustomMaterialText] = useState('')

  const [activeMenuPointId, setActiveMenuPointId] = useState<string | null>(null)
  const [editingPoint, setEditingPoint] = useState<any | null>(null)
  const [deletingPoint, setDeletingPoint] = useState<any | null>(null)
  const [toastMessage, setToastMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null)
  const [showManualCoords, setShowManualCoords] = useState(false)

  const showToast = (text: string, type: 'success' | 'error' = 'success') => {
    setToastMessage({ text, type })
    setTimeout(() => setToastMessage(null), 4000)
  }

  const canManage = profile?.role === 'operator' || profile?.role === 'employee' || profile?.role === 'admin'

  // Função para calcular distância em KM (Haversine)
  const getDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371
    const dLat = (lat2 - lat1) * Math.PI / 180
    const dLon = (lon2 - lon1) * Math.PI / 180
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2)
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    return R * c
  }

  const fetchPoints = async () => {
    const { data } = await supabase.from('collection_points').select('*')
    if (data) setPoints(data)
  }

  useEffect(() => {
    // Obter localização do usuário para os pontos mais próximos
    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition((pos) => {
        setUserLocation([pos.coords.latitude, pos.coords.longitude])
      }, () => {
        setUserLocation([-3.119, -60.021]) // Centro de Manaus fallback
      })
    }
    fetchPoints()

    // Fechar menus de 3 pontinhos ao clicar na tela
    const handleCloseMenu = () => setActiveMenuPointId(null)
    window.addEventListener('click', handleCloseMenu)
    return () => window.removeEventListener('click', handleCloseMenu)
  }, [])

  const clearFormFields = () => {
    setNewPointName('')
    setNewPointCep('')
    setNewPointNumber('')
    setNewPointAddress('')
    setStreetName('')
    setDistrictName('')
    setCityName('')
    setStateName('')
    setNewPointStartHour('08:00')
    setNewPointEndHour('17:00')
    setNewPointMaterials([])
    setNewPointLat(null)
    setNewPointLng(null)
    setShowCustomMaterialInput(false)
    setCustomMaterialText('')
    setEditingPoint(null)
    setShowManualCoords(false)
  }

  const handleToggleMenu = (e: React.MouseEvent, pointId: string) => {
    e.stopPropagation()
    setActiveMenuPointId(activeMenuPointId === pointId ? null : pointId)
  }

  const handleStartEdit = (e: React.MouseEvent, p: any) => {
    e.stopPropagation()
    setActiveMenuPointId(null)
    setEditingPoint(p)

    setNewPointName(p.name)
    const hours = p.opening_hours || '08:00 - 17:00'
    const hoursParts = hours.split(' - ')
    setNewPointStartHour(hoursParts[0] || '08:00')
    setNewPointEndHour(hoursParts[1] || '17:00')

    // Parse do endereço estruturado
    // Formato esperado: "Avenida Margarita, 9360 - Nova Cidade - Manaus/AM"
    const parts = p.address.split(' - ')
    const streetAndNum = parts[0] || ''
    const district = parts[1] || ''
    const cityState = parts[2] || ''

    const streetParts = streetAndNum.split(', ')
    const street = streetParts[0] || ''
    const number = streetParts[1] || ''

    const cityStateParts = cityState.split('/')
    const city = cityStateParts[0] || ''
    const state = cityStateParts[1] || ''

    setStreetName(street)
    setNewPointNumber(number)
    setDistrictName(district)
    setCityName(city)
    setStateName(state)
    setNewPointAddress(p.address)
    setNewPointCep(p.cep || '')

    setNewPointLat(p.latitude)
    setNewPointLng(p.longitude)

    const standardMaterials = ['Plástico', 'Papel', 'Vidro', 'Metal']
    const selectedStandards = p.materials.filter((m: string) => standardMaterials.includes(m))
    const customMat = p.materials.find((m: string) => !standardMaterials.includes(m))

    setNewPointMaterials(selectedStandards)
    if (customMat) {
      setShowCustomMaterialInput(true)
      setCustomMaterialText(customMat)
    } else {
      setShowCustomMaterialInput(false)
      setCustomMaterialText('')
    }

    setIsAddModalOpen(true)
  }

  const handleDeletePoint = async () => {
    if (!deletingPoint) return
    setIsSaving(true)
    try {
      const { data, error } = await supabase
        .from('collection_points')
        .delete()
        .eq('id', deletingPoint.id)
        .select()

      if (error) throw error

      if (!data || data.length === 0) {
        throw new Error('Nenhum registro foi excluído. Verifique se a política de DELETE (RLS) está criada no Supabase.')
      }

      await fetchPoints()

      // Se os detalhes do ponto excluído estiverem abertos, fecha-os
      if (selectedPointData && selectedPointData.id === deletingPoint.id) {
        setSelectedPointData(null)
        setSelectedPoint(null)
      }

      showToast(`Ecoponto "${deletingPoint.name}" excluído com sucesso!`, 'success')
      setDeletingPoint(null)
    } catch (err: any) {
      console.error(err)
      showToast('Erro ao excluir ecoponto: ' + (err.message || 'Sem permissão (RLS)'), 'error')
    } finally {
      setIsSaving(false)
    }
  }

  // Função para formatar CEP (máscara 00000-000)
  const handleCepChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value.replace(/\D/g, '')
    if (value.length > 8) value = value.substring(0, 8)
    if (value.length > 5) {
      value = `${value.substring(0, 5)}-${value.substring(5)}`
    }
    setNewPointCep(value)

    const rawCep = value.replace(/\D/g, '')
    if (rawCep.length === 8) {
      lookupCep(rawCep)
    }
  }

  const lookupCep = async (cep: string) => {
    setIsGeocoding(true)
    setGeocodingError('')
    try {
      const response = await fetch(`https://cep.awesomeapi.com.br/json/${cep}`)
      if (!response.ok) throw new Error('CEP não encontrado')
      const data = await response.json()

      setStreetName(data.address || '')
      setDistrictName(data.district || '')
      setCityName(data.city || '')
      setStateName(data.state || '')

      const formattedAddress = `${data.address || ''}, ${data.district || ''} - ${data.city || ''}/${data.state || ''}`
      setNewPointAddress(formattedAddress)

      if (data.lat && data.lng) {
        setNewPointLat(parseFloat(data.lat))
        setNewPointLng(parseFloat(data.lng))
      } else {
        throw new Error('Coordenadas não disponíveis para este CEP')
      }
    } catch (err: any) {
      console.error(err)
      setGeocodingError(err.message || 'Erro ao buscar CEP')
      setNewPointLat(null)
      setNewPointLng(null)
    } finally {
      setIsGeocoding(false)
    }
  }

  const handleSavePoint = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!newPointName.trim() || !streetName.trim() || !newPointNumber.trim()) {
      setGeocodingError('Por favor, preencha o nome, busque o CEP e digite o número da rua.')
      return
    }

    if (showCustomMaterialInput && !customMaterialText.trim()) {
      setGeocodingError('Por favor, digite o nome do outro material ou desmarque a opção "Outro...".')
      return
    }

    const finalMaterials = [...newPointMaterials]
    if (showCustomMaterialInput && customMaterialText.trim()) {
      const formattedCustom = customMaterialText.trim().charAt(0).toUpperCase() + customMaterialText.trim().slice(1)
      finalMaterials.push(formattedCustom)
    }

    if (finalMaterials.length === 0) {
      setGeocodingError('Por favor, selecione pelo menos um material aceito.')
      return
    }

    setIsSaving(true)
    setGeocodingError('')

    let lat = newPointLat
    let lng = newPointLng

    // Tenta obter geolocalização exata pelo número da rua via Nominatim API pública do OpenStreetMap
    if (streetName && newPointNumber.trim() && cityName) {
      try {
        const query = `${streetName}, ${newPointNumber.trim()}, ${cityName} - ${stateName}, Brazil`
        const response = await fetch(
          `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=1`,
          {
            headers: {
              'User-Agent': 'EasyLifeEcopontoGeocoder/1.0'
            }
          }
        )
        if (response.ok) {
          const data = await response.json()
          if (data && data[0]) {
            // Só aceita o Nominatim se encontrou um número de casa/prédio exato (place_rank > 26 ou addresstype diferente de road/highway)
            // Se encontrar apenas a avenida genérica (road/highway), o CEP do AwesomeAPI é muito mais preciso no segmento correto.
            const isExactHouse = data[0].addresstype !== 'road' && data[0].addresstype !== 'highway' && data[0].place_rank > 26;

            if (isExactHouse) {
              lat = parseFloat(data[0].lat)
              lng = parseFloat(data[0].lon)
              console.log("High precision exact house geocoding success:", lat, lng)
            } else {
              console.log("Nominatim found general road segment. Keeping highly accurate CEP location fallback:", lat, lng)
            }
          }
        }
      } catch (err) {
        console.error("Erro no Nominatim high precision:", err)
      }
    }

    if (lat === null || lng === null) {
      setIsSaving(false)
      setGeocodingError('Não foi possível geolocalizar este endereço. Por favor, verifique o CEP e o número.')
      return
    }

    const finalAddress = `${streetName}, ${newPointNumber.trim()} - ${districtName} - ${cityName}/${stateName}`

    try {
      if (editingPoint) {
        // Modo Edição
        const { error } = await supabase
          .from('collection_points')
          .update({
            name: newPointName,
            address: finalAddress,
            latitude: lat,
            longitude: lng,
            materials: finalMaterials,
            opening_hours: `${newPointStartHour} - ${newPointEndHour}`,
            cep: newPointCep
          })
          .eq('id', editingPoint.id)

        if (error) throw error

        // Atualizar o selectedPointData se for o mesmo que foi editado
        if (selectedPointData && selectedPointData.id === editingPoint.id) {
          setSelectedPointData({
            ...selectedPointData,
            name: newPointName,
            address: finalAddress,
            latitude: lat,
            longitude: lng,
            materials: finalMaterials,
            opening_hours: `${newPointStartHour} - ${newPointEndHour}`,
            cep: newPointCep
          } as any)
        }
      } else {
        // Modo Cadastro
        const { error } = await supabase
          .from('collection_points')
          .insert([
            {
              name: newPointName,
              address: finalAddress,
              latitude: lat,
              longitude: lng,
              materials: finalMaterials,
              opening_hours: `${newPointStartHour} - ${newPointEndHour}`,
              cep: newPointCep
            }
          ])

        if (error) throw error
      }

      setSaveSuccess(true)
      await fetchPoints()
      showToast(editingPoint ? 'Ecoponto atualizado com sucesso!' : 'Ecoponto cadastrado com sucesso!', 'success')

      setTimeout(() => {
        setIsAddModalOpen(false)
        clearFormFields()
        setSaveSuccess(false)
      }, 1500)
    } catch (err: any) {
      console.error(err)
      setGeocodingError(err.message || 'Erro ao salvar ecoponto no banco de dados.')
    } finally {
      setIsSaving(false)
    }
  }

  const toggleMaterial = (material: string) => {
    if (material === 'Outro...') {
      setShowCustomMaterialInput(!showCustomMaterialInput)
      return
    }
    if (newPointMaterials.includes(material)) {
      setNewPointMaterials(newPointMaterials.filter(m => m !== material))
    } else {
      setNewPointMaterials([...newPointMaterials, material])
    }
  }

  const pointsWithDistance = points.map(p => {
    if (!userLocation) return { ...p, distance: 999 }
    return { ...p, distance: getDistance(userLocation[0], userLocation[1], p.latitude, p.longitude) }
  })

  const filteredPoints = pointsWithDistance.filter(p =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.address.toLowerCase().includes(searchQuery.toLowerCase())
  ).sort((a, b) => a.distance - b.distance)

  const closestPoints = [...pointsWithDistance].sort((a, b) => a.distance - b.distance).slice(0, 5)

  return (
    <div className="relative h-[calc(100vh-64px)] md:h-screen w-full bg-slate-50 overflow-hidden font-sans z-0 -mb-24 md:mb-0 flex flex-col p-4 md:p-6 gap-4 md:gap-6">

      {/* Top Bar: Header & Search */}
      <div className="flex flex-col md:flex-row items-center gap-4 shrink-0">
        <div className="w-full md:w-auto flex justify-between items-center">
          <h1 className="text-2xl md:text-3xl font-black text-emerald-900 tracking-tight drop-shadow-md">
            Ecopontos
          </h1>
          <div className="md:hidden bg-white/90 backdrop-blur-md px-3 py-1.5 rounded-full shadow-sm flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
            <span className="text-[9px] font-black text-slate-700 uppercase tracking-widest">On</span>
          </div>
        </div>

        <div className="flex-1 flex items-center gap-4 w-full">
          {/* Search Bar Inline */}
          <div
            onClick={() => setIsSearchOpen(true)}
            className="flex-1 bg-white rounded-2xl shadow-sm border border-slate-200 p-1 flex items-center gap-2 cursor-text hover:border-emerald-300 transition-colors"
          >
            <div className="flex-1 flex items-center gap-3 pl-3 py-2 md:py-3">
              <Search size={20} className="text-[#10b981]" />
              <span className="text-sm font-bold text-slate-400">Buscar local ou bairro...</span>
            </div>
            <div className="w-px h-6 bg-slate-200 mx-1"></div>
            <button className="p-2 md:p-3 bg-emerald-50 text-[#10b981] rounded-xl mr-1">
              <Filter size={18} />
            </button>
          </div>

          {(profile?.role === 'operator' || profile?.role === 'employee') && (
            <button
              onClick={() => setIsAddModalOpen(true)}
              className="bg-emerald-600 hover:bg-emerald-700 text-white p-3 md:px-5 md:py-3.5 rounded-2xl shadow-md flex items-center justify-center gap-2 transition-all active:scale-95 shrink-0 hover:scale-[1.02]"
            >
              <Plus size={20} />
              <span className="hidden md:inline text-xs md:text-sm font-black uppercase tracking-wider">Novo Ecoponto</span>
            </button>
          )}

          <div className="hidden md:flex bg-white/90 backdrop-blur-md px-4 py-3 rounded-full shadow-sm items-center gap-2 border border-slate-200">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
            <span className="text-[10px] font-black text-slate-700 uppercase tracking-widest">Sincronizado</span>
          </div>
        </div>
      </div>

      {/* Categorias Rápidas */}
      <div className="flex gap-2 overflow-x-auto pb-1 custom-scrollbar shrink-0">
        {['Todos', 'Plástico', 'Papel', 'Vidro', 'Metal'].map((cat, i) => (
          <button
            key={i}
            className={`shrink-0 px-5 py-2 md:py-2.5 rounded-xl text-xs md:text-sm font-bold transition-all shadow-sm ${i === 0
              ? 'bg-[#10b981] text-white'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
              }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Main Content Area (Map + Sidebar) */}
      <div className="flex-1 flex flex-col md:flex-row gap-4 md:gap-6 overflow-hidden">

        {/* Map Container */}
        <div className="flex-1 bg-slate-200 rounded-[2rem] md:rounded-[2.5rem] overflow-hidden shadow-inner border-4 border-white relative z-0">
          <CollectionMap
            externalPoints={points}
            forcedCenter={selectedPoint}
            onClearFocus={() => {
              setSelectedPoint(null)
              setSelectedPointData(null)
            }}
            onPointSelect={(point) => {
              setSelectedPoint([point.latitude, point.longitude])
              setSelectedPointData(point as Point)
            }}
          />
        </div>

        {/* Sidebar / Bottom List */}
        {!isSearchOpen && !selectedPointData && closestPoints.length > 0 && (
          <div className="w-full md:w-[280px] lg:w-[320px] xl:w-[360px] shrink-0 flex flex-col gap-3 overflow-hidden">
            <div className="flex items-center gap-2 px-2 shrink-0">
              <MapPin size={18} className="text-emerald-600" />
              <h3 className="text-sm md:text-base font-black text-emerald-900">Mais próximos</h3>
            </div>

            <div className="flex md:flex-col gap-4 overflow-x-auto md:overflow-y-auto px-2 pb-4 pt-1 custom-scrollbar snap-x snap-mandatory md:snap-none flex-1">
              {closestPoints.map((p, index) => (
                <div
                  key={p.id}
                  onClick={() => {
                    setSelectedPoint([p.latitude, p.longitude])
                    setSelectedPointData(p)
                  }}
                  className="bg-white rounded-3xl p-4 md:p-5 shadow-sm border border-slate-200 shrink-0 w-[260px] md:w-full snap-center cursor-pointer hover:border-emerald-300 hover:shadow-md transition-all group relative overflow-visible"
                >
                  <div className="flex justify-between items-start mb-3">
                    <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-500 shrink-0">
                      <span className="text-xs font-black">{index + 1}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest bg-emerald-50 px-2 py-1 rounded-md">
                        {p.distance < 1
                          ? `${(p.distance * 1000).toFixed(0)} m`
                          : `${p.distance.toFixed(1)} km`}
                      </span>
                      {canManage && (
                        <div className="relative">
                          <button
                            onClick={(e) => handleToggleMenu(e, p.id)}
                            className="p-1 hover:bg-slate-100 rounded-full transition-colors text-slate-400 hover:text-slate-600"
                          >
                            <MoreVertical size={16} />
                          </button>
                          <AnimatePresence>
                            {activeMenuPointId === p.id && (
                              <motion.div
                                initial={{ opacity: 0, scale: 0.95, y: -10 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.95, y: -10 }}
                                className="absolute right-0 mt-1 w-28 bg-white border border-slate-200 rounded-xl shadow-lg z-50 overflow-hidden"
                              >
                                <button
                                  onClick={(e) => handleStartEdit(e, p)}
                                  className="w-full text-left px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 flex items-center gap-1.5 transition-colors"
                                >
                                  <Edit size={12} /> Editar
                                </button>
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    setActiveMenuPointId(null)
                                    setDeletingPoint(p)
                                  }}
                                  className="w-full text-left px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50 flex items-center gap-1.5 transition-colors border-t border-slate-100"
                                >
                                  <Trash2 size={12} /> Excluir
                                </button>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      )}
                    </div>
                  </div>
                  <h4 className="font-bold text-slate-800 text-sm md:text-base mb-1 truncate group-hover:text-emerald-600 transition-colors">{p.name}</h4>
                  <p className="text-xs text-slate-500 truncate mb-1.5">{p.address}</p>
                  
                  {/* Horário de Funcionamento */}
                  <div className="flex items-center gap-1.5 text-slate-400 mb-3 text-[11px] font-bold">
                    <Clock size={12} className="text-[#10b981]" />
                    <span>{p.opening_hours || '08:00 - 17:00'}</span>
                  </div>

                  <div className="flex flex-wrap gap-1">
                    {p.materials.slice(0, 3).map((m: string, i: number) => (
                      <span key={i} className="text-[9px] font-bold uppercase bg-slate-100 text-slate-500 px-2 py-1 rounded-md">
                        {m}
                      </span>
                    ))}
                    {p.materials.length > 3 && (
                      <span className="text-[9px] font-bold uppercase bg-slate-100 text-slate-500 px-2 py-1 rounded-md">
                        +{p.materials.length - 3}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Lista Completa em Bottom Sheet (Busca Expandida) */}
      <AnimatePresence>
        {isSearchOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm z-40"
              onClick={() => setIsSearchOpen(false)}
            />
            <motion.div
              initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="absolute bottom-0 md:bottom-auto md:top-24 left-0 right-0 md:left-auto md:right-6 z-50 bg-slate-50 md:rounded-3xl rounded-t-[2.5rem] shadow-[0_-10px_40px_rgba(0,0,0,0.1)] md:shadow-2xl overflow-hidden flex flex-col h-[85vh] md:h-[calc(100vh-140px)] w-full md:w-[400px] lg:w-[450px]"
            >
              <div className="bg-white px-6 pt-6 pb-4 border-b border-slate-100 shrink-0 rounded-t-[2.5rem]">
                <div className="w-12 h-1.5 bg-slate-200 rounded-full mx-auto mb-6"></div>
                <div className="flex items-center gap-3 bg-slate-100 rounded-2xl p-2 px-4 focus-within:bg-white focus-within:ring-2 focus-within:ring-emerald-500/20 focus-within:shadow-sm transition-all border border-transparent focus-within:border-emerald-200">
                  <Search size={20} className="text-emerald-500" />
                  <input
                    type="text"
                    autoFocus
                    placeholder="Buscar por local ou bairro..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-transparent border-none focus:ring-0 text-sm font-bold text-slate-700 placeholder:text-slate-400 py-3"
                  />
                  {searchQuery && (
                    <button onClick={() => setSearchQuery('')} className="p-1.5 bg-slate-200 hover:bg-slate-300 rounded-full text-slate-500 transition-colors">
                      <X size={14} />
                    </button>
                  )}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto px-6 py-4 custom-scrollbar">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">
                  {searchQuery ? `Resultados (${filteredPoints.length})` : 'Pontos Próximos a você'}
                </p>

                {filteredPoints.length > 0 ? (
                  <div className="space-y-3 pb-24">
                    {filteredPoints.map(p => (
                      <div
                        key={p.id}
                        onClick={() => {
                          setSelectedPoint([p.latitude, p.longitude])
                          setSelectedPointData(p)
                          setIsSearchOpen(false)
                        }}
                        className="bg-white rounded-2xl p-4 border border-slate-100 hover:border-emerald-200 transition-colors cursor-pointer active:bg-slate-50 flex items-start gap-4 relative overflow-visible"
                      >
                        <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-500 shrink-0">
                          <MapPin size={20} />
                        </div>
                        <div className="flex-1 min-w-0 pr-6">
                          <h4 className="font-bold text-slate-800 text-sm mb-0.5 truncate">{p.name}</h4>
                          <p className="text-[11px] text-slate-500 truncate mb-1">{p.address}</p>
                          <div className="flex items-center gap-3 mb-2">
                            <div className="flex items-center gap-1 text-emerald-600">
                              <Navigation size={10} />
                              <span className="text-[10px] font-bold">
                                {p.distance < 1 ? `${(p.distance * 1000).toFixed(0)} m` : `${p.distance.toFixed(1)} km`}
                              </span>
                            </div>
                            <div className="flex items-center gap-1 text-slate-400">
                              <Clock size={10} className="text-[#10b981]" />
                              <span className="text-[10px] font-bold">
                                {p.opening_hours || '08:00 - 17:00'}
                              </span>
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {p.materials.slice(0, 3).map((m: string, i: number) => (
                              <span key={i} className="text-[8px] font-bold uppercase bg-slate-50 text-slate-500 px-2 py-0.5 rounded-md">
                                {m}
                              </span>
                            ))}
                            {p.materials.length > 3 && (
                              <span className="text-[8px] font-bold bg-slate-50 text-slate-400 px-2 py-0.5 rounded-md">
                                +{p.materials.length - 3}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Menu 3 Pontinhos para Staff/Admin */}
                        {canManage && (
                          <div className="relative shrink-0">
                            <button
                              onClick={(e) => handleToggleMenu(e, p.id)}
                              className="p-1 hover:bg-slate-100 rounded-full transition-colors text-slate-400 hover:text-slate-600"
                            >
                              <MoreVertical size={16} />
                            </button>
                            <AnimatePresence>
                              {activeMenuPointId === p.id && (
                                <motion.div
                                  initial={{ opacity: 0, scale: 0.95, y: -10 }}
                                  animate={{ opacity: 1, scale: 1, y: 0 }}
                                  exit={{ opacity: 0, scale: 0.95, y: -10 }}
                                  className="absolute right-0 mt-1 w-28 bg-white border border-slate-200 rounded-xl shadow-lg z-50 overflow-hidden"
                                >
                                  <button
                                    onClick={(e) => handleStartEdit(e, p)}
                                    className="w-full text-left px-3 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50 flex items-center gap-1.5 transition-colors"
                                  >
                                    <Edit size={12} /> Editar
                                  </button>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      setActiveMenuPointId(null)
                                      setDeletingPoint(p)
                                    }}
                                    className="w-full text-left px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50 flex items-center gap-1.5 transition-colors border-t border-slate-100"
                                  >
                                    <Trash2 size={12} /> Excluir
                                  </button>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-12 text-center flex flex-col items-center">
                    <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center text-slate-300 mb-4">
                      <MapPin size={24} />
                    </div>
                    <p className="text-sm font-bold text-slate-600">Nenhum ponto encontrado.</p>
                    <p className="text-xs text-slate-400 font-medium mt-1">Tente buscar por outro bairro ou material.</p>
                  </div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Removing old floating Sincronizado Button as it was placed inside the map card */}

      {/* Bottom Sheet com Detalhes do Ponto */}
      <AnimatePresence>
        {selectedPointData && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/20 backdrop-blur-sm z-30"
              onClick={() => {
                setSelectedPointData(null)
                setSelectedPoint(null)
              }}
            />
            <motion.div
              initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="absolute bottom-0 md:bottom-6 left-0 right-0 md:left-auto md:right-6 z-40 bg-white md:rounded-3xl rounded-t-[2.5rem] shadow-[0_-10px_40px_rgba(0,0,0,0.1)] md:shadow-2xl p-6 pb-8 md:pb-6 border-t border-slate-100 md:border md:border-slate-200 w-full md:w-[400px]"
            >
              <div className="w-12 h-1.5 bg-slate-200 rounded-full mx-auto mb-6 md:hidden"></div>

              <div className="flex justify-between items-start mb-6">
                <div>
                  <h3 className="text-2xl font-black text-slate-900 leading-tight mb-1">{selectedPointData.name}</h3>
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-1.5 text-slate-500">
                      <MapPin size={14} className="text-emerald-500 shrink-0" />
                      <p className="text-sm font-medium">{selectedPointData.address}</p>
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-500">
                      <Clock size={14} className="text-[#10b981] shrink-0" />
                      <p className="text-sm font-bold text-slate-600">Funcionamento: <span className="text-slate-800">{selectedPointData.opening_hours || '08:00 - 17:00'}</span></p>
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setSelectedPointData(null)
                    setSelectedPoint(null)
                  }}
                  className="p-2 bg-slate-50 hover:bg-slate-100 rounded-full transition-colors"
                >
                  <X size={20} className="text-slate-400" />
                </button>
              </div>

              <div className="bg-slate-50 rounded-2xl p-4 mb-6 border border-slate-100">
                <div className="flex items-center gap-2 mb-3">
                  <Package size={16} className="text-slate-400" />
                  <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">Materiais Aceitos</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {selectedPointData.materials.map((m, i) => (
                    <span key={i} className="text-xs font-bold uppercase bg-white border border-slate-200 text-emerald-600 px-3 py-1.5 rounded-xl shadow-sm">
                      {m}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => window.open(`https://www.google.com/maps/dir/?api=1&destination=${selectedPointData.latitude},${selectedPointData.longitude}`, '_blank')}
                  className="flex-1 py-4 bg-emerald-50 text-emerald-700 font-bold rounded-2xl transition-all hover:bg-emerald-100 flex items-center justify-center gap-2"
                >
                  <ExternalLink size={18} /> Google Maps
                </button>
                <button
                  onClick={() => setSelectedPointData(null)}
                  className="flex-1 py-4 bg-[#10b981] hover:bg-[#059669] text-white font-bold rounded-2xl transition-all shadow-lg shadow-emerald-500/30 flex items-center justify-center gap-2"
                >
                  <NavIcon size={18} /> Traçar Rota
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Modal de Adicionar Ecoponto */}
      <AnimatePresence>
        {isAddModalOpen && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                if (!isSaving) {
                  setIsAddModalOpen(false)
                  clearFormFields()
                }
              }}
              className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm"
            />

            {/* Modal Container */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ type: "spring", duration: 0.5 }}
              className="fixed inset-x-4 bottom-4 md:bottom-auto md:top-1/2 md:-translate-y-1/2 md:left-1/2 md:-translate-x-1/2 z-50 bg-white rounded-3xl md:rounded-[2.5rem] shadow-2xl p-6 md:p-8 max-w-lg w-full max-h-[90vh] overflow-y-auto custom-scrollbar border border-slate-100"
            >
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h3 className="text-xl md:text-2xl font-black text-slate-800 tracking-tight">
                    {editingPoint ? 'Editar Ecoponto' : 'Novo Ecoponto'}
                  </h3>
                  <p className="text-xs text-slate-400 font-bold uppercase tracking-wider mt-0.5">
                    {editingPoint ? 'Atualização de Informações' : 'Cadastro de Localização'}
                  </p>
                </div>
                <button
                  onClick={() => {
                    setIsAddModalOpen(false)
                    clearFormFields()
                  }}
                  disabled={isSaving}
                  className="p-2 bg-slate-50 hover:bg-slate-100 rounded-full transition-colors disabled:opacity-50"
                >
                  <X size={20} className="text-slate-400" />
                </button>
              </div>

              <form onSubmit={handleSavePoint} className="flex flex-col gap-5">
                {/* Nome do Ponto */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-black text-slate-600 uppercase tracking-widest pl-1">Nome do Ecoponto</label>
                  <input
                    type="text"
                    required
                    disabled={isSaving || saveSuccess}
                    value={newPointName}
                    onChange={(e) => setNewPointName(e.target.value)}
                    placeholder="Ex: Ecoponto Constantino Nery"
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 text-sm font-bold text-slate-700 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:bg-white transition-all disabled:opacity-50"
                  />
                </div>

                {/* CEP e Número Lado a Lado */}
                <div className="grid grid-cols-3 gap-3">
                  {/* CEP */}
                  <div className="col-span-2 flex flex-col gap-1.5">
                    <label className="text-xs font-black text-slate-600 uppercase tracking-widest pl-1">CEP</label>
                    <div className="relative">
                      <input
                        type="text"
                        required
                        disabled={isSaving || saveSuccess}
                        value={newPointCep}
                        onChange={handleCepChange}
                        placeholder="00000-000"
                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 pr-10 text-sm font-bold text-slate-700 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:bg-white transition-all disabled:opacity-50"
                      />
                      <div className="absolute right-3.5 top-1/2 -translate-y-1/2">
                        {isGeocoding ? (
                          <Loader2 className="animate-spin text-emerald-500" size={18} />
                        ) : newPointLat !== null ? (
                          <Check className="text-emerald-500" size={18} />
                        ) : (
                          <Search className="text-slate-300" size={18} />
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Número */}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-black text-slate-600 uppercase tracking-widest pl-1">Número</label>
                    <input
                      type="text"
                      required
                      disabled={isSaving || saveSuccess}
                      value={newPointNumber}
                      onChange={(e) => setNewPointNumber(e.target.value)}
                      placeholder="Ex: 123"
                      className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 text-sm font-bold text-slate-700 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:bg-white transition-all disabled:opacity-50"
                    />
                  </div>
                </div>

                {/* Endereço Completo (Confirmado e Visualização) */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-black text-slate-600 uppercase tracking-widest pl-1">Endereço Completo</label>
                  <input
                    type="text"
                    required
                    readOnly
                    disabled
                    value={
                      streetName
                        ? `${streetName}, ${newPointNumber || 'S/N'} - ${districtName} - ${cityName}/${stateName}`
                        : newPointAddress || 'Aguardando CEP...'
                    }
                    className="w-full bg-slate-100 border border-slate-200 rounded-2xl px-4 py-3.5 text-sm font-bold text-slate-500 cursor-not-allowed focus:outline-none"
                  />
                  {newPointLat !== null && (
                    <span className="text-[10px] text-emerald-600 font-extrabold uppercase tracking-wide pl-1">
                      Coordenadas ativas: {newPointLat.toFixed(5)}, {newPointLng?.toFixed(5)}
                    </span>
                  )}
                  
                  <button
                    type="button"
                    onClick={() => setShowManualCoords(!showManualCoords)}
                    className="text-[10px] text-emerald-600 hover:text-emerald-700 font-black uppercase tracking-wide flex items-center gap-1 pl-1 transition-all self-start mt-1 cursor-pointer"
                  >
                    <span>⚙️ Ajustar coordenadas manualmente</span>
                  </button>

                  <AnimatePresence>
                    {showManualCoords && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden bg-slate-50 border border-slate-200/60 p-4 rounded-2xl flex flex-col gap-3 mt-2"
                      >
                        <p className="text-[10px] font-bold text-slate-400 leading-relaxed uppercase tracking-wider">
                          As coordenadas são preenchidas automaticamente pelo CEP e número. Se a localização estiver incorreta no OpenStreetMap, você pode colar a latitude e longitude exatas copiadas do Google Maps abaixo:
                        </p>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="flex flex-col gap-1">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest pl-1">Latitude</label>
                            <input
                              type="number"
                              step="any"
                              value={newPointLat !== null ? newPointLat : ''}
                              onChange={(e) => setNewPointLat(e.target.value ? parseFloat(e.target.value) : null)}
                              placeholder="-3.0769"
                              className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:outline-none focus:border-emerald-500 transition-all"
                            />
                          </div>
                          <div className="flex flex-col gap-1">
                            <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest pl-1">Longitude</label>
                            <input
                              type="number"
                              step="any"
                              value={newPointLng !== null ? newPointLng : ''}
                              onChange={(e) => setNewPointLng(e.target.value ? parseFloat(e.target.value) : null)}
                              placeholder="-59.9370"
                              className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-700 focus:outline-none focus:border-emerald-500 transition-all"
                            />
                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Horário de Funcionamento (Abertura e Fechamento) */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-black text-slate-600 uppercase tracking-widest pl-1">Horário de Funcionamento</label>
                  <div className="grid grid-cols-2 gap-3">
                    {/* Abertura */}
                    <div className="relative">
                      <input
                        type="time"
                        required
                        disabled={isSaving || saveSuccess}
                        value={newPointStartHour}
                        onChange={(e) => setNewPointStartHour(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 pl-10 text-sm font-bold text-slate-700 focus:outline-none focus:border-emerald-500 focus:bg-white transition-all disabled:opacity-50"
                      />
                      <Clock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[9px] font-extrabold text-[#10b981] uppercase tracking-wide pointer-events-none">Abre</span>
                    </div>

                    {/* Fechamento */}
                    <div className="relative">
                      <input
                        type="time"
                        required
                        disabled={isSaving || saveSuccess}
                        value={newPointEndHour}
                        onChange={(e) => setNewPointEndHour(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 pl-10 text-sm font-bold text-slate-700 focus:outline-none focus:border-emerald-500 focus:bg-white transition-all disabled:opacity-50"
                      />
                      <Clock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                      <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[9px] font-extrabold text-red-400 uppercase tracking-wide pointer-events-none">Fecha</span>
                    </div>
                  </div>
                </div>

                {/* Materiais Aceitos */}
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-black text-slate-600 uppercase tracking-widest pl-1">Materiais Aceitos</label>
                  <div className="grid grid-cols-2 gap-2">
                    {['Plástico', 'Papel', 'Vidro', 'Metal', 'Outro...'].map((m) => {
                      const isSelected = m === 'Outro...' ? showCustomMaterialInput : newPointMaterials.includes(m)
                      return (
                        <button
                          key={m}
                          type="button"
                          disabled={isSaving || saveSuccess}
                          onClick={() => toggleMaterial(m)}
                          className={`py-3 px-4 rounded-2xl font-bold text-xs uppercase tracking-wider border transition-all ${isSelected
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-600 shadow-sm'
                            : 'bg-white border-slate-200 text-slate-500 hover:bg-slate-50'
                            } ${m === 'Outro...' ? 'col-span-2' : ''}`}
                        >
                          {m}
                        </button>
                      )
                    })}
                  </div>

                  {/* Campo de Texto para Outro Material */}
                  <AnimatePresence>
                    {showCustomMaterialInput && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="flex flex-col gap-1.5 mt-1 overflow-hidden"
                      >
                        <input
                          type="text"
                          disabled={isSaving || saveSuccess}
                          value={customMaterialText}
                          onChange={(e) => setCustomMaterialText(e.target.value)}
                          placeholder="Digite o material (ex: Pilhas, Óleo de Cozinha...)"
                          className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 text-sm font-bold text-slate-700 placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:bg-white transition-all disabled:opacity-50"
                        />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Erros e Feedback */}
                {geocodingError && (
                  <div className="bg-red-50 text-red-600 p-3 rounded-2xl text-xs font-bold border border-red-100 leading-relaxed">
                    ⚠️ {geocodingError}
                  </div>
                )}

                {saveSuccess && (
                  <div className="bg-emerald-50 text-emerald-600 p-3 rounded-2xl text-xs font-bold border border-emerald-100 flex items-center justify-center gap-2">
                    <Check size={16} /> Ecoponto salvo com sucesso!
                  </div>
                )}

                {/* Ações */}
                <div className="flex gap-3 mt-2">
                  <button
                    type="button"
                    disabled={isSaving || saveSuccess}
                    onClick={() => {
                      setIsAddModalOpen(false)
                      clearFormFields()
                    }}
                    className="flex-1 py-4 bg-slate-50 hover:bg-slate-100 text-slate-500 font-black text-xs uppercase tracking-wider rounded-2xl transition-all disabled:opacity-50"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving || saveSuccess || newPointLat === null}
                    className="flex-1 py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs uppercase tracking-wider rounded-2xl transition-all shadow-lg shadow-emerald-500/20 disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    {isSaving ? (
                      <>
                        <Loader2 className="animate-spin" size={16} />
                        <span>Salvando...</span>
                      </>
                    ) : (
                      <span>{editingPoint ? 'Atualizar Ponto' : 'Salvar Ponto'}</span>
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Modal de Confirmação de Exclusão */}
      <AnimatePresence>
        {deletingPoint && (
          <>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                if (!isSaving) setDeletingPoint(null)
              }}
              className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm"
            />

            {/* Modal Container */}
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ type: "spring", duration: 0.4 }}
              className="fixed inset-x-4 bottom-4 md:bottom-auto md:top-1/2 md:-translate-y-1/2 md:left-1/2 md:-translate-x-1/2 z-50 bg-white rounded-3xl md:rounded-[2.5rem] shadow-2xl p-6 md:p-8 max-w-sm w-full border border-slate-100 flex flex-col items-center text-center"
            >
              <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center text-red-500 mb-4 shadow-inner">
                <AlertTriangle size={32} />
              </div>

              <h3 className="text-xl font-black text-slate-800 tracking-tight mb-2">Excluir Ecoponto?</h3>
              <p className="text-sm font-medium text-slate-500 mb-6 leading-relaxed">
                Tem certeza que deseja excluir o ecoponto <strong className="text-slate-700 font-bold">{deletingPoint.name}</strong>? Esta ação é permanente e não poderá ser desfeita.
              </p>

              <div className="flex gap-3 w-full">
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => setDeletingPoint(null)}
                  className="flex-1 py-4 bg-slate-50 hover:bg-slate-100 text-slate-500 font-black text-xs uppercase tracking-wider rounded-2xl transition-all disabled:opacity-50"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={handleDeletePoint}
                  className="flex-1 py-4 bg-red-600 hover:bg-red-700 text-white font-black text-xs uppercase tracking-wider rounded-2xl transition-all shadow-lg shadow-red-500/20 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="animate-spin" size={16} />
                      <span>Excluindo...</span>
                    </>
                  ) : (
                    <span>Confirmar</span>
                  )}
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Toast Notification */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className={`fixed bottom-6 right-6 z-50 flex items-center gap-3 px-5 py-4 rounded-2xl shadow-xl border backdrop-blur-md max-w-sm ${
              toastMessage.type === 'success'
                ? 'bg-emerald-500/90 border-emerald-400 text-white shadow-emerald-500/10'
                : 'bg-red-500/90 border-red-400 text-white shadow-red-500/10'
            }`}
          >
            <div className="w-5 h-5 bg-white/20 rounded-full flex items-center justify-center shrink-0">
              {toastMessage.type === 'success' ? <Check size={12} /> : <AlertTriangle size={12} />}
            </div>
            <span className="text-xs font-black tracking-wide">{toastMessage.text}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
