import { useEffect, useState } from 'react'
import { proveedoresService } from '../services/api'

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

export default function Proveedores({ user }) {
  const esPropietario = user?.role === 'Propietario'
  const esEncargado = user?.role === 'Encargado'
  const puedeGestionar = esPropietario || esEncargado
  const [proveedores, setProveedores] = useState([])
  const [loading, setLoading] = useState(true)
  const [busqueda, setBusqueda] = useState('')

  const [modalForm, setModalForm] = useState(false)
  const [modalDetalle, setModalDetalle] = useState(false)

  const [seleccionado, setSeleccionado] = useState(null)
  const [detalle, setDetalle] = useState(null)

  const [form, setForm] = useState(proveedorVacio)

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
      const historial = await proveedoresService.historialCompras(id)
      setDetalle({ historial })
    } catch {
      setDetalle({ error: 'No se pudo cargar el historial.' })
    }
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



  const eliminar = async (p) => {
    if (!confirm(`¿Eliminar "${p.nombre ?? p.Nombre}"?`)) return
    try {
      await proveedoresService.delete(p.id ?? p.Id)
      await cargar()
    } catch (err) {
      alert(err.message)
    }
  }

  const filtrados = proveedores.filter(p => {
    const nombre = (p.nombre ?? p.Nombre ?? '').toLowerCase()
    const contacto = (p.personaContacto ?? p.PersonaContacto ?? '').toLowerCase()
    return nombre.includes(busqueda.toLowerCase()) || contacto.includes(busqueda.toLowerCase())
  })

  return (
    <div className="space-y-5 max-w-6xl">

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#E6F1FB] flex items-center justify-center text-xl shrink-0">🏭</div>
          <h2 className="text-2xl font-semibold text-[#1C1917]">Proveedores</h2>
        </div>
        <button
          onClick={abrirCrear}
          className="bg-[#C2714F] hover:bg-[#A85C3A] text-white text-sm font-medium px-5 py-2.5 rounded-xl transition-colors whitespace-nowrap shrink-0"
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
                <div
                  key={p.id ?? p.Id}
                  style={{ borderLeft: `4px solid ${activo ? '#4C9BE8' : '#C8C4C0'}` }}
                  className="bg-white rounded-2xl border border-[#E7E5E4] shadow-sm hover:shadow-md p-5 space-y-3 transition-shadow"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-medium text-[#1C1917]">{nombre}</p>
                      {cif && <p className="text-xs text-[#A8A29E]">CIF: {cif}</p>}
                    </div>
                    <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${activo ? 'bg-[#EAF3DE] text-[#3B6D11]' : 'bg-[#F5F5F4] text-[#78716C]'}`}>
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

                    {puedeGestionar && <button
                      onClick={() => abrirEditar(p)}
                      className="text-xs px-3 py-1.5 rounded-lg border border-[#E7E5E4] text-[#57534E] hover:bg-[#F5F5F4] transition-colors"
                    >
                      Editar
                    </button>}
                    {puedeGestionar && <button
                      onClick={() => eliminar(p)}
                      className="text-xs px-3 py-1.5 rounded-lg border border-red-100 text-red-600 hover:bg-red-50 transition-colors"
                    >
                      Eliminar
                    </button>}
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
              <button onClick={() => setModalForm(false)} className="flex-1 py-2.5 rounded-xl border border-[#E7E5E4] text-sm text-[#57534E] hover:bg-[#F5F5F4]">Cancelar</button>
              <button onClick={guardar} disabled={guardando} className="flex-1 py-2.5 rounded-xl bg-[#C2714F] hover:bg-[#A85C3A] text-white text-sm font-medium disabled:opacity-60">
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


              {/* Entradas de artículos */}
              <div>
                <p className="text-xs font-medium text-[#57534E] mb-2">Entradas de artículos</p>
                {(detalle.historial.movimientos ?? detalle.historial.Movimientos ?? []).length === 0 ? (
                  <p className="text-xs text-[#A8A29E]">Sin entradas registradas aún.</p>
                ) : (
                  (detalle.historial.movimientos ?? detalle.historial.Movimientos ?? []).slice(0, 5).map(m => (
                    <div key={m.id ?? m.Id} className="flex items-center justify-between text-xs text-[#57534E] py-1.5 border-b border-[#F5F5F4]">
                      <span className="font-medium text-[#1C1917]">{m.nombreArticulo ?? m.NombreArticulo}</span>
                      <span className="text-[#A8A29E]">{new Date(m.fecha ?? m.Fecha).toLocaleDateString('es-ES')}</span>
                      <span className="text-green-700 font-medium">+{m.cantidad ?? m.Cantidad}</span>
                    </div>
                  ))
                )}
              </div>

              {/* Últimas facturas */}
              {(detalle.historial.facturas ?? detalle.historial.Facturas ?? []).length > 0 && (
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
              )}
            </div>
          )}
        </Modal>
      )}


    </div>
  )
}