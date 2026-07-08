import { useEffect, useState } from 'react'
import Layout from './components/Layout'
import Login from './pages/Login'
import SelectorNegocio from './pages/SelectorNegocio'

export default function App() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [authPendienteNegocio, setAuthPendienteNegocio] = useState(null)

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
    setUser(null)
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
    return <Login onLogin={handleLogin} onNecesitaNegocio={handleNecesitaNegocio} />
  }

  return <Layout user={user} onLogout={handleLogout} />
}
