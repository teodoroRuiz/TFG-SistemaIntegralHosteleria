# Inventario técnico — TrasBarra (para Anexo II, Documento de Análisis)

Generado a partir de una lectura directa del código fuente en `tfg-claude` (commit `8f8d8da`). Todo lo descrito aquí refleja el comportamiento real implementado, no un diseño teórico.

---

## 1. Entidades / Modelos (backend, `Models/`)

Convención común a casi todas las entidades: `Id` (PK autonumérica), `FechaCreacion` (`DateTime`, default `DateTime.UtcNow`), y `NegocioId` (`int?`, FK a `Negocio` con `OnDelete(Cascade)`, ver sección 5) para el aislamiento multi-negocio. Se indica solo cuando una entidad se aparta de este patrón.

### Negocio
| Propiedad | Tipo |
|---|---|
| Id | int |
| Nombre | string |
| Tipo | string? |
| Direccion | string? |
| PropietarioId | int |
| Propietario | User? (navigation) |
| Activo | bool (default true) |
| FechaCreacion | DateTime |

- No tiene `NegocioId` (es la raíz del árbol multi-negocio).
- FK `PropietarioId → User`, `OnDelete(Restrict)` (no se puede borrar un usuario que sigue siendo propietario de un negocio).
- Sin DataAnnotations. Validación manual: el borrado es lógico (`Activo = false`), no físico (ver `NegociosController.EliminarNegocio`).

### UsuarioNegocio
| Propiedad | Tipo |
|---|---|
| Id | int |
| UserId | int |
| User | User? |
| NegocioId | int |
| Negocio | Negocio? |
| FechaAsignacion | DateTime |

- Tabla puente para Encargado/Empleado ↔ Negocio (relación N:M en la práctica, aunque hoy cada usuario no-propietario solo tiene una fila).
- FK `UserId → User` y `NegocioId → Negocio`, ambas `OnDelete(Cascade)`.
- Índice único compuesto `(UserId, NegocioId)` — regla de negocio real: un usuario no puede estar asignado dos veces al mismo negocio.

### User
| Propiedad | Tipo |
|---|---|
| Id | int |
| Name | string, `[Required][MaxLength(100)]` |
| Email | string, `[Required][EmailAddress][MaxLength(150)]` |
| PasswordHash | string, `[Required]` |
| Role | string, `[Required][MaxLength(20)]`, default `Roles.Empleado` |
| IsActive | bool (default true) |
| CreatedAt | DateTime |

- Única entidad con DataAnnotations de validación real (`[Required]`, `[EmailAddress]`, `[MaxLength]`).
- No tiene `NegocioId` (un usuario puede, en teoría, pertenecer a varios negocios vía `UsuarioNegocio`; el Propietario puede tener varios negocios directamente por `Negocio.PropietarioId`).
- `Role` es texto libre validado solo en el controller (`AuthController.Register`/`CrearEmpleado`) contra las constantes de `Roles`, no por un enum ni una FK.

### Articulo
| Propiedad | Tipo |
|---|---|
| Id | int |
| Nombre | string |
| Descripcion | string? |
| Unidad | string |
| StockActual | decimal |
| StockMinimo | decimal |
| CosteMedio | decimal? |
| Categoria | string? |
| Activo | bool |
| FechaCreacion | DateTime |
| ArticulosProveedor | ICollection\<ArticuloProveedor\> (`[JsonIgnore]`) |
| NegocioId | int? |

- Sin validación declarativa (ni `[Required]` en `Nombre`/`Unidad`); la obligatoriedad se comprueba a mano en el frontend (`Inventario.jsx`) antes de enviar, y no hay segunda comprobación en el backend.

### Proveedor
Igual patrón que `Articulo`: `Nombre`, `CIF?`, `Telefono?`, `Email?`, `Direccion?`, `PersonaContacto?`, `Activo`, `FechaCreacion`, `ArticulosProveedor` (`[JsonIgnore]`), `NegocioId`. Sin validación declarativa.

