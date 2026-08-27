# Estructura técnica del proyecto — TrasBarra (para Anexo III, Documento de Diseño)

Generado a partir de una inspección directa del repositorio en `tfg-claude` (commit `c3d4217`). Es un documento de estructura/configuración, no de funcionalidad (eso ya está en el Anexo II).

---

## 1. Estructura de proyectos y carpetas

### Backend — proyectos (.csproj)

La solución (`TFG_DESARROLLO.sln`) tiene **un único proyecto**: `TfgHosteleria.api` (`Microsoft.NET.Sdk.Web`, `net8.0`). No hay separación en proyectos de Dominio/Infraestructura/Aplicación — toda la lógica vive en un único proyecto API monolítico (Controllers → EF Core directo, sin capa intermedia), consistente con lo ya documentado en la auditoría técnica sobre la ausencia de capa de repositorios.

### Backend — estructura de carpetas dentro de `TfgHosteleria.api/`

| Carpeta/archivo | Contenido |
|---|---|
| `Controllers/` | Los 15 controllers REST (uno por recurso principal) |
| `Models/` | Las 16 entidades de EF Core + 3 clases estáticas de constantes (`Roles`, `EstadosFactura`, `EstadosTarea`) |
| `Dtos/` | 9 archivos con los DTOs de entrada/salida usados por 10 de los 15 controllers (ver Anexo II para el detalle de cuáles) |
| `Data/` | `AppDbContext.cs` — único archivo, con los `DbSet` y toda la configuración Fluent API (`OnModelCreating`) |
| `Services/` | `ITokenService.cs`/`TokenService.cs` (generación JWT), `PasswordServies.cs` (hashing BCrypt, nombre de archivo con errata real, no corregida), `RecordatorioService.cs` (`BackgroundService` de recordatorios automáticos) |
| `Migrations/` | 11 migraciones de EF Core + el snapshot del modelo (ver sección 3) |
| `Properties/launchSettings.json` | Perfiles de lanzamiento local (ver sección 4) |
| `Uploads/` | Carpeta física de archivos subidos por la app en tiempo de ejecución (hoy solo `Uploads/Facturas/`, documentos adjuntos); se crea sola si no existe (`Program.cs:123-125`) |
| `Program.cs` | Único punto de configuración de la app (no hay `Startup.cs` — usa el modelo de host mínimo de .NET 8) |
| `TfgHosteleria.api.http` | Archivo de peticiones de ejemplo para el cliente HTTP integrado de Visual Studio/Rider |
| `appsettings.json` | Config versionada, con placeholders vacíos en los valores sensibles |
| `appsettings.Development.json` | Config real local, en `.gitignore`, no versionada |

No existen carpetas `Middleware/`, `Repositories/`, `Interfaces/` (más allá de `ITokenService`) ni `Validators/` — no hay ninguna capa de ese tipo en el proyecto.

Nota al margen: hay un archivo `back.zip` físicamente dentro de `TfgHosteleria.api/` en el disco local, pero **no está trackeado por git** (excluido por la regla `*.zip` del `.gitignore`) — no forma parte del repositorio real, es un resto local de una sesión anterior.

### Frontend — estructura de carpetas dentro de `tfg-hosteleria-frontend/src/`

| Carpeta | Contenido |
|---|---|
| `pages/` | Las 11 pantallas de la aplicación (Login, Landing, SelectorNegocio, Dashboard, Inventario, Proveedores, Facturas, Personal, Agenda, Estadisticas, Notificaciones) — un archivo `.jsx` por pantalla, sin subcarpetas |
| `components/` | Solo `Layout.jsx` (el contenedor con sidebar/menú) — no hay una carpeta de componentes reutilizables más granular; cada página define sus propios componentes internos (p. ej. el `Modal` genérico está duplicado literalmente en 5 páginas distintas, ya señalado en la auditoría técnica) |
| `services/` | Solo `api.js` — capa única centralizada de llamadas HTTP para toda la app |
| `assets/` | `hero.png`, `react.svg`, `vite.svg`, `favicon.svg`, `icons.svg` — imágenes estáticas importables desde el código |
| `App.jsx`, `main.jsx`, `index.css` | Raíz de la SPA: enrutado manual por estado (no hay React Router, `App.jsx` decide qué pantalla mostrar con `useState`), punto de entrada de Vite, y hoja de estilos global (imports de Tailwind) |

A nivel de proyecto (fuera de `src/`): `public/` (assets servidos tal cual), `index.html` (plantilla raíz de Vite), `vite.config.js`, `tailwind.config.js`, `eslint.config.js`, `package.json`.

