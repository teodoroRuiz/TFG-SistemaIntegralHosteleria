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
    public class ArticulosController : ControllerBase
    {
        private readonly AppDbContext _contexto;

        public ArticulosController(AppDbContext contexto)
        {
            _contexto = contexto;
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<Articulo>>> ObtenerArticulos()
        {
            var articulos = await _contexto.Articulos
                .OrderBy(a => a.Nombre)
                .ToListAsync();

            return Ok(articulos);
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<Articulo>> ObtenerArticuloPorId(int id)
        {
            var articulo = await _contexto.Articulos.FindAsync(id);

            if (articulo == null)
            {
                return NotFound(new { mensaje = "Artículo no encontrado." });
            }

            return Ok(articulo);
        }

        [HttpPost]
        public async Task<ActionResult<Articulo>> CrearArticulo(Articulo articulo)
        {
            articulo.FechaCreacion = DateTime.UtcNow;

            _contexto.Articulos.Add(articulo);
            await _contexto.SaveChangesAsync();

            // Registrar movimiento de entrada inicial si el stock de alta es mayor que cero
            if (articulo.StockActual > 0)
            {
                var movimientoInicial = new TfgHosteleria.Api.Models.MovimientoInventario
                {
                    ArticuloId = articulo.Id,
                    Cantidad = articulo.StockActual,
                    Tipo = "entrada",
                    Motivo = "Stock inicial al dar de alta el artículo",
                    Fecha = DateTime.UtcNow
                };
                _contexto.MovimientosInventario.Add(movimientoInicial);
                await _contexto.SaveChangesAsync();
            }

            return CreatedAtAction(
                nameof(ObtenerArticuloPorId),
                new { id = articulo.Id },
                articulo
            );
        }

        [HttpPut("{id}")]
        public async Task<ActionResult> ActualizarArticulo(int id, Articulo articuloActualizado)
        {
            var articulo = await _contexto.Articulos.FindAsync(id);

            if (articulo == null)
            {
                return NotFound(new { mensaje = "Artículo no encontrado." });
            }

            articulo.Nombre = articuloActualizado.Nombre;
            articulo.Descripcion = articuloActualizado.Descripcion;
            articulo.Unidad = articuloActualizado.Unidad;
            articulo.StockActual = articuloActualizado.StockActual;
            articulo.StockMinimo = articuloActualizado.StockMinimo;
            articulo.CosteMedio = articuloActualizado.CosteMedio;
            articulo.Categoria = articuloActualizado.Categoria;
            articulo.Activo = articuloActualizado.Activo;

            await _contexto.SaveChangesAsync();

            return Ok(new { mensaje = "Artículo actualizado correctamente." });
        }

        [HttpDelete("{id}")]
        public async Task<ActionResult> EliminarArticulo(int id)
        {
            var articulo = await _contexto.Articulos.FindAsync(id);

            if (articulo == null)
            {
                return NotFound(new { mensaje = "Artículo no encontrado." });
            }

            _contexto.Articulos.Remove(articulo);
            await _contexto.SaveChangesAsync();

            return Ok(new { mensaje = "Artículo eliminado correctamente." });
        }

        [HttpGet("stock-bajo")]
        public async Task<ActionResult<IEnumerable<Articulo>>> ObtenerArticulosStockBajo()
        {
            var articulos = await _contexto.Articulos
                .Where(a => a.StockActual <= a.StockMinimo && a.Activo)
                .OrderBy(a => a.StockActual)
                .ToListAsync();

            return Ok(articulos);
        }

        [HttpGet("reposicion")]
        public async Task<ActionResult> ObtenerPropuestaReposicion()
        {
            var articulos = await _contexto.Articulos
                .Where(a => a.Activo && a.StockActual <= a.StockMinimo)
                .ToListAsync();

            var resultado = articulos.Select(a => new
            {
                a.Id,
                a.Nombre,
                a.StockActual,
                a.StockMinimo,
                CantidadAReponer = (a.StockMinimo * 2) - a.StockActual
            });

            return Ok(resultado);
        }
    }
}