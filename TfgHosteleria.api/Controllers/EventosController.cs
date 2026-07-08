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
    public class EventosController : ControllerBase
    {
        private readonly AppDbContext _contexto;

        public EventosController(AppDbContext contexto)
        {
            _contexto = contexto;
        }

        private int? ObtenerNegocioId()
        {
            var valor = User.FindFirst("negocioId")?.Value;
            return int.TryParse(valor, out var id) ? id : null;
        }

        // GET api/eventos
        [HttpGet]
        public async Task<ActionResult> ObtenerEventos(
            [FromQuery] DateTime? desde,
            [FromQuery] DateTime? hasta)
        {
            var negocioId = ObtenerNegocioId();
            var query = _contexto.Eventos.Where(e => e.NegocioId == negocioId && e.Activo).AsQueryable();

            if (desde.HasValue) query = query.Where(e => e.FechaInicio >= desde);
            if (hasta.HasValue) query = query.Where(e => e.FechaFin <= hasta);

            var eventos = await query
                .OrderBy(e => e.FechaInicio)
                .ToListAsync();

            return Ok(eventos);
        }

        // GET api/eventos/{id}
        [HttpGet("{id}")]
        public async Task<ActionResult> ObtenerEventoPorId(int id)
        {
            var negocioId = ObtenerNegocioId();
            var evento = await _contexto.Eventos
                .FirstOrDefaultAsync(e => e.Id == id && e.NegocioId == negocioId);

            if (evento == null)
                return NotFound(new { mensaje = "Evento no encontrado." });

            return Ok(evento);
        }

        // POST api/eventos
        [HttpPost]
        [Authorize(Roles = $"{Roles.Propietario},{Roles.Encargado}")]
        public async Task<ActionResult> CrearEvento(CrearEventoDto dto)
        {
            if (dto.FechaFin <= dto.FechaInicio)
                return BadRequest(new { mensaje = "La fecha de fin debe ser posterior a la de inicio." });

            if (dto.EsRecurrente && string.IsNullOrEmpty(dto.ReglaRecurrencia))
                return BadRequest(new { mensaje = "Debe indicar la regla de recurrencia (diario, semanal, mensual)." });

            var evento = new Evento
            {
                Titulo = dto.Titulo,
                Descripcion = dto.Descripcion,
                FechaInicio = dto.FechaInicio,
                FechaFin = dto.FechaFin,
                EsRecurrente = dto.EsRecurrente,
                ReglaRecurrencia = dto.EsRecurrente ? dto.ReglaRecurrencia : null,
                FechaCreacion = DateTime.UtcNow,
                NegocioId = ObtenerNegocioId()
            };

            _contexto.Eventos.Add(evento);
            await _contexto.SaveChangesAsync();

            return CreatedAtAction(nameof(ObtenerEventoPorId), new { id = evento.Id },
                new { mensaje = "Evento creado correctamente.", evento.Id });
        }

        // PUT api/eventos/{id}
        [HttpPut("{id}")]
        [Authorize(Roles = $"{Roles.Propietario},{Roles.Encargado}")]
        public async Task<ActionResult> ActualizarEvento(int id, ActualizarEventoDto dto)
        {
            var negocioId = ObtenerNegocioId();
            var evento = await _contexto.Eventos
                .FirstOrDefaultAsync(e => e.Id == id && e.NegocioId == negocioId);

            if (evento == null)
                return NotFound(new { mensaje = "Evento no encontrado." });

            if (dto.FechaFin <= dto.FechaInicio)
                return BadRequest(new { mensaje = "La fecha de fin debe ser posterior a la de inicio." });

            evento.Titulo = dto.Titulo;
            evento.Descripcion = dto.Descripcion;
            evento.FechaInicio = dto.FechaInicio;
            evento.FechaFin = dto.FechaFin;
            evento.EsRecurrente = dto.EsRecurrente;
            evento.ReglaRecurrencia = dto.EsRecurrente ? dto.ReglaRecurrencia : null;
            evento.Activo = dto.Activo;

            await _contexto.SaveChangesAsync();

            return Ok(new { mensaje = "Evento actualizado correctamente." });
        }

        // DELETE api/eventos/{id}
        [HttpDelete("{id}")]
        [Authorize(Roles = $"{Roles.Propietario},{Roles.Encargado}")]
        public async Task<ActionResult> EliminarEvento(int id)
        {
            var negocioId = ObtenerNegocioId();
            var evento = await _contexto.Eventos
                .FirstOrDefaultAsync(e => e.Id == id && e.NegocioId == negocioId);

            if (evento == null)
                return NotFound(new { mensaje = "Evento no encontrado." });

            _contexto.Eventos.Remove(evento);
            await _contexto.SaveChangesAsync();

            return Ok(new { mensaje = "Evento eliminado correctamente." });
        }
    }
}