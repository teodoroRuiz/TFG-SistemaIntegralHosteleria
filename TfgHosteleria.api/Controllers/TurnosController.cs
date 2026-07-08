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
    public class TurnosController : ControllerBase
    {
        private readonly AppDbContext _contexto;

        public TurnosController(AppDbContext contexto)
        {
            _contexto = contexto;
        }

        private int? ObtenerNegocioId()
        {
            var valor = User.FindFirst("negocioId")?.Value;
            return int.TryParse(valor, out var id) ? id : null;
        }

        // GET api/turnos
        [HttpGet]
        public async Task<ActionResult> ObtenerTurnos(
            [FromQuery] DateTime? desde,
            [FromQuery] DateTime? hasta,
            [FromQuery] int? empleadoId)
        {
            var negocioId = ObtenerNegocioId();
            var query = _contexto.Turnos
                .Include(t => t.Empleado)
                .Where(t => t.NegocioId == negocioId)
                .AsQueryable();

            if (desde.HasValue) query = query.Where(t => t.Fecha >= desde);
            if (hasta.HasValue) query = query.Where(t => t.Fecha <= hasta);
            if (empleadoId.HasValue) query = query.Where(t => t.EmpleadoId == empleadoId);

            var turnos = await query
                .OrderBy(t => t.Fecha)
                .ThenBy(t => t.HoraInicio)
                .Select(t => new
                {
                    t.Id,
                    t.EmpleadoId,
                    NombreEmpleado = t.Empleado != null
                        ? $"{t.Empleado.Nombre} {t.Empleado.Apellidos}"
                        : null,
                    t.Fecha,
                    t.HoraInicio,
                    t.HoraFin,
                    t.Notas,
                    t.Confirmado,
                    t.FechaCreacion
                })
                .ToListAsync();

            return Ok(turnos);
        }

        // GET api/turnos/{id}
        [HttpGet("{id}")]
        public async Task<ActionResult> ObtenerTurnoPorId(int id)
        {
            var negocioId = ObtenerNegocioId();
            var turno = await _contexto.Turnos
                .Include(t => t.Empleado)
                .FirstOrDefaultAsync(t => t.Id == id && t.NegocioId == negocioId);

            if (turno == null)
                return NotFound(new { mensaje = "Turno no encontrado." });

            return Ok(turno);
        }

        // POST api/turnos
        [HttpPost]
        [Authorize(Roles = $"{Roles.Propietario},{Roles.Encargado}")]
        public async Task<ActionResult> CrearTurno(CrearTurnoDto dto)
        {
            if (dto.HoraFin == dto.HoraInicio)
                return BadRequest(new { mensaje = "La hora de fin debe ser posterior a la de inicio." });

            var negocioId = ObtenerNegocioId();

            if (dto.EmpleadoId.HasValue)
            {
                var empleadoExiste = await _contexto.Empleados.AnyAsync(e => e.Id == dto.EmpleadoId && e.NegocioId == negocioId);
                if (!empleadoExiste)
                    return NotFound(new { mensaje = "El empleado no existe." });

                // Validar conflicto de solapamiento
                var conflicto = await _contexto.Turnos.AnyAsync(t =>
                    t.EmpleadoId == dto.EmpleadoId &&
                    t.NegocioId == negocioId &&
                    t.Fecha.Date == dto.Fecha.Date &&
                    t.HoraInicio < dto.HoraFin &&
                    t.HoraFin > dto.HoraInicio);

                if (conflicto)
                    return BadRequest(new { mensaje = "El empleado ya tiene un turno asignado en ese horario." });
            }

            var turno = new Turno
            {
                EmpleadoId = dto.EmpleadoId,
                Fecha = dto.Fecha.Date,
                HoraInicio = dto.HoraInicio,
                HoraFin = dto.HoraFin,
                Notas = dto.Notas,
                FechaCreacion = DateTime.UtcNow,
                NegocioId = negocioId
            };

            _contexto.Turnos.Add(turno);
            await _contexto.SaveChangesAsync();

            return CreatedAtAction(nameof(ObtenerTurnoPorId), new { id = turno.Id },
                new { mensaje = "Turno creado correctamente.", turno.Id });
        }

        // PUT api/turnos/{id}
        [HttpPut("{id}")]
        [Authorize(Roles = $"{Roles.Propietario},{Roles.Encargado}")]
        public async Task<ActionResult> ActualizarTurno(int id, ActualizarTurnoDto dto)
        {
            var negocioId = ObtenerNegocioId();
            var turno = await _contexto.Turnos
                .FirstOrDefaultAsync(t => t.Id == id && t.NegocioId == negocioId);

            if (turno == null)
                return NotFound(new { mensaje = "Turno no encontrado." });

            if (dto.HoraFin <= dto.HoraInicio)
                return BadRequest(new { mensaje = "La hora de fin debe ser posterior a la de inicio." });

            if (dto.EmpleadoId.HasValue)
            {
                var empleadoExiste = await _contexto.Empleados.AnyAsync(e => e.Id == dto.EmpleadoId && e.NegocioId == negocioId);
                if (!empleadoExiste)
                    return NotFound(new { mensaje = "El empleado no existe." });

                var conflicto = await _contexto.Turnos.AnyAsync(t =>
                    t.Id != id &&
                    t.EmpleadoId == dto.EmpleadoId &&
                    t.NegocioId == negocioId &&
                    t.Fecha.Date == dto.Fecha.Date &&
                    t.HoraInicio < dto.HoraFin &&
                    t.HoraFin > dto.HoraInicio);

                if (conflicto)
                    return BadRequest(new { mensaje = "El empleado ya tiene un turno asignado en ese horario." });
            }

            turno.EmpleadoId = dto.EmpleadoId;
            turno.Fecha = dto.Fecha.Date;
            turno.HoraInicio = dto.HoraInicio;
            turno.HoraFin = dto.HoraFin;
            turno.Notas = dto.Notas;
            turno.Confirmado = dto.Confirmado;

            await _contexto.SaveChangesAsync();

            return Ok(new { mensaje = "Turno actualizado correctamente." });
        }

        // DELETE api/turnos/{id}
        [HttpDelete("{id}")]
        [Authorize(Roles = $"{Roles.Propietario},{Roles.Encargado}")]
        public async Task<ActionResult> EliminarTurno(int id)
        {
            var negocioId = ObtenerNegocioId();
            var turno = await _contexto.Turnos
                .FirstOrDefaultAsync(t => t.Id == id && t.NegocioId == negocioId);

            if (turno == null)
                return NotFound(new { mensaje = "Turno no encontrado." });

            _contexto.Turnos.Remove(turno);
            await _contexto.SaveChangesAsync();

            return Ok(new { mensaje = "Turno eliminado correctamente." });
        }

        // GET api/turnos/sin-asignar
        [HttpGet("sin-asignar")]
        [Authorize(Roles = $"{Roles.Propietario},{Roles.Encargado}")]
        public async Task<ActionResult> ObtenerTurnosSinAsignar()
        {
            var negocioId = ObtenerNegocioId();
            var turnos = await _contexto.Turnos
                .Where(t => t.NegocioId == negocioId && t.EmpleadoId == null && t.Fecha >= DateTime.UtcNow.Date)
                .OrderBy(t => t.Fecha)
                .ToListAsync();

            return Ok(turnos);
        }
    }
}