### ArticuloProveedor
| Propiedad | Tipo |
|---|---|
| Id | int |
| ArticuloId | int, FK → Articulo (Cascade) |
| ProveedorId | int, FK → Proveedor (Cascade) |
| PrecioCompra | decimal? |
| ReferenciaProveedor | string? |
| EsProveedorPrincipal | bool (default false) |
| FechaCreacion | DateTime |
| NegocioId | int? |

- Regla de negocio validada en el controller (no en el modelo): no puede haber dos relaciones `Articulo`+`Proveedor` duplicadas en el mismo negocio (`ArticulosProveedorController.CrearRelacion`).
- Nota de nomenclatura: el archivo se llama `ArticuloProveedorController.cs` pero la clase pública es `ArticulosProveedorController` → la ruta real es `api/ArticulosProveedor` (con "s"), no `api/ArticuloProveedor`.

### Factura
| Propiedad | Tipo |
|---|---|
| Id | int |
| Numero | string |
| ProveedorId | int?, FK → Proveedor (`SetNull`) |
| Fecha | DateTime |
| FechaVencimiento | DateTime? |
| BaseImponible | decimal (precisión 18,2) |
| PorcentajeIva | decimal (default 21) |
| CuotaIva | decimal (precisión 18,2, calculada por el backend) |
| Total | decimal (precisión 18,2, calculada por el backend) |
| Concepto | string? |
| Estado | string, default `EstadosFactura.Pendiente` |
| DocumentoUrl | string? |
| Activo | bool |
| FechaCreacion | DateTime |
| Lineas | ICollection\<LineaFactura\> (`[JsonIgnore]`) |
| NegocioId | int? |

- `Estado` es texto libre validado contra las constantes de `EstadosFactura` (`pendiente`/`pagada`/`vencida`) solo por convención de uso del frontend, sin `CHECK` en BD ni enum.
- Ver sección 5 para el cálculo exacto de `CuotaIva`/`Total`.

### LineaFactura
| Propiedad | Tipo |
|---|---|
| Id | int |
| FacturaId | int, FK → Factura (Cascade), `[JsonIgnore]` en la navegación |
| ArticuloId | int?, FK → Articulo (`SetNull`) |
| Descripcion | string |
| Cantidad | decimal |
| PrecioUnitario | decimal (precisión 18,2) |
| Subtotal | decimal (precisión 18,2, calculado por el backend) |
| NegocioId | int? |

### Empleado
| Propiedad | Tipo |
|---|---|
| Id | int |
| UserId | int, FK → User (`Restrict`) |
| User | User? |
| Nombre, Apellidos | string |
| Telefono, Email, DNI | string? |
| FechaAlta | DateTime? |
| Activo | bool |
| FechaCreacion | DateTime |
| Turnos | ICollection\<Turno\> (`[JsonIgnore]`) |
| Disponibilidades | ICollection\<DisponibilidadEmpleado\> (`[JsonIgnore]`) |
| NegocioId | int? |

- Cada `Empleado` referencia a un `User` (que contiene las credenciales y el `Role`); son dos tablas distintas para la misma persona (patrón cuenta de acceso vs. ficha de personal).

### Turno
`Id`, `EmpleadoId int?` (FK → Empleado, `SetNull`), `Fecha DateTime`, `HoraInicio/HoraFin TimeSpan`, `Notas string?`, `Confirmado bool` (default false), `FechaCreacion`, `NegocioId`.
- Regla de negocio real: no se permite crear/editar un turno que se solape con otro turno del mismo empleado el mismo día (`TurnosController`, ver sección 5).

### DisponibilidadEmpleado
`Id`, `EmpleadoId int` (FK → Empleado, Cascade), `DiaSemana int` (0=Lunes … 6=Domingo), `HoraInicio/HoraFin TimeSpan`, `FechaCreacion`, `NegocioId`.

### Evento (en `AgendaModels.cs`, junto con `Tarea`)
`Id`, `Titulo string`, `Descripcion string?`, `FechaInicio/FechaFin DateTime`, `EsRecurrente bool`, `ReglaRecurrencia string?` (valores libres: "diario"/"semanal"/"mensual", sin enum), `Activo bool`, `FechaCreacion`, `NegocioId`.

