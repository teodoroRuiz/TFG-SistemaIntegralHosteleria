# Informe de auditoría técnica — TrasBarra

Fecha: 2026-07-15 (sesión de cierre previa a documentación)
Alcance: `TfgHosteleria.api/` (backend) y `tfg-hosteleria-frontend/` (frontend), carpeta `tfg-claude`.

Este informe es solo de análisis — no se ha modificado ningún archivo de código para generarlo. Cada hallazgo indica archivo(s) y línea(s) exactas para que puedas verificarlo tú mismo antes de decidir qué corregir.

---

## 1. Arquitectura general de los controllers

Los 15 controllers (`ArticulosController`, `ArticuloProveedorController`, `AuthController`, `DisponibilidadController`, `EmpleadosController`, `EstadisticasController`, `EventosController`, `FacturasController`, `LineasFacturaController`, `MovimientosInventarioController`, `NegociosController`, `NotificacionesController`, `ProveedoresController`, `TareasController`, `TurnosController`) siguen **el mismo esqueleto** de forma consistente:

```csharp
[ApiController]
[Route("api/[controller]")]
[Authorize]
public class XController : ControllerBase
{
    private readonly AppDbContext _contexto;
    public XController(AppDbContext contexto) { _contexto = contexto; }
    private int? ObtenerNegocioId() { ... }
    ...
}
```

- Los 14 controllers de datos usan `ObtenerNegocioId()` con la misma firma exacta (88 apariciones totales, ver `Controllers/*.cs`). `NegociosController` es la única excepción **justificada**: gestiona los negocios en sí (por `PropietarioId`), no filtra por `negocioId` porque conceptualmente no pertenece a un negocio.
- El RBAC con `[Authorize(Roles = ...)]` es consistente con la tabla de permisos de `CLAUDE.md`: los endpoints de solo-lectura suelen ser `[Authorize]` a nivel de clase, y los de escritura/exportación añaden restricción de rol a nivel de método (`Roles.Propietario` o `$"{Roles.Propietario},{Roles.Encargado}"`).
- No hay capa de servicios/repositorios: los 15 controllers inyectan `AppDbContext` directamente y hacen las consultas LINQ ahí mismo. Es una arquitectura de 2 capas (Controller + EF Core), sin capa de dominio intermedia.

**Veredicto:** el patrón es homogéneo y no requiere unificación. Es una arquitectura simple pero coherente y fácil de justificar en el Anexo III como decisión consciente para el alcance de un TFG (evitar sobre-ingeniería con capas de repositorio que no aportan valor en un CRUD de este tamaño).

## 2. Convenciones de nombres

- **Backend:** 100% español en nombres de clases, métodos de acción y mensajes (`ObtenerArticulos`, `CrearArticulo`, `ActualizarArticulo`, `EliminarArticulo`, respuestas `Ok(new { mensaje = "..." })`). Totalmente consistente en los 15 controllers.
- **Frontend — capa de servicios (`services/api.js`):** consistente en inglés (`getAll`, `getById`, `create`, `update`, `delete`) en 14 de los 15 servicios exportados.
  - **Inconsistencia real encontrada:** `negociosService` (línea 55 de `api.js`) usa `crear: (data) => api.post('/negocios', data)` en español, mientras que el resto de métodos del mismo objeto (`update`, `delete`, línea 56-57) están en inglés. Es el único servicio con esta mezcla dentro del mismo objeto.
- El contraste "backend en español / frontend en inglés" en sí **no es un error** — es una convención razonable y explicable (dominio de negocio en español porque el proyecto y el TFG son en español; capa de cliente HTTP en inglés porque sigue el vocabulario habitual de REST/JS). Merece una línea en el Anexo III explicando el criterio, no una corrección.

## 3. Capa de acceso a datos

No hay una capa de repositorios: todos los controllers acceden a `AppDbContext` directamente. Dentro de ese patrón, hay una división real y consistente en el uso de DTOs:

