import { useEffect, useRef, useState } from 'react'
import { disponibilidadService, empleadosService, turnosService } from '../services/api'

const BASE_URL = 'http://localhost:5217/api'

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

const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo']

const empleadoVacio = {
  nombre: '', apellidos: '', email: '', password: '',
  role: 'Empleado', telefono: '', dni: '', fechaAlta: ''
}
const turnoVacio = { empleadoId: '', fecha: '', horaInicio: '', horaFin: '', notas: '' }

// Sube foto de empleado y devuelve la URL relativa
async function subirFotoEmpleado(empleadoId, file) {
  const token = localStorage.getItem('token')
  const formData = new FormData()
  formData.append('foto', file)
  const res = await fetch(`${BASE_URL}/empleados/${empleadoId}/foto`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
    body: formData,
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data?.mensaje || 'Error al subir la foto')
  return data.fotoUrl
}

// Avatar del empleado (foto o iniciales)
function AvatarEmpleado({ nombre, apellidos, fotoUrl, size = 'md' }) {
  const iniciales = ((nombre?.[0] ?? '') + (apellidos?.[0] ?? '')).toUpperCase()
  const sz = size === 'lg' ? 'w-16 h-16 text-lg' : 'w-10 h-10 text-sm'

  if (fotoUrl) {
    return (
      <img
        src={fotoUrl.startsWith('http') ? fotoUrl : `http://localhost:5217${fotoUrl}`}
        alt={`${nombre} ${apellidos}`}
        className={`${sz} rounded-full object-cover shrink-0`}
      />
    )
  }

  return (
    <div className={`${sz} rounded-full bg-[#FDF0EB] flex items-center justify-center text-[#C2714F] font-medium shrink-0`}>
      {iniciales}
    </div>
  )
}

