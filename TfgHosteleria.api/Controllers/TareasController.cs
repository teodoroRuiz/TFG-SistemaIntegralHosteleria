using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TfgHosteleria.Api.Data;
using TfgHosteleria.Api.Dtos;
using TfgHosteleria.Api.Models;

namespace TfgHosteleria.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class TareasController : ControllerBase
    {
        private readonly AppDbContext _contexto;

        public TareasController(AppDbContext contexto)
        {
            _contexto = contexto;
        }

        private int? ObtenerNegocioId()
        {
            var valor = User.FindFirst("negocioId")?.Value;
            return int.TryParse(valor, out var id) ? id : null;
        }

        // GET api/tareas
        [HttpGet]
        public async Task<ActionResult> ObtenerTareas(
            [FromQuery] string? estado,
            [FromQuery] int? empleadoId)
        {
            var negocioId = ObtenerNegocioId();
            var query = _contexto.Tareas
                .Include(t => t.Empleado)
                .Where(t => t.NegocioId == negocioId && t.Activo)
                .AsQueryable();

            if (!string.IsNullOrEmpty(estado)) query = query.Where(t => t.Estado == estado);
            if (empleadoId.HasValue) query = query.Where(t => t.EmpleadoId == empleadoId);

            var tareas = await query
                .OrderBy(t => t.FechaLimite)
                .Select(t => new
                {
                    t.Id,
                    t.Titulo,
                    t.Descripcion,
                    t.FechaLimite,
                    t.Estado,
                    t.EmpleadoId,
                    NombreEmpleado = t.Empleado != null
                        ? $"{t.Empleado.Nombre} {t.Empleado.Apellidos}"
                        : null,
                    t.FechaCreacion
                })
                .ToListAsync();

            return Ok(tareas);
        }

        // GET api/tareas/{id}
        [HttpGet("{id}")]
        public async Task<ActionResult> ObtenerTareaPorId(int id)
        {
            var negocioId = ObtenerNegocioId();
            var tarea = await _contexto.Tareas
                .Include(t => t.Empleado)
                .FirstOrDefaultAsync(t => t.Id == id && t.NegocioId == negocioId);

            if (tarea == null)
                return NotFound(new { mensaje = "Tarea no encontrada." });

            return Ok(tarea);
        }

        // POST api/tareas
        [HttpPost]
        [Authorize(Roles = $"{Roles.Propietario},{Roles.Encargado}")]
        public async Task<ActionResult> CrearTarea(CrearTareaDto dto)
        {
            var negocioId = ObtenerNegocioId();

            if (dto.EmpleadoId.HasValue)
            {
                var empleadoExiste = await _contexto.Empleados.AnyAsync(e => e.Id == dto.EmpleadoId && e.NegocioId == negocioId);
                if (!empleadoExiste)
                    return NotFound(new { mensaje = "El empleado no existe." });
            }

            var tarea = new Tarea
            {
                Titulo = dto.Titulo,
                Descripcion = dto.Descripcion,
                FechaLimite = dto.FechaLimite,
                EmpleadoId = dto.EmpleadoId,
                FechaCreacion = DateTime.UtcNow,
                NegocioId = negocioId
            };

            _contexto.Tareas.Add(tarea);
            await _contexto.SaveChangesAsync();

            return CreatedAtAction(nameof(ObtenerTareaPorId), new { id = tarea.Id },
                new { mensaje = "Tarea creada correctamente.", tarea.Id });
        }

        // PUT api/tareas/{id}
        [HttpPut("{id}")]
        [Authorize(Roles = $"{Roles.Propietario},{Roles.Encargado}")]
        public async Task<ActionResult> ActualizarTarea(int id, ActualizarTareaDto dto)
        {
            var negocioId = ObtenerNegocioId();
            var tarea = await _contexto.Tareas
                .FirstOrDefaultAsync(t => t.Id == id && t.NegocioId == negocioId);

            if (tarea == null)
                return NotFound(new { mensaje = "Tarea no encontrada." });

            var estadosValidos = new[] { EstadosTarea.Pendiente, EstadosTarea.EnProgreso, EstadosTarea.Completada };
            if (!estadosValidos.Contains(dto.Estado))
                return BadRequest(new { mensaje = "Estado no válido. Usa: pendiente, en_progreso, completada." });

            if (dto.EmpleadoId.HasValue)
            {
                var empleadoExiste = await _contexto.Empleados.AnyAsync(e => e.Id == dto.EmpleadoId && e.NegocioId == negocioId);
                if (!empleadoExiste)
                    return NotFound(new { mensaje = "El empleado no existe." });
            }

            tarea.Titulo = dto.Titulo;
            tarea.Descripcion = dto.Descripcion;
            tarea.FechaLimite = dto.FechaLimite;
            tarea.Estado = dto.Estado;
            tarea.EmpleadoId = dto.EmpleadoId;
            tarea.Activo = dto.Activo;

            await _contexto.SaveChangesAsync();

            return Ok(new { mensaje = "Tarea actualizada correctamente." });
        }

        // DELETE api/tareas/{id}
        [HttpDelete("{id}")]
        [Authorize(Roles = $"{Roles.Propietario},{Roles.Encargado}")]
        public async Task<ActionResult> EliminarTarea(int id)
        {
            var negocioId = ObtenerNegocioId();
            var tarea = await _contexto.Tareas
                .FirstOrDefaultAsync(t => t.Id == id && t.NegocioId == negocioId);

            if (tarea == null)
                return NotFound(new { mensaje = "Tarea no encontrada." });

            _contexto.Tareas.Remove(tarea);
            await _contexto.SaveChangesAsync();

            return Ok(new { mensaje = "Tarea eliminada correctamente." });
        }
    }
}