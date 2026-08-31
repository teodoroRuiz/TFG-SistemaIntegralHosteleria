import { useEffect, useState } from 'react'
import Layout from './components/Layout'
import Landing from './pages/Landing'
import Login from './pages/Login'
import Register from './pages/Register'
import SelectorNegocio from './pages/SelectorNegocio'
import { negociosService } from './services/api'

export default function App() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [vista, setVista] = useState('landing') // 'landing' | 'login' | 'registro'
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
    setVista('landing')
    setUser(userData)
  }

  const handleNecesitaNegocio = (data) => {
    localStorage.setItem('token', data.token)
    setAuthPendienteNegocio(data)
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setAuthPendienteNegocio(null)
    setVista('landing')
    setUser(null)
  }

  const handleAbrirCambioNegocio = async () => {
    const negocios = await negociosService.misNegocios()
    setNegociosParaCambio(negocios)
    setCambiandoNegocio(true)
  }

  const handleCambioNegocioResuelto = (userData, token) => {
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
    if (vista === 'registro') {
      return (
        <Register
          onRegistrado={handleNecesitaNegocio}
          onIrALogin={() => setVista('login')}
          onVolver={() => setVista('landing')}
        />
      )
    }
    if (vista === 'login') {
      return (
        <Login
          onLogin={handleLogin}
          onNecesitaNegocio={handleNecesitaNegocio}
          onIrARegistro={() => setVista('registro')}
          onVolver={() => setVista('landing')}
        />
      )
    }
    return <Landing onEntrar={() => setVista('login')} />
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