---

## 2. Configuración de la aplicación (`Program.cs`)

No existe `Startup.cs` — todo el arranque está en `Program.cs` con el modelo de host mínimo de .NET 8.

### Middleware registrado, en el orden exacto en que aparece en el código

1. `app.UseSwagger()` + `app.UseSwaggerUI()` — **solo si `Environment.IsDevelopment()`** (`Program.cs:108-112`)
2. `app.UseHttpsRedirection()` (`:115`)
3. `app.UseCors("AllowFrontend")` (`:117`)
4. `app.UseStaticFiles()` — sirve `wwwroot/` por defecto (`:120`)
5. `app.UseStaticFiles(new StaticFileOptions {...})` — segunda instancia, sirve específicamente `Uploads/` bajo la ruta `/uploads` (`:127-131`)
6. `app.UseAuthentication()` (`:133`)
7. `app.UseAuthorization()` (`:134`)
8. `app.MapControllers()` (`:136`)

**No hay middleware de manejo global de excepciones** (`UseExceptionHandler`, `UseDeveloperExceptionPage`, o un middleware custom) en ningún punto del pipeline — coincide exactamente con lo ya señalado en la auditoría técnica: los errores no controlados devuelven el 500 genérico por defecto de ASP.NET Core.

### Servicios registrados en el contenedor de DI (orden de `Program.cs:17-100`)

- `AddControllers()`
- `AddEndpointsApiExplorer()`
- `AddSwaggerGen(...)` — con definición de seguridad Bearer/JWT para que Swagger permita probar endpoints autenticados
- `AddDbContext<AppDbContext>()` — Npgsql, con la cadena de conexión leída de `ConnectionStrings:DefaultConnection`
- `AddScoped<ITokenService, TokenService>()`
- `AddScoped<PasswordService>()` — registrado como clase concreta, sin interfaz (a diferencia de `TokenService`)
- `AddHostedService<RecordatoriosService>()` — el `BackgroundService` de recordatorios, corre en segundo plano desde el arranque
- `AddCors(...)` — política nombrada `"AllowFrontend"`
- `AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer(...)` — validación de emisor, audiencia, tiempo de vida y firma; `ClockSkew = TimeSpan.Zero` (sin margen de tolerancia horaria)
- `AddAuthorization()`

### CORS

Política única `"AllowFrontend"` (`Program.cs:64-73`):
- Orígenes permitidos: **`http://localhost:3000`** y **`http://localhost:5173`** — literalmente hardcoded en el código, no leídos de `appsettings`. `5173` es el puerto real de Vite en este proyecto; `3000` parece un resto de una plantilla genérica (create-react-app/Next.js), ya que el frontend nunca se ha ejecutado en ese puerto en esta configuración.
- `AllowAnyHeader()` y `AllowAnyMethod()` — sin restricción de verbos ni cabeceras.
- No usa `AllowCredentials()` (coherente con que el JWT se manda por header `Authorization`, no por cookies).

### Logging

**Logging por defecto de ASP.NET Core** (`Microsoft.Extensions.Logging`, el que provee `builder.Logging` implícitamente vía `WebApplication.CreateBuilder`). No hay Serilog, NLog, ni ningún sink adicional (consola estructurada, archivo, Seq, Application Insights...). La única configuración es la de niveles en `appsettings.json`:
```
Logging.LogLevel.Default = "Information"
Logging.LogLevel.Microsoft.AspNetCore = "Warning"
```
El único logging explícito en código de aplicación es el de `RecordatoriosService` (`_logger.LogError`/`LogInformation`, vía `ILogger<RecordatoriosService>` inyectado) — ningún controller usa `ILogger`.

---

## 3. Base de datos y migraciones

### Migraciones de EF Core, en orden cronológico exacto (por el timestamp del propio nombre de archivo)

| # | Migración | Fecha/hora (del nombre) |
|---|---|---|
| 1 | `InitialCreate` | 2026-04-08 17:21:06 |
| 2 | `UpdateUserModel` | 2026-04-13 16:23:08 |
| 3 | `AddArticle` | 2026-04-13 18:26:01 |
| 4 | `CrearTablaArticulos` | 2026-04-14 22:47:21 |
| 5 | `CrearTablaMovimientos` | 2026-04-14 23:04:41 |
| 6 | `CrearTablaProveedores` | 2026-04-17 15:49:14 |
| 7 | `CrearTablaArticuloProveedor` | 2026-04-17 15:59:34 |
| 8 | `AddFacturasYLineas` | 2026-04-20 16:29:07 |
| 9 | `ModulosCompletos` | 2026-04-20 17:00:08 |
| 10 | `AddNegocioMultiNegocio` | 2026-07-08 18:25:32 |
| 11 | `EliminarChatInterno` | 2026-07-15 16:02:02 |