- **10 controllers usan DTOs propios** (`Dtos/*.cs`): `AuthController`, `EmpleadosController`, `TareasController`, `EventosController`, `DisponibilidadController`, `TurnosController`, `LineasFacturaController`, `FacturasController`, `ProveedoresController`, `NegociosController`.
- **5 controllers vinculan directamente la entidad EF Core** como modelo de petición/respuesta (`ArticulosController`, `ArticuloProveedorController`, `MovimientosInventarioController`, `EstadisticasController`, `NotificacionesController`) — p. ej. `CrearArticulo(Articulo articulo)` en `Controllers/ArticulosController.cs:55`.

**Veredicto:** el criterio real que sigue el proyecto (aunque no esté escrito en ningún sitio) es: **CRUD simple → entidad EF directa; módulos con lógica de negocio, relaciones o validaciones específicas → DTO**. Es un criterio defendible tal cual está — homogeneizarlo forzando DTOs en los 5 controllers restantes sería una reescritura grande sin beneficio funcional real para el alcance del TFG. Recomiendo documentar este criterio explícitamente en el Anexo III en vez de tocar código.

## 4. Manejo de errores y validación

- **No existe `try/catch` en ningún controller** (0 apariciones en todo `Controllers/`) ni middleware global de excepciones en `Program.cs`. Los errores no controlados (ej. una FK inválida) devuelven un 500 genérico de ASP.NET Core por defecto.
- **No se usa `ModelState.IsValid`** en ningún sitio — no hay validación explícita de los DTOs/entidades de entrada más allá de las restricciones de base de datos (`[Required]`, etc., si las hay a nivel de modelo).
- Lo único consistente como "manejo de casos": comprobar `== null` tras una consulta y devolver `NotFound(new { mensaje = "... no encontrado." })`. Este patrón sí es 100% uniforme en los 15 controllers.

**Veredicto:** esto es una **limitación real del proyecto**, no una inconsistencia de estilo — es candidato a mención explícita en el Anexo III como "trabajo futuro" (middleware de manejo de excepciones global, validación con `ModelState` o `FluentValidation`). No lo tocaría en esta sesión: añadir manejo de errores real es una pieza de trabajo en sí misma, no un retoque cosmético, y se sale del alcance de "auditoría de consistencia" que pediste.

## 5. Migraciones EF Core

Historial (`Migrations/`, 9 migraciones aplicadas + snapshot):

| Migración | Nomenclatura |
|---|---|
| `InitialCreate` | inglés |
| `UpdateUserModel` | inglés |
| `AddArticle` | inglés |
| `CrearTablaArticulos` | español |
| `CrearTablaMovimientos` | español |
| `CrearTablaProveedores` | español |
| `CrearTablaArticuloProveedor` | español |
| `AddFacturasYLineas` | inglés/mixto |
| `ModulosCompletos` | español |
| `AddNegocioMultiNegocio` | inglés/mixto |
| `EliminarChatInterno` | español |

- Ninguna migración está vacía o es claramente redundante — todas tienen entre 38 y 296 líneas de cambios reales de esquema.
- Hay una mezcla real inglés/español en los nombres, con un punto de inflexión visible: las primeras 3 migraciones son en inglés, luego se pasa a español de forma consistente durante varias migraciones, y las dos más recientes (multi-negocio y eliminación del chat) vuelven a mezclar. Esto **no es un error** — es simplemente el reflejo natural de cómo fue evolucionando el criterio de nomenclatura sesión a sesión, algo perfectamente normal y explicable en la memoria del TFG.
- **Como ya sabes por la sesión anterior:** la base de datos real tiene aplicado esquema de dos migraciones que fueron borradas del repo sin revertir (`AddMultiNegocio` x2, ver `CLAUDE.md`), visible solo consultando `__EFMigrationsHistory` directamente. Esto ya está documentado y no lo vuelvo a tocar.

**Veredicto — siguiendo tu instrucción explícita:** no toco nada de migraciones. Renombrar migraciones ya aplicadas a una base de datos compartida es una operación de riesgo real (rompe `__EFMigrationsHistory`) para un beneficio puramente cosmético. Se queda solo como nota para el Anexo III: "el naming de migraciones no es 100% uniforme porque el criterio se fue afinando durante el desarrollo", que es una explicación honesta y normal.

