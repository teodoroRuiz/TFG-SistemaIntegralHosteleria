const BASE_URL = 'http://localhost:5217/api'


function getToken() {
  return localStorage.getItem('token')
}

async function request(endpoint, options = {}) {
  const token = getToken()

  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
    ...options,
  }

  const res = await fetch(`${BASE_URL}${endpoint}`, config)

  if (res.status === 401) {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    window.location.reload()
  }

  const data = await res.json().catch(() => null)

  if (!res.ok) {
    throw new Error(data?.mensaje || data?.message || 'Error en la petición')
  }

  return data
}

export const api = {
  get: (endpoint) => request(endpoint),
  post: (endpoint, body) => request(endpoint, { method: 'POST', body: JSON.stringify(body) }),
  put: (endpoint, body) => request(endpoint, { method: 'PUT', body: JSON.stringify(body) }),
  delete: (endpoint) => request(endpoint, { method: 'DELETE' }),
}

// Auth
export const authService = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  register: (data) => api.post('/auth/register', data),
  me: () => api.get('/auth/me'),
  seleccionarNegocio: (negocioId) => api.post('/auth/seleccionar-negocio', negocioId),
}

// Negocios
export const negociosService = {
  misNegocios: () => api.get('/negocios/mis-negocios'),
  crear: (data) => api.post('/negocios', data),
  update: (id, data) => api.put(`/negocios/${id}`, data),
  delete: (id) => api.delete(`/negocios/${id}`),
}

// Artículos
export const articulosService = {
  getAll: () => api.get('/articulos'),
  getById: (id) => api.get(`/articulos/${id}`),
  create: (data) => api.post('/articulos', data),
  update: (id, data) => api.put(`/articulos/${id}`, data),
  delete: (id) => api.delete(`/articulos/${id}`),
  stockBajo: () => api.get('/articulos/stock-bajo'),
  reposicion: () => api.get('/articulos/reposicion'),
}

// Movimientos inventario
export const movimientosService = {
  getAll: () => api.get('/movimientosinventario'),
  getByArticulo: (id) => api.get(`/movimientosinventario/articulo/${id}`),
  create: (data) => api.post('/movimientosinventario', data),
}

// Proveedores
export const proveedoresService = {
  getAll: () => api.get('/proveedores'),
  getById: (id) => api.get(`/proveedores/${id}`),
  create: (data) => api.post('/proveedores', data),
  update: (id, data) => api.put(`/proveedores/${id}`, data),
  delete: (id) => api.delete(`/proveedores/${id}`),
  historialCompras: (id) => api.get(`/proveedores/${id}/historial-compras`),
}

// Artículo-Proveedor
export const articuloProveedorService = {
  getAll: () => api.get('/articulosproveedor'),
  getByArticulo: (id) => api.get(`/articulosproveedor/articulo/${id}`),
  getByProveedor: (id) => api.get(`/articulosproveedor/proveedor/${id}`),
  create: (data) => api.post('/articulosproveedor', data),
  delete: (id) => api.delete(`/articulosproveedor/${id}`),
}

// Facturas
export const facturasService = {
  getAll: () => api.get('/facturas'),
  getById: (id) => api.get(`/facturas/${id}`),
  create: (data) => api.post('/facturas', data),
  update: (id, data) => api.put(`/facturas/${id}`, data),
  delete: (id) => api.delete(`/facturas/${id}`),
  proximasVencer: (dias = 7) => api.get(`/facturas/proximas-vencer?dias=${dias}`),
  resumenIva: () => api.get('/facturas/resumen-iva'),
  exportarCsv: () => `${BASE_URL}/facturas/exportar-csv`,
  getDocumentoUrl: (id) => `${BASE_URL}/facturas/${id}/documento`,
  subirDocumento: async (id, archivo) => {
    const token = getToken()
    const fd = new FormData()
    fd.append('archivo', archivo)
    const res = await fetch(`${BASE_URL}/facturas/${id}/documento`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: fd,
    })
    const data = await res.json().catch(() => null)
    if (!res.ok) throw new Error(data?.mensaje || data?.message || 'Error al subir documento')
    return data
  },
}

