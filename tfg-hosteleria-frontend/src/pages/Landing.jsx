const CARACTERISTICAS = [
  { icon: '📦', titulo: 'Inventario', texto: 'Controla stock, movimientos y alertas de reposición en tiempo real.', bg: '#FAEEDA' },
  { icon: '🏭', titulo: 'Proveedores', texto: 'Gestiona proveedores, precios y valoraciones desde un mismo sitio.', bg: '#E6F1FB' },
  { icon: '🧾', titulo: 'Facturas', texto: 'Registra, adjunta y exporta tus facturas sin perder ni un papel.', bg: '#EAF3DE' },
  { icon: '👥', titulo: 'Personal', texto: 'Turnos, disponibilidad y equipo organizados de un vistazo.', bg: '#FBEAF0' },
  { icon: '📅', titulo: 'Agenda', texto: 'Eventos y tareas del negocio, con recordatorios automáticos.', bg: '#E1F5EE' },
  { icon: '📊', titulo: 'Estadísticas', texto: 'Gastos, consumo y tendencias para decidir con datos reales.', bg: '#EEEDFE' },
]

export default function Landing({ onEntrar }) {
  return (
    <div className="min-h-screen bg-[#FAFAF7] flex flex-col">
      <div className="bg-[#2B211C]">
        <header className="flex items-center justify-between px-6 md:px-12 py-6 max-w-6xl mx-auto w-full">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-[#E8935F] rounded-xl flex items-center justify-center shrink-0">
              <span className="text-[#2B211C] text-base">🍽</span>
            </div>
            <span className="font-semibold text-[#FAF3EE]">GesHostelería</span>
          </div>
          <button
            onClick={onEntrar}
            className="bg-[#C2714F] hover:bg-[#A85C3A] text-white text-sm font-medium px-5 py-2.5 rounded-xl transition-colors"
          >
            Iniciar sesión
          </button>
        </header>

        <div className="text-center max-w-2xl mx-auto px-6 pb-20 pt-6">
          <h1 className="text-3xl md:text-4xl font-semibold text-[#FAF3EE] leading-tight">
            La gestión de tu bar o restaurante, sin papeles ni bolis
          </h1>
          <p className="text-[#B8ACA3] text-base mt-4">
            Todo lo que hay detrás de la barra —stock, proveedores, facturas, personal, agenda
            y estadísticas— en un solo sistema, sencillo e intuitivo.
          </p>
          <button
            onClick={onEntrar}
            className="bg-[#C2714F] hover:bg-[#A85C3A] text-white font-medium px-8 py-3 rounded-xl transition-colors mt-8"
          >
            Iniciar sesión
          </button>
        </div>
      </div>

      <main className="flex-1 px-6 md:px-12 py-12 -mt-10">
        <div className="max-w-5xl mx-auto w-full">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {CARACTERISTICAS.map((c) => (
              <div
                key={c.titulo}
                className="bg-white rounded-2xl border border-[#E7E5E4] p-6"
              >
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center text-xl"
                  style={{ backgroundColor: c.bg }}
                >
                  {c.icon}
                </div>
                <h3 className="text-sm font-semibold text-[#1C1917] mt-3">{c.titulo}</h3>
                <p className="text-sm text-[#78716C] mt-1.5">{c.texto}</p>
              </div>
            ))}
          </div>
        </div>
      </main>

      <footer className="text-center text-xs text-[#A8A29E] py-6">
        TFG — Gestión Integral de Hostelería
      </footer>
    </div>
  )
}