(Recordatorio ya documentado en `CLAUDE.md`: la base de datos real tiene además esquema aplicado por dos migraciones `AddMultiNegocio` cuyos archivos fueron borrados del repo sin revertir la BD — no aparecen en esta lista porque ya no existen como archivo, pero su efecto sigue en `__EFMigrationsHistory`.)

### Índices, tabla por tabla (según `AppDbContextModelSnapshot.cs`, que refleja el estado final combinado de todas las migraciones)

Cada tabla con una o más claves foráneas tiene **un índice no-único por cada FK**, generado automáticamente por convención de EF Core (no declarado a mano) — esto es lo normal y no requiere Fluent API explícita. Confirmado, tabla por tabla:

| Tabla | Índices además de la PK |
|---|---|
| `Articulos` | `NegocioId` |
| `ArticulosProveedor` | `ArticuloId`, `NegocioId`, `ProveedorId` |
| `DisponibilidadesEmpleado` | `EmpleadoId`, `NegocioId` |
| `Empleados` | `NegocioId`, `UserId` |
| `Eventos` | `NegocioId` |
| `Facturas` | `NegocioId`, `ProveedorId` |
| `LineasFactura` | `ArticuloId`, `FacturaId`, `NegocioId` |
| `MovimientosInventario` | `ArticuloId`, `NegocioId` |
| `Negocios` | `PropietarioId` |
| `Notificaciones` | `NegocioId` |
| `Proveedores` | `NegocioId` |
| `RatingsProveedor` | `NegocioId`, `ProveedorId` |
| `Tareas` | `EmpleadoId`, `NegocioId` |
| `Turnos` | `EmpleadoId`, `NegocioId` |
| `UsuariosNegocio` | `NegocioId`, y **`(UserId, NegocioId)` con `IsUnique()`** — el único índice único declarado explícitamente en Fluent API (`AppDbContext.cs:139-141`) |
| `Users` | **Ninguno** — la tabla `Users` no tiene ningún índice más allá de la PK autonumérica |

**Hallazgo real a destacar**: `Users.Email` (el identificador de login) **no tiene ningún índice único ni `UNIQUE constraint` a nivel de base de datos**. La unicidad del email solo se comprueba a mano en `AuthController.Register` (`_context.Users.AnyAsync(u => u.Email == dto.Email)`) justo antes de insertar — hay una ventana de condición de carrera teórica (dos registros simultáneos con el mismo email podrían colarse ambos), y además cualquier acceso directo a la tabla fuera del controller no tiene ninguna barrera real que lo impida. No estaba señalado en la auditoría técnica anterior; vale la pena decidir si se menciona en el Anexo III como limitación conocida.

### Seed data

**No existe ningún script de carga inicial de datos** en el código: no hay `HasData(...)` en ninguna configuración de `OnModelCreating`, ni ninguna clase tipo `DbInitializer`/`SeedData` en el proyecto (búsqueda por `HasData`/`Seed` en todo `TfgHosteleria.api/` sin resultados). Los únicos datos de prueba que existen (cuentas QA, negocios de ejemplo con artículos/proveedores/facturas) se cargaron manualmente vía llamadas a la API real en sesiones anteriores, tal como ya está documentado en `CLAUDE.md` — no hay trazabilidad de esos datos como código versionado, viven solo en la base de datos.

---

## 4. Entorno de construcción

### Comandos exactos usados en este proyecto

**Backend** (desde `TfgHosteleria.api/`):
```bash
dotnet build          # compilar
dotnet run             # ejecutar (perfil "http" de launchSettings.json por defecto)
dotnet ef migrations add NombreMigracion   # generar una migración nueva
dotnet ef database update                   # aplicar migraciones pendientes a la BD
```

**Frontend** (desde `tfg-hosteleria-frontend/`):
```bash
npm run dev      # servidor de desarrollo (Vite, puerto 5173)
npm run build    # build de producción a dist/
npm run lint     # eslint sobre todo el proyecto
npm run preview  # sirve el build de dist/ localmente
```

### Versiones exactas (verificadas en esta misma máquina)

- **.NET SDK**: `8.0.419` (`dotnet --version`)
- **Target framework del proyecto**: `net8.0` (declarado en el `.csproj`, coincide con el SDK instalado)
- **Node.js**: `v22.16.0` (`node --version`)
- **npm**: `10.9.2` (`npm --version`)

