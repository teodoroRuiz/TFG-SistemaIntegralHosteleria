import { useEffect, useState } from 'react'
import { articuloProveedorService, articulosService, movimientosService, proveedoresService } from '../services/api'

const CATEGORIAS = ['Bebidas','Refrescos','Licores','Alcohol','Cervezas','Vinos','Frutas','Aceites y condimentos', 'Harinas', 'Lácteos', 'Carnes', 'Pescados', 'Frutas y verduras', 'Limpieza', 'Otros']

// Emojis por categoría
const EMOJI_CATEGORIA = {
  'Bebidas': '🍺', 'Aceites y condimentos': '🫒', 'Harinas': '🌾',
  'Lácteos': '🧀', 'Carnes': '🥩', 'Pescados': '🐟',
  'Frutas y verduras': '🥦', 'Limpieza': '🧹', 'Otros': '📦', '': '📦', 'Refrescos': ''
}

// Emojis rápidos para seleccionar
const EMOJIS_RAPIDOS = ['🍺','🍷','🥩','🐟','🥦','🧀','🫒','🌾','🧄','🍅','🥕','🍋','🧈','🥚','☕','🍵','🧃','🫙','🧹','📦','🫙','🌶️','🍄','🥜','🍫']

function Modal({ titulo, onClose, children, wide }) {
  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4">
      <div className={`bg-white rounded-2xl w-full ${wide ? 'max-w-2xl' : 'max-w-lg'} shadow-lg max-h-[90vh] overflow-y-auto`}>
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E7E5E4]">
          <h3 className="font-medium text-[#1C1917]">{titulo}</h3>
          <button onClick={onClose} className="text-[#A8A29E] hover:text-[#1C1917] text-xl">×</button>
        </div>
        <div className="px-6 py-4">{children}</div>
      </div>
    </div>
  )
}

