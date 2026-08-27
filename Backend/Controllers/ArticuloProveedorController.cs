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
    public class ArticulosProveedorController : ControllerBase
    {
        private readonly AppDbContext _contexto;

        public ArticulosProveedorController(AppDbContext contexto)
        {
            _contexto = contexto;
        }

        private int? ObtenerNegocioId()
        {
            var valor = User.FindFirst("negocioId")?.Value;
            return int.TryParse(valor, out var id) ? id : null;
        }

        [HttpGet]
        public async Task<ActionResult> ObtenerRelaciones()
        {
            var negocioId = ObtenerNegocioId();
            var relaciones = await _contexto.ArticulosProveedor
                .Include(ap => ap.Articulo)
                .Include(ap => ap.Proveedor)
                .Where(ap => ap.NegocioId == negocioId)
                .OrderBy(ap => ap.Id)
                .Select(ap => new
                {
                    ap.Id,
                    ap.ArticuloId,
                    NombreArticulo = ap.Articulo != null ? ap.Articulo.Nombre : null,
                    ap.ProveedorId,
                    NombreProveedor = ap.Proveedor != null ? ap.Proveedor.Nombre : null,
                    ap.PrecioCompra,
                    ap.ReferenciaProveedor,
                    ap.EsProveedorPrincipal,
                    ap.FechaCreacion
                })
                .ToListAsync();

            return Ok(relaciones);
        }

        [HttpPost]
        public async Task<ActionResult> CrearRelacion(ArticuloProveedor relacion)
        {
            var negocioId = ObtenerNegocioId();

            var articuloExiste = await _contexto.Articulos.AnyAsync(a => a.Id == relacion.ArticuloId && a.NegocioId == negocioId);
            if (!articuloExiste)
            {
                return NotFound(new { mensaje = "El artículo no existe." });
            }

            var proveedorExiste = await _contexto.Proveedores.AnyAsync(p => p.Id == relacion.ProveedorId && p.NegocioId == negocioId);
            if (!proveedorExiste)
            {
                return NotFound(new { mensaje = "El proveedor no existe." });
            }

            var relacionExistente = await _contexto.ArticulosProveedor.AnyAsync(ap =>
                ap.ArticuloId == relacion.ArticuloId &&
                ap.ProveedorId == relacion.ProveedorId &&
                ap.NegocioId == negocioId);

            if (relacionExistente)
            {
                return BadRequest(new { mensaje = "La relación entre artículo y proveedor ya existe." });
            }

            relacion.FechaCreacion = DateTime.UtcNow;
            relacion.NegocioId = negocioId;

            _contexto.ArticulosProveedor.Add(relacion);
            await _contexto.SaveChangesAsync();

            return Ok(new { mensaje = "Relación creada correctamente." });
        }

        [HttpGet("articulo/{articuloId}")]
        public async Task<ActionResult> ObtenerProveedoresPorArticulo(int articuloId)
        {
            var negocioId = ObtenerNegocioId();
            var articulo = await _contexto.Articulos
                .FirstOrDefaultAsync(a => a.Id == articuloId && a.NegocioId == negocioId);

            if (articulo == null)
            {
                return NotFound(new { mensaje = "El artículo no existe." });
            }

            var relaciones = await _contexto.ArticulosProveedor
                .Include(ap => ap.Proveedor)
                .Where(ap => ap.ArticuloId == articuloId && ap.NegocioId == negocioId)
                .OrderBy(ap => ap.Proveedor != null ? ap.Proveedor.Nombre : string.Empty)
                .Select(ap => new
                {
                    ap.Id,
                    ap.ArticuloId,
                    NombreArticulo = articulo.Nombre,
                    ap.ProveedorId,
                    NombreProveedor = ap.Proveedor != null ? ap.Proveedor.Nombre : null,
                    ap.PrecioCompra,
                    ap.ReferenciaProveedor,
                    ap.EsProveedorPrincipal,
                    ap.FechaCreacion
                })
                .ToListAsync();

            return Ok(relaciones);
        }

        [HttpGet("proveedor/{proveedorId}")]
        public async Task<ActionResult> ObtenerArticulosPorProveedor(int proveedorId)
        {
            var negocioId = ObtenerNegocioId();
            var proveedor = await _contexto.Proveedores
                .FirstOrDefaultAsync(p => p.Id == proveedorId && p.NegocioId == negocioId);

            if (proveedor == null)
            {
                return NotFound(new { mensaje = "El proveedor no existe." });
            }

            var relaciones = await _contexto.ArticulosProveedor
                .Include(ap => ap.Articulo)
                .Where(ap => ap.ProveedorId == proveedorId && ap.NegocioId == negocioId)
                .OrderBy(ap => ap.Articulo != null ? ap.Articulo.Nombre : string.Empty)
                .Select(ap => new
                {
                    ap.Id,
                    ap.ArticuloId,
                    NombreArticulo = ap.Articulo != null ? ap.Articulo.Nombre : null,
                    ap.ProveedorId,
                    NombreProveedor = proveedor.Nombre,
                    ap.PrecioCompra,
                    ap.ReferenciaProveedor,
                    ap.EsProveedorPrincipal,
                    ap.FechaCreacion
                })
                .ToListAsync();

            return Ok(relaciones);
        }

        [HttpDelete("{id}")]
        public async Task<ActionResult> EliminarRelacion(int id)
        {
            var negocioId = ObtenerNegocioId();
            var relacion = await _contexto.ArticulosProveedor
                .FirstOrDefaultAsync(ap => ap.Id == id && ap.NegocioId == negocioId);

            if (relacion == null)
            {
                return NotFound(new { mensaje = "Relación no encontrada." });
            }

            _contexto.ArticulosProveedor.Remove(relacion);
            await _contexto.SaveChangesAsync();

            return Ok(new { mensaje = "Relación eliminada correctamente." });
        }
    }
}