## 6. Comentarios y documentación en código

- **No hay XML doc comments** (`///`) en ningún controller — descartado el riesgo de "comentario uniforme excesivo típico de IA sin criterio".
- La densidad y estilo de comentarios varía genuinamente entre controllers (esto es bueno, es señal de desarrollo real en distintos momentos):
  - La mayoría usa comentarios cortos tipo ruta (`// GET api/articulos`) antes de cada acción.
  - `EstadisticasController.cs` usa un estilo distinto y más elaborado: separadores con líneas (`// ─────────────────────────────`) y referencias a casos de uso (`// CU21 — Dashboard con KPIs principales`). Esto es una decisión de organización razonable para un controller con 8 endpoints de reporting complejos — no requiere "corrección", pero si en el Anexo II tienes casos de uso con esos códigos (CU06, CU07, CU12, CU13, CU15, CU20-25), es una referencia cruzada que vale la pena explotar en la documentación (demuestra trazabilidad diseño→código).
- **Hallazgo real a corregir — restos de instrucciones de edición dejados en el código fuente**, en dos sitios:
  - `Controllers/ProveedoresController.cs:114-117`
  - `Controllers/FacturasController.cs:296-299`

  Ambos contienen literalmente:
  ```csharp
  // ================================================================
  // AÑADIR estos métodos al final de ProveedoresController.cs
  // (antes del último corchete de cierre de la clase)
  // ================================================================
  ```
  Esto es un comentario-instrucción que nunca debió quedar en el archivo final (es una nota de "dónde pegar el código", no documentación). Es el hallazgo más claro de todo el informe y el más recomendable de corregir: no es una cuestión de estilo, es ruido que no aporta nada y further no tiene sentido en el contexto del archivo ya completo.
- **Comentario desactualizado real:** `Program.cs:122` dice `// Exponer carpeta Uploads (fotos de empleados, documentos de facturas, etc.)`, pero la subida de fotos de empleado se eliminó en la sesión anterior. El comentario ya no es preciso — solo queda vigente la parte de documentos de factura.
- `CLAUDE.md` (no es código pero afecta a la precisión del Anexo III) sigue mencionando "los dos endpoints `[AllowAnonymous]` (foto de empleado, descarga de documento de factura)" — ahora solo queda uno (`FacturasController.cs:405`), porque el de foto se eliminó junto con la funcionalidad.

---

## Resumen — qué recomiendo corregir ahora vs. qué dejar solo documentado

**Corregir (cambio pequeño, sin riesgo, mejora real):**
1. Eliminar los dos bloques de comentario-instrucción en `ProveedoresController.cs` y `FacturasController.cs`.
2. Actualizar el comentario desactualizado de `Program.cs:122` (quitar la mención a fotos de empleado).
3. Renombrar `negociosService.crear` → `negociosService.create` en `api.js` para que sea consistente con el resto de servicios.
4. Actualizar la nota de `CLAUDE.md` sobre los endpoints `AllowAnonymous` (ya no son dos, es uno).

**Documentar en el Anexo III sin tocar código:**
- Criterio real de cuándo se usa DTO vs. entidad EF directa (punto 3).
- Justificación de por qué no hay capa de repositorios (punto 1).
- Ausencia de manejo de errores global / validación como limitación conocida y línea de trabajo futuro (punto 4).
- Evolución natural del naming de migraciones español/inglés a lo largo de las sesiones (punto 5).
- Trazabilidad CU→código en `EstadisticasController.cs` como ejemplo de metodología (punto 6).

**No tocar bajo ningún concepto (ya indicado por ti):**
- Migraciones ya aplicadas a la base de datos compartida.
- Modelo de datos y lógica de negocio del multi-negocio.

Quedo a la espera de tu confirmación sobre los 4 puntos de "corregir ahora" antes de aplicarlos.