### Docker / scripts de despliegue

**No existe ningún `Dockerfile`, `docker-compose.yml`, ni script de despliegue** (`.sh`/`.ps1`/CI-CD tipo GitHub Actions) en ningún punto del repositorio — verificado por búsqueda de patrones `Dockerfile*` y `docker-compose*` en todo el árbol, sin resultados. El proyecto se ejecuta y se ha ejecutado siempre en local (dos máquinas/carpetas del propio alumno), sin ningún entorno de contenedores ni pipeline de despliegue automatizado configurado todavía.

### Variables de entorno / configuración

**Backend** — dos archivos, mismo esquema de claves, distinto propósito:

| Archivo | ¿Versionado? | Claves |
|---|---|---|
| `appsettings.json` | Sí (con placeholders vacíos) | `ConnectionStrings:DefaultConnection` (cadena de conexión a PostgreSQL), `Jwt:Key` (clave de firma HMAC del JWT), `Jwt:Issuer` (valor fijo `"TfgHosteleriaApi"`, sí versionado por no ser sensible), `Jwt:Audience` (valor fijo `"TfgHosteleriaFrontend"`, idem), `Logging:LogLevel:Default`, `Logging:LogLevel:Microsoft.AspNetCore`, `AllowedHosts` |
| `appsettings.Development.json` | No (en `.gitignore`) | Mismas claves que arriba, pero con los valores reales de `ConnectionStrings:DefaultConnection` y `Jwt:Key` para el entorno local |

Además, `Properties/launchSettings.json` (sí versionado, no contiene secretos) fija `ASPNETCORE_ENVIRONMENT=Development` como variable de entorno del proceso en todos los perfiles de lanzamiento local (`http`, `https`, `IIS Express`).

**Frontend** — **no existe ningún archivo `.env`** en el proyecto (verificado, no hay `.env*` en el árbol). La URL base de la API (`http://localhost:5217`) está hardcodeada directamente en `services/api.js` y en un par de puntos sueltos del código (p. ej. la llamada `fetch` a `crear-empleado` en `Personal.jsx`), no se gestiona por variable de entorno de Vite (`import.meta.env`).

---

## 5. Dependencias principales

### Backend — paquetes NuGet (los 7 únicos declarados en el `.csproj`, no hay más)

| Paquete | Versión |
|---|---|
| `BCrypt.Net-Next` | 4.1.0 |
| `Microsoft.AspNetCore.Authentication.JwtBearer` | 8.0.8 |
| `Microsoft.AspNetCore.OpenApi` | 8.0.25 |
| `Microsoft.EntityFrameworkCore` | 8.0.11 |
| `Microsoft.EntityFrameworkCore.Design` | 8.0.11 (solo build-time, `PrivateAssets="all"`) |
| `Npgsql.EntityFrameworkCore.PostgreSQL` | 8.0.8 |
| `Swashbuckle.AspNetCore` | 6.6.2 |

### Frontend — dependencias de producción (`package.json`, sección `dependencies`)

| Paquete | Versión declarada |
|---|---|
| `react` | ^19.2.5 |
| `react-dom` | ^19.2.5 |
| `tailwindcss` | ^4.2.2 |
| `@tailwindcss/vite` | ^4.2.2 |

**Discrepancia real a corregir en la documentación**: `CLAUDE.md` (sección "Stack tecnológico") dice explícitamente **"React 18 + Vite + Tailwind CSS"**, pero el `package.json` real del proyecto declara **React 19.2.5** y **Tailwind CSS 4.2.2** (con el plugin nativo `@tailwindcss/vite`, propio de Tailwind v4 — no hay archivo de configuración PostCSS clásico con `content: [...]` porque v4 usa el nuevo motor basado en el plugin de Vite). Esto no es un problema de funcionamiento (todo compila y corre bien con estas versiones), pero si el Anexo III va a mencionar el stack, debería decir **React 19** y **Tailwind 4**, no React 18.

Dependencias de desarrollo relevantes (`devDependencies`, solo las que no son puramente de linting): `vite` (^8.0.9, el bundler/dev-server), `@vitejs/plugin-react` (^6.0.1, integración de React con Vite), `autoprefixer`/`postcss` (^10.5.0/^8.5.10, soporte de compatibilidad CSS). El resto (`eslint`, `@eslint/js`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`, `globals`, `@types/react`, `@types/react-dom`) son puramente de calidad de código/tipado en el editor, sin efecto en el build de producción.
