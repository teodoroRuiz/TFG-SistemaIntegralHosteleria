import { useEffect, useRef, useState } from 'react'
import { chatService, notificacionesService } from '../services/api'

const TIPO_CONFIG = {
  stock_bajo:            { label: 'Stock bajo',        color: 'bg-[#FCEBEB] text-[#A32D2D]', icono: '📦' },
  factura_vencimiento:   { label: 'Factura',           color: 'bg-[#FAEEDA] text-[#854F0B]', icono: '🧾' },
  turno_sin_asignar:     { label: 'Turno',             color: 'bg-[#E6F1FB] text-[#0C447C]', icono: '👥' },
  tarea_vencida:         { label: 'Tarea vencida',     color: 'bg-[#FAEEDA] text-[#854F0B]', icono: '✅' },
  recordatorio_evento:   { label: 'Evento',            color: 'bg-[#EEEDFE] text-[#3C3489]', icono: '📅' },
  recordatorio_tarea:    { label: 'Recordatorio',      color: 'bg-[#EEEDFE] text-[#3C3489]', icono: '🔔' },
  variacion_gasto:       { label: 'Gasto',             color: 'bg-[#FAEEDA] text-[#854F0B]', icono: '📊' },
  consumo_creciente:     { label: 'Consumo',           color: 'bg-[#FAEEDA] text-[#854F0B]', icono: '📈' },
  gasto_proveedor_anomalo: { label: 'Proveedor',       color: 'bg-[#FCEBEB] text-[#A32D2D]', icono: '🏭' },
}

const getTipoConfig = (tipo) =>
  TIPO_CONFIG[tipo] || { label: tipo, color: 'bg-[#F5F5F4] text-[#78716C]', icono: '🔔' }

