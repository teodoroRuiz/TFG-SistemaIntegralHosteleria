import { useEffect, useState } from 'react'
import { estadisticasService, notificacionesService } from '../services/api'

function KpiCard({ label, value, sub, color, destino, onNavigate }) {
  const clickable = destino && onNavigate
  return (
    <div
      onClick={clickable ? () => onNavigate(destino) : undefined}
      className={`bg-white rounded-2xl border border-[#E7E5E4] p-5 flex flex-col justify-between
        ${clickable ? 'cursor-pointer hover:border-[#C2714F] hover:shadow-sm transition-all group' : ''}`}
    >
      <div className="flex items-start justify-between mb-2">
        <p className="text-sm text-[#78716C]">{label}</p>
        {clickable && (
          <span className="text-[#C2714F] opacity-0 group-hover:opacity-100 transition-opacity text-sm font-medium">
            →
          </span>
        )}
      </div>
      <p className={`text-3xl font-semibold ${color || 'text-[#1C1917]'}`}>{value}</p>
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

const mesActual = new Date().toLocaleString('es-ES', { month: 'long', year: 'numeric' })

export default function Dashboard({ user, onNavigate }) {
  const [datos, setDatos] = useState(null)
  const [notificaciones, setNotificaciones] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => { cargarDatos() }, [])

  const cargarDatos = async () => {
    setLoading(true)
    try {
      const [dash, notifs] = await Promise.all([
        estadisticasService.dashboard(),
        notificacionesService.getAll(true),
      ])
      setDatos(dash)
      setNotificaciones(notifs.slice(0, 5))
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
          <h2 className="text-xl font-semibold text-[#1C1917]">Bienvenido, {user.name} 👋</h2>
          <p className="text-sm text-[#78716C] mt-0.5 capitalize">Resumen de {mesActual}</p>
        </div>
        <button
          onClick={generarAlertas}
          className="text-sm px-4 py-2 rounded-xl border border-[#E7E5E4] text-[#57534E] hover:bg-[#F5F5F4] transition-colors"
        >
          Actualizar alertas
        </button>
      </div>

      {/* KPIs principales */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label={`Gasto de ${mesActual}`}
          value={`${Gastos.GastosMes.toLocaleString('es-ES', { minimumFractionDigits: 2 })} €`}
          sub="Facturas registradas"
          color="text-[#1C1917]"
          destino="estadisticas"
          onNavigate={onNavigate}
        />
        <KpiCard
          label="Facturas pendientes"
          value={Gastos.FacturasPendientes}
          sub={`${Gastos.ImportePendiente.toLocaleString('es-ES', { minimumFractionDigits: 2 })} € por pagar`}
          color={Gastos.FacturasPendientes > 0 ? 'text-amber-600' : 'text-green-600'}
          destino="facturas"
          onNavigate={onNavigate}
        />
        <KpiCard
          label="Artículos stock bajo"
          value={Inventario.ArticulosStockBajo}
          sub="Por debajo del mínimo"
          color={Inventario.ArticulosStockBajo > 0 ? 'text-red-600' : 'text-green-600'}
          destino="inventario"
          onNavigate={onNavigate}
        />
        <KpiCard
          label="Notificaciones"
          value={Alertas.NotificacionesPendientes}
          sub="Sin leer"
          color={Alertas.NotificacionesPendientes > 0 ? 'text-[#C2714F]' : 'text-green-600'}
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
          color={Gastos.ProximosVencimientos > 0 ? 'text-amber-600' : 'text-[#1C1917]'}
          destino="facturas"
          onNavigate={onNavigate}
        />
        <KpiCard
          label="Turnos sin asignar"
          value={Personal.TurnosSinAsignar}
          sub="Próximos turnos"
          color={Personal.TurnosSinAsignar > 0 ? 'text-blue-600' : 'text-green-600'}
          destino="personal"
          onNavigate={onNavigate}
        />
        <KpiCard
          label="Tareas vencidas"
          value={Personal.TareasVencidas}
          sub="Pendientes de completar"
          color={Personal.TareasVencidas > 0 ? 'text-orange-600' : 'text-green-600'}
          destino="agenda"
          onNavigate={onNavigate}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {/* Top consumo */}
        <div className="bg-white rounded-2xl border border-[#E7E5E4] p-5">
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
        <div className="bg-white rounded-2xl border border-[#E7E5E4] p-5">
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
        <div className="bg-white rounded-2xl border border-[#E7E5E4] p-5 lg:col-span-2">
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