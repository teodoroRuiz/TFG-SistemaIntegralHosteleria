import { useEffect, useRef, useState } from 'react'
import { estadisticasService } from '../services/api'

// ── Gráfica de barras simple sin librerías externas ──────────────
function BarChart({ datos, labelKey, valueKey, color = '#C2714F', formato = (v) => `${v} €` }) {
  if (!datos || datos.length === 0) return <p className="text-sm text-[#A8A29E]">Sin datos.</p>
  const max = Math.max(...datos.map(d => d[valueKey] || 0)) || 1
  return (
    <div className="space-y-2">
      {datos.map((d, i) => (
        <div key={i} className="flex items-center gap-3">
          <span className="text-xs text-[#78716C] w-24 shrink-0 truncate" title={d[labelKey]}>
            {d[labelKey]}
          </span>
          <div className="flex-1 bg-[#F5F5F4] rounded-full h-5 overflow-hidden">
            <div
              className="h-full rounded-full flex items-center justify-end pr-2 transition-all duration-500"
              style={{
                width: `${Math.max((d[valueKey] / max) * 100, 2)}%`,
                background: color,
                opacity: 0.85
              }}
            />
          </div>
          <span className="text-xs font-medium text-[#1C1917] w-24 text-right shrink-0">
            {formato(d[valueKey] || 0)}
          </span>
        </div>
      ))}
    </div>
  )
}

