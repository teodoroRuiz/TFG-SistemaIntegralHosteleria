import { useState } from 'react'
import { authService, negociosService } from '../services/api'

const COLORES_NEGOCIO = ['#FAEEDA', '#E6F1FB', '#EAF3DE', '#FBEAF0', '#E1F5EE', '#EEEDFE']

export default function SelectorNegocio({ data, onResuelto, onCancelar, textoCancelar = 'Cerrar sesión' }) {
  const [negocios, setNegocios] = useState(data.negocios || [])
  const [modo, setModo] = useState(negocios.length === 0 ? 'crear' : 'lista')
  const [nombre, setNombre] = useState('')
  const [tipo, setTipo] = useState('')
  const [direccion, setDireccion] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const entrarEnNegocio = async (negocioId) => {
    setError('')
    setLoading(true)
    try {
      const final = await authService.seleccionarNegocio(negocioId)
      onResuelto(
        { id: final.id, name: final.name, email: final.email, role: final.role },
        final.token
      )
    } catch (err) {
      setError(err.message || 'No se pudo acceder al negocio seleccionado.')
      setLoading(false)
    }
  }

  const handleCrear = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const creado = await negociosService.create({ nombre, tipo, direccion })
      setNegocios((prev) => [...prev, creado])
      await entrarEnNegocio(creado.id)
    } catch (err) {
      setError(err.message || 'No se pudo crear el negocio.')
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#2B211C] flex items-center justify-center px-4">
      <div className="w-full max-w-md">

        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-[#E8935F] rounded-2xl mb-4">
            <span className="text-[#2B211C] text-2xl">🏪</span>
          </div>
          <h1 className="text-2xl font-semibold text-[#FAF3EE]">
            {modo === 'crear' ? 'Crea tu negocio' : 'Elige un negocio'}
          </h1>
          <p className="text-[#B8ACA3] text-sm mt-1">
            {modo === 'crear'
              ? 'Todavía no tienes ningún negocio dado de alta.'
              : 'Tienes varios negocios asociados a tu cuenta.'}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E7E5E4] p-8 shadow-sm">
          {modo === 'lista' && (
            <div className="space-y-3">
              {negocios.map((n, i) => (
                <button
                  key={n.id}
                  onClick={() => entrarEnNegocio(n.id)}
                  disabled={loading}
                  className="w-full flex items-center gap-3 text-left px-4 py-3.5 rounded-xl border border-[#E7E5E4] hover:border-[#C2714F] hover:bg-[#FDF0EB] transition-colors disabled:opacity-60"
                >
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center text-lg shrink-0"
                    style={{ backgroundColor: COLORES_NEGOCIO[i % COLORES_NEGOCIO.length] }}
                  >
                    🏪
                  </div>
                  <div>
                    <p className="text-sm font-medium text-[#1C1917]">{n.nombre}</p>
                    {n.tipo && <p className="text-xs text-[#78716C] mt-0.5">{n.tipo}</p>}
                  </div>
                </button>
              ))}

              {error && (
                <p className="text-sm text-red-600 bg-red-50 px-4 py-2.5 rounded-xl">
                  {error}
                </p>
              )}

              <button
                onClick={() => { setModo('crear'); setError('') }}
                className="w-full text-center text-sm text-[#C2714F] hover:text-[#A85C3A] transition-colors mt-2"
              >
                + Crear otro negocio
              </button>
            </div>
          )}

          {modo === 'crear' && (
            <form onSubmit={handleCrear} className="space-y-4">
              <div>
                <label className="block text-sm text-[#57534E] mb-1.5">
                  Nombre del negocio
                </label>
                <input
                  type="text"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder="Bar El Rincón"
                  required
                  className="w-full px-4 py-2.5 rounded-xl border border-[#E7E5E4] bg-[#FAFAF7] text-[#1C1917] text-sm focus:outline-none focus:border-[#C2714F] transition-colors"
                />
              </div>

              <div>
                <label className="block text-sm text-[#57534E] mb-1.5">
                  Tipo de negocio
                </label>
                <input
                  type="text"
                  value={tipo}
                  onChange={(e) => setTipo(e.target.value)}
                  placeholder="Bar, restaurante, cafetería..."
                  className="w-full px-4 py-2.5 rounded-xl border border-[#E7E5E4] bg-[#FAFAF7] text-[#1C1917] text-sm focus:outline-none focus:border-[#C2714F] transition-colors"
                />
              </div>

              <div>
                <label className="block text-sm text-[#57534E] mb-1.5">
                  Dirección
                </label>
                <input
                  type="text"
                  value={direccion}
                  onChange={(e) => setDireccion(e.target.value)}
                  placeholder="Calle Ejemplo, 12"
                  className="w-full px-4 py-2.5 rounded-xl border border-[#E7E5E4] bg-[#FAFAF7] text-[#1C1917] text-sm focus:outline-none focus:border-[#C2714F] transition-colors"
                />
              </div>

              {error && (
                <p className="text-sm text-red-600 bg-red-50 px-4 py-2.5 rounded-xl">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-[#C2714F] hover:bg-[#A85C3A] text-white font-medium text-base py-3 rounded-xl transition-colors disabled:opacity-60 mt-2"
              >
                {loading ? 'Creando...' : 'Crear negocio y entrar'}
              </button>

              {negocios.length > 0 && (
                <button
                  type="button"
                  onClick={() => { setModo('lista'); setError('') }}
                  className="w-full text-center text-sm text-[#78716C] hover:text-[#1C1917] transition-colors"
                >
                  Volver a mis negocios
                </button>
              )}
            </form>
          )}
        </div>

        <button
          onClick={onCancelar}
          className="w-full text-center text-xs text-[#B8ACA3] hover:text-[#E8935F] transition-colors mt-6"
        >
          {textoCancelar}
        </button>
      </div>
    </div>
  )
}
