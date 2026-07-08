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
    public class DisponibilidadController : ControllerBase
    {
        private readonly AppDbContext _contexto;

        public DisponibilidadController(AppDbContext contexto)
        {
            _contexto = contexto;
        }

        private int? ObtenerNegocioId()
        {
            var valor = User.FindFirst("negocioId")?.Value;
            return int.TryParse(valor, out var id) ? id : null;
        }

        // GET api/disponibilidad/empleado/{empleadoId}
        [HttpGet("empleado/{empleadoId}")]
        public async Task<ActionResult> ObtenerDisponibilidad(int empleadoId)
        {
            var negocioId = ObtenerNegocioId();
            var empleadoExiste = await _contexto.Empleados.AnyAsync(e => e.Id == empleadoId && e.NegocioId == negocioId);
            if (!empleadoExiste)
                return NotFound(new { mensaje = "Empleado no encontrado." });

            var disponibilidad = await _contexto.DisponibilidadesEmpleado
                .Where(d => d.EmpleadoId == empleadoId && d.NegocioId == negocioId)
                .OrderBy(d => d.DiaSemana)
                .ToListAsync();

            return Ok(disponibilidad);
        }

        // POST api/disponibilidad
        [HttpPost]
        public async Task<ActionResult> CrearDisponibilidad(CrearDisponibilidadDto dto)
        {
            var negocioId = ObtenerNegocioId();
            var empleadoExiste = await _contexto.Empleados.AnyAsync(e => e.Id == dto.EmpleadoId && e.NegocioId == negocioId);
            if (!empleadoExiste)
                return NotFound(new { mensaje = "Empleado no encontrado." });

            if (dto.DiaSemana < 0 || dto.DiaSemana > 6)
                return BadRequest(new { mensaje = "El día de la semana debe estar entre 0 (lunes) y 6 (domingo)." });

            if (dto.HoraFin == dto.HoraInicio)
                return BadRequest(new { mensaje = "La hora de fin debe ser posterior a la de inicio." });

            var disponibilidad = new DisponibilidadEmpleado
            {
                EmpleadoId = dto.EmpleadoId,
                DiaSemana = dto.DiaSemana,
                HoraInicio = dto.HoraInicio,
                HoraFin = dto.HoraFin,
                FechaCreacion = DateTime.UtcNow,
                NegocioId = negocioId
            };

            _contexto.DisponibilidadesEmpleado.Add(disponibilidad);
            await _contexto.SaveChangesAsync();

            return Ok(new { mensaje = "Disponibilidad registrada correctamente.", disponibilidad.Id });
        }

        // DELETE api/disponibilidad/{id}
        [HttpDelete("{id}")]
        public async Task<ActionResult> EliminarDisponibilidad(int id)
        {
            var negocioId = ObtenerNegocioId();
            var disponibilidad = await _contexto.DisponibilidadesEmpleado
                .FirstOrDefaultAsync(d => d.Id == id && d.NegocioId == negocioId);

            if (disponibilidad == null)
                return NotFound(new { mensaje = "Disponibilidad no encontrada." });

            _contexto.DisponibilidadesEmpleado.Remove(disponibilidad);
            await _contexto.SaveChangesAsync();

            return Ok(new { mensaje = "Disponibilidad eliminada correctamente." });
        }
    }
}