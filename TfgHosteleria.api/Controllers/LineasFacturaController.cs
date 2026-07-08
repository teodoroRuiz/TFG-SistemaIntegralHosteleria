using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TfgHosteleria.Api.Data;
using TfgHosteleria.Api.Dtos;
using TfgHosteleria.Api.Models;

namespace TfgHosteleria.Api.Controllers
{
    [ApiController]
    [Route("api/facturas/{facturaId}/lineas")]
    [Authorize]
    public class LineasFacturaController : ControllerBase
    {
        private readonly AppDbContext _contexto;

        public LineasFacturaController(AppDbContext contexto)
        {
            _contexto = contexto;
        }

        private int? ObtenerNegocioId()
        {
            var valor = User.FindFirst("negocioId")?.Value;
            return int.TryParse(valor, out var id) ? id : null;
        }

        // GET api/facturas/{facturaId}/lineas
        [HttpGet]
        public async Task<ActionResult> ObtenerLineas(int facturaId)
        {
            var negocioId = ObtenerNegocioId();
            var facturaExiste = await _contexto.Facturas.AnyAsync(f => f.Id == facturaId && f.NegocioId == negocioId);
            if (!facturaExiste)
                return NotFound(new { mensaje = "Factura no encontrada." });

            var lineas = await _contexto.LineasFactura
                .Include(l => l.Articulo)
                .Where(l => l.FacturaId == facturaId && l.NegocioId == negocioId)
                .Select(l => new
                {
                    l.Id,
                    l.FacturaId,
                    l.ArticuloId,
                    NombreArticulo = l.Articulo != null ? l.Articulo.Nombre : null,
                    l.Descripcion,
                    l.Cantidad,
                    l.PrecioUnitario,
                    l.Subtotal
                })
                .ToListAsync();

            return Ok(lineas);
        }

        // POST api/facturas/{facturaId}/lineas
        [HttpPost]
        [Authorize(Roles = $"{Roles.Propietario},{Roles.Encargado}")]
        public async Task<ActionResult> AgregarLinea(int facturaId, CrearLineaFacturaDto dto)
        {
            var negocioId = ObtenerNegocioId();
            var factura = await _contexto.Facturas
                .FirstOrDefaultAsync(f => f.Id == facturaId && f.NegocioId == negocioId);
            if (factura == null)
                return NotFound(new { mensaje = "Factura no encontrada." });

            if (dto.ArticuloId.HasValue)
            {
                var articuloExiste = await _contexto.Articulos.AnyAsync(a => a.Id == dto.ArticuloId && a.NegocioId == negocioId);
                if (!articuloExiste)
                    return NotFound(new { mensaje = "El artículo no existe." });
            }

            var linea = new LineaFactura
            {
                FacturaId = facturaId,
                ArticuloId = dto.ArticuloId,
                Descripcion = dto.Descripcion,
                Cantidad = dto.Cantidad,
                PrecioUnitario = dto.PrecioUnitario,
                Subtotal = Math.Round(dto.Cantidad * dto.PrecioUnitario, 2),
                NegocioId = negocioId
            };

            _contexto.LineasFactura.Add(linea);
            await _contexto.SaveChangesAsync();

            return Ok(new { mensaje = "Línea agregada correctamente.", linea.Id, linea.Subtotal });
        }

        // DELETE api/facturas/{facturaId}/lineas/{lineaId}
        [HttpDelete("{lineaId}")]
        [Authorize(Roles = $"{Roles.Propietario},{Roles.Encargado}")]
        public async Task<ActionResult> EliminarLinea(int facturaId, int lineaId)
        {
            var negocioId = ObtenerNegocioId();
            var linea = await _contexto.LineasFactura
                .FirstOrDefaultAsync(l => l.Id == lineaId && l.FacturaId == facturaId && l.NegocioId == negocioId);

            if (linea == null)
                return NotFound(new { mensaje = "Línea no encontrada." });

            _contexto.LineasFactura.Remove(linea);
            await _contexto.SaveChangesAsync();

            return Ok(new { mensaje = "Línea eliminada correctamente." });
        }
    }
}
