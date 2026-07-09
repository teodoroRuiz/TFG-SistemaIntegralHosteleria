import { useEffect, useState } from 'react'
import Layout from './components/Layout'
import Landing from './pages/Landing'
import Login from './pages/Login'
import SelectorNegocio from './pages/SelectorNegocio'
import { negociosService } from './services/api'

export default function App() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [mostrarLogin, setMostrarLogin] = useState(false)
  const [authPendienteNegocio, setAuthPendienteNegocio] = useState(null)
  const [cambiandoNegocio, setCambiandoNegocio] = useState(false)
  const [negociosParaCambio, setNegociosParaCambio] = useState([])

  useEffect(() => {
    const savedUser = localStorage.getItem('user')
    const token = localStorage.getItem('token')
    if (savedUser && token) {
      setUser(JSON.parse(savedUser))
    }
    setLoading(false)
  }, [])

  const handleLogin = (userData, token) => {
    localStorage.setItem('token', token)
    localStorage.setItem('user', JSON.stringify(userData))
    setAuthPendienteNegocio(null)
    setMostrarLogin(false)
    setUser(userData)
  }

  const handleNecesitaNegocio = (data) => {
    // Token provisional (sin negocioId) para poder llamar a /api/negocios y /api/auth/seleccionar-negocio
    localStorage.setItem('token', data.token)
    setAuthPendienteNegocio(data)
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setAuthPendienteNegocio(null)
    setMostrarLogin(false)
    setUser(null)
  }

  const handleAbrirCambioNegocio = async () => {
    const negocios = await negociosService.misNegocios()
    setNegociosParaCambio(negocios)
    setCambiandoNegocio(true)
  }

  const handleCambioNegocioResuelto = (userData, token) => {
    // Cambia el negocio activo sin cerrar sesión: recargamos para que todas
    // las páginas vuelvan a pedir sus datos ya filtrados por el nuevo negocio.
    localStorage.setItem('token', token)
    localStorage.setItem('user', JSON.stringify(userData))
    window.location.reload()
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAFAF7]">
        <p className="text-[#78716C]">Cargando...</p>
      </div>
    )
  }

  if (authPendienteNegocio) {
    return (
      <SelectorNegocio
        data={authPendienteNegocio}
        onResuelto={handleLogin}
        onCancelar={handleLogout}
      />
    )
  }

  if (!user) {
    if (!mostrarLogin) {
      return <Landing onEntrar={() => setMostrarLogin(true)} />
    }
    return (
      <Login
        onLogin={handleLogin}
        onNecesitaNegocio={handleNecesitaNegocio}
        onVolver={() => setMostrarLogin(false)}
      />
    )
  }

  if (cambiandoNegocio) {
    return (
      <SelectorNegocio
        data={{ negocios: negociosParaCambio }}
        onResuelto={handleCambioNegocioResuelto}
        onCancelar={() => setCambiandoNegocio(false)}
        textoCancelar="Volver"
      />
    )
  }

  return (
    <Layout
      user={user}
      onLogout={handleLogout}
      onCambiarNegocio={user.role === 'Propietario' ? handleAbrirCambioNegocio : undefined}
    />
  )
}