export default function Notificaciones({ user }) {
  const esPropietario = user?.role === 'Propietario'
  // Obtener userId del JWT ya que el objeto user no siempre incluye id
  const getUserIdFromToken = () => {
    try {
      const token = localStorage.getItem('token')
      if (!token) return null
      const payload = JSON.parse(atob(token.split('.')[1]))
      // JwtRegisteredClaimNames.Sub o el claim nameidentifier
      return parseInt(payload.sub ?? payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier']) || null
    } catch { return null }
  }
  const currentUserId = user?.id ?? getUserIdFromToken()
  const [notificaciones, setNotificaciones] = useState([])
  const [loading, setLoading] = useState(true)
  const [generando, setGenerando] = useState(false)
  const [filtro, setFiltro] = useState('todas')
  const [tab, setTab] = useState('notificaciones')

  // ── Chat ─────────────────────────────────────────────────────────────
  const [mensajes, setMensajes] = useState([])
  const [chatLoading, setChatLoading] = useState(false)
  const [textoMensaje, setTextoMensaje] = useState('')
  const [enviando, setEnviando] = useState(false)
  const chatEndRef = useRef(null)
  const pollingRef = useRef(null)

  useEffect(() => { cargar() }, [])

  const cargar = async () => {
    setLoading(true)
    try {
      const data = await notificacionesService.getAll()
      setNotificaciones(data)
    } catch {
      console.error('Error al cargar notificaciones')
    } finally {
      setLoading(false)
    }
  }

  const marcarLeida = async (id) => {
    try {
      await notificacionesService.marcarLeida(id)
      setNotificaciones(prev =>
        prev.map(n => (n.Id ?? n.id) === id ? { ...n, Leida: true, leida: true } : n)
      )
    } catch (err) {
      console.error(err)
    }
  }

  const marcarTodasLeidas = async () => {
    try {
      await notificacionesService.marcarTodasLeidas()
      setNotificaciones(prev => prev.map(n => ({ ...n, Leida: true, leida: true })))
    } catch (err) {
      console.error(err)
    }
  }

  const eliminar = async (id) => {
    try {
      await notificacionesService.delete(id)
      setNotificaciones(prev => prev.filter(n => (n.Id ?? n.id) !== id))
    } catch (err) {
      console.error(err)
    }
  }

  const generar = async () => {
    setGenerando(true)
    try {
      const res = await notificacionesService.generar()
      await cargar()
      alert(`${res.total ?? res.Total ?? 0} alertas nuevas generadas.`)
    } catch (err) {
      console.error(err)
    } finally {
      setGenerando(false)
    }
  }

  // ── Funciones de chat ────────────────────────────────────────────────
  const cargarChat = async () => {
    setChatLoading(true)
    try {
      const data = await chatService.getMensajes()
      setMensajes(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error('Error chat:', err)
    } finally {
      setChatLoading(false)
    }
  }

  const enviarMensaje = async () => {
    if (!textoMensaje.trim()) return
    setEnviando(true)
    try {
      const nuevo = await chatService.enviar(textoMensaje.trim())
      setMensajes(prev => [...prev, nuevo])
      setTextoMensaje('')
    } catch (err) {
      console.error(err)
    } finally {
      setEnviando(false)
    }
  }

  const eliminarMensaje = async (id) => {
    try {
      await chatService.eliminar(id)
      setMensajes(prev => prev.filter(m => (m.id ?? m.Id) !== id))
    } catch (err) {
      console.error(err)
    }
  }

  useEffect(() => {
    if (tab === 'chat') {
      cargarChat()
      // Polling cada 10 segundos
      pollingRef.current = setInterval(async () => {
        try {
          const data = await chatService.getMensajes()
          setMensajes(Array.isArray(data) ? data : [])
        } catch {}
      }, 10000)
    } else {
      clearInterval(pollingRef.current)
    }
    return () => clearInterval(pollingRef.current)
  }, [tab])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [mensajes])

  const filtradas = notificaciones.filter(n => {
    const leida = n.Leida ?? n.leida ?? false
    if (filtro === 'no_leidas') return !leida
    if (filtro === 'leidas') return leida
    return true
  })

  const noLeidas = notificaciones.filter(n => !(n.Leida ?? n.leida)).length

  if (loading) return <p className="text-sm text-[#78716C]">Cargando...</p>

  return (
    <div className="space-y-5 max-w-3xl">

      {/* Cabecera con tabs */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#FCEBEB] flex items-center justify-center text-xl shrink-0">🔔</div>
          <h2 className="text-2xl font-semibold text-[#1C1917]">Notificaciones</h2>
          {noLeidas > 0 && (
            <span className="bg-[#C2714F] text-white text-xs font-medium px-2 py-0.5 rounded-full">
              {noLeidas} nuevas
            </span>
          )}
        </div>
        <div className="flex gap-2">
          {noLeidas > 0 && (
            <button
              onClick={marcarTodasLeidas}
              className="text-sm px-4 py-2.5 rounded-xl border border-[#E7E5E4] text-[#57534E] hover:bg-[#F5F5F4] transition-colors whitespace-nowrap"
            >
              Marcar todas leídas
            </button>
          )}
          <button
            onClick={generar}
            disabled={generando}
            className="bg-[#C2714F] hover:bg-[#A85C3A] text-white text-sm font-medium px-5 py-2.5 rounded-xl transition-colors disabled:opacity-60 whitespace-nowrap"
          >
            {generando ? 'Analizando...' : 'Generar alertas'}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-[#F5F5F4] p-1 rounded-xl w-fit">
        <button
          onClick={() => setTab('notificaciones')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${tab === 'notificaciones' ? 'bg-white text-[#1C1917] shadow-sm' : 'text-[#78716C] hover:text-[#1C1917]'}`}
        >
          🔔 Alertas {noLeidas > 0 && <span className="ml-1 bg-[#C2714F] text-white text-xs px-1.5 py-0.5 rounded-full">{noLeidas}</span>}
        </button>
        <button
          onClick={() => setTab('chat')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${tab === 'chat' ? 'bg-white text-[#1C1917] shadow-sm' : 'text-[#78716C] hover:text-[#1C1917]'}`}
        >
          💬 Mensajes internos
        </button>
      </div>

      {tab === 'notificaciones' && (<>
      {/* Filtros */}
      <div className="flex gap-2">
        {[
          { key: 'todas', label: `Todas (${notificaciones.length})` },
          { key: 'no_leidas', label: `Sin leer (${noLeidas})` },
          { key: 'leidas', label: 'Leídas' },
        ].map(f => (
          <button
            key={f.key}
            onClick={() => setFiltro(f.key)}
            className={`text-xs px-3 py-1.5 rounded-lg border transition-colors
              ${filtro === f.key
                ? 'bg-[#C2714F] text-white border-[#C2714F]'
                : 'border-[#E7E5E4] text-[#57534E] hover:bg-[#F5F5F4]'}`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Lista */}
      {filtradas.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#E7E5E4] p-12 text-center">
          <p className="text-4xl mb-3">🎉</p>
          <p className="text-[#1C1917] font-medium">Todo al día</p>
          <p className="text-sm text-[#A8A29E] mt-1">No hay notificaciones pendientes.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtradas.map(n => {
            const id = n.Id ?? n.id
            const tipo = n.Tipo ?? n.tipo ?? ''
            const mensaje = n.Mensaje ?? n.mensaje ?? ''
            const leida = n.Leida ?? n.leida ?? false
            const fecha = n.FechaCreacion ?? n.fechaCreacion ?? ''
            const config = getTipoConfig(tipo)

            return (
              <div
                key={id}
                className={`bg-white rounded-2xl border p-4 flex items-start gap-4 transition-colors
                  ${leida ? 'border-[#E7E5E4] opacity-60' : 'border-[#E7E5E4] shadow-sm'}`}
              >
                {/* Indicador no leída */}
                <div className="mt-1 shrink-0">
                  {!leida
                    ? <div className="w-2 h-2 rounded-full bg-[#C2714F]" />
                    : <div className="w-2 h-2 rounded-full bg-transparent" />
                  }
                </div>

                {/* Icono tipo */}
                <div className={`text-xl shrink-0`}>{config.icono}</div>

                {/* Contenido */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${config.color}`}>
                      {config.label}
                    </span>
                    {fecha && (
                      <span className="text-xs text-[#A8A29E]">
                        {new Date(fecha).toLocaleString('es-ES', {
                          day: '2-digit', month: '2-digit', year: 'numeric',
                          hour: '2-digit', minute: '2-digit'
                        })}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-[#1C1917]">{mensaje}</p>
                </div>

                {/* Acciones */}
                <div className="flex gap-2 shrink-0">
                  {!leida && (
                    <button
                      onClick={() => marcarLeida(id)}
                      className="text-xs px-3 py-1.5 rounded-lg border border-[#E7E5E4] text-[#57534E] hover:bg-[#F5F5F4] transition-colors whitespace-nowrap"
                    >
                      Marcar leída
                    </button>
                  )}
                  <button
                    onClick={() => eliminar(id)}
                    className="text-xs px-3 py-1.5 rounded-lg border border-red-100 text-red-600 hover:bg-red-50 transition-colors"
                  >
                    Eliminar
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
      </>)} {/* fin tab notificaciones */}

      {/* ── Tab Chat interno ── */}
      {tab === 'chat' && (
        <div className="flex flex-col h-[calc(100vh-280px)] min-h-96">
          {/* Mensajes */}
          <div className="flex-1 bg-white rounded-2xl border border-[#E7E5E4] overflow-y-auto p-4 space-y-3 mb-3">
            {chatLoading ? (
              <p className="text-sm text-[#78716C] text-center py-8">Cargando mensajes...</p>
            ) : mensajes.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-3xl mb-2">💬</p>
                <p className="text-[#1C1917] font-medium">Sin mensajes aún</p>
                <p className="text-sm text-[#A8A29E] mt-1">Sé el primero en escribir algo.</p>
              </div>
            ) : (
              mensajes.map(m => {
                const esPropio = (m.userId ?? m.UserId) === currentUserId
                const nombre = m.nombreUsuario ?? m.NombreUsuario ?? 'Usuario'
                const rol = m.rolUsuario ?? m.RolUsuario ?? ''
                const texto = m.texto ?? m.Texto ?? ''
                const fecha = m.fechaCreacion ?? m.FechaCreacion ?? ''
                const id = m.id ?? m.Id
                return (
                  <div key={id} className={`flex gap-2 ${esPropio ? 'flex-row-reverse' : ''}`}>
                    {/* Avatar */}
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 ${
                      rol === 'Propietario' ? 'bg-[#FAC775] text-[#633806]' :
                      rol === 'Encargado' ? 'bg-[#85B7EB] text-[#042C53]' :
                      'bg-[#97C459] text-[#173404]'
                    }`}>
                      {nombre.charAt(0).toUpperCase()}
                    </div>
                    <div className={`max-w-xs ${esPropio ? 'items-end' : 'items-start'} flex flex-col gap-0.5`}>
                      {!esPropio && (
                        <p className="text-xs text-[#78716C] px-1">
                          <span className="font-medium text-[#1C1917]">{nombre}</span>
                          <span className={`ml-1.5 text-xs px-1.5 py-0.5 rounded-full ${
                            rol === 'Propietario' ? 'bg-[#FAEEDA] text-[#854F0B]' :
                            rol === 'Encargado' ? 'bg-[#E6F1FB] text-[#0C447C]' :
                            'bg-[#EAF3DE] text-[#3B6D11]'
                          }`}>{rol}</span>
                        </p>
                      )}
                      <div className={`group relative px-4 py-2.5 rounded-2xl text-sm ${
                        esPropio
                          ? 'bg-[#C2714F] text-white rounded-tr-sm'
                          : 'bg-[#F5F5F4] text-[#1C1917] rounded-tl-sm'
                      }`}>
                        {texto}
                        {(esPropietario || esPropio) && (
                          <button
                            onClick={() => eliminarMensaje(id)}
                            className="absolute -top-2 -right-2 w-5 h-5 bg-white border border-[#E7E5E4] rounded-full text-[#A8A29E] hover:text-red-500 text-xs opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center shadow-sm"
                          >
                            ×
                          </button>
                        )}
                      </div>
                      <p className="text-xs text-[#A8A29E] px-1">
                        {new Date(fecha).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}
                        {' · '}
                        {new Date(fecha).toLocaleDateString('es-ES', { day: '2-digit', month: 'short' })}
                      </p>
                    </div>
                  </div>
                )
              })
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Input */}
          <div className="flex gap-2">
            <input
              type="text"
              value={textoMensaje}
              onChange={e => setTextoMensaje(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && !e.shiftKey && enviarMensaje()}
              placeholder="Escribe un mensaje... (Enter para enviar)"
              maxLength={500}
              className="flex-1 px-4 py-3 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F] bg-white"
            />
            <button
              onClick={enviarMensaje}
              disabled={enviando || !textoMensaje.trim()}
              className="px-5 py-3 rounded-xl bg-[#C2714F] hover:bg-[#A85C3A] text-white text-sm font-medium disabled:opacity-50 transition-colors"
            >
              {enviando ? '...' : '↑'}
            </button>
          </div>
          <p className="text-xs text-[#A8A29E] mt-1 text-right">{textoMensaje.length}/500 · actualización automática cada 10 seg</p>
        </div>
      )}
    </div>
  )
}