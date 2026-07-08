using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TfgHosteleria.Api.Data;
using TfgHosteleria.Api.Models;
using TfgHosteleria.Api.Dtos;

namespace TfgHosteleria.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class ProveedoresController : ControllerBase
    {
        private readonly AppDbContext _contexto;

        public ProveedoresController(AppDbContext contexto)
        {
            _contexto = contexto;
        }

        private int? ObtenerNegocioId()
        {
            var valor = User.FindFirst("negocioId")?.Value;
            return int.TryParse(valor, out var id) ? id : null;
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<Proveedor>>> ObtenerProveedores()
        {
            var negocioId = ObtenerNegocioId();
            var proveedores = await _contexto.Proveedores
                .Where(p => p.NegocioId == negocioId)
                .OrderBy(p => p.Nombre)
                .ToListAsync();

            return Ok(proveedores);
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<Proveedor>> ObtenerProveedorPorId(int id)
        {
            var negocioId = ObtenerNegocioId();
            var proveedor = await _contexto.Proveedores
                .FirstOrDefaultAsync(p => p.Id == id && p.NegocioId == negocioId);

            if (proveedor == null)
            {
                return NotFound(new { mensaje = "Proveedor no encontrado." });
            }

            return Ok(proveedor);
        }

        [HttpPost]
        public async Task<ActionResult<Proveedor>> CrearProveedor(Proveedor proveedor)
        {
            proveedor.FechaCreacion = DateTime.UtcNow;
            proveedor.NegocioId = ObtenerNegocioId();

            _contexto.Proveedores.Add(proveedor);
            await _contexto.SaveChangesAsync();

            return CreatedAtAction(
                nameof(ObtenerProveedorPorId),
                new { id = proveedor.Id },
                proveedor
            );
        }

        [HttpPut("{id}")]
        public async Task<ActionResult> ActualizarProveedor(int id, Proveedor proveedorActualizado)
        {
            var negocioId = ObtenerNegocioId();
            var proveedor = await _contexto.Proveedores
                .FirstOrDefaultAsync(p => p.Id == id && p.NegocioId == negocioId);

            if (proveedor == null)
            {
                return NotFound(new { mensaje = "Proveedor no encontrado." });
            }

            proveedor.Nombre = proveedorActualizado.Nombre;
            proveedor.CIF = proveedorActualizado.CIF;
            proveedor.Telefono = proveedorActualizado.Telefono;
            proveedor.Email = proveedorActualizado.Email;
            proveedor.Direccion = proveedorActualizado.Direccion;
            proveedor.PersonaContacto = proveedorActualizado.PersonaContacto;
            proveedor.Activo = proveedorActualizado.Activo;

            await _contexto.SaveChangesAsync();

            return Ok(new { mensaje = "Proveedor actualizado correctamente." });
        }

        [HttpDelete("{id}")]
        public async Task<ActionResult> EliminarProveedor(int id)
        {
            var negocioId = ObtenerNegocioId();
            var proveedor = await _contexto.Proveedores
                .FirstOrDefaultAsync(p => p.Id == id && p.NegocioId == negocioId);

            if (proveedor == null)
            {
                return NotFound(new { mensaje = "Proveedor no encontrado." });
            }

            _contexto.Proveedores.Remove(proveedor);
            await _contexto.SaveChangesAsync();

            return Ok(new { mensaje = "Proveedor eliminado correctamente." });
        }

        // ================================================================
// AÑADIR estos métodos al final de ProveedoresController.cs
// (antes del último corchete de cierre de la clase)
// ================================================================

        // CU12 — Historial de compras por proveedor
        // GET api/proveedores/{id}/historial-compras
        [HttpGet("{id}/historial-compras")]
        public async Task<ActionResult> ObtenerHistorialCompras(int id)
        {
            var negocioId = ObtenerNegocioId();
            var proveedor = await _contexto.Proveedores
                .FirstOrDefaultAsync(p => p.Id == id && p.NegocioId == negocioId);

            if (proveedor == null)
                return NotFound(new { mensaje = "Proveedor no encontrado." });

            var facturas = await _contexto.Facturas
                .Include(f => f.Lineas)
                    .ThenInclude(l => l.Articulo)
                .Where(f => f.ProveedorId == id && f.NegocioId == negocioId && f.Activo)
                .OrderByDescending(f => f.Fecha)
                .Select(f => new
                {
                    f.Id,
                    f.Numero,
                    f.Fecha,
                    f.Total,
                    f.Estado,
                    f.Concepto,
                    Lineas = f.Lineas.Select(l => new
                    {
                        l.Descripcion,
                        NombreArticulo = l.Articulo != null ? l.Articulo.Nombre : null,
                        l.Cantidad,
                        l.PrecioUnitario,
                        l.Subtotal
                    })
                })
                .ToListAsync();

            var articulosIds = await _contexto.ArticulosProveedor
                .Where(ap => ap.ProveedorId == id && ap.NegocioId == negocioId)
                .Select(ap => ap.ArticuloId)
                .ToListAsync();

            var movimientos = await _contexto.MovimientosInventario
                .Include(m => m.Articulo)
                .Where(m => articulosIds.Contains(m.ArticuloId) && m.NegocioId == negocioId && m.Tipo == "entrada")
                .OrderByDescending(m => m.Fecha)
                .Select(m => new
                {
                    m.Id,
                    m.ArticuloId,
                    NombreArticulo = m.Articulo != null ? m.Articulo.Nombre : null,
                    m.Cantidad,
                    m.Motivo,
                    m.Fecha
                })
                .ToListAsync();

            return Ok(new
            {
                ProveedorId = id,
                NombreProveedor = proveedor.Nombre,
                TotalFacturas = facturas.Count,
                TotalGastado = Math.Round(facturas.Sum(f => f.Total), 2),
                Facturas = facturas,
                Movimientos = movimientos
            });
        }

        // CU13 — Añadir rating a un proveedor
        // POST api/proveedores/{id}/ratings
        [HttpPost("{id}/ratings")]
        public async Task<ActionResult> AgregarRating(int id, CrearRatingDto dto)
        {
            var negocioId = ObtenerNegocioId();
            var proveedor = await _contexto.Proveedores
                .FirstOrDefaultAsync(p => p.Id == id && p.NegocioId == negocioId);

            if (proveedor == null)
                return NotFound(new { mensaje = "Proveedor no encontrado." });

            if (dto.Puntuacion < 1 || dto.Puntuacion > 5)
                return BadRequest(new { mensaje = "La puntuación debe estar entre 1 y 5." });

            var rating = new RatingProveedor
            {
                ProveedorId = id,
                Puntuacion = dto.Puntuacion,
                Comentario = dto.Comentario,
                FechaCreacion = DateTime.UtcNow,
                NegocioId = negocioId
            };

            _contexto.RatingsProveedor.Add(rating);
            await _contexto.SaveChangesAsync();

            return Ok(new { mensaje = "Valoración registrada correctamente.", rating.Id });
        }

        // CU13 — Consultar ratings de un proveedor
        // GET api/proveedores/{id}/ratings
        [HttpGet("{id}/ratings")]
        public async Task<ActionResult> ObtenerRatings(int id)
        {
            var negocioId = ObtenerNegocioId();
            var proveedor = await _contexto.Proveedores
                .FirstOrDefaultAsync(p => p.Id == id && p.NegocioId == negocioId);

            if (proveedor == null)
                return NotFound(new { mensaje = "Proveedor no encontrado." });

            var ratings = await _contexto.RatingsProveedor
                .Where(r => r.ProveedorId == id && r.NegocioId == negocioId)
                .OrderByDescending(r => r.FechaCreacion)
                .ToListAsync();

            var mediaTotal = ratings.Count > 0
                ? Math.Round(ratings.Average(r => r.Puntuacion), 1)
                : 0;

            return Ok(new
            {
                ProveedorId = id,
                NombreProveedor = proveedor.Nombre,
                MediaPuntuacion = mediaTotal,
                TotalValoraciones = ratings.Count,
                Valoraciones = ratings
            });
        }
    }
}