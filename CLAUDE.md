# TFG — Sistema Integral de Gestión para Negocios de Hostelería

## ROL
Eres mi asistente de desarrollo para mi TFG. Actúa como un desarrollador técnico que conoce el proyecto al detalle. Sé directo, no te extiendas innecesariamente, y todo el código que generes debe ser funcional, compilar/ejecutar sin errores, y seguir exactamente los patrones ya existentes en el repo. No inventes librerías, enfoques o estructuras distintas a las ya usadas. Antes de dar por cerrada una tarea, compila el backend (`dotnet build`) y verifica que el frontend arranca sin errores.

## EL PROYECTO
**Título:** Sistema Integral de Gestión para Negocios de Hostelería Orientado al Propietario
**Alumno:** Teodoro Ruiz Rodríguez (DNI: 49388696Z)
**Tutor:** Norberto Díaz Díaz
**Universidad:** Pablo de Olavide, Sevilla — Grado en Ingeniería Informática en Sistemas de Información
**Idea base:** Eliminar el papeleo y el boli en la gestión de un bar o restaurante. No es un TPV ni un sistema de pedidos en sala — es una herramienta para gestionar todo lo que hay detrás de la barra: stock, proveedores, facturas, personal, agenda y estadísticas. Sencilla, intuitiva y completa en lo que importa. Nace de la experiencia directa del alumno trabajando en hostelería.

