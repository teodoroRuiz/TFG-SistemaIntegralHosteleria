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
  { key: 'dashboard',      label: 'Dashboard',       icon: '▦', color: '#E8935F' },
  { key: 'inventario',     label: 'Inventario',       icon: '📦', color: '#EF9F27' },
  { key: 'proveedores',    label: 'Proveedores',      icon: '🏭', color: '#4C9BE8' },
  { key: 'facturas',       label: 'Facturas',         icon: '🧾', color: '#7AC142' },
  { key: 'estadisticas',   label: 'Estadísticas',     icon: '📊', color: '#A594F5' },
  { key: 'personal',       label: 'Personal',         icon: '👥', color: '#E86BA0' },
  { key: 'agenda',         label: 'Agenda',           icon: '📅', color: '#3FC1A6' },
  { key: 'notificaciones', label: 'Notificaciones',   icon: '🔔', color: '#EF6B65' },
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
      <aside
        style={{ width: sidebarOpen ? '240px' : '72px' }}
        className="bg-[#2B211C] flex flex-col transition-all duration-200 shrink-0"
      >
        <div className="flex items-center gap-3 px-4 py-5 border-b border-white/10">
          <div className="w-10 h-10 bg-[#E8935F] rounded-xl flex items-center justify-center shrink-0">
            <span className="text-[#2B211C] text-lg">🍽</span>
          </div>
          {sidebarOpen && (
            <span className="font-semibold text-[#FAF3EE] text-base truncate">GesHostelería</span>
          )}
        </div>
        <nav className="flex-1 py-4 space-y-1.5 px-3 overflow-y-auto">
          {MENU.map((item) => {
            const bloqueado = paginasBloqueadas.includes(item.key)
            const activo = activePage === item.key
            return (
              <button
                key={item.key}
                onClick={() => !bloqueado && setActivePage(item.key)}
                title={bloqueado ? 'Sin acceso con tu rol' : item.label}
                className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm transition-colors
                  ${bloqueado
                    ? 'text-[#6B5F57] cursor-not-allowed opacity-60'
                    : activo
                      ? 'bg-white/10 text-[#FAF3EE] font-medium'
                      : 'text-[#B8ACA3] hover:bg-white/5 hover:text-[#FAF3EE]'
                  }`}
              >
                <span
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-base shrink-0"
                  style={{ backgroundColor: bloqueado ? 'transparent' : activo ? `${item.color}26` : 'transparent' }}
                >
                  <span className={bloqueado ? 'grayscale' : ''}>{item.icon}</span>
                </span>
                {sidebarOpen && (
                  <span className="truncate flex-1 text-left">{item.label}</span>
                )}
                {sidebarOpen && bloqueado && (
                  <span className="text-xs text-[#6B5F57]">🔒</span>
                )}
              </button>
            )
          })}
        </nav>
        <div className="p-3 border-t border-white/10">
          {sidebarOpen && (
            <div className="px-2 pb-3 mb-1">
              <p className="text-sm font-medium text-[#FAF3EE] truncate">{user.name}</p>
              <span className={`text-xs px-2 py-0.5 rounded-full ${roleInfo.color}`}>
                {roleInfo.label}
              </span>
            </div>
          )}
          <div className="space-y-1.5">
            {onCambiarNegocio && (
              <button
                onClick={onCambiarNegocio}
                title="Cambiar de negocio"
                className={`w-full flex items-center gap-3 rounded-xl text-sm font-medium text-[#FAF3EE] bg-white/5 hover:bg-white/10 transition-colors
                  ${sidebarOpen ? 'px-3 py-2.5' : 'justify-center py-2'}`}
              >
                <span className="w-8 h-8 rounded-lg bg-[#E8935F]/20 flex items-center justify-center text-base shrink-0">🔄</span>
                {sidebarOpen && <span className="truncate">Cambiar de negocio</span>}
              </button>
            )}
            <button
              onClick={onLogout}
              title="Cerrar sesión"
              className={`w-full flex items-center gap-3 rounded-xl text-sm font-medium text-[#FAF3EE] bg-white/5 hover:bg-[#E24B4A]/20 transition-colors
                ${sidebarOpen ? 'px-3 py-2.5' : 'justify-center py-2'}`}
            >
              <span className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-base shrink-0">🚪</span>
              {sidebarOpen && <span className="truncate">Cerrar sesión</span>}
            </button>
          </div>
        </div>
      </aside>
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-[#E7E5E4] px-6 py-4 flex items-center gap-4">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="w-9 h-9 flex items-center justify-center rounded-lg text-[#78716C] hover:bg-[#F5F5F4] hover:text-[#1C1917] transition-colors text-lg"
          >
            ☰
          </button>
          <h1 className="text-lg font-semibold text-[#1C1917]">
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