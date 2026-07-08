using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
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
    public class NegociosController : ControllerBase
    {
        private readonly AppDbContext _context;

        public NegociosController(AppDbContext context)
        {
            _context = context;
        }

        private int ObtenerUserId()
        {
            var idStr =
                User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value ??
                User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

            return int.Parse(idStr!);
        }

        [Authorize(Roles = Roles.Propietario)]
        [HttpGet("mis-negocios")]
        public async Task<IActionResult> MisNegocios()
        {
            var userId = ObtenerUserId();

            var negocios = await _context.Negocios
                .Where(n => n.PropietarioId == userId && n.Activo)
                .Select(n => new NegocioDto { Id = n.Id, Nombre = n.Nombre, Tipo = n.Tipo })
                .ToListAsync();

            return Ok(negocios);
        }

        [Authorize(Roles = Roles.Propietario)]
        [HttpPost]
        public async Task<IActionResult> CrearNegocio([FromBody] Negocio negocio)
        {
            negocio.PropietarioId = ObtenerUserId();
            negocio.FechaCreacion = DateTime.UtcNow;
            negocio.Activo = true;

            _context.Negocios.Add(negocio);
            await _context.SaveChangesAsync();

            return Ok(negocio);
        }

        [Authorize(Roles = Roles.Propietario)]
        [HttpPut("{id}")]
        public async Task<IActionResult> EditarNegocio(int id, [FromBody] Negocio datos)
        {
            var negocio = await _context.Negocios
                .FirstOrDefaultAsync(n => n.Id == id && n.PropietarioId == ObtenerUserId());

            if (negocio == null)
            {
                return NotFound();
            }

            negocio.Nombre = datos.Nombre;
            negocio.Tipo = datos.Tipo;
            negocio.Direccion = datos.Direccion;

            await _context.SaveChangesAsync();

            return Ok(negocio);
        }

        [Authorize(Roles = Roles.Propietario)]
        [HttpDelete("{id}")]
        public async Task<IActionResult> EliminarNegocio(int id)
        {
            var negocio = await _context.Negocios
                .FirstOrDefaultAsync(n => n.Id == id && n.PropietarioId == ObtenerUserId());

            if (negocio == null)
            {
                return NotFound();
            }

            negocio.Activo = false;
            await _context.SaveChangesAsync();

            return NoContent();
        }
    }
}