import { useEffect, useState } from 'react'
import { estadisticasService, notificacionesService, tareasService } from '../services/api'

const ESTADOS_KPI = {
  ok:      { accent: '#7AC142', text: 'text-[#3B6D11]' },
  warn:    { accent: '#EF9F27', text: 'text-[#854F0B]' },
  danger:  { accent: '#E24B4A', text: 'text-[#A32D2D]' },
  info:    { accent: '#4C9BE8', text: 'text-[#0C447C]' },
  marca:   { accent: '#C2714F', text: 'text-[#1C1917]' },
}

function KpiCard({ label, value, sub, estado = 'marca', destino, onNavigate }) {
  const clickable = destino && onNavigate
  const { accent, text } = ESTADOS_KPI[estado] || ESTADOS_KPI.marca
  return (
    <div
      onClick={clickable ? () => onNavigate(destino) : undefined}
      style={{ borderLeftColor: accent, borderLeftWidth: '4px' }}
      className={`bg-white rounded-2xl border border-[#E7E5E4] p-6 flex flex-col justify-between
        ${clickable ? 'cursor-pointer hover:shadow-sm transition-all group' : ''}`}
    >
      <div className="flex items-start justify-between mb-2">
        <p className="text-sm text-[#78716C]">{label}</p>
        {clickable && (
          <span className="text-[#C2714F] opacity-0 group-hover:opacity-100 transition-opacity text-sm font-medium">
            →
          </span>
        )}
      </div>
      <p className={`text-4xl font-semibold ${text}`}>{value}</p>
      {sub && <p className="text-xs text-[#A8A29E] mt-1">{sub}</p>}
    </div>
  )
}