### Tarea (en `AgendaModels.cs`)
`Id`, `Titulo string`, `Descripcion string?`, `FechaLimite DateTime?`, `Estado string` (default `EstadosTarea.Pendiente`), `EmpleadoId int?` (FK → Empleado, `SetNull`), `Empleado` (navigation), `Activo bool`, `FechaCreacion`, `NegocioId`.

### Notificacion
`Id`, `Tipo string` (valores usados: `stock_bajo`, `factura_vencimiento`, `turno_sin_asignar`, `tarea_vencida`, `recordatorio_evento`, `recordatorio_tarea`, `variacion_gasto`, `consumo_creciente`, `gasto_proveedor_anomalo` — todos string libre, sin enum), `Mensaje string`, `Leida bool` (default false), `EntidadTipo string?` + `EntidadId int?` (referencia polimórfica manual, sin FK real — solo texto+id), `FechaCreacion`, `NegocioId`.

### RatingProveedor
`Id`, `ProveedorId int` (FK → Proveedor, Cascade), `Puntuacion int` (1 a 5, validado en el controller, no en el modelo), `Comentario string?`, `FechaCreacion`, `NegocioId`.

### MovimientoInventario
`Id`, `ArticuloId int` (`[ForeignKey("ArticuloId")]` explícito hacia `Articulo`), `Cantidad decimal`, `Tipo string` (`entrada`/`salida`/`ajuste`, validado en el controller), `Motivo string?`, `Fecha DateTime`, `NegocioId`.

### Clases estáticas de constantes (no son entidades EF, no tienen tabla propia)
- `Roles`: `Propietario`, `Encargado`, `Empleado`.
- `EstadosFactura`: `pendiente`, `pagada`, `vencida`.
- `EstadosTarea`: `Pendiente` = `"pendiente"`, `EnProgreso` = `"en_progreso"`, `Completada` = `"completada"`.

---

## 2. Endpoints por controller (15 controllers)

Notación: `[P]`=Propietario, `[P,E]`=Propietario+Encargado, `[Todos]`=cualquier rol autenticado sin restricción adicional, `[Anon]`=`AllowAnonymous`. Todos los controllers llevan `[Authorize]` a nivel de clase salvo `AuthController` (login/register son públicos por diseño).

### AuthController (`api/auth`)
| Verbo + ruta | Roles | Qué hace | Entrada → Salida |
|---|---|---|---|
| POST `/register` | público | Crea un `User` con el rol indicado (o `Empleado` si el rol no es válido) | `RegisterDto` → `AuthResponseDto` (con JWT) |
| POST `/login` | público | Autentica y devuelve token; si es Propietario con 0/N negocios, devuelve `Negocios` para que el frontend muestre el selector; si es Encargado/Empleado, resuelve su negocio único vía `UsuarioNegocio` | `LoginDto` → `AuthResponseDto` |
| POST `/seleccionar-negocio` | `[P]` | Reemite el token ya con `negocioId` fijado, tras validar que el negocio pertenece al propietario autenticado | `int negocioId` (body) → `AuthResponseDto` |
| GET `/me` | `[Todos]` | Devuelve los claims del JWT actual (id, nombre, email, rol) | — → objeto anónimo |
| GET `/only-owner` | `[P]` | Endpoint de prueba de RBAC, sin uso funcional real | — → mensaje |
| GET `/test-db` | público | Endpoint de diagnóstico, cuenta artículos totales (sin filtrar por negocio) | — → `{ articulos: count }` |
| POST `/crear-empleado` | `[P]` | Crea `User` (rol Empleado/Encargado) + `Empleado` + fila en `UsuariosNegocio` en un único endpoint (usado por el formulario "Nuevo empleado" de `Personal.jsx`) | `EmpleadoDto` → mensaje + ids |

### NegociosController (`api/negocios`)
| Verbo + ruta | Roles | Qué hace |
|---|---|---|
| GET `/mis-negocios` | `[P]` | Lista los negocios activos del propietario autenticado |
| POST `/` | `[P]` | Crea un negocio nuevo asignado al propietario autenticado |
| PUT `/{id}` | `[P]` | Edita nombre/tipo/dirección de un negocio propio |
| DELETE `/{id}` | `[P]` | Borrado lógico (`Activo = false`), no elimina la fila |