export default function Personal({ user }) {
  const esPropietario = user?.role === 'Propietario'
  const esEncargado = user?.role === 'Encargado'
  const esEmpleado = user?.role === 'Empleado'
  const puedeGestionar = esPropietario || esEncargado
  const [tab, setTab] = useState('empleados')
  const [empleados, setEmpleados] = useState([])
  const [turnos, setTurnos] = useState([])
  const [loading, setLoading] = useState(true)

  const [modalEmpleado, setModalEmpleado] = useState(false)
  const [modalTurno, setModalTurno] = useState(false)
  const [modalDisponibilidad, setModalDisponibilidad] = useState(false)
  const [modalVerDisponibilidad, setModalVerDisponibilidad] = useState(false)
  const [modalFoto, setModalFoto] = useState(false)

  const [seleccionado, setSeleccionado] = useState(null)
  const [disponibilidades, setDisponibilidades] = useState([])

  const [formEmpleado, setFormEmpleado] = useState(empleadoVacio)
  const [formTurno, setFormTurno] = useState(turnoVacio)
  const [formDisp, setFormDisp] = useState({ empleadoId: '', diaSemana: 0, horaInicio: '', horaFin: '' })

  // Foto
  const [fotoFile, setFotoFile] = useState(null)
  const [fotoPreview, setFotoPreview] = useState(null)
  const [subiendoFoto, setSubiendoFoto] = useState(false)
  const fotoInputRef = useRef(null)

  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => { cargar() }, [])

  const cargar = async () => {
    setLoading(true)
    try {
      const [e, t] = await Promise.all([empleadosService.getAll(), turnosService.getAll()])
      setEmpleados(e)
      setTurnos(t)
    } catch { setError('Error al cargar datos.') }
    finally { setLoading(false) }
  }

  const abrirCrearEmpleado = () => {
    setSeleccionado(null)
    setFormEmpleado(empleadoVacio)
    setError('')
    setModalEmpleado(true)
  }

  const abrirEditarEmpleado = (e) => {
    setSeleccionado(e)
    const fechaAlta = e.fechaAlta ?? e.FechaAlta ?? ''
    setFormEmpleado({
      nombre: e.nombre ?? e.Nombre ?? '',
      apellidos: e.apellidos ?? e.Apellidos ?? '',
      telefono: e.telefono ?? e.Telefono ?? '',
      email: e.email ?? e.Email ?? '',
      dni: e.dni ?? e.DNI ?? '',
      fechaAlta: fechaAlta ? fechaAlta.substring(0, 10) : '',
      password: '', role: 'Empleado',
    })
    setError('')
    setModalEmpleado(true)
  }

  const abrirFoto = (e) => {
    setSeleccionado(e)
    setFotoFile(null)
    setFotoPreview(null)
    setError('')
    setModalFoto(true)
  }

  const seleccionarFoto = (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setFotoFile(file)
    setFotoPreview(URL.createObjectURL(file))
  }

  const guardarFoto = async () => {
    if (!fotoFile) { setError('Selecciona una imagen.'); return }
    setSubiendoFoto(true)
    setError('')
    try {
      await subirFotoEmpleado(seleccionado.id ?? seleccionado.Id, fotoFile)
      await cargar()
      setModalFoto(false)
    } catch (err) {
      setError(err.message)
    } finally {
      setSubiendoFoto(false)
    }
  }

  const abrirVerDisponibilidad = async (e) => {
    setSeleccionado(e)
    setDisponibilidades([])
    setModalVerDisponibilidad(true)
    try {
      const data = await disponibilidadService.getByEmpleado(e.id ?? e.Id)
      setDisponibilidades(data)
    } catch {}
  }

  const abrirAgregarDisponibilidad = (e) => {
    setSeleccionado(e)
    setFormDisp({ empleadoId: e.id ?? e.Id, diaSemana: 0, horaInicio: '', horaFin: '' })
    setError('')
    setModalDisponibilidad(true)
  }

  const guardarEmpleado = async () => {
    if (!formEmpleado.nombre || !formEmpleado.apellidos) { setError('Nombre y apellidos son obligatorios.'); return }
    if (!seleccionado && (!formEmpleado.email || !formEmpleado.password)) { setError('Email y contraseña son obligatorios.'); return }
    setGuardando(true)
    setError('')
    try {
      if (seleccionado) {
        await empleadosService.update(seleccionado.id ?? seleccionado.Id, {
          nombre: formEmpleado.nombre, apellidos: formEmpleado.apellidos,
          telefono: formEmpleado.telefono, email: formEmpleado.email,
          dni: formEmpleado.dni,
          fechaAlta: formEmpleado.fechaAlta ? new Date(formEmpleado.fechaAlta).toISOString() : null,
          activo: true,
        })
      } else {
        const token = localStorage.getItem('token')
        const res = await fetch('http://localhost:5217/api/auth/crear-empleado', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            nombre: formEmpleado.nombre, apellidos: formEmpleado.apellidos,
            email: formEmpleado.email, password: formEmpleado.password,
            role: formEmpleado.role, telefono: formEmpleado.telefono,
            dni: formEmpleado.dni,
            fechaAlta: formEmpleado.fechaAlta ? new Date(formEmpleado.fechaAlta).toISOString() : null,
          }),
        })
        const data = await res.json()
        if (!res.ok) throw new Error(data?.message || data?.mensaje || 'Error al crear empleado')
      }
      await cargar()
      setModalEmpleado(false)
    } catch (err) { setError(err.message) }
    finally { setGuardando(false) }
  }

  const guardarTurno = async () => {
    if (!formTurno.fecha || !formTurno.horaInicio || !formTurno.horaFin) { setError('Fecha y horario son obligatorios.'); return }
    setGuardando(true)
    setError('')
    try {
      await turnosService.create({
        empleadoId: formTurno.empleadoId ? parseInt(formTurno.empleadoId) : null,
        fecha: new Date(formTurno.fecha).toISOString(),
        horaInicio: formTurno.horaInicio + ':00',
        horaFin: formTurno.horaFin + ':00',
        notas: formTurno.notas,
      })
      await cargar()
      setModalTurno(false)
    } catch (err) { setError(err.message) }
    finally { setGuardando(false) }
  }

  const guardarDisponibilidad = async () => {
    if (!formDisp.horaInicio || !formDisp.horaFin) { setError('Horario obligatorio.'); return }
    setGuardando(true)
    setError('')
    try {
      await disponibilidadService.create({
        empleadoId: formDisp.empleadoId,
        diaSemana: parseInt(formDisp.diaSemana),
        horaInicio: formDisp.horaInicio + ':00',
        horaFin: formDisp.horaFin + ':00',
      })
      setModalDisponibilidad(false)
      if (seleccionado) abrirVerDisponibilidad(seleccionado)
    } catch (err) { setError(err.message) }
    finally { setGuardando(false) }
  }

  const eliminarEmpleado = async (e) => {
    if (!confirm(`¿Eliminar a "${e.nombre ?? e.Nombre} ${e.apellidos ?? e.Apellidos}"?`)) return
    try { await empleadosService.delete(e.id ?? e.Id); await cargar() }
    catch (err) { alert(err.message) }
  }

  const eliminarTurno = async (t) => {
    if (!confirm('¿Eliminar este turno?')) return
    try { await turnosService.delete(t.id ?? t.Id); await cargar() }
    catch (err) { alert(err.message) }
  }

  const eliminarDisponibilidad = async (id) => {
    try {
      await disponibilidadService.delete(id)
      const data = await disponibilidadService.getByEmpleado(seleccionado.id ?? seleccionado.Id)
      setDisponibilidades(data)
    } catch (err) { alert(err.message) }
  }

  if (loading) return <p className="text-sm text-[#78716C]">Cargando...</p>

  return (
    <div className="space-y-5 max-w-6xl">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#FBEAF0] flex items-center justify-center text-xl shrink-0">👥</div>
        <h2 className="text-2xl font-semibold text-[#1C1917]">Personal</h2>
      </div>

      {!esEmpleado && (
        <div className="flex gap-1 bg-[#F5F5F4] p-1 rounded-xl w-fit">
          {['empleados', 'turnos'].map(t => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors capitalize
                ${tab === t ? 'bg-white text-[#1C1917] shadow-sm' : 'text-[#78716C] hover:text-[#1C1917]'}`}>
              {t === 'empleados' ? `Empleados (${empleados.length})` : `Turnos (${turnos.length})`}
            </button>
          ))}
        </div>
      )}

      {/* TAB EMPLEADOS */}
      {tab === 'empleados' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            {puedeGestionar && (
              <button onClick={abrirCrearEmpleado}
                className="bg-[#C2714F] hover:bg-[#A85C3A] text-white text-sm font-medium px-5 py-2.5 rounded-xl transition-colors whitespace-nowrap">
                + Nuevo empleado
              </button>
            )}
          </div>

          {empleados.length === 0 ? (
            <p className="text-sm text-[#A8A29E]">No hay empleados registrados.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {empleados.map(e => {
                const nombre = e.nombre ?? e.Nombre ?? ''
                const apellidos = e.apellidos ?? e.Apellidos ?? ''
                const telefono = e.telefono ?? e.Telefono ?? ''
                const email = e.email ?? e.Email ?? ''
                const rol = e.rolUsuario ?? e.RolUsuario ?? ''
                const activo = e.activo ?? e.Activo ?? true
                const fotoUrl = e.fotoUrl ?? e.FotoUrl ?? null

                return (
                  <div key={e.id ?? e.Id} className="bg-white rounded-2xl border border-[#E7E5E4] p-5 hover:shadow-sm transition-all">
                    <div className="flex items-center gap-3 mb-3">
                      {/* Avatar con foto */}
                      <div className="relative group">
                        <AvatarEmpleado nombre={nombre} apellidos={apellidos} fotoUrl={fotoUrl} />
                        <button
                          onClick={() => abrirFoto(e)}
                          title="Cambiar foto"
                          className="absolute inset-0 rounded-full bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs"
                        >
                          📷
                        </button>
                      </div>
                      <div>
                        <p className="font-medium text-[#1C1917]">{nombre} {apellidos}</p>
                        <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${
                          rol === 'Propietario' ? 'bg-[#FAEEDA] text-[#854F0B]' :
                          rol === 'Encargado' ? 'bg-[#E6F1FB] text-[#0C447C]' :
                          'bg-[#EAF3DE] text-[#3B6D11]'
                        }`}>
                          {rol || 'Empleado'}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1 text-sm text-[#57534E] mb-3">
                      {telefono && <p>📞 {telefono}</p>}
                      {email && <p>✉️ {email}</p>}
                      {!activo && <p className="text-red-500 text-xs">Inactivo</p>}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button onClick={() => abrirFoto(e)} className="text-xs px-3 py-1.5 rounded-lg border border-[#E7E5E4] text-[#57534E] hover:bg-[#F5F5F4]">
                        📷 Foto
                      </button>
                      <button onClick={() => abrirVerDisponibilidad(e)} className="text-xs px-3 py-1.5 rounded-lg border border-[#E7E5E4] text-[#57534E] hover:bg-[#F5F5F4]">
                        Disponibilidad
                      </button>
                      {puedeGestionar && (
                        <button onClick={() => abrirEditarEmpleado(e)} className="text-xs px-3 py-1.5 rounded-lg border border-[#E7E5E4] text-[#57534E] hover:bg-[#F5F5F4]">
                          Editar
                        </button>
                      )}
                      {esPropietario && (
                        <button onClick={() => eliminarEmpleado(e)} className="text-xs px-3 py-1.5 rounded-lg border border-red-100 text-red-600 hover:bg-red-50">
                          Eliminar
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB TURNOS */}
      {tab === 'turnos' && !esEmpleado && (
        <div className="space-y-4">
          <div className="flex justify-end">
            {puedeGestionar && (
              <button onClick={() => { setFormTurno(turnoVacio); setError(''); setModalTurno(true) }}
                className="bg-[#C2714F] hover:bg-[#A85C3A] text-white text-sm font-medium px-5 py-2.5 rounded-xl transition-colors whitespace-nowrap">
                + Nuevo turno
              </button>
            )}
          </div>
          <div className="bg-white rounded-2xl border border-[#E7E5E4] overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#E7E5E4] bg-[#FAFAF7]">
                  <th className="text-left px-5 py-3 text-xs font-medium text-[#78716C]">Empleado</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-[#78716C]">Fecha</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-[#78716C]">Horario</th>
                  <th className="text-left px-5 py-3 text-xs font-medium text-[#78716C]">Notas</th>
                  <th className="text-center px-5 py-3 text-xs font-medium text-[#78716C]">Estado</th>
                  <th className="px-5 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {turnos.length === 0 ? (
                  <tr><td colSpan={6} className="text-center py-10 text-[#A8A29E]">No hay turnos registrados.</td></tr>
                ) : (
                  turnos.map(t => {
                    const fecha = t.fecha ?? t.Fecha ?? ''
                    const horaInicio = (t.horaInicio ?? t.HoraInicio ?? '').substring(0, 5)
                    const horaFin = (t.horaFin ?? t.HoraFin ?? '').substring(0, 5)
                    const nombre = t.nombreEmpleado ?? t.NombreEmpleado ?? null
                    const confirmado = t.confirmado ?? t.Confirmado ?? false
                    return (
                      <tr key={t.id ?? t.Id} className="border-b border-[#F5F5F4] hover:bg-[#FAFAF7]">
                        <td className="px-5 py-3">{nombre ?? <span className="text-amber-600 text-xs font-medium">Sin asignar</span>}</td>
                        <td className="px-5 py-3 text-[#57534E]">{fecha ? new Date(fecha).toLocaleDateString('es-ES') : '—'}</td>
                        <td className="px-5 py-3 text-[#57534E]">
                          {horaInicio} — {horaFin}
                          {horaFin < horaInicio && <span className="ml-1 text-xs text-[#C2714F] font-medium">+1</span>}
                        </td>
                        <td className="px-5 py-3 text-[#A8A29E] text-xs">{t.notas ?? t.Notas ?? '—'}</td>
                        <td className="px-5 py-3 text-center">
                          <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${confirmado ? 'bg-[#EAF3DE] text-[#3B6D11]' : 'bg-[#F5F5F4] text-[#78716C]'}`}>
                            {confirmado ? 'Confirmado' : 'Pendiente'}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-right">
                          <button onClick={() => eliminarTurno(t)} className="text-xs px-3 py-1.5 rounded-lg border border-red-100 text-red-600 hover:bg-red-50">Eliminar</button>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal foto empleado */}
      {modalFoto && seleccionado && (
        <Modal titulo={`Foto — ${seleccionado.nombre ?? seleccionado.Nombre} ${seleccionado.apellidos ?? seleccionado.Apellidos}`} onClose={() => setModalFoto(false)}>
          <div className="space-y-4">
            <div className="flex flex-col items-center gap-4">
              {/* Preview */}
              <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-[#E7E5E4] flex items-center justify-center bg-[#FAFAF7]">
                {fotoPreview ? (
                  <img src={fotoPreview} alt="Preview" className="w-full h-full object-cover" />
                ) : (seleccionado.fotoUrl ?? seleccionado.FotoUrl) ? (
                  <img
                    src={(seleccionado.fotoUrl ?? seleccionado.FotoUrl).startsWith('http')
                      ? (seleccionado.fotoUrl ?? seleccionado.FotoUrl)
                      : `http://localhost:5217${seleccionado.fotoUrl ?? seleccionado.FotoUrl}`}
                    alt="Foto actual" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-4xl text-[#C2714F] font-semibold">
                    {((seleccionado.nombre ?? seleccionado.Nombre ?? '')[0] ?? '').toUpperCase()}
                    {((seleccionado.apellidos ?? seleccionado.Apellidos ?? '')[0] ?? '').toUpperCase()}
                  </span>
                )}
              </div>
              <input ref={fotoInputRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={seleccionarFoto} className="hidden" />
              <button onClick={() => fotoInputRef.current?.click()}
                className="px-4 py-2 rounded-xl border border-[#E7E5E4] text-sm text-[#57534E] hover:bg-[#F5F5F4] transition-colors">
                {fotoPreview ? 'Cambiar imagen' : 'Seleccionar imagen'}
              </button>
              <p className="text-xs text-[#A8A29E]">JPG, PNG o WebP · máx. 5 MB</p>
            </div>
            {error && <p className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-xl">{error}</p>}
            <div className="flex gap-3">
              <button onClick={() => setModalFoto(false)} className="flex-1 py-2.5 rounded-xl border border-[#E7E5E4] text-sm text-[#57534E] hover:bg-[#F5F5F4]">Cancelar</button>
              <button onClick={guardarFoto} disabled={subiendoFoto || !fotoFile}
                className="flex-1 py-2.5 rounded-xl bg-[#C2714F] hover:bg-[#A85C3A] text-white text-sm font-medium disabled:opacity-60">
                {subiendoFoto ? 'Subiendo...' : 'Guardar foto'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal empleado */}
      {modalEmpleado && (
        <Modal titulo={seleccionado ? 'Editar empleado' : 'Nuevo empleado'} onClose={() => setModalEmpleado(false)}>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#57534E] mb-1">Nombre *</label>
                <input value={formEmpleado.nombre} onChange={e => setFormEmpleado({ ...formEmpleado, nombre: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]" />
              </div>
              <div>
                <label className="block text-xs text-[#57534E] mb-1">Apellidos *</label>
                <input value={formEmpleado.apellidos} onChange={e => setFormEmpleado({ ...formEmpleado, apellidos: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]" />
              </div>
              <div>
                <label className="block text-xs text-[#57534E] mb-1">Teléfono</label>
                <input value={formEmpleado.telefono} onChange={e => setFormEmpleado({ ...formEmpleado, telefono: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]" />
              </div>
              <div>
                <label className="block text-xs text-[#57534E] mb-1">DNI</label>
                <input value={formEmpleado.dni} onChange={e => setFormEmpleado({ ...formEmpleado, dni: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]" />
              </div>
              <div className={seleccionado ? 'col-span-2' : ''}>
                <label className="block text-xs text-[#57534E] mb-1">Email {!seleccionado && '*'}</label>
                <input type="email" value={formEmpleado.email} onChange={e => setFormEmpleado({ ...formEmpleado, email: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]" />
              </div>
              {!seleccionado && (
                <div>
                  <label className="block text-xs text-[#57534E] mb-1">Contraseña *</label>
                  <input type="password" value={formEmpleado.password} onChange={e => setFormEmpleado({ ...formEmpleado, password: e.target.value })}
                    placeholder="Contraseña de acceso"
                    className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]" />
                </div>
              )}
              {!seleccionado && (
                <div>
                  <label className="block text-xs text-[#57534E] mb-1">Rol</label>
                  <select value={formEmpleado.role} onChange={e => setFormEmpleado({ ...formEmpleado, role: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]">
                    <option value="Empleado">Empleado</option>
                    <option value="Encargado">Encargado</option>
                  </select>
                </div>
              )}
              <div>
                <label className="block text-xs text-[#57534E] mb-1">Fecha de alta</label>
                <input type="date" value={formEmpleado.fechaAlta} onChange={e => setFormEmpleado({ ...formEmpleado, fechaAlta: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]" />
              </div>
            </div>
            {error && <p className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-xl">{error}</p>}
            <div className="flex gap-3 pt-2">
              <button onClick={() => setModalEmpleado(false)} className="flex-1 py-2.5 rounded-xl border border-[#E7E5E4] text-sm text-[#57534E] hover:bg-[#F5F5F4]">Cancelar</button>
              <button onClick={guardarEmpleado} disabled={guardando} className="flex-1 py-2.5 rounded-xl bg-[#C2714F] hover:bg-[#A85C3A] text-white text-sm font-medium disabled:opacity-60">
                {guardando ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal turno */}
      {modalTurno && (
        <Modal titulo="Nuevo turno" onClose={() => setModalTurno(false)}>
          <div className="space-y-3">
            <div>
              <label className="block text-xs text-[#57534E] mb-1">Empleado (opcional)</label>
              <select value={formTurno.empleadoId} onChange={e => setFormTurno({ ...formTurno, empleadoId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]">
                <option value="">Sin asignar</option>
                {empleados.map(e => (
                  <option key={e.id ?? e.Id} value={e.id ?? e.Id}>{e.nombre ?? e.Nombre} {e.apellidos ?? e.Apellidos}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs text-[#57534E] mb-1">Fecha *</label>
              <input type="date" value={formTurno.fecha} onChange={e => setFormTurno({ ...formTurno, fecha: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#57534E] mb-1">Hora inicio *</label>
                <input type="time" value={formTurno.horaInicio} onChange={e => setFormTurno({ ...formTurno, horaInicio: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]" />
              </div>
              <div>
                <label className="block text-xs text-[#57534E] mb-1">
                  Hora fin *
                  {formTurno.horaFin && formTurno.horaInicio && formTurno.horaFin < formTurno.horaInicio && (
                    <span className="ml-2 text-[#C2714F] font-medium">+1 día siguiente</span>
                  )}
                </label>
                <input type="time" value={formTurno.horaFin} onChange={e => setFormTurno({ ...formTurno, horaFin: e.target.value })}
                  className={`w-full px-3 py-2 rounded-xl border text-sm focus:outline-none transition-colors
                    ${formTurno.horaFin && formTurno.horaInicio && formTurno.horaFin < formTurno.horaInicio
                      ? 'border-[#C2714F] bg-[#FDF0EB]' : 'border-[#E7E5E4] focus:border-[#C2714F]'}`} />
              </div>
            </div>
            <div>
              <label className="block text-xs text-[#57534E] mb-1">Notas</label>
              <input value={formTurno.notas} onChange={e => setFormTurno({ ...formTurno, notas: e.target.value })}
                placeholder="Turno de mañana..." className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]" />
            </div>
            {error && <p className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-xl">{error}</p>}
            <div className="flex gap-3 pt-2">
              <button onClick={() => setModalTurno(false)} className="flex-1 py-2.5 rounded-xl border border-[#E7E5E4] text-sm text-[#57534E] hover:bg-[#F5F5F4]">Cancelar</button>
              <button onClick={guardarTurno} disabled={guardando} className="flex-1 py-2.5 rounded-xl bg-[#C2714F] hover:bg-[#A85C3A] text-white text-sm font-medium disabled:opacity-60">
                {guardando ? 'Guardando...' : 'Crear turno'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal ver disponibilidad */}
      {modalVerDisponibilidad && seleccionado && (
        <Modal titulo={`Disponibilidad — ${seleccionado.nombre ?? seleccionado.Nombre}`} onClose={() => setModalVerDisponibilidad(false)}>
          <div className="space-y-3">
            {disponibilidades.length === 0 ? (
              <p className="text-sm text-[#A8A29E]">No hay disponibilidad registrada.</p>
            ) : (
              <div className="space-y-2">
                {disponibilidades.map(d => {
                  const dia = d.diaSemana ?? d.DiaSemana ?? 0
                  const inicio = (d.horaInicio ?? d.HoraInicio ?? '').substring(0, 5)
                  const fin = (d.horaFin ?? d.HoraFin ?? '').substring(0, 5)
                  return (
                    <div key={d.id ?? d.Id} className="flex items-center justify-between bg-[#FAFAF7] px-4 py-2.5 rounded-xl">
                      <div>
                        <span className="text-sm font-medium text-[#1C1917]">{DIAS[dia]}</span>
                        <span className="text-sm text-[#78716C] ml-3">{inicio} — {fin}</span>
                      </div>
                      <button onClick={() => eliminarDisponibilidad(d.id ?? d.Id)} className="text-xs text-red-500 hover:text-red-700">Eliminar</button>
                    </div>
                  )
                })}
              </div>
            )}
            <button onClick={() => { setModalVerDisponibilidad(false); abrirAgregarDisponibilidad(seleccionado) }}
              className="w-full py-2 rounded-xl border border-[#E7E5E4] text-sm text-[#57534E] hover:bg-[#F5F5F4]">
              + Añadir disponibilidad
            </button>
          </div>
        </Modal>
      )}

      {/* Modal añadir disponibilidad */}
      {modalDisponibilidad && seleccionado && (
        <Modal titulo="Añadir disponibilidad" onClose={() => setModalDisponibilidad(false)}>
          <div className="space-y-3">
            <div>
              <label className="block text-xs text-[#57534E] mb-1">Día de la semana</label>
              <select value={formDisp.diaSemana} onChange={e => setFormDisp({ ...formDisp, diaSemana: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]">
                {DIAS.map((d, i) => <option key={i} value={i}>{d}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#57534E] mb-1">Hora inicio</label>
                <input type="time" value={formDisp.horaInicio} onChange={e => setFormDisp({ ...formDisp, horaInicio: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]" />
              </div>
              <div>
                <label className="block text-xs text-[#57534E] mb-1">
                  Hora fin
                  {formDisp.horaFin && formDisp.horaInicio && formDisp.horaFin < formDisp.horaInicio && (
                    <span className="ml-2 text-[#C2714F] font-medium">+1 día siguiente</span>
                  )}
                </label>
                <input type="time" value={formDisp.horaFin} onChange={e => setFormDisp({ ...formDisp, horaFin: e.target.value })}
                  className={`w-full px-3 py-2 rounded-xl border text-sm focus:outline-none transition-colors
                    ${formDisp.horaFin && formDisp.horaInicio && formDisp.horaFin < formDisp.horaInicio
                      ? 'border-[#C2714F] bg-[#FDF0EB]' : 'border-[#E7E5E4] focus:border-[#C2714F]'}`} />
              </div>
            </div>
            {error && <p className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-xl">{error}</p>}
            <div className="flex gap-3 pt-2">
              <button onClick={() => setModalDisponibilidad(false)} className="flex-1 py-2.5 rounded-xl border border-[#E7E5E4] text-sm text-[#57534E] hover:bg-[#F5F5F4]">Cancelar</button>
              <button onClick={guardarDisponibilidad} disabled={guardando} className="flex-1 py-2.5 rounded-xl bg-[#C2714F] hover:bg-[#A85C3A] text-white text-sm font-medium disabled:opacity-60">
                {guardando ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}