function AlertaBadge({ tipo }) {
  const colores = {
    stock_bajo:          'bg-red-50 text-red-700',
    factura_vencimiento: 'bg-amber-50 text-amber-700',
    turno_sin_asignar:   'bg-blue-50 text-blue-700',
    tarea_vencida:       'bg-orange-50 text-orange-700',
    default:             'bg-gray-50 text-gray-700',
  }
  const etiquetas = {
    stock_bajo:          'Stock bajo',
    factura_vencimiento: 'Factura',
    turno_sin_asignar:   'Turno',
    tarea_vencida:       'Tarea',
  }
  return (
    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${colores[tipo] || colores.default}`}>
      {etiquetas[tipo] || tipo}
    </span>
  )
}

const estadoTareaColor = {
  pendiente:   'bg-amber-50 text-amber-700 border-amber-200',
  en_progreso: 'bg-blue-50 text-blue-700 border-blue-200',
  completada:  'bg-green-50 text-green-700 border-green-200',
}
const estadoTareaLabel = {
  pendiente:   'Pendiente',
  en_progreso: 'En progreso',
  completada:  'Completada',
}

const mesActual = new Date().toLocaleString('es-ES', { month: 'long', year: 'numeric' })

function esHoy(fecha) {
  if (!fecha) return false
  const d = new Date(fecha)
  const hoy = new Date()
  return (
    d.getDate() === hoy.getDate() &&
    d.getMonth() === hoy.getMonth() &&
    d.getFullYear() === hoy.getFullYear()
  )
}

function esMañana(fecha) {
  if (!fecha) return false
  const d = new Date(fecha)
  const mañana = new Date()
  mañana.setDate(mañana.getDate() + 1)
  return (
    d.getDate() === mañana.getDate() &&
    d.getMonth() === mañana.getMonth() &&
    d.getFullYear() === mañana.getFullYear()
  )
}

function TareasDiarias({ tareas, onCambiarEstado, onNavigate }) {
  const hoy = new Date()

  const tareasDestacadas = tareas.filter(t => {
    const estado = t.estado ?? t.Estado ?? ''
    if (estado === 'completada') return false
    const fl = t.fechaLimite ?? t.FechaLimite
    if (!fl) return false
    const d = new Date(fl)
    return d <= new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + 2)
  }).sort((a, b) => {
    const fa = new Date(a.fechaLimite ?? a.FechaLimite)
    const fb = new Date(b.fechaLimite ?? b.FechaLimite)
    return fa - fb
  })

  const pendientes = tareas.filter(t => {
    const estado = t.estado ?? t.Estado ?? ''
    return estado !== 'completada'
  }).length

  const completadasHoy = tareas.filter(t => {
    const estado = t.estado ?? t.Estado ?? ''
    const fl = t.fechaLimite ?? t.FechaLimite
    return estado === 'completada' && esHoy(fl)
  }).length

  return (
    <div className="bg-white rounded-2xl border border-[#E7E5E4] shadow-sm p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="text-base">📋</span>
          <h3 className="text-sm font-medium text-[#1C1917]">Tareas del día</h3>
          {pendientes > 0 && (
            <span className="text-xs px-2 py-0.5 rounded-full bg-[#FDF0EB] text-[#C2714F] font-medium">
              {pendientes} pendiente{pendientes !== 1 ? 's' : ''}
            </span>
          )}
        </div>
        <div className="flex items-center gap-3">
          {completadasHoy > 0 && (
            <span className="text-xs text-green-600">
              ✓ {completadasHoy} completada{completadasHoy !== 1 ? 's' : ''} hoy
            </span>
          )}
          {onNavigate && (
            <button
              onClick={() => onNavigate('agenda')}
              className="text-xs text-[#C2714F] hover:underline"
            >
              Ver agenda →
            </button>
          )}
        </div>
      </div>

      {tareasDestacadas.length === 0 ? (
        <div className="flex items-center gap-3 py-3">
          <div className="w-8 h-8 rounded-full bg-green-50 flex items-center justify-center text-base shrink-0">
            ✅
          </div>
          <div>
            <p className="text-sm text-[#1C1917] font-medium">¡Todo al día!</p>
            <p className="text-xs text-[#A8A29E]">No hay tareas urgentes para hoy ni mañana.</p>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          {tareasDestacadas.map(t => {
            const estado = t.estado ?? t.Estado ?? 'pendiente'
            const fl = t.fechaLimite ?? t.FechaLimite
            const titulo = t.titulo ?? t.Titulo ?? ''
            const empleadoNombre = t.nombreEmpleado ?? t.NombreEmpleado ?? null
            const vencida = fl && new Date(fl) < hoy && !esHoy(fl)
            const esHoyFecha = esHoy(fl)
            const esMañanaFecha = esMañana(fl)

            let etiquetaFecha = null
            let colorFecha = ''
            if (vencida) {
              etiquetaFecha = '⚠️ Vencida'
              colorFecha = 'text-red-600'
            } else if (esHoyFecha) {
              etiquetaFecha = '🔴 Hoy'
              colorFecha = 'text-red-500'
            } else if (esMañanaFecha) {
              etiquetaFecha = '🟡 Mañana'
              colorFecha = 'text-amber-500'
            }

            return (
              <div
                key={t.id ?? t.Id}
                className={`flex items-center gap-3 p-3 rounded-xl border transition-colors
                  ${vencida
                    ? 'border-red-100 bg-red-50/40'
                    : esHoyFecha
                      ? 'border-orange-100 bg-orange-50/30'
                      : 'border-[#E7E5E4] bg-[#FAFAF7]'
                  }`}
              >
                {/* Botón completar rápido */}
                <button
                  onClick={() => onCambiarEstado && onCambiarEstado(t, 'completada')}
                  title="Marcar como completada"
                  className={`w-5 h-5 rounded-full border-2 shrink-0 flex items-center justify-center transition-colors hover:bg-green-50 hover:border-green-400
                    ${estado === 'en_progreso' ? 'border-blue-400' : 'border-[#D6D3D1]'}`}
                >
                  {estado === 'en_progreso' && (
                    <span className="w-2 h-2 rounded-full bg-blue-400 block" />
                  )}
                </button>

                <div className="flex-1 min-w-0">
                  <p className="text-sm text-[#1C1917] truncate">{titulo}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    {etiquetaFecha && (
                      <span className={`text-xs font-medium ${colorFecha}`}>{etiquetaFecha}</span>
                    )}
                    {empleadoNombre && (
                      <span className="text-xs text-[#A8A29E]">· {empleadoNombre}</span>
                    )}
                  </div>
                </div>

                <span className={`text-xs px-2 py-0.5 rounded-full border font-medium shrink-0 ${estadoTareaColor[estado]}`}>
                  {estadoTareaLabel[estado]}
                </span>
              </div>
            )
          })}

          {pendientes > tareasDestacadas.length && (
            <p className="text-xs text-[#A8A29E] pt-1 pl-1">
              +{pendientes - tareasDestacadas.length} tarea{pendientes - tareasDestacadas.length !== 1 ? 's' : ''} más sin fecha próxima.{' '}
              {onNavigate && (
                <button onClick={() => onNavigate('agenda')} className="text-[#C2714F] hover:underline">
                  Ver todas
                </button>
              )}
            </p>
          )}
        </div>
      )}
    </div>
  )
}

export default function Dashboard({ user, onNavigate }) {
  const [datos, setDatos] = useState(null)
  const [notificaciones, setNotificaciones] = useState([])
  const [tareas, setTareas] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => { cargarDatos() }, [])

  const cargarDatos = async () => {
    setLoading(true)
    try {
      const [dash, notifs, tareasData] = await Promise.all([
        estadisticasService.dashboard(),
        notificacionesService.getAll(true),
        tareasService.getAll(),
      ])
      setDatos(dash)
      setNotificaciones(notifs.slice(0, 5))
      setTareas(tareasData)
    } catch {
      setError('No se pudieron cargar los datos del dashboard.')
    } finally {
      setLoading(false)
    }
  }

  const generarAlertas = async () => {
    try {
      await notificacionesService.generar()
      await cargarDatos()
    } catch (err) {
      console.error(err)
    }
  }

  const cambiarEstadoTarea = async (t, nuevoEstado) => {
    try {
      await tareasService.update(t.id ?? t.Id, {
        titulo: t.titulo ?? t.Titulo,
        descripcion: t.descripcion ?? t.Descripcion,
        fechaLimite: t.fechaLimite ?? t.FechaLimite ?? null,
        empleadoId: t.empleadoId ?? t.EmpleadoId ?? null,
        estado: nuevoEstado,
        activo: true,
      })
      setTareas(prev =>
        prev.map(item =>
          (item.id ?? item.Id) === (t.id ?? t.Id)
            ? { ...item, estado: nuevoEstado, Estado: nuevoEstado }
            : item
        )
      )
    } catch (err) {
      console.error(err)
    }
  }

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <p className="text-[#78716C]">Cargando dashboard...</p>
    </div>
  )

  if (error) return (
    <div className="bg-red-50 text-red-700 px-5 py-4 rounded-2xl text-sm">{error}</div>
  )

  const g   = datos.Gastos       ?? datos.gastos       ?? {}
  const inv = datos.Inventario   ?? datos.inventario   ?? {}
  const per = datos.Personal     ?? datos.personal     ?? {}
  const al  = datos.Alertas      ?? datos.alertas      ?? {}
  const top = datos.TopProveedores ?? datos.topProveedores ?? []

  const Gastos = {
    GastosMes:            g.GastosMes            ?? g.gastosMes            ?? 0,
    FacturasPendientes:   g.FacturasPendientes   ?? g.facturasPendientes   ?? 0,
    ImportePendiente:     g.ImportePendiente     ?? g.importePendiente     ?? 0,
    ProximosVencimientos: g.ProximosVencimientos ?? g.proximosVencimientos ?? 0,
  }
  const Inventario = {
    ArticulosStockBajo: inv.ArticulosStockBajo ?? inv.articulosStockBajo ?? 0,
    TopConsumoMes:      inv.TopConsumoMes      ?? inv.topConsumoMes      ?? [],
  }
  const Personal = {
    TurnosSinAsignar: per.TurnosSinAsignar ?? per.turnosSinAsignar ?? 0,
    TareasVencidas:   per.TareasVencidas   ?? per.tareasVencidas   ?? 0,
  }
  const Alertas = {
    NotificacionesPendientes: al.NotificacionesPendientes ?? al.notificacionesPendientes ?? 0,
  }
  const TopProveedores = top.map(p => ({
    ProveedorId:    p.ProveedorId    ?? p.proveedorId,
    Nombre:         p.Nombre         ?? p.nombre         ?? '',
    TotalGasto:     p.TotalGasto     ?? p.totalGasto     ?? 0,
    NumeroFacturas: p.NumeroFacturas ?? p.numeroFacturas ?? 0,
  }))

  return (
    <div className="space-y-6 max-w-6xl">

      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-[#1C1917]">Bienvenido, {user.name} 👋</h2>
          <p className="text-sm text-[#78716C] mt-0.5 capitalize">Resumen de {mesActual}</p>
        </div>
        <button
          onClick={generarAlertas}
          className="text-sm px-5 py-2.5 rounded-xl border border-[#E7E5E4] text-[#57534E] font-medium hover:bg-[#F5F5F4] hover:border-[#C2714F] transition-colors flex items-center gap-2"
        >
          <span aria-hidden="true">↻</span>
          Actualizar alertas
        </button>
      </div>

      {/* KPIs principales */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label={`Gasto de ${mesActual}`}
          value={`${Gastos.GastosMes.toLocaleString('es-ES', { minimumFractionDigits: 2 })} €`}
          sub="Facturas registradas"
          estado="marca"
          destino="estadisticas"
          onNavigate={onNavigate}
        />
        <KpiCard
          label="Facturas pendientes"
          value={Gastos.FacturasPendientes}
          sub={`${Gastos.ImportePendiente.toLocaleString('es-ES', { minimumFractionDigits: 2 })} € por pagar`}
          estado={Gastos.FacturasPendientes > 0 ? 'warn' : 'ok'}
          destino="facturas"
          onNavigate={onNavigate}
        />
        <KpiCard
          label="Artículos stock bajo"
          value={Inventario.ArticulosStockBajo}
          sub="Por debajo del mínimo"
          estado={Inventario.ArticulosStockBajo > 0 ? 'danger' : 'ok'}
          destino="inventario"
          onNavigate={onNavigate}
        />
        <KpiCard
          label="Notificaciones"
          value={Alertas.NotificacionesPendientes}
          sub="Sin leer"
          estado={Alertas.NotificacionesPendientes > 0 ? 'marca' : 'ok'}
          destino="notificaciones"
          onNavigate={onNavigate}
        />
      </div>

      {/* Segunda fila KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <KpiCard
          label="Próximos vencimientos"
          value={Gastos.ProximosVencimientos}
          sub="En los próximos 7 días"
          estado={Gastos.ProximosVencimientos > 0 ? 'warn' : 'ok'}
          destino="facturas"
          onNavigate={onNavigate}
        />
        <KpiCard
          label="Turnos sin asignar"
          value={Personal.TurnosSinAsignar}
          sub="Próximos turnos"
          estado={Personal.TurnosSinAsignar > 0 ? 'info' : 'ok'}
          destino="personal"
          onNavigate={onNavigate}
        />
        <KpiCard
          label="Tareas vencidas"
          value={Personal.TareasVencidas}
          sub="Pendientes de completar"
          estado={Personal.TareasVencidas > 0 ? 'danger' : 'ok'}
          destino="agenda"
          onNavigate={onNavigate}
        />
      </div>

      {/* ── TAREAS DIARIAS ── */}
      <TareasDiarias
        tareas={tareas}
        onCambiarEstado={cambiarEstadoTarea}
        onNavigate={onNavigate}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Top consumo */}
        <div className="bg-white rounded-2xl border border-[#E7E5E4] shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-[#1C1917]">Top artículos consumidos</h3>
            {onNavigate && (
              <button onClick={() => onNavigate('estadisticas')} className="text-xs text-[#C2714F] hover:underline">
                Ver más →
              </button>
            )}
          </div>
          {Inventario.TopConsumoMes.length === 0 ? (
            <p className="text-sm text-[#A8A29E]">Sin movimientos este mes.</p>
          ) : (
            <div className="space-y-3">
              {Inventario.TopConsumoMes.map((art, i) => (
                <div key={art.ArticuloId ?? art.articuloId} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-[#A8A29E] w-4">{i + 1}</span>
                    <span className="text-sm text-[#1C1917]">{art.Nombre ?? art.nombre}</span>
                  </div>
                  <span className="text-sm font-medium text-[#57534E]">
                    {art.TotalConsumido ?? art.totalConsumido} {art.Unidad ?? art.unidad}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top proveedores */}
        <div className="bg-white rounded-2xl border border-[#E7E5E4] shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-[#1C1917]">Proveedores con mayor gasto</h3>
            {onNavigate && (
              <button onClick={() => onNavigate('proveedores')} className="text-xs text-[#C2714F] hover:underline">
                Ver más →
              </button>
            )}
          </div>
          {TopProveedores.length === 0 ? (
            <p className="text-sm text-[#A8A29E]">Sin facturas este mes.</p>
          ) : (
            <div className="space-y-3">
              {TopProveedores.map((prov, i) => (
                <div key={prov.ProveedorId} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-[#A8A29E] w-4">{i + 1}</span>
                    <div>
                      <p className="text-sm text-[#1C1917]">{prov.Nombre}</p>
                      <p className="text-xs text-[#A8A29E]">{prov.NumeroFacturas} facturas</p>
                    </div>
                  </div>
                  <span className="text-sm font-medium text-[#57534E]">
                    {prov.TotalGasto.toLocaleString('es-ES', { minimumFractionDigits: 2 })} €
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Alertas recientes */}
        <div className="bg-white rounded-2xl border border-[#E7E5E4] shadow-sm p-5 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-medium text-[#1C1917]">Alertas recientes</h3>
            {onNavigate && (
              <button onClick={() => onNavigate('notificaciones')} className="text-xs text-[#C2714F] hover:underline">
                Ver todas →
              </button>
            )}
          </div>
          {notificaciones.length === 0 ? (
            <p className="text-sm text-[#A8A29E]">No hay alertas pendientes. ✓</p>
          ) : (
            <div className="space-y-3">
              {notificaciones.map((n) => (
                <div key={n.Id ?? n.id} className="flex items-start gap-3">
                  <AlertaBadge tipo={n.Tipo ?? n.tipo} />
                  <p className="text-sm text-[#57534E]">{n.Mensaje ?? n.mensaje}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}