### ArticulosController (`api/articulos`)
GET `/`, GET `/{id}`, POST `/`, PUT `/{id}`, DELETE `/{id}` — CRUD estándar filtrado por `NegocioId`, sin restricción de rol adicional (cualquier usuario autenticado del negocio puede gestionar inventario).
- `POST /` registra además, si `StockActual > 0` al crear, un `MovimientoInventario` de tipo `entrada` automático con motivo "Stock inicial al dar de alta el artículo".
- GET `/stock-bajo`: artículos activos con `StockActual <= StockMinimo`.
- GET `/reposicion`: propuesta de cantidad a reponer = `(StockMinimo * 2) - StockActual` para artículos por debajo del mínimo.

### ArticulosProveedorController (`api/ArticulosProveedor`, atención al plural real)
GET `/` (todas las relaciones), POST `/` (crea relación, valida existencia de artículo/proveedor y que no esté duplicada), GET `/articulo/{articuloId}`, GET `/proveedor/{proveedorId}`, DELETE `/{id}`. Sin restricción de rol adicional.

### ProveedoresController (`api/proveedores`)
CRUD estándar (GET/GET id/POST/PUT/DELETE) sin restricción de rol adicional. Además:
- GET `/{id}/historial-compras`: agrega facturas del proveedor + movimientos de entrada de sus artículos asociados, con total gastado.
- POST `/{id}/ratings`: añade valoración 1-5 con comentario.
- GET `/{id}/ratings`: lista valoraciones + media.

### FacturasController (`api/facturas`)
| Verbo + ruta | Roles | Qué hace |
|---|---|---|
| GET `/` | `[Todos]` | Lista facturas con nombre de proveedor y nº de líneas |
| GET `/{id}` | `[Todos]` | Detalle con líneas y artículo asociado |
| POST `/` | `[P,E]` | Crea factura + líneas, calcula `CuotaIva`/`Total` |
| PUT `/{id}` | `[P,E]` | Edita factura (no las líneas, que van por su propio controller) |
| DELETE `/{id}` | `[P]` | Elimina factura (cascada elimina sus líneas) |
| GET `/proximas-vencer?dias=7` | `[Todos]` | Facturas pendientes que vencen en los próximos N días |
| GET `/resumen-iva` | `[P]` | Agregado de base/cuota/total por tipo de IVA, con filtro de fechas |
| POST `/{id}/documento` | `[P,E]` | Sube un PDF/imagen (máx. 10MB) como documento adjunto de la factura |
| GET `/{id}/documento` | `[Anon]` | Descarga el documento adjunto (sin comprobar `NegocioId` ni rol — endpoint público por diseño, ver auditoría técnica) |

### LineasFacturaController (`api/facturas/{facturaId}/lineas`)
GET `/` (`[Todos]`), POST `/` (`[P,E]`, recalcula `Subtotal = Cantidad * PrecioUnitario`), DELETE `/{lineaId}` (`[P,E]`).

### EmpleadosController (`api/empleados`)
GET `/` (`[Todos]`), GET `/{id}` (`[Todos]`), POST `/` (`[P]`, alta de ficha de empleado para un `User` ya existente — endpoint alternativo a `auth/crear-empleado`), PUT `/{id}` (`[P,E]`), DELETE `/{id}` (`[P]`).

### TurnosController (`api/turnos`)
GET `/` (filtros `desde`/`hasta`/`empleadoId`), GET `/{id}` — ambos `[Todos]`. POST `/`, PUT `/{id}`, DELETE `/{id}`, GET `/sin-asignar` — todos `[P,E]`.
- Regla de negocio: al crear/editar un turno con empleado asignado, se rechaza si ya existe otro turno del mismo empleado el mismo día con solapamiento horario (`HoraInicio < nuevo.HoraFin && HoraFin > nuevo.HoraInicio`).

