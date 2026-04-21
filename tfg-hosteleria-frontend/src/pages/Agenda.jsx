import { useEffect, useState } from 'react'
import { empleadosService, eventosService, tareasService } from '../services/api'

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

const ESTADOS_TAREA = ['pendiente', 'en_progreso', 'completada']
const estadoTareaColor = {
  pendiente:   'bg-amber-50 text-amber-700',
  en_progreso: 'bg-blue-50 text-blue-700',
  completada:  'bg-green-50 text-green-700',
}
const estadoTareaLabel = {
  pendiente:   'Pendiente',
  en_progreso: 'En progreso',
  completada:  'Completada',
}

const eventoVacio = {
  titulo: '', descripcion: '', fechaInicio: '', fechaFin: '',
  esRecurrente: false, reglaRecurrencia: ''
}

const tareaVacia = {
  titulo: '', descripcion: '', fechaLimite: '', empleadoId: ''
}

export default function Agenda() {
  const [tab, setTab] = useState('eventos')
  const [eventos, setEventos] = useState([])
  const [tareas, setTareas] = useState([])
  const [empleados, setEmpleados] = useState([])
  const [loading, setLoading] = useState(true)
  const [filtroEstado, setFiltroEstado] = useState('todos')

  const [modalEvento, setModalEvento] = useState(false)
  const [modalTarea, setModalTarea] = useState(false)
  const [seleccionado, setSeleccionado] = useState(null)
  const [formEvento, setFormEvento] = useState(eventoVacio)
  const [formTarea, setFormTarea] = useState(tareaVacia)
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => { cargar() }, [])

  const cargar = async () => {
    setLoading(true)
    try {
      const [e, t, emp] = await Promise.all([
        eventosService.getAll(),
        tareasService.getAll(),
        empleadosService.getAll(),
      ])
      setEventos(e)
      setTareas(t)
      setEmpleados(emp)
    } catch {
      setError('Error al cargar datos.')
    } finally {
      setLoading(false)
    }
  }

  // ── Eventos ──────────────────────────────────────────────────

  const abrirCrearEvento = () => {
    setSeleccionado(null)
    setFormEvento(eventoVacio)
    setError('')
    setModalEvento(true)
  }

  const abrirEditarEvento = (e) => {
    setSeleccionado(e)
    const fi = e.fechaInicio ?? e.FechaInicio ?? ''
    const ff = e.fechaFin ?? e.FechaFin ?? ''
    setFormEvento({
      titulo: e.titulo ?? e.Titulo ?? '',
      descripcion: e.descripcion ?? e.Descripcion ?? '',
      fechaInicio: fi ? fi.substring(0, 16) : '',
      fechaFin: ff ? ff.substring(0, 16) : '',
      esRecurrente: e.esRecurrente ?? e.EsRecurrente ?? false,
      reglaRecurrencia: e.reglaRecurrencia ?? e.ReglaRecurrencia ?? '',
    })
    setError('')
    setModalEvento(true)
  }

  const guardarEvento = async () => {
    if (!formEvento.titulo || !formEvento.fechaInicio || !formEvento.fechaFin) {
      setError('Título, fecha inicio y fecha fin son obligatorios.')
      return
    }
    setGuardando(true)
    setError('')
    try {
      const payload = {
        titulo: formEvento.titulo,
        descripcion: formEvento.descripcion,
        fechaInicio: new Date(formEvento.fechaInicio).toISOString(),
        fechaFin: new Date(formEvento.fechaFin).toISOString(),
        esRecurrente: formEvento.esRecurrente,
        reglaRecurrencia: formEvento.esRecurrente ? formEvento.reglaRecurrencia : null,
      }
      if (seleccionado) {
        await eventosService.update(seleccionado.id ?? seleccionado.Id, { ...payload, activo: true })
      } else {
        await eventosService.create(payload)
      }
      await cargar()
      setModalEvento(false)
    } catch (err) {
      setError(err.message)
    } finally {
      setGuardando(false)
    }
  }

  const eliminarEvento = async (e) => {
    if (!confirm(`¿Eliminar "${e.titulo ?? e.Titulo}"?`)) return
    try {
      await eventosService.delete(e.id ?? e.Id)
      await cargar()
    } catch (err) {
      alert(err.message)
    }
  }

  // ── Tareas ───────────────────────────────────────────────────

  const abrirCrearTarea = () => {
    setSeleccionado(null)
    setFormTarea(tareaVacia)
    setError('')
    setModalTarea(true)
  }

  const abrirEditarTarea = (t) => {
    setSeleccionado(t)
    const fl = t.fechaLimite ?? t.FechaLimite ?? ''
    setFormTarea({
      titulo: t.titulo ?? t.Titulo ?? '',
      descripcion: t.descripcion ?? t.Descripcion ?? '',
      fechaLimite: fl ? fl.substring(0, 10) : '',
      empleadoId: t.empleadoId ?? t.EmpleadoId ?? '',
      estado: t.estado ?? t.Estado ?? 'pendiente',
    })
    setError('')
    setModalTarea(true)
  }

  const guardarTarea = async () => {
    if (!formTarea.titulo) {
      setError('El título es obligatorio.')
      return
    }
    setGuardando(true)
    setError('')
    try {
      const payload = {
        titulo: formTarea.titulo,
        descripcion: formTarea.descripcion,
        fechaLimite: formTarea.fechaLimite ? new Date(formTarea.fechaLimite).toISOString() : null,
        empleadoId: formTarea.empleadoId ? parseInt(formTarea.empleadoId) : null,
      }
      if (seleccionado) {
        await tareasService.update(seleccionado.id ?? seleccionado.Id, {
          ...payload,
          estado: formTarea.estado ?? 'pendiente',
          activo: true,
        })
      } else {
        await tareasService.create(payload)
      }
      await cargar()
      setModalTarea(false)
    } catch (err) {
      setError(err.message)
    } finally {
      setGuardando(false)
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
      await cargar()
    } catch (err) {
      alert(err.message)
    }
  }

  const eliminarTarea = async (t) => {
    if (!confirm(`¿Eliminar tarea "${t.titulo ?? t.Titulo}"?`)) return
    try {
      await tareasService.delete(t.id ?? t.Id)
      await cargar()
    } catch (err) {
      alert(err.message)
    }
  }

  const tareasFiltradas = tareas.filter(t => {
    const estado = t.estado ?? t.Estado ?? ''
    return filtroEstado === 'todos' || estado === filtroEstado
  })

  const hoy = new Date()
  const estaVencida = (t) => {
    const fl = t.fechaLimite ?? t.FechaLimite
    const estado = t.estado ?? t.Estado
    return fl && new Date(fl) < hoy && estado !== 'completada'
  }

  if (loading) return <p className="text-sm text-[#78716C]">Cargando...</p>

  return (
    <div className="space-y-5 max-w-6xl">

      <h2 className="text-xl font-semibold text-[#1C1917]">Agenda</h2>

      {/* Tabs */}
      <div className="flex gap-1 bg-[#F5F5F4] p-1 rounded-xl w-fit">
        {['eventos', 'tareas'].map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors capitalize
              ${tab === t ? 'bg-white text-[#1C1917] shadow-sm' : 'text-[#78716C] hover:text-[#1C1917]'}`}
          >
            {t === 'eventos' ? `Eventos (${eventos.length})` : `Tareas (${tareas.length})`}
          </button>
        ))}
      </div>

      {/* ── TAB EVENTOS ── */}
      {tab === 'eventos' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={abrirCrearEvento}
              className="bg-[#C2714F] hover:bg-[#A85C3A] text-white text-sm font-medium px-4 py-2 rounded-xl transition-colors"
            >
              + Nuevo evento
            </button>
          </div>

          {eventos.length === 0 ? (
            <p className="text-sm text-[#A8A29E]">No hay eventos registrados.</p>
          ) : (
            <div className="space-y-3">
              {eventos.map(e => {
                const fi = e.fechaInicio ?? e.FechaInicio ?? ''
                const ff = e.fechaFin ?? e.FechaFin ?? ''
                const esRecurrente = e.esRecurrente ?? e.EsRecurrente ?? false
                const regla = e.reglaRecurrencia ?? e.ReglaRecurrencia ?? ''

                return (
                  <div key={e.id ?? e.Id} className="bg-white rounded-2xl border border-[#E7E5E4] p-5 flex items-start justify-between gap-4">
                    <div className="flex gap-4 items-start">
                      <div className="bg-[#FDF0EB] rounded-xl p-3 text-center min-w-14 shrink-0">
                        <p className="text-lg font-semibold text-[#C2714F]">
                          {fi ? new Date(fi).getDate() : '—'}
                        </p>
                        <p className="text-xs text-[#C2714F] uppercase">
                          {fi ? new Date(fi).toLocaleString('es-ES', { month: 'short' }) : ''}
                        </p>
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <p className="font-medium text-[#1C1917]">{e.titulo ?? e.Titulo}</p>
                          {esRecurrente && (
                            <span className="text-xs px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 capitalize">
                              ↻ {regla}
                            </span>
                          )}
                        </div>
                        {(e.descripcion ?? e.Descripcion) && (
                          <p className="text-sm text-[#78716C] mb-1">{e.descripcion ?? e.Descripcion}</p>
                        )}
                        <p className="text-xs text-[#A8A29E]">
                          {fi ? new Date(fi).toLocaleString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''}
                          {' → '}
                          {ff ? new Date(ff).toLocaleString('es-ES', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <button onClick={() => abrirEditarEvento(e)} className="text-xs px-3 py-1.5 rounded-lg border border-[#E7E5E4] text-[#57534E] hover:bg-[#F5F5F4]">Editar</button>
                      <button onClick={() => eliminarEvento(e)} className="text-xs px-3 py-1.5 rounded-lg border border-red-100 text-red-600 hover:bg-red-50">Eliminar</button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* ── TAB TAREAS ── */}
      {tab === 'tareas' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex gap-2">
              {['todos', 'pendiente', 'en_progreso', 'completada'].map(e => (
                <button
                  key={e}
                  onClick={() => setFiltroEstado(e)}
                  className={`text-xs px-3 py-1.5 rounded-lg border transition-colors capitalize
                    ${filtroEstado === e
                      ? 'bg-[#C2714F] text-white border-[#C2714F]'
                      : 'border-[#E7E5E4] text-[#57534E] hover:bg-[#F5F5F4]'}`}
                >
                  {e === 'todos' ? 'Todas' : e === 'en_progreso' ? 'En progreso' : e}
                </button>
              ))}
            </div>
            <button
              onClick={abrirCrearTarea}
              className="bg-[#C2714F] hover:bg-[#A85C3A] text-white text-sm font-medium px-4 py-2 rounded-xl transition-colors"
            >
              + Nueva tarea
            </button>
          </div>

          {tareasFiltradas.length === 0 ? (
            <p className="text-sm text-[#A8A29E]">No hay tareas.</p>
          ) : (
            <div className="space-y-3">
              {tareasFiltradas.map(t => {
                const estado = t.estado ?? t.Estado ?? 'pendiente'
                const fl = t.fechaLimite ?? t.FechaLimite ?? ''
                const empleadoNombre = t.nombreEmpleado ?? t.NombreEmpleado ?? null
                const vencida = estaVencida(t)

                return (
                  <div key={t.id ?? t.Id} className={`bg-white rounded-2xl border p-5 flex items-start justify-between gap-4
                    ${vencida ? 'border-red-200' : 'border-[#E7E5E4]'}`}
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <p className={`font-medium ${estado === 'completada' ? 'line-through text-[#A8A29E]' : 'text-[#1C1917]'}`}>
                          {t.titulo ?? t.Titulo}
                        </p>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${estadoTareaColor[estado]}`}>
                          {estadoTareaLabel[estado]}
                        </span>
                        {vencida && (
                          <span className="text-xs px-2 py-0.5 rounded-full bg-red-50 text-red-600 font-medium">
                            Vencida
                          </span>
                        )}
                      </div>
                      {(t.descripcion ?? t.Descripcion) && (
                        <p className="text-sm text-[#78716C] mb-2">{t.descripcion ?? t.Descripcion}</p>
                      )}
                      <div className="flex gap-4 text-xs text-[#A8A29E]">
                        {fl && (
                          <span>📅 {new Date(fl).toLocaleDateString('es-ES')}</span>
                        )}
                        {empleadoNombre && (
                          <span>👤 {empleadoNombre}</span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col gap-2 shrink-0">
                      {/* Cambio rápido de estado */}
                      {estado !== 'completada' && (
                        <button
                          onClick={() => cambiarEstadoTarea(t, estado === 'pendiente' ? 'en_progreso' : 'completada')}
                          className="text-xs px-3 py-1.5 rounded-lg border border-[#E7E5E4] text-[#57534E] hover:bg-[#F5F5F4] whitespace-nowrap"
                        >
                          {estado === 'pendiente' ? '→ En progreso' : '→ Completada'}
                        </button>
                      )}
                      <button onClick={() => abrirEditarTarea(t)} className="text-xs px-3 py-1.5 rounded-lg border border-[#E7E5E4] text-[#57534E] hover:bg-[#F5F5F4]">Editar</button>
                      <button onClick={() => eliminarTarea(t)} className="text-xs px-3 py-1.5 rounded-lg border border-red-100 text-red-600 hover:bg-red-50">Eliminar</button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {/* Modal evento */}
      {modalEvento && (
        <Modal titulo={seleccionado ? 'Editar evento' : 'Nuevo evento'} onClose={() => setModalEvento(false)}>
          <div className="space-y-3">
            <div>
              <label className="block text-xs text-[#57534E] mb-1">Título *</label>
              <input value={formEvento.titulo} onChange={e => setFormEvento({ ...formEvento, titulo: e.target.value })}
                placeholder="Reunión de equipo, entrega proveedor..."
                className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]" />
            </div>
            <div>
              <label className="block text-xs text-[#57534E] mb-1">Descripción</label>
              <textarea value={formEvento.descripcion} onChange={e => setFormEvento({ ...formEvento, descripcion: e.target.value })}
                rows={2} className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F] resize-none" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#57534E] mb-1">Fecha inicio *</label>
                <input type="datetime-local" value={formEvento.fechaInicio}
                  onChange={e => setFormEvento({ ...formEvento, fechaInicio: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]" />
              </div>
              <div>
                <label className="block text-xs text-[#57534E] mb-1">Fecha fin *</label>
                <input type="datetime-local" value={formEvento.fechaFin}
                  onChange={e => setFormEvento({ ...formEvento, fechaFin: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]" />
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm text-[#57534E] cursor-pointer">
              <input type="checkbox" checked={formEvento.esRecurrente}
                onChange={e => setFormEvento({ ...formEvento, esRecurrente: e.target.checked })} />
              Evento recurrente
            </label>
            {formEvento.esRecurrente && (
              <div>
                <label className="block text-xs text-[#57534E] mb-1">Frecuencia</label>
                <select value={formEvento.reglaRecurrencia}
                  onChange={e => setFormEvento({ ...formEvento, reglaRecurrencia: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]">
                  <option value="">Seleccionar...</option>
                  <option value="diario">Diario</option>
                  <option value="semanal">Semanal</option>
                  <option value="mensual">Mensual</option>
                </select>
              </div>
            )}
            {error && <p className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-xl">{error}</p>}
            <div className="flex gap-3 pt-2">
              <button onClick={() => setModalEvento(false)} className="flex-1 py-2 rounded-xl border border-[#E7E5E4] text-sm text-[#57534E] hover:bg-[#F5F5F4]">Cancelar</button>
              <button onClick={guardarEvento} disabled={guardando} className="flex-1 py-2 rounded-xl bg-[#C2714F] hover:bg-[#A85C3A] text-white text-sm font-medium disabled:opacity-60">
                {guardando ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal tarea */}
      {modalTarea && (
        <Modal titulo={seleccionado ? 'Editar tarea' : 'Nueva tarea'} onClose={() => setModalTarea(false)}>
          <div className="space-y-3">
            <div>
              <label className="block text-xs text-[#57534E] mb-1">Título *</label>
              <input value={formTarea.titulo} onChange={e => setFormTarea({ ...formTarea, titulo: e.target.value })}
                placeholder="Revisar inventario, llamar proveedor..."
                className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]" />
            </div>
            <div>
              <label className="block text-xs text-[#57534E] mb-1">Descripción</label>
              <textarea value={formTarea.descripcion} onChange={e => setFormTarea({ ...formTarea, descripcion: e.target.value })}
                rows={2} className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F] resize-none" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-[#57534E] mb-1">Fecha límite</label>
                <input type="date" value={formTarea.fechaLimite}
                  onChange={e => setFormTarea({ ...formTarea, fechaLimite: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]" />
              </div>
              <div>
                <label className="block text-xs text-[#57534E] mb-1">Asignar a</label>
                <select value={formTarea.empleadoId}
                  onChange={e => setFormTarea({ ...formTarea, empleadoId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#E7E5E4] text-sm focus:outline-none focus:border-[#C2714F]">
                  <option value="">Sin asignar</option>
                  {empleados.map(emp => (
                    <option key={emp.id ?? emp.Id} value={emp.id ?? emp.Id}>
                      {emp.nombre ?? emp.Nombre} {emp.apellidos ?? emp.Apellidos}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            {seleccionado && (
              <div>
                <label className="block text-xs text-[#57534E] mb-1">Estado</label>
                <div className="flex gap-2">
                  {ESTADOS_TAREA.map(e => (
                    <button key={e} onClick={() => setFormTarea({ ...formTarea, estado: e })}
                      className={`flex-1 py-2 rounded-xl text-xs border transition-colors
                        ${formTarea.estado === e ? 'bg-[#C2714F] text-white border-[#C2714F]' : 'border-[#E7E5E4] text-[#57534E] hover:bg-[#F5F5F4]'}`}>
                      {estadoTareaLabel[e]}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {error && <p className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-xl">{error}</p>}
            <div className="flex gap-3 pt-2">
              <button onClick={() => setModalTarea(false)} className="flex-1 py-2 rounded-xl border border-[#E7E5E4] text-sm text-[#57534E] hover:bg-[#F5F5F4]">Cancelar</button>
              <button onClick={guardarTarea} disabled={guardando} className="flex-1 py-2 rounded-xl bg-[#C2714F] hover:bg-[#A85C3A] text-white text-sm font-medium disabled:opacity-60">
                {guardando ? 'Guardando...' : 'Guardar'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}