// Empleados
export const empleadosService = {
  getAll: () => api.get('/empleados'),
  getById: (id) => api.get(`/empleados/${id}`),
  create: (data) => api.post('/empleados', data),
  update: (id, data) => api.put(`/empleados/${id}`, data),
  delete: (id) => api.delete(`/empleados/${id}`),
  getFotoUrl: (id) => `${BASE_URL}/empleados/${id}/foto`,
  subirFoto: async (id, archivo) => {
    const token = getToken()
    const fd = new FormData()
    fd.append('archivo', archivo)
    const res = await fetch(`${BASE_URL}/empleados/${id}/foto`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: fd,
    })
    const data = await res.json().catch(() => null)
    if (!res.ok) throw new Error(data?.mensaje || data?.message || 'Error al subir foto')
    return data
  },
}

// Turnos
export const turnosService = {
  getAll: (params = '') => api.get(`/turnos${params}`),
  create: (data) => api.post('/turnos', data),
  update: (id, data) => api.put(`/turnos/${id}`, data),
  delete: (id) => api.delete(`/turnos/${id}`),
  sinAsignar: () => api.get('/turnos/sin-asignar'),
}

// Disponibilidad
export const disponibilidadService = {
  getByEmpleado: (id) => api.get(`/disponibilidad/empleado/${id}`),
  create: (data) => api.post('/disponibilidad', data),
  delete: (id) => api.delete(`/disponibilidad/${id}`),
}

// Eventos
export const eventosService = {
  getAll: (params = '') => api.get(`/eventos${params}`),
  getById: (id) => api.get(`/eventos/${id}`),
  create: (data) => api.post('/eventos', data),
  update: (id, data) => api.put(`/eventos/${id}`, data),
  delete: (id) => api.delete(`/eventos/${id}`),
}

// Tareas
export const tareasService = {
  getAll: (params = '') => api.get(`/tareas${params}`),
  getById: (id) => api.get(`/tareas/${id}`),
  create: (data) => api.post('/tareas', data),
  update: (id, data) => api.put(`/tareas/${id}`, data),
  delete: (id) => api.delete(`/tareas/${id}`),
}

// Notificaciones
export const notificacionesService = {
  getAll: (soloNoLeidas = false) =>
    api.get(`/notificaciones${soloNoLeidas ? '?soloNoLeidas=true' : ''}`),
  marcarLeida: (id) => api.put(`/notificaciones/${id}/leer`),
  marcarTodasLeidas: () => api.put('/notificaciones/leer-todas'),
  generar: () => api.post('/notificaciones/generar'),
  delete: (id) => api.delete(`/notificaciones/${id}`),
}

// Estadísticas
export const estadisticasService = {
  dashboard: () => api.get('/estadisticas/dashboard'),
  gastosPorPeriodo: (params = '') => api.get(`/estadisticas/gastos-por-periodo${params}`),
  comparativoMensual: (meses = 12) => api.get(`/estadisticas/comparativo-mensual?meses=${meses}`),
  gastosPorCategoria: () => api.get('/estadisticas/gastos-por-categoria'),
  gastosPorProveedor: () => api.get('/estadisticas/gastos-por-proveedor'),
  alertasTendencia: () => api.get('/estadisticas/alertas-tendencia'),
  consumoMedio: () => api.get('/estadisticas/consumo-medio'),
  valoracionStock: () => api.get('/estadisticas/valoracion-stock'),
}
// Chat interno
export const chatService = {
  getMensajes: (desde) => api.get(`/chat${desde ? `?desde=${encodeURIComponent(desde)}` : ''}`),
  enviar: (texto) => api.post('/chat', { texto }),
  eliminar: (id) => api.delete(`/chat/${id}`),
}