### DisponibilidadController (`api/disponibilidad`)
GET `/empleado/{empleadoId}`, POST `/`, DELETE `/{id}` — todos `[Todos]` (sin restricción de rol adicional, cualquier usuario autenticado puede gestionar disponibilidad de cualquier empleado del negocio).
- Validaciones: `DiaSemana` entre 0 y 6; `HoraFin` no puede ser igual a `HoraInicio`.

### EventosController (`api/eventos`)
GET `/` (filtros `desde`/`hasta`), GET `/{id}` — `[Todos]`. POST `/`, PUT `/{id}`, DELETE `/{id}` — `[P,E]`.
- Validación: `FechaFin` debe ser posterior a `FechaInicio`; si `EsRecurrente`, `ReglaRecurrencia` es obligatoria.

### TareasController (`api/tareas`)
GET `/` (filtros `estado`/`empleadoId`), GET `/{id}` — `[Todos]`. POST `/`, PUT `/{id}`, DELETE `/{id}` — `[P,E]`.
- Validación: `Estado` debe ser uno de `pendiente`/`en_progreso`/`completada`.

### NotificacionesController (`api/notificaciones`)
GET `/` (filtro `soloNoLeidas`), PUT `/{id}/leer`, PUT `/leer-todas` — `[Todos]`. DELETE `/{id}`, POST `/generar` — `[P,E]`.
- POST `/generar`: motor de reglas que analiza el estado actual y crea notificaciones (ver sección 5 para las 4 reglas exactas), evitando duplicar una alerta ya existente sin leer para la misma entidad.

### EstadisticasController (`api/estadisticas`)
Todos los endpoints son solo lectura, agregando datos ya existentes (no persisten nada nuevo). Todos `[P,E]` salvo `gastos-por-periodo`, que es `[P]` en exclusiva.
| Ruta | Contenido |
|---|---|
| GET `/dashboard` | KPIs del mes actual: gasto, facturas pendientes/vencimientos, stock bajo, top 5 consumo, top 3 proveedores por gasto, turnos sin asignar, tareas vencidas, notificaciones pendientes |
| GET `/gastos-por-periodo` | Listado de facturas + resumen, con filtros `desde`/`hasta`/`proveedorId`/`estado` |
| GET `/comparativo-mensual?meses=12` | Serie mensual de gasto, nº facturas (pagadas/pendientes) y movimientos entrada/salida |
| GET `/gastos-por-categoria` | Agregado de líneas de factura por categoría de artículo, con % sobre el total |
| GET `/gastos-por-proveedor` | Ranking de proveedores por gasto, con % sobre el total y última factura |
| GET `/alertas-tendencia` | Alertas calculadas al vuelo (no persistidas) comparando mes actual vs. anterior (ver sección 5) |
| GET `/consumo-medio` | Consumo diario/mensual medio por artículo en un periodo (`desde`/`hasta`/`articuloId`) |
| GET `/valoracion-stock` | Valor económico del stock actual (`StockActual * CosteMedio`) por artículo y por categoría |

---

## 3. Funcionalidades de informe / exportación

