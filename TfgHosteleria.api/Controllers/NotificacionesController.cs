using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TfgHosteleria.Api.Data;
using TfgHosteleria.Api.Models;

namespace TfgHosteleria.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class NotificacionesController : ControllerBase
    {
        private readonly AppDbContext _contexto;

        public NotificacionesController(AppDbContext contexto)
        {
            _contexto = contexto;
        }

        private int? ObtenerNegocioId()
        {
            var valor = User.FindFirst("negocioId")?.Value;
            return int.TryParse(valor, out var id) ? id : null;
        }

        // GET api/notificaciones
        [HttpGet]
        public async Task<ActionResult> ObtenerNotificaciones([FromQuery] bool? soloNoLeidas)
        {
            var negocioId = ObtenerNegocioId();
            var query = _contexto.Notificaciones.Where(n => n.NegocioId == negocioId).AsQueryable();

            if (soloNoLeidas == true)
                query = query.Where(n => !n.Leida);

            var notificaciones = await query
                .OrderByDescending(n => n.FechaCreacion)
                .ToListAsync();

            return Ok(notificaciones);
        }

        // PUT api/notificaciones/{id}/leer
        [HttpPut("{id}/leer")]
        public async Task<ActionResult> MarcarComoLeida(int id)
        {
            var negocioId = ObtenerNegocioId();
            var notificacion = await _contexto.Notificaciones
                .FirstOrDefaultAsync(n => n.Id == id && n.NegocioId == negocioId);

            if (notificacion == null)
                return NotFound(new { mensaje = "Notificación no encontrada." });

            notificacion.Leida = true;
            await _contexto.SaveChangesAsync();

            return Ok(new { mensaje = "Notificación marcada como leída." });
        }

        // PUT api/notificaciones/leer-todas
        [HttpPut("leer-todas")]
        public async Task<ActionResult> MarcarTodasComoLeidas()
        {
            var negocioId = ObtenerNegocioId();
            var pendientes = await _contexto.Notificaciones
                .Where(n => n.NegocioId == negocioId && !n.Leida)
                .ToListAsync();

            pendientes.ForEach(n => n.Leida = true);
            await _contexto.SaveChangesAsync();

            return Ok(new { mensaje = $"{pendientes.Count} notificaciones marcadas como leídas." });
        }

        // DELETE api/notificaciones/{id}
        [HttpDelete("{id}")]
        [Authorize(Roles = $"{Roles.Propietario},{Roles.Encargado}")]
        public async Task<ActionResult> EliminarNotificacion(int id)
        {
            var negocioId = ObtenerNegocioId();
            var notificacion = await _contexto.Notificaciones
                .FirstOrDefaultAsync(n => n.Id == id && n.NegocioId == negocioId);

            if (notificacion == null)
                return NotFound(new { mensaje = "Notificación no encontrada." });

            _contexto.Notificaciones.Remove(notificacion);
            await _contexto.SaveChangesAsync();

            return Ok(new { mensaje = "Notificación eliminada." });
        }

        // POST api/notificaciones/generar
        // Genera alertas automáticas según el estado actual del sistema
        [HttpPost("generar")]
        [Authorize(Roles = $"{Roles.Propietario},{Roles.Encargado}")]
        public async Task<ActionResult> GenerarAlertas()
        {
            var negocioId = ObtenerNegocioId();
            var nuevas = new List<Notificacion>();

            // Stock bajo
            var articulosStockBajo = await _contexto.Articulos
                .Where(a => a.NegocioId == negocioId && a.Activo && a.StockActual <= a.StockMinimo)
                .ToListAsync();

            foreach (var articulo in articulosStockBajo)
            {
                var yaExiste = await _contexto.Notificaciones.AnyAsync(n =>
                    n.NegocioId == negocioId &&
                    n.Tipo == "stock_bajo" &&
                    n.EntidadTipo == "Articulo" &&
                    n.EntidadId == articulo.Id &&
                    !n.Leida);

                if (!yaExiste)
                    nuevas.Add(new Notificacion
                    {
                        Tipo = "stock_bajo",
                        Mensaje = $"Stock bajo: '{articulo.Nombre}' tiene {articulo.StockActual} {articulo.Unidad} (mínimo: {articulo.StockMinimo}).",
                        EntidadTipo = "Articulo",
                        EntidadId = articulo.Id,
                        NegocioId = negocioId
                    });
            }

            // Facturas próximas a vencer (7 días)
            var limite = DateTime.UtcNow.AddDays(7);
            var facturasProximas = await _contexto.Facturas
                .Where(f => f.NegocioId == negocioId
                         && f.Estado == EstadosFactura.Pendiente
                         && f.FechaVencimiento.HasValue
                         && f.FechaVencimiento <= limite
                         && f.FechaVencimiento >= DateTime.UtcNow)
                .ToListAsync();

            foreach (var factura in facturasProximas)
            {
                var yaExiste = await _contexto.Notificaciones.AnyAsync(n =>
                    n.NegocioId == negocioId &&
                    n.Tipo == "factura_vencimiento" &&
                    n.EntidadTipo == "Factura" &&
                    n.EntidadId == factura.Id &&
                    !n.Leida);

                if (!yaExiste)
                    nuevas.Add(new Notificacion
                    {
                        Tipo = "factura_vencimiento",
                        Mensaje = $"Factura '{factura.Numero}' vence el {factura.FechaVencimiento!.Value:dd/MM/yyyy} ({factura.Total:C}).",
                        EntidadTipo = "Factura",
                        EntidadId = factura.Id,
                        NegocioId = negocioId
                    });
            }

            // Turnos sin asignar próximos
            var turnosSinAsignar = await _contexto.Turnos
                .Where(t => t.NegocioId == negocioId && t.EmpleadoId == null && t.Fecha >= DateTime.UtcNow.Date)
                .ToListAsync();

            foreach (var turno in turnosSinAsignar)
            {
                var yaExiste = await _contexto.Notificaciones.AnyAsync(n =>
                    n.NegocioId == negocioId &&
                    n.Tipo == "turno_sin_asignar" &&
                    n.EntidadTipo == "Turno" &&
                    n.EntidadId == turno.Id &&
                    !n.Leida);

                if (!yaExiste)
                    nuevas.Add(new Notificacion
                    {
                        Tipo = "turno_sin_asignar",
                        Mensaje = $"Turno del {turno.Fecha:dd/MM/yyyy} ({turno.HoraInicio} - {turno.HoraFin}) sin empleado asignado.",
                        EntidadTipo = "Turno",
                        EntidadId = turno.Id,
                        NegocioId = negocioId
                    });
            }

            // Tareas vencidas
            var tareasVencidas = await _contexto.Tareas
                .Where(t => t.NegocioId == negocioId
                         && t.Activo
                         && t.Estado != EstadosTarea.Completada
                         && t.FechaLimite.HasValue
                         && t.FechaLimite < DateTime.UtcNow)
                .ToListAsync();

            foreach (var tarea in tareasVencidas)
            {
                var yaExiste = await _contexto.Notificaciones.AnyAsync(n =>
                    n.NegocioId == negocioId &&
                    n.Tipo == "tarea_vencida" &&
                    n.EntidadTipo == "Tarea" &&
                    n.EntidadId == tarea.Id &&
                    !n.Leida);

                if (!yaExiste)
                    nuevas.Add(new Notificacion
                    {
                        Tipo = "tarea_vencida",
                        Mensaje = $"Tarea vencida: '{tarea.Titulo}' (límite: {tarea.FechaLimite!.Value:dd/MM/yyyy}).",
                        EntidadTipo = "Tarea",
                        EntidadId = tarea.Id,
                        NegocioId = negocioId
                    });
            }

            if (nuevas.Count > 0)
            {
                _contexto.Notificaciones.AddRange(nuevas);
                await _contexto.SaveChangesAsync();
            }

            return Ok(new { mensaje = $"{nuevas.Count} alertas generadas.", total = nuevas.Count });
        }
    }
}