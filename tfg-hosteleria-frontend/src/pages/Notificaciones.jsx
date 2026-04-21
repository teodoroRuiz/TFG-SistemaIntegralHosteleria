import { useEffect, useState } from 'react'
import { notificacionesService } from '../services/api'

const TIPO_CONFIG = {
  stock_bajo:            { label: 'Stock bajo',        color: 'bg-red-50 text-red-700',    icono: '📦' },
  factura_vencimiento:   { label: 'Factura',           color: 'bg-amber-50 text-amber-700', icono: '🧾' },
  turno_sin_asignar:     { label: 'Turno',             color: 'bg-blue-50 text-blue-700',   icono: '👥' },
  tarea_vencida:         { label: 'Tarea vencida',     color: 'bg-orange-50 text-orange-700', icono: '✅' },
  recordatorio_evento:   { label: 'Evento',            color: 'bg-purple-50 text-purple-700', icono: '📅' },
  recordatorio_tarea:    { label: 'Recordatorio',      color: 'bg-purple-50 text-purple-700', icono: '🔔' },
  variacion_gasto:       { label: 'Gasto',             color: 'bg-amber-50 text-amber-700', icono: '📊' },
  consumo_creciente:     { label: 'Consumo',           color: 'bg-orange-50 text-orange-700', icono: '📈' },
  gasto_proveedor_anomalo: { label: 'Proveedor',       color: 'bg-red-50 text-red-700',    icono: '🏭' },
}

const getTipoConfig = (tipo) =>
  TIPO_CONFIG[tipo] || { label: tipo, color: 'bg-gray-100 text-gray-600', icono: '🔔' }

export default function Notificaciones() {
  const [notificaciones, setNotificaciones] = useState([])
  const [loading, setLoading] = useState(true)
  const [generando, setGenerando] = useState(false)
  const [filtro, setFiltro] = useState('todas')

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

      {/* Cabecera */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <h2 className="text-xl font-semibold text-[#1C1917]">Notificaciones</h2>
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
              className="text-sm px-4 py-2 rounded-xl border border-[#E7E5E4] text-[#57534E] hover:bg-[#F5F5F4] transition-colors"
            >
              Marcar todas leídas
            </button>
          )}
          <button
            onClick={generar}
            disabled={generando}
            className="bg-[#C2714F] hover:bg-[#A85C3A] text-white text-sm font-medium px-4 py-2 rounded-xl transition-colors disabled:opacity-60"
          >
            {generando ? 'Analizando...' : 'Generar alertas'}
          </button>
        </div>
      </div>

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
    </div>
  )
}