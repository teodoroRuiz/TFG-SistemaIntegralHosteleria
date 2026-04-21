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

        [HttpGet]
        public async Task<ActionResult> ObtenerRelaciones()
        {
            var relaciones = await _contexto.ArticulosProveedor
                .Include(ap => ap.Articulo)
                .Include(ap => ap.Proveedor)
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
            var articuloExiste = await _contexto.Articulos.AnyAsync(a => a.Id == relacion.ArticuloId);
            if (!articuloExiste)
            {
                return NotFound(new { mensaje = "El artículo no existe." });
            }

            var proveedorExiste = await _contexto.Proveedores.AnyAsync(p => p.Id == relacion.ProveedorId);
            if (!proveedorExiste)
            {
                return NotFound(new { mensaje = "El proveedor no existe." });
            }

            var relacionExistente = await _contexto.ArticulosProveedor.AnyAsync(ap =>
                ap.ArticuloId == relacion.ArticuloId &&
                ap.ProveedorId == relacion.ProveedorId);

            if (relacionExistente)
            {
                return BadRequest(new { mensaje = "La relación entre artículo y proveedor ya existe." });
            }

            relacion.FechaCreacion = DateTime.UtcNow;

            _contexto.ArticulosProveedor.Add(relacion);
            await _contexto.SaveChangesAsync();

            return Ok(new { mensaje = "Relación creada correctamente." });
        }

        [HttpGet("articulo/{articuloId}")]
        public async Task<ActionResult> ObtenerProveedoresPorArticulo(int articuloId)
        {
            var articulo = await _contexto.Articulos.FindAsync(articuloId);

            if (articulo == null)
            {
                return NotFound(new { mensaje = "El artículo no existe." });
            }

            var relaciones = await _contexto.ArticulosProveedor
                .Include(ap => ap.Proveedor)
                .Where(ap => ap.ArticuloId == articuloId)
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
            var proveedor = await _contexto.Proveedores.FindAsync(proveedorId);

            if (proveedor == null)
            {
                return NotFound(new { mensaje = "El proveedor no existe." });
            }

            var relaciones = await _contexto.ArticulosProveedor
                .Include(ap => ap.Articulo)
                .Where(ap => ap.ProveedorId == proveedorId)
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
            var relacion = await _contexto.ArticulosProveedor.FindAsync(id);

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