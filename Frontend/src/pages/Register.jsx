import { useState } from 'react'
import { authService } from '../services/api'

export default function Register({ onRegistrado, onIrALogin, onVolver }) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmarPassword, setConfirmarPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (password !== confirmarPassword) {
      setError('Las contraseñas no coinciden.')
      return
    }

    setLoading(true)

    try {
      const data = await authService.register({ name, email, password })
      onRegistrado(data)
    } catch (err) {
      setError(err.message || 'No se pudo crear la cuenta.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#2B211C] flex items-center justify-center px-4">
      <div className="w-full max-w-md">

        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-[#E8935F] rounded-2xl mb-4">
            <span className="text-[#2B211C] text-2xl">🍽</span>
          </div>
          <h1 className="text-2xl font-semibold text-[#FAF3EE]">TrasBarra</h1>
          <p className="text-[#B8ACA3] text-sm mt-1">Crea tu cuenta de propietario</p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E7E5E4] p-8 shadow-sm">
          <h2 className="text-lg font-medium text-[#1C1917] mb-6">Crear cuenta</h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm text-[#57534E] mb-1.5">
                Nombre
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Tu nombre"
                required
                className="w-full px-4 py-2.5 rounded-xl border border-[#E7E5E4] bg-[#FAFAF7] text-[#1C1917] text-sm focus:outline-none focus:border-[#C2714F] transition-colors"
              />
            </div>

            <div>
              <label className="block text-sm text-[#57534E] mb-1.5">
                Correo electrónico
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="tu@correo.com"
                required
                className="w-full px-4 py-2.5 rounded-xl border border-[#E7E5E4] bg-[#FAFAF7] text-[#1C1917] text-sm focus:outline-none focus:border-[#C2714F] transition-colors"
              />
            </div>

            <div>
              <label className="block text-sm text-[#57534E] mb-1.5">
                Contraseña
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                minLength={6}
                className="w-full px-4 py-2.5 rounded-xl border border-[#E7E5E4] bg-[#FAFAF7] text-[#1C1917] text-sm focus:outline-none focus:border-[#C2714F] transition-colors"
              />
            </div>

            <div>
              <label className="block text-sm text-[#57534E] mb-1.5">
                Confirmar contraseña
              </label>
              <input
                type="password"
                value={confirmarPassword}
                onChange={(e) => setConfirmarPassword(e.target.value)}
                placeholder="••••••••"
                required
                minLength={6}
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
              {loading ? 'Creando cuenta...' : 'Crear cuenta'}
            </button>
          </form>

          <button
            onClick={onIrALogin}
            className="w-full text-center text-sm text-[#78716C] hover:text-[#1C1917] transition-colors mt-4"
          >
            ¿Ya tienes cuenta? Inicia sesión
          </button>
        </div>

        {onVolver && (
          <button
            onClick={onVolver}
            className="w-full text-center text-xs text-[#B8ACA3] hover:text-[#E8935F] transition-colors mt-6"
          >
            ← Volver
          </button>
        )}

        <p className="text-center text-xs text-[#8A7D73] mt-4">
          TFG — Sistema Integral de Gestión para Negocios de Hostelería Orientado al Propietario
        </p>
      </div>
    </div>
  )
}