| Funcionalidad | Dónde | Datos incluidos | Filtros | Exportación |
|---|---|---|---|---|
| **Exportar PDF de facturas** | Función `generarPdfFacturas()` en `Facturas.jsx` (100% frontend) | Número, proveedor, fecha, vencimiento, base, %IVA, total, estado + totales agregados | Modal "Descargar PDF" con 5 modos: todas / solo pendientes / solo pagadas / solo vencidas / selección manual (checkboxes) | No es un PDF real generado en servidor: abre una ventana nueva con HTML/CSS y dispara `window.print()` (el PDF final depende de que el usuario elija "Guardar como PDF" en el diálogo de impresión del navegador) |
| **Resumen de IVA** | `GET /api/estadisticas... ` no, es `GET /api/facturas/resumen-iva` (solo Propietario) | Agrupado por `%IVA`: suma de base, cuota, total y nº de facturas | `desde`/`hasta` | Solo JSON, sin botón de descarga en el frontend actual |
| **Dashboard de KPIs** | `GET /api/estadisticas/dashboard`, consumido por `Dashboard.jsx` | Gasto del mes, facturas pendientes/vencimientos, stock bajo, top consumo, top proveedores, turnos sin asignar, tareas vencidas, notificaciones | Ninguno (siempre mes en curso) | Solo visualización en pantalla |
| **Informe de gastos por periodo** | `GET /api/estadisticas/gastos-por-periodo` | Listado de facturas + resumen (nº, base, cuota, total) | `desde`/`hasta`/`proveedorId`/`estado` | Solo Propietario; solo JSON, sin exportación desde el frontend actual |
| **Comparativo mensual** | `GET /api/estadisticas/comparativo-mensual`, tab "Gastos" de `Estadisticas.jsx` | Gasto, nº facturas, movimientos de entrada/salida por mes | `meses` (3/6/12, selector en la UI) | Gráfica de línea + tabla, sin exportación |
| **Gastos por categoría** | `GET /api/estadisticas/gastos-por-categoria`, tab "Por categoría" | Gasto y % por categoría de artículo | `desde`/`hasta` (no expuestos en la UI actual, solo soportados por la API) | Gráfica de dona + barras + tabla |
| **Gastos por proveedor (ranking)** | `GET /api/estadisticas/gastos-por-proveedor`, tab "Por proveedor" | Ranking de proveedores por gasto, nº facturas, % | `desde`/`hasta` (idem, no expuestos en la UI) | Gráfica de barras + tabla |
| **Valoración de stock** | `GET /api/estadisticas/valoracion-stock`, tab "Inventario" | Valor de stock por artículo (`stock × coste medio`) y por categoría | Ninguno | Gráfica de barras + KPIs |
| **Consumo medio** | `GET /api/estadisticas/consumo-medio`, tab "Inventario" | Consumo diario/mensual medio por artículo | `desde`/`hasta`/`articuloId` (no expuestos en la UI, API los soporta) | Tabla |
| **Alertas de tendencia** | `GET /api/estadisticas/alertas-tendencia`, tab "Tendencias" | Variaciones ≥umbral en gasto total, consumo por artículo, gasto por proveedor (ver sección 5) | Ninguno (siempre mes actual vs. anterior) | Lista de alertas con severidad |
| **Historial de compras por proveedor** | `GET /api/proveedores/{id}/historial-compras`, modal "Historial" en `Proveedores.jsx` | Facturas del proveedor + entradas de inventario de sus artículos asociados, total gastado | Ninguno | Solo visualización en modal |

---

## 4. Navegación y pantallas del frontend

