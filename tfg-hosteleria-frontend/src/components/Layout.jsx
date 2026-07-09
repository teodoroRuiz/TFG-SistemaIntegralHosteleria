import { useState } from 'react'
import Agenda from '../pages/Agenda'
import Dashboard from '../pages/Dashboard'
import Estadisticas from '../pages/Estadisticas'
import Facturas from '../pages/Facturas'
import Inventario from '../pages/Inventario'
import Notificaciones from '../pages/Notificaciones'
import Personal from '../pages/Personal'
import Proveedores from '../pages/Proveedores'

const MENU = [
  { key: 'dashboard',      label: 'Dashboard',       icon: '▦' },
  { key: 'inventario',     label: 'Inventario',       icon: '📦' },
  { key: 'proveedores',    label: 'Proveedores',      icon: '🏭' },
  { key: 'facturas',       label: 'Facturas',         icon: '🧾' },
  { key: 'estadisticas',   label: 'Estadísticas',     icon: '📊' },
  { key: 'personal',       label: 'Personal',         icon: '👥' },
  { key: 'agenda',         label: 'Agenda',           icon: '📅' },
  { key: 'notificaciones', label: 'Notificaciones',   icon: '🔔' },
]

const PAGES = {
  dashboard:      Dashboard,
  inventario:     Inventario,
  proveedores:    Proveedores,
  facturas:       Facturas,
  estadisticas:   Estadisticas,
  personal:       Personal,
  agenda:         Agenda,
  notificaciones: Notificaciones,
}

const ROLE_LABELS = {
  Propietario: { label: 'Propietario', color: 'bg-[#FEF3C7] text-[#92400E]' },
  Encargado:   { label: 'Encargado',   color: 'bg-[#E0F2FE] text-[#0369A1]' },
  Empleado:    { label: 'Empleado',    color: 'bg-[#F0FDF4] text-[#166534]' },
}

const MENU_POR_ROL = {
  Propietario: ['dashboard', 'inventario', 'proveedores', 'facturas', 'estadisticas', 'personal', 'agenda', 'notificaciones'],
  Encargado:   ['dashboard', 'inventario', 'proveedores', 'facturas', 'estadisticas', 'personal', 'agenda', 'notificaciones'],
  Empleado:    ['agenda', 'personal', 'notificaciones'],
}

// Módulos que cada rol puede VER pero no acceder (aparecen bloqueados en el menú)
const MENU_BLOQUEADO_POR_ROL = {
  Propietario: [],
  Encargado:   [],
  Empleado:    ['dashboard', 'inventario', 'proveedores', 'facturas', 'estadisticas'],
}

export default function Layout({ user, onLogout, onCambiarNegocio }) {
  const paginasPermitidas = MENU_POR_ROL[user.role] || ['dashboard']
  const paginasBloqueadas = MENU_BLOQUEADO_POR_ROL[user.role] || []

  const [activePage, setActivePage] = useState(paginasPermitidas[0] || 'dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(true)

  const safeNavigate = (page) => {
    if (paginasPermitidas.includes(page)) setActivePage(page)
  }

  const PageComponent = PAGES[activePage]
  const roleInfo = ROLE_LABELS[user.role] || { label: user.role, color: 'bg-gray-100 text-gray-700' }

  return (
    <div className="min-h-screen bg-[#FAFAF7] flex">
      <aside className={`${sidebarOpen ? 'w-56' : 'w-16'} bg-white border-r border-[#E7E5E4] flex flex-col transition-all duration-200 shrink-0`}>
        <div className="flex items-center gap-3 px-4 py-5 border-b border-[#E7E5E4]">
          <div className="w-8 h-8 bg-[#C2714F] rounded-lg flex items-center justify-center shrink-0">
            <span className="text-white text-sm">🍽</span>
          </div>
          {sidebarOpen && (
            <span className="font-semibold text-[#1C1917] text-sm truncate">GesHostelería</span>
          )}
        </div>
        <nav className="flex-1 py-4 space-y-1 px-2 overflow-y-auto">
          {MENU.map((item) => {
            const bloqueado = paginasBloqueadas.includes(item.key)
            const activo = activePage === item.key
            return (
              <button
                key={item.key}
                onClick={() => !bloqueado && setActivePage(item.key)}
                title={bloqueado ? 'Sin acceso con tu rol' : item.label}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors
                  ${bloqueado
                    ? 'text-[#C8C4C0] cursor-not-allowed opacity-50'
                    : activo
                      ? 'bg-[#FDF0EB] text-[#C2714F] font-medium'
                      : 'text-[#57534E] hover:bg-[#F5F5F4]'
                  }`}
              >
                <span className={`text-base shrink-0 ${bloqueado ? 'grayscale' : ''}`}>{item.icon}</span>
                {sidebarOpen && (
                  <span className="truncate flex-1 text-left">{item.label}</span>
                )}
                {sidebarOpen && bloqueado && (
                  <span className="text-xs text-[#C8C4C0]">🔒</span>
                )}
              </button>
            )
          })}
        </nav>
        {sidebarOpen && (
          <div className="p-4 border-t border-[#E7E5E4]">
            <div className="mb-2">
              <p className="text-sm font-medium text-[#1C1917] truncate">{user.name}</p>
              <span className={`text-xs px-2 py-0.5 rounded-full ${roleInfo.color}`}>
                {roleInfo.label}
              </span>
            </div>
            {onCambiarNegocio && (
              <button
                onClick={onCambiarNegocio}
                className="w-full text-left text-xs text-[#A8A29E] hover:text-[#C2714F] transition-colors mt-1"
              >
                Cambiar de negocio
              </button>
            )}
            <button
              onClick={onLogout}
              className="w-full text-left text-xs text-[#A8A29E] hover:text-[#C2714F] transition-colors mt-1"
            >
              Cerrar sesión
            </button>
          </div>
        )}
      </aside>
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-[#E7E5E4] px-6 py-4 flex items-center gap-4">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="text-[#78716C] hover:text-[#1C1917] transition-colors"
          >
            ☰
          </button>
          <h1 className="text-base font-medium text-[#1C1917]">
            {MENU.find(m => m.key === activePage)?.label}
          </h1>
        </header>
        <main className="flex-1 p-6 overflow-auto">
          <PageComponent user={user} onNavigate={safeNavigate} />
        </main>
      </div>
    </div>
  )
}