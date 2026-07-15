import { useEffect, useState } from 'react'
import { articuloProveedorService, articulosService, movimientosService, proveedoresService } from '../services/api'

const CATEGORIAS = ['Bebidas', 'Aceites y condimentos', 'Harinas', 'Lácteos', 'Carnes', 'Pescados', 'Frutas y verduras', 'Limpieza', 'Otros']

const CATEGORIA_EMOJI = {
  'Bebidas': '🥤',
  'Aceites y condimentos': '🫙',
  'Harinas': '🌾',
  'Lácteos': '🥛',
  'Carnes': '🥩',
  'Pescados': '🐟',
  'Frutas y verduras': '🥦',
  'Limpieza': '🧹',
  'Otros': '📦',
}

function Badge({ children, color }) {
  const colores = {
    verde: 'bg-[#EAF3DE] text-[#3B6D11]',
    rojo:  'bg-[#FCEBEB] text-[#A32D2D]',
    gris:  'bg-[#F5F5F4] text-[#78716C]',
    amber: 'bg-[#FAEEDA] text-[#854F0B]',
  }
  return (
    <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${colores[color] || colores.gris}`}>
      {children}
    </span>
  )
}

function Modal({ titulo, onClose, children }) {
  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-lg shadow-lg max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#E7E5E4]">
          <h3 className="font-medium text-[#1C1917]">{titulo}</h3>
          <button onClick={onClose} className="text-[#A8A29E] hover:text-[#1C1917] text-xl">×</button>
        </div>
        <div className="px-6 py-4">{children}</div>
      </div>
    </div>
  )
}

const articuloVacio = {
  nombre: '', descripcion: '', unidad: '', stockActual: 0,
  stockMinimo: 0, costeMedio: '', categoria: '', activo: true
}

export default function Inventario({ user }) {
  const esPropietario = user?.role === 'Propietario'
  const esEncargado = user?.role === 'Encargado'
  const puedeEditar = esPropietario || esEncargado
  const [articulos, setArticulos] = useState([])
  const [proveedores, setProveedores] = useState([])
  const [relacionesPorArticulo, setRelacionesPorArticulo] = useState({})
  const [loading, setLoading] = useState(true)
  const [busqueda, setBusqueda] = useState('')
  const [filtroStock, setFiltroStock] = useState('todos')

  const [modalForm, setModalForm] = useState(false)
  const [modalMovimiento, setModalMovimiento] = useState(false)
  const [modalProveedores, setModalProveedores] = useState(false)
  const [modalAsociar, setModalAsociar] = useState(false)

  const [articuloSeleccionado, setArticuloSeleccionado] = useState(null)
  const [proveedoresArticulo, setProveedoresArticulo] = useState([])

  const [form, setForm] = useState(articuloVacio)
  const [formProveedor, setFormProveedor] = useState({ proveedorId: '', precioCompra: '', referenciaProveedor: '', esProveedorPrincipal: false })
  const [movForm, setMovForm] = useState({ cantidad: '', tipo: 'entrada', motivo: '' })
  const [asociarForm, setAsociarForm] = useState({ proveedorId: '', precioCompra: '', referenciaProveedor: '', esProveedorPrincipal: false })

  const [vistaCards, setVistaCards] = useState(false)
  const [tabActiva, setTabActiva] = useState('articulos')
  const [historial, setHistorial] = useState([])
  const [historialLoading, setHistorialLoading] = useState(false)
  const [filtroHistorialTipo, setFiltroHistorialTipo] = useState('todos')
  const [filtroHistorialArticulo, setFiltroHistorialArticulo] = useState('')
  const [historialFechaDesde, setHistorialFechaDesde] = useState('')
  const [historialFechaHasta, setHistorialFechaHasta] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  // ── Cesta de movimientos múltiples ───────────────────────────────────
  const [modalCesta, setModalCesta] = useState(false)
  const [cesta, setCesta] = useState([])
  const [cestaError, setCestaError] = useState('')
  const [guardandoCesta, setGuardandoCesta] = useState(false)

  useEffect(() => { cargar() }, [])

  useEffect(() => {
    if (tabActiva === 'historial' && historial.length === 0) {
      cargarHistorial()
    }
  }, [tabActiva])

  const cargarHistorial = async () => {
    setHistorialLoading(true)
    try {
      const data = await movimientosService.getAll()
      setHistorial(Array.isArray(data) ? data : [])
    } catch {
      setHistorial([])
    } finally {
      setHistorialLoading(false)
    }
  }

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
    setFormProveedor({ proveedorId: '', precioCompra: '', referenciaProveedor: '', esProveedorPrincipal: false })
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
    })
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
        ...form,
        stockActual: parseFloat(form.stockActual) || 0,
        stockMinimo: parseFloat(form.stockMinimo) || 0,
        costeMedio: form.costeMedio !== '' ? parseFloat(form.costeMedio) : null,
      }
      if (articuloSeleccionado) {
        await articulosService.update(articuloSeleccionado.id ?? articuloSeleccionado.Id, payload)
      } else {
        const nuevoArticulo = await articulosService.create(payload)
        const nuevoId = nuevoArticulo?.id ?? nuevoArticulo?.Id
        if (formProveedor.proveedorId && nuevoId) {
          await articuloProveedorService.create({
            articuloId: nuevoId,
            proveedorId: parseInt(formProveedor.proveedorId),
            precioCompra: formProveedor.precioCompra ? parseFloat(formProveedor.precioCompra) : null,
            referenciaProveedor: formProveedor.referenciaProveedor || null,
            esProveedorPrincipal: formProveedor.esProveedorPrincipal,
          })
        }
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
    } catch (err) {
      alert(err.message)
    }
  }

  // ── Funciones de cesta ───────────────────────────────────────────────
  const agregarACesta = (art) => {
    const id = art.id ?? art.Id
    if (cesta.find(c => c.articuloId === id)) return
    setCesta(prev => [...prev, { articuloId: id, nombre: art.nombre ?? art.Nombre ?? '', tipo: 'entrada', cantidad: '', motivo: '' }])
    setModalCesta(true)
  }

  const actualizarLineaCesta = (articuloId, campo, valor) => {
    setCesta(prev => prev.map(c => c.articuloId === articuloId ? { ...c, [campo]: valor } : c))
  }

  const eliminarDeCesta = (articuloId) => {
    setCesta(prev => prev.filter(c => c.articuloId !== articuloId))
  }

  const guardarCesta = async () => {
    const invalidas = cesta.filter(c => !c.cantidad || parseFloat(c.cantidad) <= 0)
    if (invalidas.length > 0) { setCestaError('Todas las líneas deben tener una cantidad mayor que cero.'); return }
    if (cesta.length === 0) { setCestaError('La cesta está vacía.'); return }
    setGuardandoCesta(true)
    setCestaError('')
    try {
      for (const linea of cesta) {
        await movimientosService.create({ articuloId: linea.articuloId, cantidad: parseFloat(linea.cantidad), tipo: linea.tipo, motivo: linea.motivo || '' })
      }
      await cargar()
      setCesta([])
      setModalCesta(false)
    } catch (err) {
      setCestaError(err.message)
    } finally {
      setGuardandoCesta(false)
    }
  }

  const eliminar = async (art) => {
    if (!confirm(`¿Eliminar "${art.nombre ?? art.Nombre}"?`)) return
    try {
      await articulosService.delete(art.id ?? art.Id)
      await cargar()
    } catch (err) {
      alert(err.message)
    }
  }

  const articulosFiltrados = articulos.filter(a => {
    const nombre = (a.nombre ?? a.Nombre ?? '').toLowerCase()
    const categoria = (a.categoria ?? a.Categoria ?? '').toLowerCase()
    const coincideBusqueda = nombre.includes(busqueda.toLowerCase()) || categoria.includes(busqueda.toLowerCase())
    const stockActual = a.stockActual ?? a.StockActual ?? 0
    const stockMinimo = a.stockMinimo ?? a.StockMinimo ?? 0
    const coincideStock = filtroStock === 'todos' || (filtroStock === 'bajo' && stockActual <= stockMinimo)
    return coincideBusqueda && coincideStock
  })

  return (
    <div className="space-y-5 max-w-6xl">

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#FAEEDA] flex items-center justify-center text-xl shrink-0">📦</div>
          <h2 className="text-2xl font-semibold text-[#1C1917]">Inventario</h2>
        </div>
        <div className="flex items-center gap-2">
          {tabActiva === 'articulos' && (
            <>
              <div className="flex gap-1 bg-[#F5F5F4] p-1 rounded-xl">
                <button
                  onClick={() => setVistaCards(false)}
                  title="Vista lista"
                  className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${!vistaCards ? 'bg-white text-[#1C1917] shadow-sm' : 'text-[#78716C] hover:text-[#1C1917]'}`}
                >
                  ☰
                </button>
                <button
                  onClick={() => setVistaCards(true)}
                  title="Vista tarjetas"
                  className={`px-3 py-1.5 rounded-lg text-sm transition-colors ${vistaCards ? 'bg-white text-[#1C1917] shadow-sm' : 'text-[#78716C] hover:text-[#1C1917]'}`}
                >
                  ⊞
                </button>
              </div>
              <button
                onClick={() => { setCestaError(''); setModalCesta(true) }}
                className="relative text-sm font-medium px-4 py-2.5 rounded-xl border border-[#E7E5E4] text-[#57534E] hover:bg-[#F5F5F4] transition-colors whitespace-nowrap shrink-0"
              >
                🛒 Cesta
                {cesta.length > 0 && (
                  <span className="absolute -top-2 -right-2 bg-[#C2714F] text-white text-xs w-5 h-5 rounded-full flex items-center justify-center font-medium">
                    {cesta.length}
                  </span>
                )}
              </button>
              {puedeEditar && (
                <button onClick={abrirCrear} className="bg-[#C2714F] hover:bg-[#A85C3A] text-white text-sm font-medium px-5 py-2.5 rounded-xl transition-colors whitespace-nowrap shrink-0">
                  + Nuevo artículo
                </button>
              )}
            </>
          )}
          {tabActiva === 'historial' && (
            <button
              onClick={() => { setHistorial([]); cargarHistorial() }}
              className="text-sm px-4 py-2.5 rounded-xl border border-[#E7E5E4] text-[#57534E] hover:bg-[#F5F5F4] transition-colors"
            >
              ↺ Actualizar
            </button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-[#F5F5F4] p-1 rounded-xl w-fit">
        <button
          onClick={() => setTabActiva('articulos')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${tabActiva === 'articulos' ? 'bg-white text-[#1C1917] shadow-sm' : 'text-[#78716C] hover:text-[#1C1917]'}`}
        >
          📦 Artículos
        </button>
        <button
          onClick={() => setTabActiva('historial')}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${tabActiva === 'historial' ? 'bg-white text-[#1C1917] shadow-sm' : 'text-[#78716C] hover:text-[#1C1917]'}`}
        >
          📋 Historial de movimientos
        </button>
      </div>

      {/* TAB ARTÍCULOS */}
      {tabActiva === 'articulos' && (<>
      <div className="flex gap-3 flex-wrap">
        <input
          type="text"
          placeholder="Buscar artículo o categoría..."
          value={busqueda}
          onChange={e => setBusqueda(e.target.value)}
          className="flex-1 min-w-48 px-4 py-2 rounded-xl border border-[#E7E5E4] bg-white text-sm focus:outline-none focus:border-[#C2714F]"
        />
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
      ) : vistaCards ? (
        /* ── Vista tarjetas ── */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {articulosFiltrados.length === 0 ? (
            <p className="text-sm text-[#A8A29E]">No se encontraron artículos.</p>
          ) : (
            articulosFiltrados.map((art) => {
              const id = art.id ?? art.Id
              const stockActual = art.stockActual ?? art.StockActual ?? 0
              const stockMinimo = art.stockMinimo ?? art.StockMinimo ?? 0
              const unidad = art.unidad ?? art.Unidad ?? ''
              const costeMedio = art.costeMedio ?? art.CosteMedio
              const categoria = art.categoria ?? art.Categoria ?? ''
              const stockBajo = stockActual <= stockMinimo
              const relacionesArt = relacionesPorArticulo[id] ?? []
              const emoji = CATEGORIA_EMOJI[categoria] || '📦'

              return (
                <div
                  key={id}
                  style={{ borderLeft: `4px solid ${stockBajo ? '#E24B4A' : '#7AC142'}` }}
                  className="bg-white rounded-2xl border border-[#E7E5E4] shadow-sm hover:shadow-md p-5 flex flex-col gap-3 transition-shadow"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-2xl">{emoji}</span>
                      <div>
                        <p className="font-medium text-[#1C1917]">{art.nombre ?? art.Nombre}</p>
                        {categoria && <p className="text-xs text-[#A8A29E]">{categoria}</p>}
                      </div>
                    </div>
                    <Badge color={stockBajo ? 'rojo' : 'verde'}>{stockBajo ? 'Stock bajo' : 'OK'}</Badge>
                  </div>

                  {(art.descripcion ?? art.Descripcion) && (
                    <p className="text-xs text-[#78716C]">{art.descripcion ?? art.Descripcion}</p>
                  )}

                  <div className="grid grid-cols-3 gap-2 text-center text-xs">
                    <div className="bg-[#FAFAF7] rounded-xl p-2">
                      <p className="text-[#A8A29E]">Stock</p>
                      <p className={`font-semibold ${stockBajo ? 'text-red-600' : 'text-[#1C1917]'}`}>{stockActual}</p>
                      <p className="text-[#A8A29E] text-[10px]">{unidad}</p>
                    </div>
                    <div className="bg-[#FAFAF7] rounded-xl p-2">
                      <p className="text-[#A8A29E]">Mínimo</p>
                      <p className="font-semibold text-[#1C1917]">{stockMinimo}</p>
                      <p className="text-[#A8A29E] text-[10px]">{unidad}</p>
                    </div>
                    <div className="bg-[#FAFAF7] rounded-xl p-2">
                      <p className="text-[#A8A29E]">Coste</p>
                      <p className="font-semibold text-[#1C1917]">{costeMedio != null ? `${costeMedio} €` : '—'}</p>
                    </div>
                  </div>

                  {relacionesArt.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {relacionesArt.map(r => (
                        <span
                          key={r.id ?? r.Id}
                          onClick={() => abrirProveedores(art)}
                          className={`text-xs px-2 py-0.5 rounded-full cursor-pointer
                            ${(r.esProveedorPrincipal ?? r.EsProveedorPrincipal)
                              ? 'bg-[#FDF0EB] text-[#C2714F]'
                              : 'bg-[#F5F5F4] text-[#78716C]'}`}
                        >
                          🏭 {r.nombreProveedor ?? r.NombreProveedor}
                          {(r.esProveedorPrincipal ?? r.EsProveedorPrincipal) && ' ★'}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2 pt-1 border-t border-[#F5F5F4]">
                    <button onClick={() => abrirMovimiento(art)} className="text-xs px-3 py-1.5 rounded-lg border border-[#E7E5E4] text-[#57534E] hover:bg-[#F5F5F4]">📥 Movimiento</button>
                    <button onClick={() => agregarACesta(art)} className="text-xs px-3 py-1.5 rounded-lg border border-[#FDF0EB] text-[#C2714F] hover:bg-[#FDF0EB]">🛒 Cesta</button>
                    {puedeEditar && <button onClick={() => abrirEditar(art)} className="text-xs px-3 py-1.5 rounded-lg border border-[#E7E5E4] text-[#57534E] hover:bg-[#F5F5F4]">✏️ Editar</button>}
                    {puedeEditar && <button onClick={() => abrirAsociar(art)} className="text-xs px-3 py-1.5 rounded-lg border border-[#E7E5E4] text-[#57534E] hover:bg-[#F5F5F4]">🏭 Proveedor</button>}
                    {esPropietario && <button onClick={() => eliminar(art)} className="text-xs px-3 py-1.5 rounded-lg border border-red-100 text-red-600 hover:bg-red-50">🗑️ Eliminar</button>}
                  </div>
                </div>
              )
            })
          )}
        </div>
      ) : (
        /* ── Vista tabla ── */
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
              {articulosFiltrados.length === 0 ? (
                <tr><td colSpan={7} className="text-center py-10 text-[#A8A29E]">No se encontraron artículos.</td></tr>
              ) : (
                articulosFiltrados.map((art) => {
                  const id = art.id ?? art.Id
                  const stockActual = art.stockActual ?? art.StockActual ?? 0
                  const stockMinimo = art.stockMinimo ?? art.StockMinimo ?? 0
                  const unidad = art.unidad ?? art.Unidad ?? ''
                  const costeMedio = art.costeMedio ?? art.CosteMedio
                  const stockBajo = stockActual <= stockMinimo
                  const relacionesArt = relacionesPorArticulo[id] ?? []

                  return (
                    <tr key={id} className="border-b border-[#F5F5F4] hover:bg-[#FAFAF7] transition-colors">
                      <td className="px-5 py-3">
                        <p className="font-medium text-[#1C1917]">{art.nombre ?? art.Nombre}</p>
                        {(art.descripcion ?? art.Descripcion) && (
                          <p className="text-xs text-[#A8A29E]">{art.descripcion ?? art.Descripcion}</p>
                        )}
                        {(art.categoria ?? art.Categoria) && (
                          <p className="text-xs text-[#A8A29E] mt-0.5">{art.categoria ?? art.Categoria}</p>
                        )}
                      </td>

                      <td className="px-5 py-3">
                        {relacionesArt.length === 0 ? (
                          <button
                            onClick={() => abrirAsociar(art)}
                            className="text-xs text-[#A8A29E] hover:text-[#C2714F] transition-colors"
                          >
                            + Asociar proveedor
                          </button>
                        ) : (
                          <div className="flex flex-wrap gap-1 items-center">
                            {relacionesArt.map(r => (
                              <span
                                key={r.id ?? r.Id}
                                onClick={() => abrirProveedores(art)}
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
                            <button
                              onClick={() => abrirAsociar(art)}
                              title="Añadir proveedor"
                              className="text-xs text-[#A8A29E] hover:text-[#C2714F] px-1 transition-colors"
                            >
                              +
                            </button>
                          </div>
                        )}
                      </td>

                      <td className="px-5 py-3 text-right font-medium text-[#1C1917]">{stockActual} {unidad}</td>
                      <td className="px-5 py-3 text-right text-[#78716C]">{stockMinimo} {unidad}</td>
                      <td className="px-5 py-3 text-right text-[#57534E]">{costeMedio != null ? `${costeMedio} €` : '—'}</td>
                      <td className="px-5 py-3 text-center">
                        <Badge color={stockBajo ? 'rojo' : 'verde'}>{stockBajo ? 'Stock bajo' : 'OK'}</Badge>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2 justify-end">
                          <button onClick={() => abrirMovimiento(art)} className="text-xs px-3 py-1.5 rounded-lg border border-[#E7E5E4] text-[#57534E] hover:bg-[#F5F5F4]">Movimiento</button>
                          <button onClick={() => agregarACesta(art)} className="text-xs px-3 py-1.5 rounded-lg border border-[#FDF0EB] text-[#C2714F] hover:bg-[#FDF0EB]">🛒 Cesta</button>
                          {puedeEditar && <button onClick={() => abrirEditar(art)} className="text-xs px-3 py-1.5 rounded-lg border border-[#E7E5E4] text-[#57534E] hover:bg-[#F5F5F4]">Editar</button>}
                          {esPropietario && <button onClick={() => eliminar(art)} className="text-xs px-3 py-1.5 rounded-lg border border-red-100 text-red-600 hover:bg-red-50">Eliminar</button>}
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      )}
      </>) /* fin tab articulos */}

      {/* TAB HISTORIAL */}
      {tabActiva === 'historial' && (
        <div className="space-y-4">
          {/* Filtros historial */}
          <div className="flex gap-3 flex-wrap">
            <input
              type="text"
              placeholder="Buscar artículo..."
              value={filtroHistorialArticulo}
              onChange={e => setFiltroHistorialArticulo(e.target.value)}
              className="flex-1 min-w-40 px-4 py-2 rounded-xl border border-[#E7E5E4] bg-white text-sm focus:outline-none focus:border-[#C2714F]"
            />
            <select
              value={filtroHistorialTipo}
              onChange={e => setFiltroHistorialTipo(e.target.value)}
              className="px-4 py-2 rounded-xl border border-[#E7E5E4] bg-white text-sm text-[#57534E] focus:outline-none focus:border-[#C2714F]"
            >
              <option value="todos">Todos los tipos</option>
              <option value="entrada">Entradas</option>
              <option value="salida">Salidas</option>
              <option value="ajuste">Ajustes</option>
            </select>
            <div className="flex items-center gap-2">
              <label className="text-xs text-[#78716C] whitespace-nowrap">Desde</label>
              <input type="date" value={historialFechaDesde} onChange={e => setHistorialFechaDesde(e.target.value)}
                className="px-3 py-2 rounded-xl border border-[#E7E5E4] bg-white text-sm focus:outline-none focus:border-[#C2714F]" />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs text-[#78716C] whitespace-nowrap">Hasta</label>
              <input type="date" value={historialFechaHasta} onChange={e => setHistorialFechaHasta(e.target.value)}
                className="px-3 py-2 rounded-xl border border-[#E7E5E4] bg-white text-sm focus:outline-none focus:border-[#C2714F]" />
            </div>
            {(historialFechaDesde || historialFechaHasta || filtroHistorialTipo !== 'todos' || filtroHistorialArticulo) && (
              <button
                onClick={() => { setHistorialFechaDesde(''); setHistorialFechaHasta(''); setFiltroHistorialTipo('todos'); setFiltroHistorialArticulo('') }}
                className="px-3 py-2 rounded-xl border border-[#E7E5E4] text-xs text-[#78716C] hover:bg-[#F5F5F4] transition-colors"
              >
                ✕ Limpiar filtros
              </button>
            )}
          </div>

          {historialLoading ? (
            <p className="text-sm text-[#78716C]">Cargando historial...</p>
          ) : (
            (() => {
              const movFiltrados = historial.filter(m => {
                const nombre = (m.articulo?.nombre ?? m.Articulo?.Nombre ?? m.nombreArticulo ?? m.NombreArticulo ?? '').toLowerCase()
                const tipo = (m.tipo ?? m.Tipo ?? '').toLowerCase()
                const fecha = new Date(m.fecha ?? m.Fecha ?? '')
                const coincideNombre = !filtroHistorialArticulo || nombre.includes(filtroHistorialArticulo.toLowerCase())
                const coincideTipo = filtroHistorialTipo === 'todos' || tipo === filtroHistorialTipo
                const coincideDesde = !historialFechaDesde || fecha >= new Date(historialFechaDesde)
                const coincideHasta = !historialFechaHasta || fecha <= new Date(historialFechaHasta + 'T23:59:59')
                return coincideNombre && coincideTipo && coincideDesde && coincideHasta
              }).sort((a, b) => new Date(b.fecha ?? b.Fecha) - new Date(a.fecha ?? a.Fecha))

              return (
                <div className="bg-white rounded-2xl border border-[#E7E5E4] overflow-hidden">
                  <div className="px-5 py-3 border-b border-[#E7E5E4] bg-[#FAFAF7] flex items-center justify-between">
                    <span className="text-xs font-medium text-[#78716C]">
                      {movFiltrados.length} movimiento{movFiltrados.length !== 1 ? 's' : ''}
                    </span>
                    <div className="flex gap-4 text-xs text-[#A8A29E]">
                      <span className="text-green-700 font-medium">▲ Entradas: {movFiltrados.filter(m => (m.tipo ?? m.Tipo ?? '').toLowerCase() === 'entrada').length}</span>
                      <span className="text-red-600 font-medium">▼ Salidas: {movFiltrados.filter(m => (m.tipo ?? m.Tipo ?? '').toLowerCase() === 'salida').length}</span>
                      <span className="text-amber-600 font-medium">⊙ Ajustes: {movFiltrados.filter(m => (m.tipo ?? m.Tipo ?? '').toLowerCase() === 'ajuste').length}</span>
                    </div>
                  </div>
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-[#E7E5E4]">
                        <th className="text-left px-5 py-3 text-xs font-medium text-[#78716C]">Artículo</th>
                        <th className="text-center px-5 py-3 text-xs font-medium text-[#78716C]">Tipo</th>
                        <th className="text-right px-5 py-3 text-xs font-medium text-[#78716C]">Cantidad</th>
                        <th className="text-left px-5 py-3 text-xs font-medium text-[#78716C]">Motivo</th>
                        <th className="text-left px-5 py-3 text-xs font-medium text-[#78716C]">Fecha</th>
                      </tr>
                    </thead>
                    <tbody>
                      {movFiltrados.length === 0 ? (
                        <tr><td colSpan={5} className="text-center py-10 text-[#A8A29E]">No hay movimientos registrados.</td></tr>
                      ) : (
                        movFiltrados.map(m => {
                          const tipo = (m.tipo ?? m.Tipo ?? '').toLowerCase()
                          const esEntrada = tipo === 'entrada'
                          const esSalida = tipo === 'salida'
                          return (
                            <tr key={m.id ?? m.Id} className="border-b border-[#F5F5F4] hover:bg-[#FAFAF7] transition-colors">
                              <td className="px-5 py-3 font-medium text-[#1C1917]">
                                {m.articulo?.nombre ?? m.Articulo?.Nombre ?? m.nombreArticulo ?? m.NombreArticulo ?? `Artículo #${m.articuloId ?? m.ArticuloId}`}
                              </td>
                              <td className="px-5 py-3 text-center">
                                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                                  esEntrada ? 'bg-green-50 text-green-700' :
                                  esSalida  ? 'bg-red-50 text-red-600' :
                                              'bg-amber-50 text-amber-700'
                                }`}>
                                  {esEntrada ? '▲ Entrada' : esSalida ? '▼ Salida' : '⊙ Ajuste'}
                                </span>
                              </td>
                              <td className={`px-5 py-3 text-right font-medium ${esEntrada ? 'text-green-700' : esSalida ? 'text-red-600' : 'text-amber-700'}`}>
                                {esEntrada ? '+' : esSalida ? '-' : '±'}{m.cantidad ?? m.Cantidad}
                              </td>
                              <td className="px-5 py-3 text-[#78716C] text-xs">{m.motivo ?? m.Motivo ?? '—'}</td>
                              <td className="px-5 py-3 text-[#78716C]">
                                {new Date(m.fecha ?? m.Fecha).toLocaleDateString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                              </td>
                            </tr>
                          )
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              )
            })()
          )}
        </div>
      )}

      {/* Modal crear/editar */}
      {modalForm && (
        <Modal titulo={articuloSeleccionado ? 'Editar artículo' : 'Nuevo artículo'} onClose={() => setModalForm(false)}>
          <div className="space-y-3">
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
                  {CATEGORIAS.map(c => <option key={c} value={c}>{c}</option>)}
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

            {!articuloSeleccionado && (
              <div className="border-t border-[#E7E5E4] pt-3 space-y-3">
                <p className="text-xs font-medium text-[#57534E]">Proveedor (opcional)</p>
                <div>
                  <label className="block text-xs text-[#57534E] mb-1">Proveedor</label>
                  <select value={formProveedor.proveedorId} onChange={e => setFormProveedor({ ...formProveedor, proveedorId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]">
                    <option value="">Sin proveedor</option>
                    {proveedores.map(p => (
                      <option key={p.id ?? p.Id} value={p.id ?? p.Id}>{p.nombre ?? p.Nombre}</option>
                    ))}
                  </select>
                </div>
                {formProveedor.proveedorId && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-[#57534E] mb-1">Precio de compra (€)</label>
                      <input type="number" value={formProveedor.precioCompra}
                        onChange={e => setFormProveedor({ ...formProveedor, precioCompra: e.target.value })}
                        placeholder="0.00"
                        className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]" />
                    </div>
                    <div>
                      <label className="block text-xs text-[#57534E] mb-1">Referencia</label>
                      <input value={formProveedor.referenciaProveedor}
                        onChange={e => setFormProveedor({ ...formProveedor, referenciaProveedor: e.target.value })}
                        placeholder="REF-001"
                        className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]" />
                    </div>
                    <div className="col-span-2">
                      <label className="flex items-center gap-2 text-sm text-[#57534E] cursor-pointer">
                        <input type="checkbox" checked={formProveedor.esProveedorPrincipal}
                          onChange={e => setFormProveedor({ ...formProveedor, esProveedorPrincipal: e.target.checked })} />
                        Proveedor principal de este artículo
                      </label>
                    </div>
                  </div>
                )}
              </div>
            )}

            {error && <p className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-xl">{error}</p>}
            <div className="flex gap-3 pt-2">
              <button onClick={() => setModalForm(false)} className="flex-1 py-2.5 rounded-xl border border-[#E7E5E4] text-sm text-[#57534E] hover:bg-[#F5F5F4]">Cancelar</button>
              <button onClick={guardarArticulo} disabled={guardando} className="flex-1 py-2.5 rounded-xl bg-[#C2714F] hover:bg-[#A85C3A] text-white text-sm font-medium disabled:opacity-60">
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
                El ajuste establece el stock al valor exacto que indiques, independientemente del stock actual.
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
              <button onClick={() => setModalMovimiento(false)} className="flex-1 py-2.5 rounded-xl border border-[#E7E5E4] text-sm text-[#57534E] hover:bg-[#F5F5F4]">Cancelar</button>
              <button onClick={guardarMovimiento} disabled={guardando} className="flex-1 py-2.5 rounded-xl bg-[#C2714F] hover:bg-[#A85C3A] text-white text-sm font-medium disabled:opacity-60">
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
                    <button onClick={() => eliminarAsociacion(r.id ?? r.Id)} className="text-xs text-red-500 hover:text-red-700">
                      Eliminar
                    </button>
                  </div>
                ))}
              </div>
            )}
            <button
              onClick={() => { setModalProveedores(false); abrirAsociar(articuloSeleccionado) }}
              className="w-full py-2 rounded-xl border border-[#E7E5E4] text-sm text-[#57534E] hover:bg-[#F5F5F4]"
            >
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
                placeholder="0.00"
                className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]" />
            </div>
            <div>
              <label className="block text-xs text-[#57534E] mb-1">Referencia del proveedor</label>
              <input value={asociarForm.referenciaProveedor} onChange={e => setAsociarForm({ ...asociarForm, referenciaProveedor: e.target.value })}
                placeholder="REF-001"
                className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]" />
            </div>
            <label className="flex items-center gap-2 text-sm text-[#57534E] cursor-pointer">
              <input type="checkbox" checked={asociarForm.esProveedorPrincipal}
                onChange={e => setAsociarForm({ ...asociarForm, esProveedorPrincipal: e.target.checked })} />
              Proveedor principal de este artículo
            </label>
            {error && <p className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-xl">{error}</p>}
            <div className="flex gap-3 pt-2">
              <button onClick={() => setModalAsociar(false)} className="flex-1 py-2.5 rounded-xl border border-[#E7E5E4] text-sm text-[#57534E] hover:bg-[#F5F5F4]">Cancelar</button>
              <button onClick={guardarAsociacion} disabled={guardando} className="flex-1 py-2.5 rounded-xl bg-[#C2714F] hover:bg-[#A85C3A] text-white text-sm font-medium disabled:opacity-60">
                {guardando ? 'Asociando...' : 'Asociar'}
              </button>
            </div>
          </div>
        </Modal>
      )}
      {/* Modal cesta de movimientos múltiples */}
      {modalCesta && (
        <Modal titulo="🛒 Cesta de movimientos" onClose={() => setModalCesta(false)}>
          <div className="space-y-4">
            <div>
              <label className="block text-xs text-[#57534E] mb-1">Añadir artículo a la cesta</label>
              <select
                onChange={e => {
                  const art = articulos.find(a => (a.id ?? a.Id) === parseInt(e.target.value))
                  if (art) agregarACesta(art)
                  e.target.value = ''
                }}
                defaultValue=""
                className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]"
              >
                <option value="">Seleccionar artículo...</option>
                {articulos
                  .filter(a => !cesta.find(c => c.articuloId === (a.id ?? a.Id)))
                  .map(a => (
                    <option key={a.id ?? a.Id} value={a.id ?? a.Id}>
                      {a.nombre ?? a.Nombre}
                    </option>
                  ))}
              </select>
            </div>
            {cesta.length === 0 ? (
              <p className="text-sm text-[#A8A29E] text-center py-4">Selecciona artículos para añadirlos a la cesta.</p>
            ) : (
              <div className="space-y-3 max-h-80 overflow-y-auto">
                {cesta.map(linea => (
                  <div key={linea.articuloId} className="bg-[#FAFAF7] rounded-xl p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-[#1C1917]">{linea.nombre}</p>
                      <button onClick={() => eliminarDeCesta(linea.articuloId)} className="text-[#A8A29E] hover:text-red-500 text-lg leading-none">×</button>
                    </div>
                    <div className="flex gap-2">
                      {['entrada', 'salida', 'ajuste'].map(t => (
                        <button key={t} onClick={() => actualizarLineaCesta(linea.articuloId, 'tipo', t)}
                          className={`flex-1 py-1.5 rounded-lg text-xs font-medium border transition-colors capitalize
                            ${linea.tipo === t ? 'bg-[#C2714F] text-white border-[#C2714F]' : 'border-[#E7E5E4] text-[#57534E] hover:bg-[#F5F5F4]'}`}>
                          {t}
                        </button>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <input type="number" placeholder="Cantidad *" value={linea.cantidad}
                        onChange={e => actualizarLineaCesta(linea.articuloId, 'cantidad', e.target.value)}
                        className="flex-1 px-3 py-1.5 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]" />
                      <input placeholder="Motivo (opcional)" value={linea.motivo}
                        onChange={e => actualizarLineaCesta(linea.articuloId, 'motivo', e.target.value)}
                        className="flex-1 px-3 py-1.5 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]" />
                    </div>
                  </div>
                ))}
              </div>
            )}
            {cesta.length > 0 && (
              <div className="bg-[#FDF0EB] rounded-xl px-4 py-2 text-xs text-[#C2714F] font-medium">
                {cesta.length} artículo{cesta.length !== 1 ? 's' : ''} · {cesta.filter(c => c.tipo === 'entrada').length} entradas · {cesta.filter(c => c.tipo === 'salida').length} salidas · {cesta.filter(c => c.tipo === 'ajuste').length} ajustes
              </div>
            )}
            {cestaError && <p className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-xl">{cestaError}</p>}
            <div className="flex gap-3 pt-1">
              <button onClick={() => setModalCesta(false)} className="flex-1 py-2.5 rounded-xl border border-[#E7E5E4] text-sm text-[#57534E] hover:bg-[#F5F5F4]">Cancelar</button>
              <button onClick={guardarCesta} disabled={guardandoCesta || cesta.length === 0}
                className="flex-1 py-2.5 rounded-xl bg-[#C2714F] hover:bg-[#A85C3A] text-white text-sm font-medium disabled:opacity-60">
                {guardandoCesta ? 'Registrando...' : `Registrar ${cesta.length} movimiento${cesta.length !== 1 ? 's' : ''}`}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}