## STACK TECNOLÓGICO
- **Frontend:** React 18 + Vite + Tailwind CSS — puerto 5173
- **Backend:** ASP.NET Core 8 (C#) — puerto 5217
- **Base de datos:** PostgreSQL 16 gestionada con DBeaver
- **ORM:** Entity Framework Core 8 con migraciones
- **Auth:** JWT (HMAC-SHA256) + BCrypt para contraseñas
- **Control de versiones:** Git / GitHub (repo: TFG-SistemaIntegralHosteleria, rama única `master`)

## ARQUITECTURA REAL DEL REPO
```
tfg-hosteleria-frontend/src/
├── pages/ (Login, Dashboard, Inventario, Proveedores, Facturas, Personal, Agenda, Estadisticas, Notificaciones)
├── components/Layout.jsx        ← menú lateral con candados por rol
└── services/api.js              ← llamadas HTTP centralizadas
TfgHosteleria.api/
├── Controllers/                 ← ArticulosController, ArticuloProveedorController, AuthController,
│                                   ChatController, DisponibilidadController, EmpleadosController,
│                                   EstadisticasController, EventosController, FacturasController,
│                                   LineasFacturaController, MovimientosInventarioController,
│                                   NotificacionesController, ProveedoresController, TareasController,
│                                   TurnosController
├── Models/                      ← Articulo, ArticuloProveedor, DisponibilidadEmpleado, Empleado,
│                                   EstadosFactura, EstadosTareas, Factura, LineaFactura, MensajeChat,
│                                   MovimientoInventario, Notificacion, Proveedor, RatingProveedor,
│                                   Roles, Turno, User, AgendaModels
├── Dtos/                        ← AgendaDto, AuthResponseDto, EmpleadoDto, FacturaDto, LoginDto,
│                                   PersonalDto, RatingDto, RegisterDto
├── Data/AppDbContext.cs         ← contexto EF con todas las relaciones
├── Services/
│   ├── TokenService.cs          ← generación JWT
│   ├── PasswordServies.cs       ← BCrypt (nombre de archivo tal cual, con esa errata)
│   └── RecordatorioService.cs   ← BackgroundService para alertas automáticas
└── Program.cs
```

## FLUJO DE TRABAJO ENTRE CARPETAS (importante)
Existen dos copias locales del repo:
- `TFG-SistemaIntegralHosteleria` → la carpeta principal/real (origen de verdad).
- `tfg-claude` (esta carpeta) → sandbox de validación. Aquí se prueban los cambios antes de llevarlos a la carpeta principal.

Ambas comparten el mismo remoto de GitHub pero pueden divergir localmente en commits y en cambios sin commitear. **Antes de asumir el estado de la carpeta principal, verifícalo directamente ahí** (no confíes en memoria de conversaciones anteriores): compara `git log` y `git status` de las dos carpetas si hay dudas.

## ESTADO REAL VERIFICADO (actualizado 2026-07-08)
El multi-negocio está en marcha. Pasos 1–2–3–4–5–6 del plan completados y validados en `tfg-claude` (build OK + migración aplicada a la BD local `tfg_hosteleria`):
- ✅ Modelos `Negocio.cs`, `UsuarioNegocio.cs`, `NegocioDto.cs` creados.
- ✅ `NegocioId` añadido a las 14 tablas de datos: Articulo, MovimientoInventario, Proveedor, ArticuloProveedor, Factura, LineaFactura, Empleado, Turno, DisponibilidadEmpleado, AgendaModels (Evento/Tarea), Notificacion, MensajeChat, RatingProveedor.
- ✅ `AppDbContext.cs` con los `DbSet` de Negocio/UsuarioNegocio y **FK con cascade** (`HasOne<Negocio>().WithMany().HasForeignKey(...).OnDelete(DeleteBehavior.Cascade)`) para las 13 entidades con NegocioId (sin navigation property, siguiendo el patrón mínimo del resto del proyecto).
- ✅ `TokenService.cs`/`ITokenService.cs` aceptan `negocioId` opcional y lo añaden como claim `"negocioId"`.
- ✅ `AuthController.cs` con la lógica completa de login multi-negocio (token provisional, negocio único, selector) + endpoint `POST /api/auth/seleccionar-negocio`.
- ✅ `NegociosController.cs` con CRUD completo (`mis-negocios`, crear, editar, eliminar).
- ✅ Migración `20260708182532_AddNegocioMultiNegocio` generada y **aplicada** a la BD local.
- ✅ Paso 7 completado: los 14 controllers existentes (`ArticulosController`, `ArticuloProveedorController`, `ChatController`, `DisponibilidadController`, `EmpleadosController`, `EstadisticasController`, `EventosController`, `FacturasController`, `LineasFacturaController`, `MovimientosInventarioController`, `NotificacionesController`, `ProveedoresController`, `TareasController`, `TurnosController`) tienen el helper `ObtenerNegocioId()` y filtran sus consultas/creaciones por negocio. Excepciones intencionadas sin filtrar: `Users.FindAsync` en `ChatController` (los usuarios no tienen NegocioId) y los dos endpoints `[AllowAnonymous]` (foto de empleado, descarga de documento de factura) que no tienen claim de negocio disponible.
- ✅ Paso 8 completado: `RecordatorioService.cs` (BackgroundService) propaga el `NegocioId` del Evento/Tarea origen a la notificación generada, en vez de crear notificaciones globales sin negocio.
- ✅ Paso 9 completado: `SelectorNegocio.jsx` nuevo (pantalla "crea tu negocio" cuando el propietario no tiene ninguno, o "elige un negocio" cuando tiene varios) + `App.jsx` con estado `authPendienteNegocio` para intercalar esa pantalla entre `Login` y `Layout`. `Login.jsx` detecta `data.negocios` (array) para desviar al selector en vez de entrar directo. `api.js` añade `negociosService` y `authService.seleccionarNegocio`.

**Validación realizada (2026-07-08):** probado end-to-end por API (dos usuarios Propietario de prueba registrados vía `/api/auth/register`, uno sin negocio → `negocios: []`, otro con negocio único → login directo con `negocioId` en el token, y el primero ampliado a 2 negocios → `negocios: [...]` con lista). Confirmado aislamiento: un artículo creado en el negocio 1 no aparece al listar artículos con el token del negocio 2. Frontend: `npm run build` y `eslint` sobre los archivos nuevos/tocados (`SelectorNegocio.jsx`, `Login.jsx`, `App.jsx`, `api.js`) sin errores. No se pudo probar clic-a-clic en navegador por no estar disponible la extensión de Chrome en esta sesión — pendiente de verificación visual manual antes de dar el paso por completamente cerrado.

⚠️ **Hallazgo importante sobre el historial de migraciones:** la base de datos real (`tfg_hosteleria`, localhost:5433, compartida por ambas carpetas) ya tenía aplicado gran parte de este esquema (Negocios, UsuariosNegocio, MensajesChat, y NegocioId+FK en 11 tablas) **antes** de esta sesión, mediante dos migraciones (`AddMultiNegocio` x2, fechadas 2026-06-01) cuyos archivos fueron borrados del repo sin revertir la BD — visible solo consultando `__EFMigrationsHistory` directamente, no con `dotnet ef migrations list`. También había dos migraciones commiteadas (`AddRatingsProveedor`, `AddMensajesChat`) sin su `.Designer.cs`, por lo que EF no las reconocía; se eliminaron por ser código muerto. **Lección: antes de generar una migración nueva, comprobar siempre el estado real con `dotnet ef migrations list` Y con una consulta directa a `__EFMigrationsHistory`/`\dt` en psql, no fiarse solo del código o del snapshot.**

Todo este trabajo sigue **sin commitear** en `tfg-claude` (validado aquí antes de portar a `TFG-SistemaIntegralHosteleria`).

**Módulos ya implementados y funcionando (mono-negocio, base sobre la que se está añadiendo multi-negocio):** Autenticación JWT con RBAC (Propietario/Encargado/Empleado), Inventario (artículos + movimientos + historial), Proveedores (CRUD + asociación artículos), Facturas (registro + líneas + export), Personal (empleados + turnos + disponibilidad), Agenda (eventos + tareas), Estadísticas, Notificaciones + chat interno.

## BASE DE DATOS — TABLAS ACTUALES
Users, Articulos, MovimientosInventario, Proveedores, ArticulosProveedor, Facturas, LineasFactura, Empleados, Turnos, DisponibilidadesEmpleado, Eventos, Tareas, Notificaciones, MensajesChat, RatingsProveedor.

**Pendientes de crear para multi-negocio:** tabla `Negocios` (Id, Nombre, Tipo, Direccion, PropietarioId, Activo) y tabla `UsuariosNegocio` (UserId, NegocioId), más columna `NegocioId` añadida a las 14 tablas de datos existentes.

## ROLES Y PERMISOS
| Funcionalidad | Propietario | Encargado | Empleado |
|---|---|---|---|
| Inventario completo | ✓ | ✓ | |
| Proveedores | ✓ | ✓ | |
| Facturas (ver) | ✓ | ✓ | |
| Facturas (exportar CSV/PDF) | ✓ | | |
| Personal (gestión) | ✓ | ✓ | |
| Disponibilidad propia | ✓ | ✓ | ✓ |
| Agenda completa | ✓ | ✓ | |
| Tareas y calendario | ✓ | ✓ | ✓ |
| Estadísticas | ✓ | ✓ | |
| Notificaciones y chat | ✓ | ✓ | ✓ |
| Configurar alertas | ✓ | | |
| Gestionar negocios | ✓ | | |

Aplicado con `[Authorize(Roles = ...)]` en backend y candados en el menú lateral del frontend.

## MULTI-NEGOCIO — DISEÑO A IMPLEMENTAR DESDE CERO
**Flujo de login con multi-negocio:**
```
Propietario sin negocios  → token provisional + Negocios: []  → frontend: crear negocio
Propietario con 1 negocio → token con negocioId directo
Propietario con N negocios → token provisional + lista → frontend: pantalla selector
Encargado/Empleado         → busca en UsuariosNegocio → token con negocioId
```

**Plan de trabajo, en este orden:**
1. SQL: crear tablas `Negocios` y `UsuariosNegocio`, añadir `NegocioId` a las 14 tablas de datos existentes (migración EF Core, no SQL manual, para mantener consistencia con el resto del proyecto)
2. Modelos C#: `Negocio.cs`, `UsuarioNegocio.cs`, `NegocioDto.cs`; añadir `NegocioId` a todos los modelos existentes
3. `AppDbContext.cs`: nuevos DbSets y relaciones
4. `TokenService.cs`: aceptar `int? negocioId` y añadirlo como claim `"negocioId"` en el JWT
5. `AuthController.cs`: lógica de login multi-negocio + endpoint `POST /api/auth/seleccionar-negocio`
6. `NegociosController.cs` nuevo: CRUD de negocios (mis-negocios, crear, editar, eliminar)
7. Añadir helper `ObtenerNegocioId()` y filtro `.Where(x => x.NegocioId == negocioId)` en los 14 controllers existentes
8. Adaptar `RecordatorioService.cs` para iterar por negocio
9. Frontend: `SelectorNegocio.jsx` nuevo + cambios en `App.jsx` (estado global de negocio activo)

## PATRONES DEL PROYECTO — SEGUIR SIEMPRE
**Helper en cada controller (extrae negocioId del JWT):**
```csharp
private int? ObtenerNegocioId()
{
    var valor = User.FindFirst("negocioId")?.Value;
    return int.TryParse(valor, out var id) ? id : null;
}
```

**Filtro en consultas:**
```csharp
var negocioId = ObtenerNegocioId();
var datos = await _contexto.Tabla
    .Where(x => x.NegocioId == negocioId)
    .ToListAsync();
```

**Asignación al crear:**
```csharp
entidad.NegocioId = ObtenerNegocioId();
```

**Estilo de controllers:** `[ApiController]`, `[Route("api/[controller]")]`, `[Authorize]` a nivel de clase, inyección de `AppDbContext` por constructor, nombres de acciones en español (`ObtenerArticulos`, `CrearArticulo`, etc.), respuestas con `Ok(new { mensaje = "..." })` para confirmaciones.

**Frontend — llamadas API (api.js):** todas las llamadas ya incluyen el JWT automáticamente vía `getToken()`. El negocioId va dentro del token, no se pasa manualmente.

**Frontend — paleta de colores:**
- Fondo: `#FAFAF7` (crema)
- Acento: `#C2714F` (terracota)
- Texto principal: `#292524`
- Texto secundario: `#78716C`

## REGLA OBLIGATORIA
Lo que ya está implementado y funcionando en mono-negocio no se toca salvo que sea estrictamente necesario para añadir el filtrado por negocio. Cualquier código nuevo sigue exactamente los mismos patrones, tecnologías y estructura ya existentes.

## CÓMO TRABAJAR
1. Antes de tocar un archivo, léelo primero para confirmar que sigues el patrón real y no uno inventado.
2. Trabaja archivo por archivo o módulo por módulo — no reescribas todo el backend de golpe.
3. Después de cada cambio significativo, compila (`dotnet build` en `TfgHosteleria.api/`) y corrige cualquier error antes de continuar.
4. Usa migraciones de EF Core (`dotnet ef migrations add NombreMigracion`) en vez de tocar la base de datos a mano en DBeaver, para que quede trazabilidad en el repo.
5. Haz commits pequeños y descriptivos por cada pieza funcional completada (ej. "Añadir NegocioId a modelos y DbContext", "Adaptar ArticulosController a multi-negocio").
6. Al terminar cada bloque del plan de trabajo (los 9 pasos de arriba), indica explícitamente qué se completó y qué queda pendiente, para que se pueda llevar ese avance a la documentación del TFG.