// ── Gráfica de línea simple ──────────────────────────────────────
function LineChart({ datos, labelKey, valueKey, color = '#C2714F' }) {
  const svgRef = useRef(null)
  if (!datos || datos.length === 0) return <p className="text-sm text-[#A8A29E]">Sin datos.</p>

  const W = 600, H = 160, PAD = 30
  const values = datos.map(d => d[valueKey] || 0)
  const max = Math.max(...values) || 1
  const min = 0

  const points = datos.map((d, i) => {
    const x = PAD + (i / (datos.length - 1 || 1)) * (W - PAD * 2)
    const y = H - PAD - ((d[valueKey] - min) / (max - min)) * (H - PAD * 2)
    return { x, y, label: d[labelKey], value: d[valueKey] }
  })

  const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x},${p.y}`).join(' ')
  const area = `${path} L${points[points.length - 1].x},${H - PAD} L${points[0].x},${H - PAD} Z`

  return (
    <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="w-full">
      <defs>
        <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.2" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill="url(#areaGrad)" />
      <path d={path} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={p.x} cy={p.y} r="4" fill="white" stroke={color} strokeWidth="2" />
          <text x={p.x} y={H - 8} textAnchor="middle" fontSize="9" fill="#A8A29E">{p.label}</text>
        </g>
      ))}
    </svg>
  )
}

// ── Gráfica de dona simple ───────────────────────────────────────
function DonutChart({ datos, labelKey, valueKey }) {
  if (!datos || datos.length === 0) return <p className="text-sm text-[#A8A29E]">Sin datos.</p>

  const COLORES = ['#C2714F', '#E8A87C', '#F0C9A0', '#78716C', '#A8A29E', '#D4C5B0', '#B5906E']
  const total = datos.reduce((s, d) => s + (d[valueKey] || 0), 0) || 1

  let acumulado = 0
  const segmentos = datos.slice(0, 6).map((d, i) => {
    const pct = (d[valueKey] || 0) / total
    const ini = acumulado
    acumulado += pct
    const startAngle = ini * 2 * Math.PI - Math.PI / 2
    const endAngle = acumulado * 2 * Math.PI - Math.PI / 2
    const R = 70, r = 40
    const x1 = 90 + R * Math.cos(startAngle)
    const y1 = 90 + R * Math.sin(startAngle)
    const x2 = 90 + R * Math.cos(endAngle)
    const y2 = 90 + R * Math.sin(endAngle)
    const ix1 = 90 + r * Math.cos(startAngle)
    const iy1 = 90 + r * Math.sin(startAngle)
    const ix2 = 90 + r * Math.cos(endAngle)
    const iy2 = 90 + r * Math.sin(endAngle)
    const large = pct > 0.5 ? 1 : 0
    return {
      path: `M${ix1},${iy1} L${x1},${y1} A${R},${R} 0 ${large},1 ${x2},${y2} L${ix2},${iy2} A${r},${r} 0 ${large},0 ${ix1},${iy1} Z`,
      color: COLORES[i % COLORES.length],
      label: d[labelKey],
      value: d[valueKey],
      pct: Math.round(pct * 100)
    }
  })

  return (
    <div className="flex items-center gap-6 flex-wrap">
      <svg viewBox="0 0 180 180" className="w-36 h-36 shrink-0">
        {segmentos.map((s, i) => (
          <path key={i} d={s.path} fill={s.color} opacity="0.9" />
        ))}
      </svg>
      <div className="space-y-1.5">
        {segmentos.map((s, i) => (
          <div key={i} className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full shrink-0" style={{ background: s.color }} />
            <span className="text-xs text-[#57534E] truncate max-w-32">{s.label}</span>
            <span className="text-xs font-medium text-[#1C1917] ml-auto">{s.pct}%</span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── Componente principal ─────────────────────────────────────────
export default function Estadisticas() {
  const [tab, setTab] = useState('gastos')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [comparativo, setComparativo] = useState([])
  const [porCategoria, setPorCategoria] = useState(null)
  const [porProveedor, setPorProveedor] = useState(null)
  const [alertas, setAlertas] = useState(null)
  const [consumoMedio, setConsumoMedio] = useState(null)
  const [valoracion, setValoracion] = useState(null)

  const [meses, setMeses] = useState(6)
  const [filtroDesde, setFiltroDesde] = useState('')
  const [filtroHasta, setFiltroHasta] = useState('')

  useEffect(() => { cargar() }, [meses])

  const cargar = async () => {
    setLoading(true)
    setError('')
    try {
      const [comp, cat, prov, ale, cons, val] = await Promise.all([
        estadisticasService.comparativoMensual(meses),
        estadisticasService.gastosPorCategoria(),
        estadisticasService.gastosPorProveedor(),
        estadisticasService.alertasTendencia(),
        estadisticasService.consumoMedio(),
        estadisticasService.valoracionStock(),
      ])
      setComparativo(comp)
      setPorCategoria(cat)
      setPorProveedor(prov)
      setAlertas(ale)
      setConsumoMedio(cons)
      setValoracion(val)
    } catch (err) {
      setError('No se pudieron cargar las estadísticas.')
    } finally {
      setLoading(false)
    }
  }

  const formatEur = (v) => `${(v || 0).toLocaleString('es-ES', { minimumFractionDigits: 2 })} €`
  const formatNum = (v) => (v || 0).toLocaleString('es-ES')

  const severidadColor = {
    advertencia: 'bg-[#FAEEDA] text-[#854F0B] border-[#EF9F27]/30',
    info: 'bg-[#E6F1FB] text-[#0C447C] border-[#4C9BE8]/30',
  }

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <p className="text-[#78716C] text-sm">Cargando estadísticas...</p>
    </div>
  )

  if (error) return (
    <div className="bg-red-50 text-red-700 px-5 py-4 rounded-2xl text-sm">{error}</div>
  )

  const comparativoNormalizado = comparativo.map(m => ({
    ...m,
    nombreMes: m.NombreMes ?? m.nombreMes ?? '',
    gastoTotal: m.GastoTotal ?? m.gastoTotal ?? 0,
    numeroFacturas: m.NumeroFacturas ?? m.numeroFacturas ?? 0,
    movimientosEntrada: m.MovimientosEntrada ?? m.movimientosEntrada ?? 0,
    movimientosSalida: m.MovimientosSalida ?? m.movimientosSalida ?? 0,
  }))

  const categorias = (porCategoria?.Categorias ?? porCategoria?.categorias ?? []).map(c => ({
    nombre: c.Categoria ?? c.categoria ?? '',
    gasto: c.GastoTotal ?? c.gastoTotal ?? 0,
    porcentaje: c.PorcentajeSobreTotal ?? c.porcentajeSobreTotal ?? 0,
  }))

  const proveedoresRanking = (porProveedor?.Proveedores ?? porProveedor?.proveedores ?? []).map(p => ({
    nombre: p.Nombre ?? p.nombre ?? '',
    gasto: p.GastoTotal ?? p.gastoTotal ?? 0,
    facturas: p.NumeroFacturas ?? p.numeroFacturas ?? 0,
    porcentaje: p.PorcentajeSobreTotal ?? p.porcentajeSobreTotal ?? 0,
  }))

  const alertasTendencia = alertas?.Alertas ?? alertas?.alertas ?? []

  const consumoArticulos = (consumoMedio?.Articulos ?? consumoMedio?.articulos ?? []).map(a => ({
    nombre: a.Nombre ?? a.nombre ?? '',
    totalConsumido: a.TotalConsumido ?? a.totalConsumido ?? 0,
    consumoMensual: a.ConsumoMensual ?? a.consumoMensual ?? 0,
    unidad: a.Unidad ?? a.unidad ?? '',
    categoria: a.Categoria ?? a.categoria ?? '',
  }))

  const valoracionResumen = valoracion?.ResumenGeneral ?? valoracion?.resumenGeneral ?? {}
  const valoracionArticulos = (valoracion?.Articulos ?? valoracion?.articulos ?? [])
    .filter(a => a.ValorStock ?? a.valorStock)
    .slice(0, 8)
    .map(a => ({
      nombre: a.Nombre ?? a.nombre ?? '',
      stockActual: a.StockActual ?? a.stockActual ?? 0,
      costeMedio: a.CosteMedio ?? a.costeMedio ?? 0,
      valorStock: a.ValorStock ?? a.valorStock ?? 0,
      unidad: a.Unidad ?? a.unidad ?? '',
    }))

  const TABS = [
    { key: 'gastos', label: 'Gastos' },
    { key: 'categorias', label: 'Por categoría' },
    { key: 'proveedores', label: 'Por proveedor' },
    { key: 'inventario', label: 'Inventario' },
    { key: 'alertas', label: 'Tendencias' },
  ]

  return (
    <div className="space-y-5 max-w-6xl">

      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#EEEDFE] flex items-center justify-center text-xl shrink-0">📊</div>
          <h2 className="text-2xl font-semibold text-[#1C1917]">Estadísticas e informes</h2>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-[#78716C]">Últimos</span>
          {[3, 6, 12].map(m => (
            <button
              key={m}
              onClick={() => setMeses(m)}
              className={`text-xs px-3 py-1.5 rounded-lg border transition-colors
                ${meses === m ? 'bg-[#C2714F] text-white border-[#C2714F]' : 'border-[#E7E5E4] text-[#57534E] hover:bg-[#F5F5F4]'}`}
            >
              {m} meses
            </button>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-[#F5F5F4] p-1 rounded-xl w-fit flex-wrap">
        {TABS.map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors
              ${tab === t.key ? 'bg-white text-[#1C1917] shadow-sm' : 'text-[#78716C] hover:text-[#1C1917]'}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ── TAB GASTOS ── */}
      {tab === 'gastos' && (
        <div className="space-y-5">
          {/* KPIs resumen */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {comparativoNormalizado.slice(-1).map((m, i) => (
              <div key={i} className="bg-white rounded-2xl border border-[#E7E5E4] p-6 lg:col-span-2" style={{ borderLeft: '4px solid #C2714F' }}>
                <p className="text-sm text-[#78716C] mb-1">Gasto mes actual ({m.nombreMes})</p>
                <p className="text-4xl font-semibold text-[#1C1917]">{formatEur(m.gastoTotal)}</p>
                <p className="text-xs text-[#A8A29E] mt-1">{m.numeroFacturas} facturas registradas</p>
              </div>
            ))}
            <div className="bg-white rounded-2xl border border-[#E7E5E4] p-6 lg:col-span-2" style={{ borderLeft: '4px solid #A594F5' }}>
              <p className="text-sm text-[#78716C] mb-1">Total periodo ({meses} meses)</p>
              <p className="text-4xl font-semibold text-[#1C1917]">
                {formatEur(comparativoNormalizado.reduce((s, m) => s + m.gastoTotal, 0))}
              </p>
              <p className="text-xs text-[#A8A29E] mt-1">
                {comparativoNormalizado.reduce((s, m) => s + m.numeroFacturas, 0)} facturas en total
              </p>
            </div>
          </div>

          {/* Gráfica de línea */}
          <div className="bg-white rounded-2xl border border-[#E7E5E4] p-5">
            <h3 className="text-sm font-medium text-[#1C1917] mb-4">Evolución del gasto mensual</h3>
            <LineChart
              datos={comparativoNormalizado}
              labelKey="nombreMes"
              valueKey="gastoTotal"
            />
          </div>

          {/* Tabla comparativa */}
          <div className="bg-white rounded-2xl border border-[#E7E5E4] overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#E7E5E4] bg-[#FAFAF7]">
                  <th className="text-left px-5 py-3 text-xs font-medium text-[#78716C]">Mes</th>
                  <th className="text-right px-5 py-3 text-xs font-medium text-[#78716C]">Gasto total</th>
                  <th className="text-right px-5 py-3 text-xs font-medium text-[#78716C]">Facturas</th>
                  <th className="text-right px-5 py-3 text-xs font-medium text-[#78716C]">Entradas stock</th>
                  <th className="text-right px-5 py-3 text-xs font-medium text-[#78716C]">Salidas stock</th>
                </tr>
              </thead>
              <tbody>
                {comparativoNormalizado.length === 0 ? (
                  <tr><td colSpan={5} className="text-center py-8 text-[#A8A29E]">Sin datos en este periodo.</td></tr>
                ) : (
                  [...comparativoNormalizado].reverse().map((m, i) => (
                    <tr key={i} className="border-b border-[#F5F5F4] hover:bg-[#FAFAF7]">
                      <td className="px-5 py-3 font-medium text-[#1C1917]">{m.nombreMes}</td>
                      <td className="px-5 py-3 text-right text-[#1C1917] font-medium">{formatEur(m.gastoTotal)}</td>
                      <td className="px-5 py-3 text-right text-[#57534E]">{m.numeroFacturas}</td>
                      <td className="px-5 py-3 text-right text-green-600">{formatNum(m.movimientosEntrada)}</td>
                      <td className="px-5 py-3 text-right text-red-500">{formatNum(m.movimientosSalida)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── TAB CATEGORÍAS ── */}
      {tab === 'categorias' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-white rounded-2xl border border-[#E7E5E4] p-5">
              <h3 className="text-sm font-medium text-[#1C1917] mb-1">Distribución por categoría</h3>
              <p className="text-xs text-[#A8A29E] mb-4">
                Total: {formatEur(porCategoria?.TotalGeneral ?? porCategoria?.totalGeneral ?? 0)}
              </p>
              <DonutChart datos={categorias} labelKey="nombre" valueKey="gasto" />
            </div>
            <div className="bg-white rounded-2xl border border-[#E7E5E4] p-5">
              <h3 className="text-sm font-medium text-[#1C1917] mb-4">Gasto por categoría</h3>
              <BarChart
                datos={categorias}
                labelKey="nombre"
                valueKey="gasto"
                formato={formatEur}
              />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#E7E5E4] overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#E7E5E4] bg-[#FAFAF7]">
                  <th className="text-left px-5 py-3 text-xs font-medium text-[#78716C]">Categoría</th>
                  <th className="text-right px-5 py-3 text-xs font-medium text-[#78716C]">Gasto total</th>
                  <th className="text-right px-5 py-3 text-xs font-medium text-[#78716C]">% sobre total</th>
                </tr>
              </thead>
              <tbody>
                {categorias.length === 0 ? (
                  <tr><td colSpan={3} className="text-center py-8 text-[#A8A29E]">Sin datos.</td></tr>
                ) : (
                  categorias.map((c, i) => (
                    <tr key={i} className="border-b border-[#F5F5F4] hover:bg-[#FAFAF7]">
                      <td className="px-5 py-3 font-medium text-[#1C1917]">{c.nombre}</td>
                      <td className="px-5 py-3 text-right text-[#1C1917] font-medium">{formatEur(c.gasto)}</td>
                      <td className="px-5 py-3 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <div className="w-16 bg-[#F5F5F4] rounded-full h-1.5">
                            <div className="h-full rounded-full bg-[#C2714F]" style={{ width: `${c.porcentaje}%` }} />
                          </div>
                          <span className="text-[#57534E] text-xs">{c.porcentaje}%</span>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── TAB PROVEEDORES ── */}
      {tab === 'proveedores' && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-[#E7E5E4] p-5">
            <h3 className="text-sm font-medium text-[#1C1917] mb-1">Ranking de proveedores por gasto</h3>
            <p className="text-xs text-[#A8A29E] mb-4">
              Total: {formatEur(porProveedor?.TotalGeneral ?? porProveedor?.totalGeneral ?? 0)}
            </p>
            <BarChart
              datos={proveedoresRanking}
              labelKey="nombre"
              valueKey="gasto"
              formato={formatEur}
              color="#7F77DD"
            />
          </div>

          <div className="bg-white rounded-2xl border border-[#E7E5E4] overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#E7E5E4] bg-[#FAFAF7]">
                  <th className="text-left px-5 py-3 text-xs font-medium text-[#78716C]">#</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-[#78716C]">Proveedor</th>
                  <th className="text-right px-5 py-3 text-xs font-medium text-[#78716C]">Gasto total</th>
                  <th className="text-right px-5 py-3 text-xs font-medium text-[#78716C]">Facturas</th>
                  <th className="text-right px-5 py-3 text-xs font-medium text-[#78716C]">% total</th>
                </tr>
              </thead>
              <tbody>
                {proveedoresRanking.length === 0 ? (
                  <tr><td colSpan={5} className="text-center py-8 text-[#A8A29E]">Sin datos.</td></tr>
                ) : (
                  proveedoresRanking.map((p, i) => (
                    <tr key={i} className="border-b border-[#F5F5F4] hover:bg-[#FAFAF7]">
                      <td className="px-5 py-3 text-[#A8A29E] text-xs">{i + 1}</td>
                      <td className="px-5 py-3 font-medium text-[#1C1917]">{p.nombre}</td>
                      <td className="px-5 py-3 text-right font-medium text-[#1C1917]">{formatEur(p.gasto)}</td>
                      <td className="px-5 py-3 text-right text-[#57534E]">{p.facturas}</td>
                      <td className="px-5 py-3 text-right text-[#57534E] text-xs">{p.porcentaje}%</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── TAB INVENTARIO ── */}
      {tab === 'inventario' && (
        <div className="space-y-5">
          {/* Valoración */}
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl border border-[#E7E5E4] p-6" style={{ borderLeft: '4px solid #C2714F' }}>
              <p className="text-sm text-[#78716C] mb-1">Valor total del stock</p>
              <p className="text-3xl font-semibold text-[#1C1917]">
                {formatEur(valoracionResumen.ValorTotalStock ?? valoracionResumen.valorTotalStock ?? 0)}
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-[#E7E5E4] p-6" style={{ borderLeft: '4px solid #7AC142' }}>
              <p className="text-sm text-[#78716C] mb-1">Artículos con coste</p>
              <p className="text-3xl font-semibold text-[#1C1917]">
                {valoracionResumen.ArticulosConCoste ?? valoracionResumen.articulosConCoste ?? 0}
              </p>
            </div>
            <div className="bg-white rounded-2xl border border-[#E7E5E4] p-6" style={{ borderLeft: '4px solid #EF9F27' }}>
              <p className="text-sm text-[#78716C] mb-1">Sin coste definido</p>
              <p className="text-3xl font-semibold text-[#854F0B]">
                {valoracionResumen.ArticulosSinCoste ?? valoracionResumen.articulosSinCoste ?? 0}
              </p>
            </div>
          </div>

          {/* Top valoración */}
          <div className="bg-white rounded-2xl border border-[#E7E5E4] p-5">
            <h3 className="text-sm font-medium text-[#1C1917] mb-4">Artículos por valor de stock</h3>
            <BarChart
              datos={valoracionArticulos}
              labelKey="nombre"
              valueKey="valorStock"
              formato={formatEur}
              color="#1D9E75"
            />
          </div>

          {/* Consumo medio */}
          <div className="bg-white rounded-2xl border border-[#E7E5E4] overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E7E5E4]">
              <h3 className="text-sm font-medium text-[#1C1917]">Consumo medio por artículo</h3>
              <p className="text-xs text-[#A8A29E] mt-0.5">
                Periodo analizado: {consumoMedio?.Periodo?.DiasAnalizados ?? consumoMedio?.periodo?.diasAnalizados ?? 0} días
              </p>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#E7E5E4] bg-[#FAFAF7]">
                  <th className="text-left px-5 py-3 text-xs font-medium text-[#78716C]">Artículo</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-[#78716C]">Categoría</th>
                  <th className="text-right px-5 py-3 text-xs font-medium text-[#78716C]">Total consumido</th>
                  <th className="text-right px-5 py-3 text-xs font-medium text-[#78716C]">Media mensual</th>
                </tr>
              </thead>
              <tbody>
                {consumoArticulos.length === 0 ? (
                  <tr><td colSpan={4} className="text-center py-8 text-[#A8A29E]">Sin movimientos en este periodo.</td></tr>
                ) : (
                  consumoArticulos.map((a, i) => (
                    <tr key={i} className="border-b border-[#F5F5F4] hover:bg-[#FAFAF7]">
                      <td className="px-5 py-3 font-medium text-[#1C1917]">{a.nombre}</td>
                      <td className="px-5 py-3 text-[#78716C] text-xs">{a.categoria}</td>
                      <td className="px-5 py-3 text-right text-[#57534E]">{a.totalConsumido} {a.unidad}</td>
                      <td className="px-5 py-3 text-right font-medium text-[#1C1917]">{a.consumoMensual} {a.unidad}/mes</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── TAB TENDENCIAS ── */}
      {tab === 'alertas' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-[#E7E5E4] p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-medium text-[#1C1917]">Análisis de tendencias</h3>
              <div className="text-xs text-[#A8A29E]">
                {alertas?.MesActual ?? alertas?.mesActual ?? ''} vs {alertas?.MesAnterior ?? alertas?.mesAnterior ?? ''}
              </div>
            </div>

            {alertasTendencia.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-2xl mb-2">✅</p>
                <p className="text-sm font-medium text-[#1C1917]">Sin variaciones significativas</p>
                <p className="text-xs text-[#A8A29E] mt-1">Los indicadores del negocio se mantienen estables.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {alertasTendencia.map((a, i) => {
                  const tipo = a.Tipo ?? a.tipo ?? ''
                  const severidad = a.Severidad ?? a.severidad ?? 'info'
                  const mensaje = a.Mensaje ?? a.mensaje ?? ''
                  const variacion = a.Variacion ?? a.variacion ?? 0

                  return (
                    <div key={i} className={`p-4 rounded-xl border ${severidadColor[severidad] || 'bg-gray-50 text-gray-700 border-gray-200'}`}>
                      <div className="flex items-start justify-between gap-3">
                        <p className="text-sm font-medium">{mensaje}</p>
                        <span className={`text-sm font-semibold shrink-0 ${variacion > 0 ? 'text-red-600' : 'text-green-600'}`}>
                          {variacion > 0 ? '↑' : '↓'} {Math.abs(variacion)}%
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Mini resumen comparativo */}
          <div className="bg-white rounded-2xl border border-[#E7E5E4] p-5">
            <h3 className="text-sm font-medium text-[#1C1917] mb-4">Comparativa rápida mes a mes</h3>
            {comparativoNormalizado.length < 2 ? (
              <p className="text-sm text-[#A8A29E]">Necesitas al menos 2 meses de datos.</p>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                {comparativoNormalizado.slice(-2).map((m, i, arr) => {
                  const anterior = i > 0 ? arr[i - 1] : null
                  const diff = anterior ? m.gastoTotal - anterior.gastoTotal : 0
                  return (
                    <div key={i} className="bg-[#FAFAF7] rounded-xl p-4">
                      <p className="text-xs text-[#78716C] mb-1">{m.nombreMes}</p>
                      <p className="text-2xl font-semibold text-[#1C1917]">{formatEur(m.gastoTotal)}</p>
                      {anterior && (
                        <p className={`text-xs mt-1 ${diff > 0 ? 'text-red-500' : diff < 0 ? 'text-green-600' : 'text-[#A8A29E]'}`}>
                          {diff > 0 ? '↑' : diff < 0 ? '↓' : '='} {formatEur(Math.abs(diff))} vs mes anterior
                        </p>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}