| Pantalla | Contenido | Acciones principales |
|---|---|---|
| **Landing** (`Landing.jsx`) | Pantalla pública antes de loguearse: hero oscuro con titular/subtítulo, 6 tarjetas de características (Inventario, Proveedores, Facturas, Personal, Agenda, Estadísticas) | Botón único "Iniciar sesión" → lleva a Login |
| **Login** (`Login.jsx`) | Formulario de email/contraseña sobre fondo oscuro (misma estética que `SelectorNegocio`) | Iniciar sesión; botón "← Volver" a la Landing si aplica |
| **SelectorNegocio** (`SelectorNegocio.jsx`) | Pantalla intermedia tras el login para Propietarios con 0 o N negocios: formulario "crear negocio" o lista de negocios existentes | Crear negocio nuevo; elegir un negocio de la lista para entrar; volver a la lista desde el formulario de creación; cerrar sesión |
| **Dashboard** (`Dashboard.jsx`) | KPIs clicables (gasto del mes, facturas pendientes, stock bajo, notificaciones, próximos vencimientos, turnos sin asignar, tareas vencidas), panel de tareas del día con acción rápida, top consumo, top proveedores, alertas recientes | Marcar tarea como completada/en progreso desde el propio dashboard; navegar a cualquier módulo pulsando un KPI; botón "Actualizar alertas" (dispara `POST /notificaciones/generar`) |
| **Inventario** (`Inventario.jsx`) | Dos pestañas: "Artículos" (vista lista o tarjetas, con búsqueda y filtro de stock bajo) e "Historial de movimientos" (con filtros de tipo/artículo/fechas) | Crear/editar/eliminar artículo; registrar movimiento individual (entrada/salida/ajuste); "cesta" para registrar varios movimientos de golpe; asociar/desasociar proveedores a un artículo; ver detalle de proveedores de un artículo |
| **Proveedores** (`Proveedores.jsx`) | Tarjetas de proveedores con estado activo/inactivo | Crear/editar/eliminar proveedor; ver historial de compras (modal con facturas + entradas de artículos) |
| **Facturas** (`Facturas.jsx`) | Tabla de facturas con filtros de búsqueda, estado y rango de fechas; KPIs resumen (total, pendientes, importe pendiente) | Crear/editar/eliminar factura; ver detalle con líneas; adjuntar/cambiar documento (PDF/imagen); descargar PDF con selección de qué facturas incluir |
| **Personal** (`Personal.jsx`) | Dos pestañas (ocultas para el rol Empleado): "Empleados" (tarjetas con franja de color por rol) y "Turnos" (tabla) | Crear/editar/eliminar empleado (alta vía `auth/crear-empleado`); crear/eliminar turno; ver y añadir disponibilidad horaria de un empleado |
| **Agenda** (`Agenda.jsx`) | Tres pestañas: "Calendario" (vista mensual con indicadores de eventos/tareas por día), "Eventos" (lista), "Tareas" (lista con filtro por estado) | Crear/editar/eliminar evento (con opción recurrente); crear/editar/eliminar tarea; cambiar estado de una tarea con un clic (pendiente → en progreso → completada) |
| **Estadísticas** (`Estadisticas.jsx`) | Cinco pestañas: Gastos, Por categoría, Por proveedor, Inventario, Tendencias — gráficas propias sin librerías externas (barras, línea, dona, todo en SVG/CSS) | Cambiar el rango de meses del comparativo (3/6/12); navegar entre pestañas; sin edición de datos, es solo lectura |
| **Notificaciones** (`Notificaciones.jsx`) | Lista de notificaciones con filtro (todas/sin leer/leídas), franja de color por tipo | Marcar una o todas como leídas; eliminar notificación; botón "Generar alertas" (dispara el motor de reglas del backend) |

Nota: `Layout.jsx` es el componente contenedor (no una "pantalla" en sí) que aplica el sidebar oscuro con candados por rol, el selector de módulo, y los botones "Cambiar de negocio"/"Cerrar sesión".

---

## 5. Reglas de negocio relevantes (no obvias por el nombre del endpoint)

1. **Umbral de stock bajo**: un artículo se considera en stock bajo cuando `StockActual <= StockMinimo` (no es un flag guardado en BD, se recalcula en cada consulta — usado en Dashboard, alertas, y filtro "Stock bajo" de Inventario).

2. **Tipos de movimiento de inventario y su efecto sobre el stock** (`MovimientosInventarioController.CrearMovimiento`):
   - `entrada`: `StockActual += Cantidad`.
   - `salida`: `StockActual -= Cantidad`, **rechazada con 400 si `StockActual < Cantidad`** (no permite stock negativo).
   - `ajuste`: **no suma ni resta** — fija `StockActual` directamente al valor de `Cantidad` indicado (útil para inventarios físicos/recuentos).
   - Alta inicial: si al crear un artículo `StockActual > 0`, se genera automáticamente un movimiento de tipo `entrada` con motivo "Stock inicial al dar de alta el artículo" (para que el historial cuadre desde el primer día).

3. **Cálculo de totales de factura** (`FacturasController.CrearFactura`/`ActualizarFactura`):
   `CuotaIva = Math.Round(BaseImponible * PorcentajeIva / 100, 2)`; `Total = BaseImponible + CuotaIva`. El cálculo se hace siempre en el backend a partir de `BaseImponible` y `PorcentajeIva` recibidos — el frontend nunca envía `Total` ni `CuotaIva` directamente. Lo mismo aplica a `Subtotal` de cada línea (`Cantidad * PrecioUnitario`, redondeado a 2 decimales).

4. **Número de factura único por negocio**: se rechaza con 400 crear o editar una factura si ya existe otra con el mismo `Numero` dentro del mismo negocio (`AnyAsync` antes de guardar).

