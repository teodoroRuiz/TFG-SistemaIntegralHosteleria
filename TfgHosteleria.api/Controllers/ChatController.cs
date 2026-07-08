using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using TfgHosteleria.Api.Data;
using TfgHosteleria.Api.Models;

namespace TfgHosteleria.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class ChatController : ControllerBase
    {
        private readonly AppDbContext _contexto;

        public ChatController(AppDbContext contexto)
        {
            _contexto = contexto;
        }

        private int? ObtenerNegocioId()
        {
            var valor = User.FindFirst("negocioId")?.Value;
            return int.TryParse(valor, out var id) ? id : null;
        }

        // GET api/chat?desde=2024-01-01T00:00:00Z
        [HttpGet]
        public async Task<ActionResult> ObtenerMensajes([FromQuery] DateTime? desde)
        {
            var negocioId = ObtenerNegocioId();
            var query = _contexto.MensajesChat
                .Include(m => m.User)
                .Where(m => m.NegocioId == negocioId && m.Activo);

            if (desde.HasValue)
                query = query.Where(m => m.FechaCreacion > desde.Value);

            var mensajes = await query
                .OrderBy(m => m.FechaCreacion)
                .Select(m => new
                {
                    m.Id,
                    m.Texto,
                    m.FechaCreacion,
                    UserId = m.UserId,
                    NombreUsuario = m.User != null ? m.User.Name : "Usuario",
                    RolUsuario = m.User != null ? m.User.Role : ""
                })
                .ToListAsync();

            return Ok(mensajes);
        }

        // POST api/chat
        [HttpPost]
        public async Task<ActionResult> EnviarMensaje([FromBody] EnviarMensajeDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.Texto))
                return BadRequest(new { mensaje = "El mensaje no puede estar vacío." });

            if (dto.Texto.Length > 500)
                return BadRequest(new { mensaje = "El mensaje no puede superar los 500 caracteres." });

            // JwtSecurityTokenHandler mapea automáticamente Sub -> ClaimTypes.NameIdentifier
            var userIdStr = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

            if (!int.TryParse(userIdStr, out var userId))
                return Unauthorized(new { mensaje = "No se pudo identificar al usuario." });

            var mensaje = new MensajeChat
            {
                UserId = userId,
                Texto = dto.Texto.Trim(),
                FechaCreacion = DateTime.UtcNow,
                Activo = true,
                NegocioId = ObtenerNegocioId()
            };

            _contexto.MensajesChat.Add(mensaje);
            await _contexto.SaveChangesAsync();

            // Devolver con nombre de usuario
            var user = await _contexto.Users.FindAsync(userId);
            return Ok(new
            {
                mensaje.Id,
                mensaje.Texto,
                mensaje.FechaCreacion,
                UserId = userId,
                NombreUsuario = user?.Name ?? "Usuario",
                RolUsuario = user?.Role ?? ""
            });
        }

        // DELETE api/chat/{id}  (solo propietario puede borrar mensajes)
        [HttpDelete("{id}")]
        [Authorize(Roles = "Propietario")]
        public async Task<ActionResult> EliminarMensaje(int id)
        {
            var negocioId = ObtenerNegocioId();
            var msg = await _contexto.MensajesChat
                .FirstOrDefaultAsync(m => m.Id == id && m.NegocioId == negocioId);
            if (msg == null)
                return NotFound(new { mensaje = "Mensaje no encontrado." });

            msg.Activo = false;
            await _contexto.SaveChangesAsync();
            return Ok(new { mensaje = "Mensaje eliminado." });
        }
    }

    public class EnviarMensajeDto
    {
        public string Texto { get; set; } = string.Empty;
    }
}