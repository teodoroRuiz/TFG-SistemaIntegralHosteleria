import { useEffect, useState } from 'react'
import { facturasService, proveedoresService } from '../services/api'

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

const ESTADOS = ['pendiente', 'pagada', 'vencida']

const estadoBadge = (estado) => {
  const map = {
    pendiente: 'bg-amber-50 text-amber-700',
    pagada:    'bg-green-50 text-green-700',
    vencida:   'bg-red-50 text-red-700',
  }
  return map[estado] || 'bg-gray-100 text-gray-600'
}

const facturaVacia = {
  numero: '', proveedorId: '', fecha: '', fechaVencimiento: '',
  baseImponible: '', porcentajeIva: 21, concepto: '', estado: 'pendiente'
}

export default function Facturas() {
  const [facturas, setFacturas] = useState([])
  const [proveedores, setProveedores] = useState([])
  const [loading, setLoading] = useState(true)
  const [busqueda, setBusqueda] = useState('')
  const [filtroEstado, setFiltroEstado] = useState('todos')

  const [modalForm, setModalForm] = useState(false)
  const [modalDetalle, setModalDetalle] = useState(false)
  const [seleccionada, setSeleccionada] = useState(null)
  const [detalle, setDetalle] = useState(null)

  const [form, setForm] = useState(facturaVacia)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => { cargar() }, [])

  const cargar = async () => {
    setLoading(true)
    try {
      const [f, p] = await Promise.all([
        facturasService.getAll(),
        proveedoresService.getAll(),
      ])
      setFacturas(f)
      setProveedores(p)
    } catch {
      setError('Error al cargar facturas.')
    } finally {
      setLoading(false)
    }
  }

  const abrirCrear = () => {
    setSeleccionada(null)
    setForm(facturaVacia)
    setError('')
    setModalForm(true)
  }

  const abrirEditar = (f) => {
    setSeleccionada(f)
    const fecha = f.fecha ?? f.Fecha ?? ''
    const fechaVenc = f.fechaVencimiento ?? f.FechaVencimiento ?? ''
    setForm({
      numero: f.numero ?? f.Numero ?? '',
      proveedorId: f.proveedorId ?? f.ProveedorId ?? '',
      fecha: fecha ? fecha.substring(0, 10) : '',
      fechaVencimiento: fechaVenc ? fechaVenc.substring(0, 10) : '',
      baseImponible: f.baseImponible ?? f.BaseImponible ?? '',
      porcentajeIva: f.porcentajeIva ?? f.PorcentajeIva ?? 21,
      concepto: f.concepto ?? f.Concepto ?? '',
      estado: f.estado ?? f.Estado ?? 'pendiente',
    })
    setError('')
    setModalForm(true)
  }

  const abrirDetalle = async (f) => {
    setSeleccionada(f)
    setDetalle(null)
    setModalDetalle(true)
    try {
      const id = f.id ?? f.Id
      const data = await facturasService.getById(id)
      setDetalle(data)
    } catch {
      setDetalle({ error: 'No se pudo cargar el detalle.' })
    }
  }

  const guardar = async () => {
    if (!form.numero || !form.fecha || !form.baseImponible) {
      setError('Número, fecha e importe son obligatorios.')
      return
    }
    setGuardando(true)
    setError('')
    try {
      const payload = {
        numero: form.numero,
        proveedorId: form.proveedorId ? parseInt(form.proveedorId) : null,
        fecha: new Date(form.fecha).toISOString(),
        fechaVencimiento: form.fechaVencimiento ? new Date(form.fechaVencimiento).toISOString() : null,
        baseImponible: parseFloat(form.baseImponible),
        porcentajeIva: parseFloat(form.porcentajeIva),
        concepto: form.concepto,
        estado: form.estado,
      }
      if (seleccionada) {
        await facturasService.update(seleccionada.id ?? seleccionada.Id, payload)
      } else {
        await facturasService.create({ ...payload, lineas: [] })
      }
      await cargar()
      setModalForm(false)
    } catch (err) {
      setError(err.message)
    } finally {
      setGuardando(false)
    }
  }

  const eliminar = async (f) => {
    if (!confirm(`¿Eliminar factura "${f.numero ?? f.Numero}"?`)) return
    try {
      await facturasService.delete(f.id ?? f.Id)
      await cargar()
    } catch (err) {
      alert(err.message)
    }
  }

  const exportarCsv = () => {
    const token = localStorage.getItem('token')
    const url = facturasService.exportarCsv()
    fetch(url, { headers: { Authorization: `Bearer ${token}` } })
      .then(r => r.blob())
      .then(blob => {
        const a = document.createElement('a')
        a.href = URL.createObjectURL(blob)
        a.download = `facturas_${new Date().toISOString().substring(0, 10)}.csv`
        a.click()
      })
  }

  const iva = (base, pct) => Math.round(parseFloat(base || 0) * parseFloat(pct || 0) / 100 * 100) / 100
  const total = (base, pct) => Math.round((parseFloat(base || 0) + iva(base, pct)) * 100) / 100

  const filtradas = facturas.filter(f => {
    const numero = (f.numero ?? f.Numero ?? '').toLowerCase()
    const proveedor = (f.nombreProveedor ?? f.NombreProveedor ?? '').toLowerCase()
    const concepto = (f.concepto ?? f.Concepto ?? '').toLowerCase()
    const coincideBusqueda = numero.includes(busqueda.toLowerCase()) ||
      proveedor.includes(busqueda.toLowerCase()) ||
      concepto.includes(busqueda.toLowerCase())
    const estado = f.estado ?? f.Estado ?? ''
    const coincideEstado = filtroEstado === 'todos' || estado === filtroEstado
    return coincideBusqueda && coincideEstado
  })

  const totalPendiente = facturas
    .filter(f => (f.estado ?? f.Estado) === 'pendiente')
    .reduce((acc, f) => acc + (f.total ?? f.Total ?? 0), 0)

  return (
    <div className="space-y-5 max-w-6xl">

      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-[#1C1917]">Facturas y gastos</h2>
        <div className="flex gap-2">
          <button
            onClick={exportarCsv}
            className="text-sm px-4 py-2 rounded-xl border border-[#E7E5E4] text-[#57534E] hover:bg-[#F5F5F4] transition-colors"
          >
            Exportar CSV
          </button>
          <button
            onClick={abrirCrear}
            className="bg-[#C2714F] hover:bg-[#A85C3A] text-white text-sm font-medium px-4 py-2 rounded-xl transition-colors"
          >
            + Nueva factura
          </button>
        </div>
      </div>

      {/* Resumen */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-[#E7E5E4] p-4">
          <p className="text-xs text-[#78716C] mb-1">Total facturas</p>
          <p className="text-2xl font-semibold text-[#1C1917]">{facturas.length}</p>
        </div>
        <div className="bg-white rounded-2xl border border-[#E7E5E4] p-4">
          <p className="text-xs text-[#78716C] mb-1">Pendientes de pago</p>
          <p className="text-2xl font-semibold text-amber-600">
            {facturas.filter(f => (f.estado ?? f.Estado) === 'pendiente').length}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-[#E7E5E4] p-4">
          <p className="text-xs text-[#78716C] mb-1">Importe pendiente</p>
          <p className="text-2xl font-semibold text-[#1C1917]">
            {totalPendiente.toLocaleString('es-ES', { minimumFractionDigits: 2 })} €
          </p>
        </div>
      </div>

      {/* Filtros */}
      <div className="flex gap-3 flex-wrap">
        <input
          type="text"
          placeholder="Buscar factura, proveedor, concepto..."
          value={busqueda}
          onChange={e => setBusqueda(e.target.value)}
          className="flex-1 min-w-48 px-4 py-2 rounded-xl border border-[#E7E5E4] bg-white text-sm focus:outline-none focus:border-[#C2714F]"
        />
        <select
          value={filtroEstado}
          onChange={e => setFiltroEstado(e.target.value)}
          className="px-4 py-2 rounded-xl border border-[#E7E5E4] bg-white text-sm text-[#57534E] focus:outline-none focus:border-[#C2714F]"
        >
          <option value="todos">Todos los estados</option>
          <option value="pendiente">Pendiente</option>
          <option value="pagada">Pagada</option>
          <option value="vencida">Vencida</option>
        </select>
      </div>

      {/* Tabla */}
      {loading ? (
        <p className="text-sm text-[#78716C]">Cargando...</p>
      ) : (
        <div className="bg-white rounded-2xl border border-[#E7E5E4] overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#E7E5E4] bg-[#FAFAF7]">
                <th className="text-left px-5 py-3 text-xs font-medium text-[#78716C]">Número</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-[#78716C]">Proveedor</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-[#78716C]">Fecha</th>
                <th className="text-left px-5 py-3 text-xs font-medium text-[#78716C]">Vencimiento</th>
                <th className="text-right px-5 py-3 text-xs font-medium text-[#78716C]">Base</th>
                <th className="text-right px-5 py-3 text-xs font-medium text-[#78716C]">IVA</th>
                <th className="text-right px-5 py-3 text-xs font-medium text-[#78716C]">Total</th>
                <th className="text-center px-5 py-3 text-xs font-medium text-[#78716C]">Estado</th>
                <th className="px-5 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {filtradas.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-10 text-[#A8A29E]">No se encontraron facturas.</td>
                </tr>
              ) : (
                filtradas.map(f => {
                  const estado = f.estado ?? f.Estado ?? ''
                  const fecha = f.fecha ?? f.Fecha ?? ''
                  const fechaVenc = f.fechaVencimiento ?? f.FechaVencimiento ?? ''
                  return (
                    <tr key={f.id ?? f.Id} className="border-b border-[#F5F5F4] hover:bg-[#FAFAF7] transition-colors">
                      <td className="px-5 py-3 font-medium text-[#1C1917]">{f.numero ?? f.Numero}</td>
                      <td className="px-5 py-3 text-[#57534E]">{f.nombreProveedor ?? f.NombreProveedor ?? '—'}</td>
                      <td className="px-5 py-3 text-[#57534E]">
                        {fecha ? new Date(fecha).toLocaleDateString('es-ES') : '—'}
                      </td>
                      <td className="px-5 py-3 text-[#57534E]">
                        {fechaVenc ? new Date(fechaVenc).toLocaleDateString('es-ES') : '—'}
                      </td>
                      <td className="px-5 py-3 text-right text-[#57534E]">
                        {(f.baseImponible ?? f.BaseImponible ?? 0).toLocaleString('es-ES', { minimumFractionDigits: 2 })} €
                      </td>
                      <td className="px-5 py-3 text-right text-[#57534E]">
                        {f.porcentajeIva ?? f.PorcentajeIva ?? 0}%
                      </td>
                      <td className="px-5 py-3 text-right font-medium text-[#1C1917]">
                        {(f.total ?? f.Total ?? 0).toLocaleString('es-ES', { minimumFractionDigits: 2 })} €
                      </td>
                      <td className="px-5 py-3 text-center">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${estadoBadge(estado)}`}>
                          {estado}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2 justify-end">
                          <button onClick={() => abrirDetalle(f)} className="text-xs px-3 py-1.5 rounded-lg border border-[#E7E5E4] text-[#57534E] hover:bg-[#F5F5F4]">Ver</button>
                          <button onClick={() => abrirEditar(f)} className="text-xs px-3 py-1.5 rounded-lg border border-[#E7E5E4] text-[#57534E] hover:bg-[#F5F5F4]">Editar</button>
                          <button onClick={() => eliminar(f)} className="text-xs px-3 py-1.5 rounded-lg border border-red-100 text-red-600 hover:bg-red-50">Eliminar</button>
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

      {/* Modal formulario */}
      {modalForm && (
        <Modal titulo={seleccionada ? 'Editar factura' : 'Nueva factura'} onClose={() => setModalForm(false)}>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#57534E] mb-1">Número *</label>
                <input
                  value={form.numero}
                  onChange={e => setForm({ ...form, numero: e.target.value })}
                  placeholder="FAC-2025-001"
                  className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#57534E] mb-1">Proveedor</label>
                <select
                  value={form.proveedorId}
                  onChange={e => setForm({ ...form, proveedorId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]"
                >
                  <option value="">Sin proveedor</option>
                  {proveedores.map(p => (
                    <option key={p.id ?? p.Id} value={p.id ?? p.Id}>{p.nombre ?? p.Nombre}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-[#57534E] mb-1">Fecha *</label>
                <input
                  type="date"
                  value={form.fecha}
                  onChange={e => setForm({ ...form, fecha: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#57534E] mb-1">Fecha vencimiento</label>
                <input
                  type="date"
                  value={form.fechaVencimiento}
                  onChange={e => setForm({ ...form, fechaVencimiento: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#57534E] mb-1">Base imponible (€) *</label>
                <input
                  type="number"
                  value={form.baseImponible}
                  onChange={e => setForm({ ...form, baseImponible: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#57534E] mb-1">IVA (%)</label>
                <select
                  value={form.porcentajeIva}
                  onChange={e => setForm({ ...form, porcentajeIva: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]"
                >
                  <option value={0}>0%</option>
                  <option value={4}>4%</option>
                  <option value={10}>10%</option>
                  <option value={21}>21%</option>
                </select>
              </div>
              <div className="col-span-2">
                <label className="block text-xs text-[#57534E] mb-1">Concepto</label>
                <input
                  value={form.concepto}
                  onChange={e => setForm({ ...form, concepto: e.target.value })}
                  placeholder="Compra de productos..."
                  className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-xs text-[#57534E] mb-1">Estado</label>
                <div className="flex gap-2">
                  {ESTADOS.map(e => (
                    <button
                      key={e}
                      onClick={() => setForm({ ...form, estado: e })}
                      className={`flex-1 py-2 rounded-xl text-sm border capitalize transition-colors
                        ${form.estado === e ? 'bg-[#C2714F] text-white border-[#C2714F]' : 'border-[#E7E5E4] text-[#57534E] hover:bg-[#F5F5F4]'}`}
                    >
                      {e}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Preview IVA */}
            {form.baseImponible && (
              <div className="bg-[#FAFAF7] rounded-xl p-3 text-xs text-[#57534E] space-y-1">
                <div className="flex justify-between"><span>Base imponible</span><span>{parseFloat(form.baseImponible).toFixed(2)} €</span></div>
                <div className="flex justify-between"><span>Cuota IVA ({form.porcentajeIva}%)</span><span>{iva(form.baseImponible, form.porcentajeIva).toFixed(2)} €</span></div>
                <div className="flex justify-between font-medium text-[#1C1917]"><span>Total</span><span>{total(form.baseImponible, form.porcentajeIva).toFixed(2)} €</span></div>
              </div>
            )}

            {error && <p className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-xl">{error}</p>}
            <div className="flex gap-3 pt-2">
              <button onClick={() => setModalForm(false)} className="flex-1 py-2 rounded-xl border border-[#E7E5E4] text-sm text-[#57534E] hover:bg-[#F5F5F4]">Cancelar</button>
              <button onClick={guardar} disabled={guardando} className="flex-1 py-2 rounded-xl bg-[#C2714F] hover:bg-[#A85C3A] text-white text-sm font-medium disabled:opacity-60">
                {guardando ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal detalle */}
      {modalDetalle && seleccionada && (
        <Modal titulo={`Factura ${seleccionada.numero ?? seleccionada.Numero}`} onClose={() => setModalDetalle(false)} wide>
          {!detalle ? (
            <p className="text-sm text-[#78716C]">Cargando...</p>
          ) : detalle.error ? (
            <p className="text-sm text-red-600">{detalle.error}</p>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div><span className="text-[#78716C]">Proveedor: </span><span className="text-[#1C1917]">{detalle.nombreProveedor ?? detalle.NombreProveedor ?? '—'}</span></div>
                <div><span className="text-[#78716C]">Estado: </span>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${estadoBadge(detalle.estado ?? detalle.Estado)}`}>
                    {detalle.estado ?? detalle.Estado}
                  </span>
                </div>
                <div><span className="text-[#78716C]">Fecha: </span><span>{new Date(detalle.fecha ?? detalle.Fecha).toLocaleDateString('es-ES')}</span></div>
                <div><span className="text-[#78716C]">Vencimiento: </span>
                  <span>{detalle.fechaVencimiento ?? detalle.FechaVencimiento
                    ? new Date(detalle.fechaVencimiento ?? detalle.FechaVencimiento).toLocaleDateString('es-ES')
                    : '—'}</span>
                </div>
              </div>

              {/* Líneas */}
              <div>
                <p className="text-xs font-medium text-[#57534E] mb-2">Líneas de factura</p>
                <div className="rounded-xl border border-[#E7E5E4] overflow-hidden">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-[#FAFAF7] border-b border-[#E7E5E4]">
                        <th className="text-left px-4 py-2 text-[#78716C]">Descripción</th>
                        <th className="text-right px-4 py-2 text-[#78716C]">Cant.</th>
                        <th className="text-right px-4 py-2 text-[#78716C]">Precio</th>
                        <th className="text-right px-4 py-2 text-[#78716C]">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(detalle.lineas ?? detalle.Lineas ?? []).map((l, i) => (
                        <tr key={i} className="border-b border-[#F5F5F4]">
                          <td className="px-4 py-2 text-[#1C1917]">{l.descripcion ?? l.Descripcion}</td>
                          <td className="px-4 py-2 text-right text-[#57534E]">{l.cantidad ?? l.Cantidad}</td>
                          <td className="px-4 py-2 text-right text-[#57534E]">{(l.precioUnitario ?? l.PrecioUnitario ?? 0).toFixed(2)} €</td>
                          <td className="px-4 py-2 text-right font-medium text-[#1C1917]">{(l.subtotal ?? l.Subtotal ?? 0).toFixed(2)} €</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Totales */}
              <div className="bg-[#FAFAF7] rounded-xl p-4 space-y-1 text-sm">
                <div className="flex justify-between text-[#57534E]">
                  <span>Base imponible</span>
                  <span>{(detalle.baseImponible ?? detalle.BaseImponible ?? 0).toLocaleString('es-ES', { minimumFractionDigits: 2 })} €</span>
                </div>
                <div className="flex justify-between text-[#57534E]">
                  <span>IVA ({detalle.porcentajeIva ?? detalle.PorcentajeIva}%)</span>
                  <span>{(detalle.cuotaIva ?? detalle.CuotaIva ?? 0).toLocaleString('es-ES', { minimumFractionDigits: 2 })} €</span>
                </div>
                <div className="flex justify-between font-semibold text-[#1C1917] pt-1 border-t border-[#E7E5E4]">
                  <span>Total</span>
                  <span>{(detalle.total ?? detalle.Total ?? 0).toLocaleString('es-ES', { minimumFractionDigits: 2 })} €</span>
                </div>
              </div>
            </div>
          )}
        </Modal>
      )}
    </div>
  )
}