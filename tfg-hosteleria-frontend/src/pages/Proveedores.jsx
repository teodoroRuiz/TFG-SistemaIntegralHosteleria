import { useEffect, useState } from 'react'
import { articuloProveedorService, articulosService, proveedoresService } from '../services/api'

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

const proveedorVacio = {
  nombre: '', cif: '', telefono: '', email: '',
  direccion: '', personaContacto: '', activo: true
}

export default function Proveedores() {
  const [proveedores, setProveedores] = useState([])
  const [loading, setLoading] = useState(true)
  const [busqueda, setBusqueda] = useState('')

  const [modalForm, setModalForm] = useState(false)
  const [modalDetalle, setModalDetalle] = useState(false)
  const [modalRating, setModalRating] = useState(false)
  const [modalAsociar, setModalAsociar] = useState(false)

  const [seleccionado, setSeleccionado] = useState(null)
  const [detalle, setDetalle] = useState(null)
  const [articulos, setArticulos] = useState([])

  const [form, setForm] = useState(proveedorVacio)
  const [ratingForm, setRatingForm] = useState({ puntuacion: 5, comentario: '' })
  const [asociarForm, setAsociarForm] = useState({ articuloId: '', precioCompra: '', referenciaProveedor: '', esProveedorPrincipal: false })

  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => { cargar() }, [])

  const cargar = async () => {
    setLoading(true)
    try {
      const data = await proveedoresService.getAll()
      setProveedores(data)
    } catch {
      setError('Error al cargar proveedores.')
    } finally {
      setLoading(false)
    }
  }

  const abrirCrear = () => {
    setSeleccionado(null)
    setForm(proveedorVacio)
    setError('')
    setModalForm(true)
  }

  const abrirEditar = (p) => {
    setSeleccionado(p)
    setForm({
      nombre: p.nombre ?? p.Nombre ?? '',
      cif: p.cif ?? p.CIF ?? '',
      telefono: p.telefono ?? p.Telefono ?? '',
      email: p.email ?? p.Email ?? '',
      direccion: p.direccion ?? p.Direccion ?? '',
      personaContacto: p.personaContacto ?? p.PersonaContacto ?? '',
      activo: p.activo ?? p.Activo ?? true,
    })
    setError('')
    setModalForm(true)
  }

  const abrirDetalle = async (p) => {
    setSeleccionado(p)
    setDetalle(null)
    setModalDetalle(true)
    try {
      const id = p.id ?? p.Id
      const [historial, ratings] = await Promise.all([
        proveedoresService.historialCompras(id),
        proveedoresService.getRatings(id),
      ])
      setDetalle({ historial, ratings })
    } catch {
      setDetalle({ error: 'No se pudo cargar el detalle.' })
    }
  }

  const abrirRating = (p) => {
    setSeleccionado(p)
    setRatingForm({ puntuacion: 5, comentario: '' })
    setError('')
    setModalRating(true)
  }

  const abrirAsociar = async (p) => {
    setSeleccionado(p)
    setAsociarForm({ articuloId: '', precioCompra: '', referenciaProveedor: '', esProveedorPrincipal: false })
    setError('')
    setModalAsociar(true)
    try {
      const data = await articulosService.getAll()
      setArticulos(data)
    } catch {}
  }

  const guardar = async () => {
    if (!form.nombre) { setError('El nombre es obligatorio.'); return }
    setGuardando(true)
    setError('')
    try {
      if (seleccionado) {
        await proveedoresService.update(seleccionado.id ?? seleccionado.Id, form)
      } else {
        await proveedoresService.create(form)
      }
      await cargar()
      setModalForm(false)
    } catch (err) {
      setError(err.message)
    } finally {
      setGuardando(false)
    }
  }

  const guardarRating = async () => {
    setGuardando(true)
    setError('')
    try {
      await proveedoresService.addRating(seleccionado.id ?? seleccionado.Id, ratingForm)
      setModalRating(false)
    } catch (err) {
      setError(err.message)
    } finally {
      setGuardando(false)
    }
  }

  const guardarAsociacion = async () => {
    if (!asociarForm.articuloId) { setError('Selecciona un artículo.'); return }
    setGuardando(true)
    setError('')
    try {
      await articuloProveedorService.create({
        articuloId: parseInt(asociarForm.articuloId),
        proveedorId: seleccionado.id ?? seleccionado.Id,
        precioCompra: asociarForm.precioCompra ? parseFloat(asociarForm.precioCompra) : null,
        referenciaProveedor: asociarForm.referenciaProveedor || null,
        esProveedorPrincipal: asociarForm.esProveedorPrincipal,
      })
      setModalAsociar(false)
    } catch (err) {
      setError(err.message)
    } finally {
      setGuardando(false)
    }
  }

  const eliminar = async (p) => {
    if (!confirm(`¿Eliminar "${p.nombre ?? p.Nombre}"?`)) return
    try {
      await proveedoresService.delete(p.id ?? p.Id)
      await cargar()
    } catch (err) {
      alert(err.message)
    }
  }

  const estrellas = (n) => '★'.repeat(n) + '☆'.repeat(5 - n)

  const filtrados = proveedores.filter(p => {
    const nombre = (p.nombre ?? p.Nombre ?? '').toLowerCase()
    const contacto = (p.personaContacto ?? p.PersonaContacto ?? '').toLowerCase()
    return nombre.includes(busqueda.toLowerCase()) || contacto.includes(busqueda.toLowerCase())
  })

  return (
    <div className="space-y-5 max-w-6xl">

      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-[#1C1917]">Proveedores</h2>
        <button
          onClick={abrirCrear}
          className="bg-[#C2714F] hover:bg-[#A85C3A] text-white text-sm font-medium px-4 py-2 rounded-xl transition-colors"
        >
          + Nuevo proveedor
        </button>
      </div>

      <input
        type="text"
        placeholder="Buscar proveedor..."
        value={busqueda}
        onChange={e => setBusqueda(e.target.value)}
        className="w-full max-w-sm px-4 py-2 rounded-xl border border-[#E7E5E4] bg-white text-sm focus:outline-none focus:border-[#C2714F]"
      />

      {loading ? (
        <p className="text-sm text-[#78716C]">Cargando...</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtrados.length === 0 ? (
            <p className="text-sm text-[#A8A29E]">No se encontraron proveedores.</p>
          ) : (
            filtrados.map(p => {
              const nombre = p.nombre ?? p.Nombre ?? ''
              const cif = p.cif ?? p.CIF ?? ''
              const telefono = p.telefono ?? p.Telefono ?? ''
              const email = p.email ?? p.Email ?? ''
              const contacto = p.personaContacto ?? p.PersonaContacto ?? ''
              const activo = p.activo ?? p.Activo ?? true

              return (
                <div key={p.id ?? p.Id} className="bg-white rounded-2xl border border-[#E7E5E4] p-5 space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-medium text-[#1C1917]">{nombre}</p>
                      {cif && <p className="text-xs text-[#A8A29E]">CIF: {cif}</p>}
                    </div>
                    <span className={`text-xs px-2 py-0.5 rounded-full ${activo ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-500'}`}>
                      {activo ? 'Activo' : 'Inactivo'}
                    </span>
                  </div>

                  <div className="space-y-1 text-sm text-[#57534E]">
                    {telefono && <p>📞 {telefono}</p>}
                    {email && <p>✉ {email}</p>}
                    {contacto && <p>👤 {contacto}</p>}
                  </div>

                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      onClick={() => abrirDetalle(p)}
                      className="text-xs px-3 py-1.5 rounded-lg border border-[#E7E5E4] text-[#57534E] hover:bg-[#F5F5F4] transition-colors"
                    >
                      Historial
                    </button>
                    <button
                      onClick={() => abrirRating(p)}
                      className="text-xs px-3 py-1.5 rounded-lg border border-[#E7E5E4] text-[#57534E] hover:bg-[#F5F5F4] transition-colors"
                    >
                      Valorar
                    </button>
                    <button
                      onClick={() => abrirAsociar(p)}
                      className="text-xs px-3 py-1.5 rounded-lg border border-[#E7E5E4] text-[#57534E] hover:bg-[#F5F5F4] transition-colors"
                    >
                      Asociar artículo
                    </button>
                    <button
                      onClick={() => abrirEditar(p)}
                      className="text-xs px-3 py-1.5 rounded-lg border border-[#E7E5E4] text-[#57534E] hover:bg-[#F5F5F4] transition-colors"
                    >
                      Editar
                    </button>
                    <button
                      onClick={() => eliminar(p)}
                      className="text-xs px-3 py-1.5 rounded-lg border border-red-100 text-red-600 hover:bg-red-50 transition-colors"
                    >
                      Eliminar
                    </button>
                  </div>
                </div>
              )
            })
          )}
        </div>
      )}

      {/* Modal formulario */}
      {modalForm && (
        <Modal titulo={seleccionado ? 'Editar proveedor' : 'Nuevo proveedor'} onClose={() => setModalForm(false)}>
          <div className="space-y-3">
            {[
              { label: 'Nombre *', key: 'nombre', placeholder: 'Distribuciones García S.L.' },
              { label: 'CIF', key: 'cif', placeholder: 'B12345678' },
              { label: 'Teléfono', key: 'telefono', placeholder: '954123456' },
              { label: 'Email', key: 'email', placeholder: 'pedidos@proveedor.com' },
              { label: 'Dirección', key: 'direccion', placeholder: 'Calle Mayor 10, Sevilla' },
              { label: 'Persona de contacto', key: 'personaContacto', placeholder: 'Juan García' },
            ].map(({ label, key, placeholder }) => (
              <div key={key}>
                <label className="block text-xs text-[#57534E] mb-1">{label}</label>
                <input
                  value={form[key]}
                  onChange={e => setForm({ ...form, [key]: e.target.value })}
                  placeholder={placeholder}
                  className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]"
                />
              </div>
            ))}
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

      {/* Modal detalle / historial */}
      {modalDetalle && seleccionado && (
        <Modal titulo={`Historial — ${seleccionado.nombre ?? seleccionado.Nombre}`} onClose={() => setModalDetalle(false)}>
          {!detalle ? (
            <p className="text-sm text-[#78716C]">Cargando...</p>
          ) : detalle.error ? (
            <p className="text-sm text-red-600">{detalle.error}</p>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-[#FAFAF7] rounded-xl p-3 text-center">
                  <p className="text-2xl font-semibold text-[#1C1917]">
                    {detalle.historial.totalFacturas ?? detalle.historial.TotalFacturas ?? 0}
                  </p>
                  <p className="text-xs text-[#78716C]">Facturas</p>
                </div>
                <div className="bg-[#FAFAF7] rounded-xl p-3 text-center">
                  <p className="text-2xl font-semibold text-[#1C1917]">
                    {(detalle.historial.totalGastado ?? detalle.historial.TotalGastado ?? 0).toLocaleString('es-ES', { minimumFractionDigits: 2 })} €
                  </p>
                  <p className="text-xs text-[#78716C]">Total gastado</p>
                </div>
              </div>

              {/* Ratings */}
              <div>
                <p className="text-xs font-medium text-[#57534E] mb-2">Valoraciones</p>
                {(detalle.ratings.totalValoraciones ?? detalle.ratings.TotalValoraciones ?? 0) === 0 ? (
                  <p className="text-xs text-[#A8A29E]">Sin valoraciones aún.</p>
                ) : (
                  <div className="space-y-2">
                    <p className="text-sm text-amber-500 font-medium">
                      {estrellas(Math.round(detalle.ratings.mediaPuntuacion ?? detalle.ratings.MediaPuntuacion ?? 0))}
                      <span className="text-[#57534E] ml-2">
                        {(detalle.ratings.mediaPuntuacion ?? detalle.ratings.MediaPuntuacion ?? 0).toFixed(1)} / 5
                      </span>
                    </p>
                    {(detalle.ratings.valoraciones ?? detalle.ratings.Valoraciones ?? []).slice(0, 3).map(r => (
                      <div key={r.id ?? r.Id} className="text-xs text-[#57534E] bg-[#FAFAF7] px-3 py-2 rounded-xl">
                        <span className="text-amber-500">{estrellas(r.puntuacion ?? r.Puntuacion)}</span>
                        {(r.comentario ?? r.Comentario) && <span className="ml-2">{r.comentario ?? r.Comentario}</span>}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Últimas facturas */}
              <div>
                <p className="text-xs font-medium text-[#57534E] mb-2">Últimas facturas</p>
                {(detalle.historial.facturas ?? detalle.historial.Facturas ?? []).slice(0, 3).map(f => (
                  <div key={f.id ?? f.Id} className="flex justify-between text-xs text-[#57534E] py-1.5 border-b border-[#F5F5F4]">
                    <span>{f.numero ?? f.Numero}</span>
                    <span>{new Date(f.fecha ?? f.Fecha).toLocaleDateString('es-ES')}</span>
                    <span className="font-medium">{(f.total ?? f.Total ?? 0).toLocaleString('es-ES', { minimumFractionDigits: 2 })} €</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Modal>
      )}

      {/* Modal rating */}
      {modalRating && seleccionado && (
        <Modal titulo={`Valorar — ${seleccionado.nombre ?? seleccionado.Nombre}`} onClose={() => setModalRating(false)}>
          <div className="space-y-4">
            <div>
              <label className="block text-xs text-[#57534E] mb-2">Puntuación</label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map(n => (
                  <button
                    key={n}
                    onClick={() => setRatingForm({ ...ratingForm, puntuacion: n })}
                    className={`flex-1 py-2 rounded-xl text-lg transition-colors
                      ${ratingForm.puntuacion >= n ? 'text-amber-400' : 'text-[#E7E5E4]'}`}
                  >
                    ★
                  </button>
                ))}
              </div>
              <p className="text-center text-sm text-[#78716C] mt-1">{ratingForm.puntuacion} / 5</p>
            </div>
            <div>
              <label className="block text-xs text-[#57534E] mb-1">Comentario (opcional)</label>
              <textarea
                value={ratingForm.comentario}
                onChange={e => setRatingForm({ ...ratingForm, comentario: e.target.value })}
                rows={3}
                placeholder="Buena calidad, entregas puntuales..."
                className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F] resize-none"
              />
            </div>
            {error && <p className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-xl">{error}</p>}
            <div className="flex gap-3">
              <button onClick={() => setModalRating(false)} className="flex-1 py-2 rounded-xl border border-[#E7E5E4] text-sm text-[#57534E] hover:bg-[#F5F5F4]">Cancelar</button>
              <button onClick={guardarRating} disabled={guardando} className="flex-1 py-2 rounded-xl bg-[#C2714F] hover:bg-[#A85C3A] text-white text-sm font-medium disabled:opacity-60">
                {guardando ? 'Guardando...' : 'Guardar valoración'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal asociar artículo */}
      {modalAsociar && seleccionado && (
        <Modal titulo={`Asociar artículo — ${seleccionado.nombre ?? seleccionado.Nombre}`} onClose={() => setModalAsociar(false)}>
          <div className="space-y-3">
            <div>
              <label className="block text-xs text-[#57534E] mb-1">Artículo *</label>
              <select
                value={asociarForm.articuloId}
                onChange={e => setAsociarForm({ ...asociarForm, articuloId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]"
              >
                <option value="">Seleccionar artículo...</option>
                {articulos.map(a => (
                  <option key={a.id ?? a.Id} value={a.id ?? a.Id}>
                    {a.nombre ?? a.Nombre}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#57534E] mb-1">Precio de compra (€)</label>
              <input
                type="number"
                value={asociarForm.precioCompra}
                onChange={e => setAsociarForm({ ...asociarForm, precioCompra: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#57534E] mb-1">Referencia del proveedor</label>
              <input
                value={asociarForm.referenciaProveedor}
                onChange={e => setAsociarForm({ ...asociarForm, referenciaProveedor: e.target.value })}
                placeholder="REF-001"
                className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]"
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-[#57534E] cursor-pointer">
              <input
                type="checkbox"
                checked={asociarForm.esProveedorPrincipal}
                onChange={e => setAsociarForm({ ...asociarForm, esProveedorPrincipal: e.target.checked })}
                className="rounded"
              />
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