5. **Solapamiento de turnos**: no se permite asignar a un empleado dos turnos el mismo día si sus rangos horarios se solapan (`HoraInicio1 < HoraFin2 && HoraFin1 > HoraInicio2`); se comprueba tanto al crear como al editar (excluyendo el propio turno que se edita).

6. **Generación de notificaciones automáticas — dos motores distintos**:
   - **Bajo demanda** (`POST /api/notificaciones/generar`, botón "Generar alertas" en Notificaciones/Dashboard): 4 reglas — stock bajo (`StockActual <= StockMinimo`), facturas que vencen en ≤7 días, turnos futuros sin empleado asignado, tareas vencidas (`FechaLimite < ahora` y no completadas). Cada regla comprueba antes de crear que no exista ya una notificación igual sin leer para la misma entidad (evita duplicados).
   - **Automático en background** (`RecordatoriosService`, `BackgroundService` que corre cada hora): genera recordatorios (`recordatorio_evento`, `recordatorio_tarea`) para eventos/tareas cuya fecha cae dentro de las próximas 24 horas, con la misma lógica anti-duplicado (ventana de 2 horas en vez de "sin leer").

7. **Umbrales de las alertas de tendencia** (`EstadisticasController.ObtenerAlertasTendencia`, comparando mes actual vs. mes anterior):
   - Variación de gasto total: se genera alerta si `|variación| >= 20%` (severidad "advertencia" si sube, "info" si baja).
   - Consumo de un artículo: se genera alerta si el consumo (salidas) de este mes es `>= 50%` mayor que el mes anterior.
   - Gasto con un proveedor: se genera alerta si es `>= 30%` mayor que el mes anterior.
   - Estas alertas se calculan al vuelo en cada petición — a diferencia de las notificaciones, **no se persisten** en la tabla `Notificaciones`.

8. **Login multi-negocio** (`AuthController.Login`, ver también CLAUDE.md):
   - Propietario con 0 negocios activos → token "provisional" sin `negocioId` + `Negocios: []` (el frontend debe mostrar la pantalla de "crear tu negocio").
   - Propietario con exactamente 1 negocio → token con `negocioId` ya fijado, entra directo.
   - Propietario con ≥2 negocios → token provisional + lista de negocios (el frontend muestra el selector).
   - Encargado/Empleado → se busca su única fila en `UsuariosNegocio` y se emite el token con ese `negocioId` directamente (nunca ven selector).

9. **Cascadas de borrado en base de datos** (`AppDbContext.OnModelCreating`): borrar un `Negocio` arrastra en cascada TODAS sus entidades hijas (artículos, facturas, empleados, turnos, eventos, tareas, notificaciones, ratings, etc. — 13 entidades con `OnDelete(Cascade)` hacia `Negocio`). Sin embargo, `NegociosController.EliminarNegocio` nunca ejecuta un DELETE real: solo pone `Activo = false` (borrado lógico), por lo que la cascada física nunca se dispara desde la UI actual — es una red de seguridad para una eliminación física que hoy no se ofrece.

10. **Endpoint de descarga de documento de factura sin autenticación** (`GET /api/facturas/{id}/documento`, `[AllowAnonymous]`): a diferencia de todo el resto de la API, no comprueba `NegocioId` ni rol — cualquiera con la URL exacta (que incluye el id de factura) puede descargar el documento. Es una excepción de diseño documentada (necesaria porque el enlace se abre en pestaña nueva sin poder inyectar el header `Authorization`), no un descuido.

11. **Roles y alcance de permisos** (aplicado con `[Authorize(Roles=...)]` en backend y candados de menú en `Layout.jsx`): Propietario y Encargado tienen permisos idénticos en casi todos los módulos, con 3 excepciones exclusivas de Propietario: exportar/consultar informes fiscales (`resumen-iva`, `gastos-por-periodo`, PDF de facturas), eliminar registros "definitivos" (empleados, facturas, negocios), y gestionar negocios. Empleado solo ve Agenda, Personal (su propia disponibilidad) y Notificaciones.