// Componente "carta" de artículo
function ArticuloCard({ art, relaciones, onMovimiento, onEditar, onEliminar, onProveedores, onAsociar }) {
  const id = art.id ?? art.Id
  const nombre = art.nombre ?? art.Nombre ?? ''
  const descripcion = art.descripcion ?? art.Descripcion ?? ''
  const unidad = art.unidad ?? art.Unidad ?? ''
  const stockActual = art.stockActual ?? art.StockActual ?? 0
  const stockMinimo = art.stockMinimo ?? art.StockMinimo ?? 0
  const costeMedio = art.costeMedio ?? art.CosteMedio
  const categoria = art.categoria ?? art.Categoria ?? ''
  const emoji = art.emoji ?? art.Emoji ?? EMOJI_CATEGORIA[categoria] ?? '📦'
  const stockBajo = stockActual <= stockMinimo
  const pct = stockMinimo > 0 ? Math.min(100, Math.round((stockActual / (stockMinimo * 2)) * 100)) : 100

  return (
    <div className={`bg-white rounded-2xl border p-5 flex flex-col gap-3 transition-all hover:shadow-sm
      ${stockBajo ? 'border-red-200' : 'border-[#E7E5E4]'}`}>

      {/* Cabecera */}
      <div className="flex items-start gap-3">
        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0
          ${stockBajo ? 'bg-red-50' : 'bg-[#FDF0EB]'}`}>
          {emoji}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <p className="font-semibold text-[#1C1917] leading-tight">{nombre}</p>
            <span className={`text-xs px-2 py-0.5 rounded-full font-medium shrink-0
              ${stockBajo ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'}`}>
              {stockBajo ? 'Stock bajo' : 'OK'}
            </span>
          </div>
          {descripcion && <p className="text-xs text-[#A8A29E] mt-0.5 truncate">{descripcion}</p>}
          {categoria && (
            <span className="text-xs text-[#78716C] bg-[#F5F5F4] px-2 py-0.5 rounded-full mt-1 inline-block">
              {categoria}
            </span>
          )}
        </div>
      </div>

      {/* Stock con barra */}
      <div>
        <div className="flex justify-between text-xs text-[#78716C] mb-1">
          <span>Stock actual</span>
          <span className={`font-semibold ${stockBajo ? 'text-red-600' : 'text-[#1C1917]'}`}>
            {stockActual} {unidad}
          </span>
        </div>
        <div className="w-full h-1.5 bg-[#F5F5F4] rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${stockBajo ? 'bg-red-400' : 'bg-[#C2714F]'}`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="flex justify-between text-xs text-[#A8A29E] mt-1">
          <span>Mínimo: {stockMinimo} {unidad}</span>
          {costeMedio != null && <span>{costeMedio} €/{unidad}</span>}
        </div>
      </div>

      {/* Proveedores */}
      <div className="flex flex-wrap gap-1 min-h-5">
        {relaciones.length === 0 ? (
          <button onClick={() => onAsociar(art)} className="text-xs text-[#A8A29E] hover:text-[#C2714F] transition-colors">
            + Asociar proveedor
          </button>
        ) : (
          <>
            {relaciones.map(r => (
              <span
                key={r.id ?? r.Id}
                onClick={() => onProveedores(art)}
                title="Ver detalle"
                className={`text-xs px-2 py-0.5 rounded-full cursor-pointer transition-colors
                  ${(r.esProveedorPrincipal ?? r.EsProveedorPrincipal)
                    ? 'bg-[#FDF0EB] text-[#C2714F] border border-[#C2714F]/20'
                    : 'bg-[#F5F5F4] text-[#78716C] hover:bg-[#E7E5E4]'}`}
              >
                {r.nombreProveedor ?? r.NombreProveedor}
                {(r.esProveedorPrincipal ?? r.EsProveedorPrincipal) && ' ★'}
              </span>
            ))}
            <button onClick={() => onAsociar(art)} title="Añadir proveedor"
              className="text-xs text-[#A8A29E] hover:text-[#C2714F] px-1 transition-colors">+</button>
          </>
        )}
      </div>

      {/* Acciones */}
      <div className="flex gap-2 pt-1 border-t border-[#F5F5F4]">
        <button onClick={() => onMovimiento(art)}
          className="flex-1 text-xs py-1.5 rounded-lg border border-[#E7E5E4] text-[#57534E] hover:bg-[#F5F5F4] transition-colors">
          📊 Movimiento
        </button>
        <button onClick={() => onEditar(art)}
          className="flex-1 text-xs py-1.5 rounded-lg border border-[#E7E5E4] text-[#57534E] hover:bg-[#F5F5F4] transition-colors">
          ✏️ Editar
        </button>
        <button onClick={() => onEliminar(art)}
          className="text-xs px-3 py-1.5 rounded-lg border border-red-100 text-red-600 hover:bg-red-50 transition-colors">
          🗑
        </button>
      </div>
    </div>
  )
}

const articuloVacio = {
  nombre: '', descripcion: '', unidad: '', stockActual: 0,
  stockMinimo: 0, costeMedio: '', categoria: '', activo: true, emoji: ''
}

export default function Inventario() {
  const [articulos, setArticulos] = useState([])
  const [proveedores, setProveedores] = useState([])
  const [relacionesPorArticulo, setRelacionesPorArticulo] = useState({})
  const [loading, setLoading] = useState(true)
  const [busqueda, setBusqueda] = useState('')
  const [filtroStock, setFiltroStock] = useState('todos')
  const [filtroCategoria, setFiltroCategoria] = useState('todas')
  const [vistaTabla, setVistaTabla] = useState(false)

  const [modalForm, setModalForm] = useState(false)
  const [modalMovimiento, setModalMovimiento] = useState(false)
  const [modalProveedores, setModalProveedores] = useState(false)
  const [modalAsociar, setModalAsociar] = useState(false)
  const [mostrarEmojis, setMostrarEmojis] = useState(false)

  const [articuloSeleccionado, setArticuloSeleccionado] = useState(null)
  const [proveedoresArticulo, setProveedoresArticulo] = useState([])

  const [form, setForm] = useState(articuloVacio)
  const [movForm, setMovForm] = useState({ cantidad: '', tipo: 'entrada', motivo: '' })
  const [asociarForm, setAsociarForm] = useState({ proveedorId: '', precioCompra: '', referenciaProveedor: '', esProveedorPrincipal: false })

  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => { cargar() }, [])

  const cargar = async () => {
    setLoading(true)
    try {
      const [arts, provs, relaciones] = await Promise.all([
        articulosService.getAll(),
        proveedoresService.getAll(),
        articuloProveedorService.getAll(),
      ])
      setArticulos(arts)
      setProveedores(provs)
      const porArticulo = {}
      relaciones.forEach(r => {
        const id = r.articuloId ?? r.ArticuloId
        if (!porArticulo[id]) porArticulo[id] = []
        porArticulo[id].push(r)
      })
      setRelacionesPorArticulo(porArticulo)
    } catch {
      setError('Error al cargar artículos.')
    } finally {
      setLoading(false)
    }
  }

  const abrirCrear = () => {
    setArticuloSeleccionado(null)
    setForm(articuloVacio)
    setMostrarEmojis(false)
    setError('')
    setModalForm(true)
  }

  const abrirEditar = (art) => {
    setArticuloSeleccionado(art)
    setForm({
      nombre: art.nombre ?? art.Nombre ?? '',
      descripcion: art.descripcion ?? art.Descripcion ?? '',
      unidad: art.unidad ?? art.Unidad ?? '',
      stockActual: art.stockActual ?? art.StockActual ?? 0,
      stockMinimo: art.stockMinimo ?? art.StockMinimo ?? 0,
      costeMedio: art.costeMedio ?? art.CosteMedio ?? '',
      categoria: art.categoria ?? art.Categoria ?? '',
      activo: art.activo ?? art.Activo ?? true,
      emoji: art.emoji ?? art.Emoji ?? '',
    })
    setMostrarEmojis(false)
    setError('')
    setModalForm(true)
  }

  const abrirMovimiento = (art) => {
    setArticuloSeleccionado(art)
    setMovForm({ cantidad: '', tipo: 'entrada', motivo: '' })
    setError('')
    setModalMovimiento(true)
  }

  const abrirProveedores = async (art) => {
    setArticuloSeleccionado(art)
    setProveedoresArticulo([])
    setModalProveedores(true)
    try {
      const data = await articuloProveedorService.getByArticulo(art.id ?? art.Id)
      setProveedoresArticulo(data)
    } catch {}
  }

  const abrirAsociar = (art) => {
    setArticuloSeleccionado(art)
    setAsociarForm({ proveedorId: '', precioCompra: '', referenciaProveedor: '', esProveedorPrincipal: false })
    setError('')
    setModalAsociar(true)
  }

  const guardarArticulo = async () => {
    if (!form.nombre || !form.unidad) { setError('Nombre y unidad son obligatorios.'); return }
    setGuardando(true)
    setError('')
    try {
      const payload = {
        nombre: form.nombre,
        descripcion: form.descripcion,
        unidad: form.unidad,
        stockActual: parseFloat(form.stockActual) || 0,
        stockMinimo: parseFloat(form.stockMinimo) || 0,
        costeMedio: form.costeMedio !== '' ? parseFloat(form.costeMedio) : null,
        categoria: form.categoria,
        activo: form.activo,
        emoji: form.emoji || null,
      }
      if (articuloSeleccionado) {
        await articulosService.update(articuloSeleccionado.id ?? articuloSeleccionado.Id, payload)
      } else {
        await articulosService.create(payload)
      }
      await cargar()
      setModalForm(false)
    } catch (err) {
      setError(err.message)
    } finally {
      setGuardando(false)
    }
  }

  const guardarMovimiento = async () => {
    if (!movForm.cantidad || parseFloat(movForm.cantidad) <= 0) { setError('La cantidad debe ser mayor que cero.'); return }
    setGuardando(true)
    setError('')
    try {
      await movimientosService.create({
        articuloId: articuloSeleccionado.id ?? articuloSeleccionado.Id,
        cantidad: parseFloat(movForm.cantidad),
        tipo: movForm.tipo,
        motivo: movForm.motivo,
      })
      await cargar()
      setModalMovimiento(false)
    } catch (err) {
      setError(err.message)
    } finally {
      setGuardando(false)
    }
  }

  const guardarAsociacion = async () => {
    if (!asociarForm.proveedorId) { setError('Selecciona un proveedor.'); return }
    setGuardando(true)
    setError('')
    try {
      await articuloProveedorService.create({
        articuloId: articuloSeleccionado.id ?? articuloSeleccionado.Id,
        proveedorId: parseInt(asociarForm.proveedorId),
        precioCompra: asociarForm.precioCompra ? parseFloat(asociarForm.precioCompra) : null,
        referenciaProveedor: asociarForm.referenciaProveedor || null,
        esProveedorPrincipal: asociarForm.esProveedorPrincipal,
      })
      await cargar()
      setModalAsociar(false)
    } catch (err) {
      setError(err.message)
    } finally {
      setGuardando(false)
    }
  }

  const eliminarAsociacion = async (relacionId) => {
    if (!confirm('¿Eliminar esta asociación con el proveedor?')) return
    try {
      await articuloProveedorService.delete(relacionId)
      const data = await articuloProveedorService.getByArticulo(articuloSeleccionado.id ?? articuloSeleccionado.Id)
      setProveedoresArticulo(data)
      await cargar()
    } catch (err) { alert(err.message) }
  }

  const eliminar = async (art) => {
    if (!confirm(`¿Eliminar "${art.nombre ?? art.Nombre}"?`)) return
    try {
      await articulosService.delete(art.id ?? art.Id)
      await cargar()
    } catch (err) { alert(err.message) }
  }

  const categorias = [...new Set(articulos.map(a => a.categoria ?? a.Categoria ?? '').filter(Boolean))]

  const articulosFiltrados = articulos.filter(a => {
    const nombre = (a.nombre ?? a.Nombre ?? '').toLowerCase()
    const categoria = (a.categoria ?? a.Categoria ?? '').toLowerCase()
    const coincideBusqueda = nombre.includes(busqueda.toLowerCase()) || categoria.includes(busqueda.toLowerCase())
    const stockActual = a.stockActual ?? a.StockActual ?? 0
    const stockMinimo = a.stockMinimo ?? a.StockMinimo ?? 0
    const coincideStock = filtroStock === 'todos' || (filtroStock === 'bajo' && stockActual <= stockMinimo)
    const coincideCategoria = filtroCategoria === 'todas' || (a.categoria ?? a.Categoria ?? '') === filtroCategoria
    return coincideBusqueda && coincideStock && coincideCategoria
  })

  const emojiActual = form.emoji || (form.categoria ? EMOJI_CATEGORIA[form.categoria] : '📦') || '📦'

  return (
    <div className="space-y-5 max-w-6xl">

      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-[#1C1917]">Inventario</h2>
        <div className="flex gap-2">
          {/* Toggle vista */}
          <button
            onClick={() => setVistaTabla(!vistaTabla)}
            title={vistaTabla ? 'Vista carta' : 'Vista tabla'}
            className="text-sm px-3 py-2 rounded-xl border border-[#E7E5E4] text-[#57534E] hover:bg-[#F5F5F4] transition-colors"
          >
            {vistaTabla ? '⊞ Cartas' : '☰ Tabla'}
          </button>
          <button onClick={abrirCrear} className="bg-[#C2714F] hover:bg-[#A85C3A] text-white text-sm font-medium px-4 py-2 rounded-xl transition-colors">
            + Nuevo artículo
          </button>
        </div>
      </div>

      {/* Filtros */}
      <div className="flex gap-3 flex-wrap">
        <input
          type="text"
          placeholder="Buscar artículo o categoría..."
          value={busqueda}
          onChange={e => setBusqueda(e.target.value)}
          className="flex-1 min-w-48 px-4 py-2 rounded-xl border border-[#E7E5E4] bg-white text-sm focus:outline-none focus:border-[#C2714F]"
        />
        <select
          value={filtroCategoria}
          onChange={e => setFiltroCategoria(e.target.value)}
          className="px-4 py-2 rounded-xl border border-[#E7E5E4] bg-white text-sm text-[#57534E] focus:outline-none focus:border-[#C2714F]"
        >
          <option value="todas">Todas las categorías</option>
          {categorias.map(c => <option key={c} value={c}>{EMOJI_CATEGORIA[c] ?? ''} {c}</option>)}
        </select>
        <select
          value={filtroStock}
          onChange={e => setFiltroStock(e.target.value)}
          className="px-4 py-2 rounded-xl border border-[#E7E5E4] bg-white text-sm text-[#57534E] focus:outline-none focus:border-[#C2714F]"
        >
          <option value="todos">Todos</option>
          <option value="bajo">Stock bajo</option>
        </select>
      </div>

      {loading ? (
        <p className="text-[#78716C] text-sm">Cargando...</p>
      ) : articulosFiltrados.length === 0 ? (
        <p className="text-sm text-[#A8A29E]">No se encontraron artículos.</p>
      ) : vistaTabla ? (
        /* ── VISTA TABLA ── */
        <div className="bg-white rounded-2xl border border-[#E7E5E4] overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#E7E5E4] bg-[#FAFAF7]">
                <th className="text-left px-5 py-3 text-xs font-medium text-[#78716C]">Artículo</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-[#78716C]">Proveedores</th>
                <th className="text-right px-5 py-3 text-xs font-medium text-[#78716C]">Stock actual</th>
                <th className="text-right px-5 py-3 text-xs font-medium text-[#78716C]">Mínimo</th>
                <th className="text-right px-5 py-3 text-xs font-medium text-[#78716C]">Coste medio</th>
                <th className="text-center px-5 py-3 text-xs font-medium text-[#78716C]">Estado</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {articulosFiltrados.map((art) => {
                const id = art.id ?? art.Id
                const stockActual = art.stockActual ?? art.StockActual ?? 0
                const stockMinimo = art.stockMinimo ?? art.StockMinimo ?? 0
                const unidad = art.unidad ?? art.Unidad ?? ''
                const costeMedio = art.costeMedio ?? art.CosteMedio
                const stockBajo = stockActual <= stockMinimo
                const relacionesArt = relacionesPorArticulo[id] ?? []
                const emoji = art.emoji ?? art.Emoji ?? EMOJI_CATEGORIA[art.categoria ?? art.Categoria ?? ''] ?? '📦'

                return (
                  <tr key={id} className="border-b border-[#F5F5F4] hover:bg-[#FAFAF7] transition-colors">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{emoji}</span>
                        <div>
                          <p className="font-medium text-[#1C1917]">{art.nombre ?? art.Nombre}</p>
                          {(art.categoria ?? art.Categoria) && (
                            <p className="text-xs text-[#A8A29E]">{art.categoria ?? art.Categoria}</p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3">
                      {relacionesArt.length === 0 ? (
                        <button onClick={() => abrirAsociar(art)} className="text-xs text-[#A8A29E] hover:text-[#C2714F]">+ Asociar</button>
                      ) : (
                        <div className="flex flex-wrap gap-1 items-center">
                          {relacionesArt.map(r => (
                            <span key={r.id ?? r.Id} onClick={() => abrirProveedores(art)}
                              className={`text-xs px-2 py-0.5 rounded-full cursor-pointer
                                ${(r.esProveedorPrincipal ?? r.EsProveedorPrincipal)
                                  ? 'bg-[#FDF0EB] text-[#C2714F]' : 'bg-[#F5F5F4] text-[#78716C]'}`}>
                              {r.nombreProveedor ?? r.NombreProveedor}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-3 text-right font-medium text-[#1C1917]">{stockActual} {unidad}</td>
                    <td className="px-5 py-3 text-right text-[#78716C]">{stockMinimo} {unidad}</td>
                    <td className="px-5 py-3 text-right text-[#57534E]">{costeMedio != null ? `${costeMedio} €` : '—'}</td>
                    <td className="px-5 py-3 text-center">
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${stockBajo ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'}`}>
                        {stockBajo ? 'Stock bajo' : 'OK'}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2 justify-end">
                        <button onClick={() => abrirMovimiento(art)} className="text-xs px-3 py-1.5 rounded-lg border border-[#E7E5E4] text-[#57534E] hover:bg-[#F5F5F4]">Movimiento</button>
                        <button onClick={() => abrirEditar(art)} className="text-xs px-3 py-1.5 rounded-lg border border-[#E7E5E4] text-[#57534E] hover:bg-[#F5F5F4]">Editar</button>
                        <button onClick={() => eliminar(art)} className="text-xs px-3 py-1.5 rounded-lg border border-red-100 text-red-600 hover:bg-red-50">Eliminar</button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : (
        /* ── VISTA CARTAS ── */
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {articulosFiltrados.map(art => (
            <ArticuloCard
              key={art.id ?? art.Id}
              art={art}
              relaciones={relacionesPorArticulo[art.id ?? art.Id] ?? []}
              onMovimiento={abrirMovimiento}
              onEditar={abrirEditar}
              onEliminar={eliminar}
              onProveedores={abrirProveedores}
              onAsociar={abrirAsociar}
            />
          ))}
        </div>
      )}

      {/* Modal crear/editar */}
      {modalForm && (
        <Modal titulo={articuloSeleccionado ? 'Editar artículo' : 'Nuevo artículo'} onClose={() => setModalForm(false)}>
          <div className="space-y-3">
            {/* Selector emoji */}
            <div>
              <label className="block text-xs text-[#57534E] mb-1">Icono identificativo</label>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setMostrarEmojis(!mostrarEmojis)}
                  className="w-14 h-14 rounded-2xl bg-[#FDF0EB] flex items-center justify-center text-3xl border-2 border-dashed border-[#C2714F]/30 hover:border-[#C2714F] transition-colors"
                >
                  {emojiActual}
                </button>
                <div>
                  <p className="text-xs text-[#57534E]">Haz clic para cambiar el emoji</p>
                  <p className="text-xs text-[#A8A29E]">O se asignará automáticamente por categoría</p>
                </div>
              </div>
              {mostrarEmojis && (
                <div className="mt-2 p-3 bg-[#FAFAF7] rounded-xl border border-[#E7E5E4]">
                  <div className="flex flex-wrap gap-1">
                    {EMOJIS_RAPIDOS.map(e => (
                      <button
                        key={e}
                        onClick={() => { setForm({ ...form, emoji: e }); setMostrarEmojis(false) }}
                        className={`w-9 h-9 rounded-xl text-xl flex items-center justify-center hover:bg-white transition-colors
                          ${form.emoji === e ? 'bg-white shadow-sm ring-1 ring-[#C2714F]' : ''}`}
                      >
                        {e}
                      </button>
                    ))}
                    <button
                      onClick={() => { setForm({ ...form, emoji: '' }); setMostrarEmojis(false) }}
                      className="px-3 h-9 rounded-xl text-xs text-[#A8A29E] hover:bg-white transition-colors border border-[#E7E5E4]"
                    >
                      Auto
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="block text-xs text-[#57534E] mb-1">Nombre *</label>
                <input value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]" />
              </div>
              <div>
                <label className="block text-xs text-[#57534E] mb-1">Unidad *</label>
                <input value={form.unidad} onChange={e => setForm({ ...form, unidad: e.target.value })}
                  placeholder="kg, litros, unidades..."
                  className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]" />
              </div>
              <div>
                <label className="block text-xs text-[#57534E] mb-1">Categoría</label>
                <select value={form.categoria} onChange={e => setForm({ ...form, categoria: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]">
                  <option value="">Sin categoría</option>
                  {CATEGORIAS.map(c => <option key={c} value={c}>{EMOJI_CATEGORIA[c]} {c}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#57534E] mb-1">Stock actual</label>
                <input type="number" value={form.stockActual} onChange={e => setForm({ ...form, stockActual: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]" />
              </div>
              <div>
                <label className="block text-xs text-[#57534E] mb-1">Stock mínimo</label>
                <input type="number" value={form.stockMinimo} onChange={e => setForm({ ...form, stockMinimo: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]" />
              </div>
              <div>
                <label className="block text-xs text-[#57534E] mb-1">Coste medio (€)</label>
                <input type="number" value={form.costeMedio} onChange={e => setForm({ ...form, costeMedio: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]" />
              </div>
              <div className="col-span-2">
                <label className="block text-xs text-[#57534E] mb-1">Descripción</label>
                <input value={form.descripcion} onChange={e => setForm({ ...form, descripcion: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]" />
              </div>
            </div>
            {error && <p className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-xl">{error}</p>}
            <div className="flex gap-3 pt-2">
              <button onClick={() => setModalForm(false)} className="flex-1 py-2 rounded-xl border border-[#E7E5E4] text-sm text-[#57534E] hover:bg-[#F5F5F4]">Cancelar</button>
              <button onClick={guardarArticulo} disabled={guardando} className="flex-1 py-2 rounded-xl bg-[#C2714F] hover:bg-[#A85C3A] text-white text-sm font-medium disabled:opacity-60">
                {guardando ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal movimiento */}
      {modalMovimiento && articuloSeleccionado && (
        <Modal titulo={`Movimiento — ${articuloSeleccionado.nombre ?? articuloSeleccionado.Nombre}`} onClose={() => setModalMovimiento(false)}>
          <div className="space-y-3">
            <div>
              <label className="block text-xs text-[#57534E] mb-1">Tipo</label>
              <div className="flex gap-2">
                {['entrada', 'salida', 'ajuste'].map(tipo => (
                  <button key={tipo} onClick={() => setMovForm({ ...movForm, tipo })}
                    className={`flex-1 py-2 rounded-xl text-sm font-medium border transition-colors capitalize
                      ${movForm.tipo === tipo ? 'bg-[#C2714F] text-white border-[#C2714F]' : 'border-[#E7E5E4] text-[#57534E] hover:bg-[#F5F5F4]'}`}>
                    {tipo}
                  </button>
                ))}
              </div>
            </div>
            {movForm.tipo === 'ajuste' && (
              <p className="text-xs text-amber-700 bg-amber-50 px-3 py-2 rounded-xl">
                El ajuste establece el stock al valor exacto que indiques.
              </p>
            )}
            <div>
              <label className="block text-xs text-[#57534E] mb-1">
                {movForm.tipo === 'ajuste' ? 'Nuevo stock exacto *' : 'Cantidad *'}
              </label>
              <input type="number" value={movForm.cantidad} onChange={e => setMovForm({ ...movForm, cantidad: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]" />
            </div>
            <div>
              <label className="block text-xs text-[#57534E] mb-1">Motivo</label>
              <input value={movForm.motivo} onChange={e => setMovForm({ ...movForm, motivo: e.target.value })}
                placeholder="Compra a proveedor, consumo cocina..."
                className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]" />
            </div>
            {error && <p className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-xl">{error}</p>}
            <div className="flex gap-3 pt-2">
              <button onClick={() => setModalMovimiento(false)} className="flex-1 py-2 rounded-xl border border-[#E7E5E4] text-sm text-[#57534E] hover:bg-[#F5F5F4]">Cancelar</button>
              <button onClick={guardarMovimiento} disabled={guardando} className="flex-1 py-2 rounded-xl bg-[#C2714F] hover:bg-[#A85C3A] text-white text-sm font-medium disabled:opacity-60">
                {guardando ? 'Registrando...' : 'Registrar'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal ver proveedores */}
      {modalProveedores && articuloSeleccionado && (
        <Modal titulo={`Proveedores — ${articuloSeleccionado.nombre ?? articuloSeleccionado.Nombre}`} onClose={() => setModalProveedores(false)}>
          <div className="space-y-3">
            {proveedoresArticulo.length === 0 ? (
              <p className="text-sm text-[#A8A29E]">No hay proveedores asociados.</p>
            ) : (
              <div className="space-y-2">
                {proveedoresArticulo.map(r => (
                  <div key={r.id ?? r.Id} className="flex items-center justify-between bg-[#FAFAF7] px-4 py-3 rounded-xl">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-[#1C1917]">{r.nombreProveedor ?? r.NombreProveedor}</span>
                        {(r.esProveedorPrincipal ?? r.EsProveedorPrincipal) && (
                          <span className="text-xs bg-[#FDF0EB] text-[#C2714F] px-2 py-0.5 rounded-full">Principal</span>
                        )}
                      </div>
                      <div className="flex gap-3 mt-1 text-xs text-[#A8A29E]">
                        {(r.precioCompra ?? r.PrecioCompra) && (
                          <span>Precio: {(r.precioCompra ?? r.PrecioCompra).toLocaleString('es-ES', { minimumFractionDigits: 2 })} €</span>
                        )}
                        {(r.referenciaProveedor ?? r.ReferenciaProveedor) && (
                          <span>Ref: {r.referenciaProveedor ?? r.ReferenciaProveedor}</span>
                        )}
                      </div>
                    </div>
                    <button onClick={() => eliminarAsociacion(r.id ?? r.Id)} className="text-xs text-red-500 hover:text-red-700">Eliminar</button>
                  </div>
                ))}
              </div>
            )}
            <button onClick={() => { setModalProveedores(false); abrirAsociar(articuloSeleccionado) }}
              className="w-full py-2 rounded-xl border border-[#E7E5E4] text-sm text-[#57534E] hover:bg-[#F5F5F4]">
              + Añadir proveedor
            </button>
          </div>
        </Modal>
      )}

      {/* Modal asociar proveedor */}
      {modalAsociar && articuloSeleccionado && (
        <Modal titulo={`Asociar proveedor — ${articuloSeleccionado.nombre ?? articuloSeleccionado.Nombre}`} onClose={() => setModalAsociar(false)}>
          <div className="space-y-3">
            <div>
              <label className="block text-xs text-[#57534E] mb-1">Proveedor *</label>
              <select value={asociarForm.proveedorId} onChange={e => setAsociarForm({ ...asociarForm, proveedorId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]">
                <option value="">Seleccionar proveedor...</option>
                {proveedores.map(p => (
                  <option key={p.id ?? p.Id} value={p.id ?? p.Id}>{p.nombre ?? p.Nombre}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#57534E] mb-1">Precio de compra (€)</label>
              <input type="number" value={asociarForm.precioCompra} onChange={e => setAsociarForm({ ...asociarForm, precioCompra: e.target.value })}
                placeholder="0.00" className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]" />
            </div>
            <div>
              <label className="block text-xs text-[#57534E] mb-1">Referencia del proveedor</label>
              <input value={asociarForm.referenciaProveedor} onChange={e => setAsociarForm({ ...asociarForm, referenciaProveedor: e.target.value })}
                placeholder="REF-001" className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]" />
            </div>
            <label className="flex items-center gap-2 text-sm text-[#57534E] cursor-pointer">
              <input type="checkbox" checked={asociarForm.esProveedorPrincipal}
                onChange={e => setAsociarForm({ ...asociarForm, esProveedorPrincipal: e.target.checked })} />
              Proveedor principal de este artículo
            </label>
            {error && <p className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-xl">{error}</p>}
            <div className="flex gap-3 pt-2">
              <button onClick={() => setModalAsociar(false)} className="flex-1 py-2 rounded-xl border border-[#E7E5E4] text-sm text-[#57534E] hover:bg-[#F5F5F4]">Cancelar</button>
              <button onClick={guardarAsociacion} disabled={guardando} className="flex-1 py-2 rounded-xl bg-[#C2714F] hover:bg-[#A85C3A] text-white text-sm font-medium disabled:opacity-60">
                {guardando ? 'Asociando...' : 'Asociar'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}