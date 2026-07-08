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
    public class MovimientosInventarioController : ControllerBase
    {
        private readonly AppDbContext _contexto;

        public MovimientosInventarioController(AppDbContext contexto)
        {
            _contexto = contexto;
        }

        private int? ObtenerNegocioId()
        {
            var valor = User.FindFirst("negocioId")?.Value;
            return int.TryParse(valor, out var id) ? id : null;
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<MovimientoInventario>>> ObtenerMovimientos()
        {
            var negocioId = ObtenerNegocioId();
            var movimientos = await _contexto.MovimientosInventario
                .Include(m => m.Articulo)
                .Where(m => m.NegocioId == negocioId)
                .OrderByDescending(m => m.Fecha)
                .ToListAsync();

            return Ok(movimientos);
        }

        [HttpGet("{id}")]
        public async Task<ActionResult<MovimientoInventario>> ObtenerMovimientoPorId(int id)
        {
            var negocioId = ObtenerNegocioId();
            var movimiento = await _contexto.MovimientosInventario
                .Include(m => m.Articulo)
                .FirstOrDefaultAsync(m => m.Id == id && m.NegocioId == negocioId);

            if (movimiento == null)
            {
                return NotFound(new { mensaje = "Movimiento no encontrado." });
            }

            return Ok(movimiento);
        }

        [HttpPost]
        public async Task<ActionResult> CrearMovimiento(MovimientoInventario movimiento)
        {
            var negocioId = ObtenerNegocioId();
            var articulo = await _contexto.Articulos
                .FirstOrDefaultAsync(a => a.Id == movimiento.ArticuloId && a.NegocioId == negocioId);

            if (articulo == null)
            {
                return NotFound(new { mensaje = "El artículo no existe." });
            }

            if (movimiento.Cantidad <= 0)
            {
                return BadRequest(new { mensaje = "La cantidad debe ser mayor que cero." });
            }

            var tipoMovimiento = movimiento.Tipo.Trim().ToLower();

            if (tipoMovimiento != "entrada" && tipoMovimiento != "salida" && tipoMovimiento != "ajuste")
            {
                return BadRequest(new { mensaje = "El tipo debe ser: entrada, salida o ajuste." });
            }

            if (tipoMovimiento == "entrada")
            {
                articulo.StockActual += movimiento.Cantidad;
            }
            else if (tipoMovimiento == "salida")
            {
                if (articulo.StockActual < movimiento.Cantidad)
                {
                    return BadRequest(new { mensaje = "No hay stock suficiente para realizar la salida." });
                }

                articulo.StockActual -= movimiento.Cantidad;
            }
            else if (tipoMovimiento == "ajuste")
            {
                // El ajuste establece el stock al valor exacto indicado
                articulo.StockActual = movimiento.Cantidad;
            }

            movimiento.Tipo = tipoMovimiento;
            movimiento.Fecha = DateTime.UtcNow;
            movimiento.NegocioId = negocioId;

            _contexto.MovimientosInventario.Add(movimiento);
            await _contexto.SaveChangesAsync();

            return Ok(new
            {
                mensaje = "Movimiento registrado correctamente.",
                stockActual = articulo.StockActual
            });
        }

        [HttpGet("articulo/{articuloId}")]
        public async Task<ActionResult<IEnumerable<MovimientoInventario>>> ObtenerMovimientosPorArticulo(int articuloId)
        {
            var negocioId = ObtenerNegocioId();
            var existeArticulo = await _contexto.Articulos.AnyAsync(a => a.Id == articuloId && a.NegocioId == negocioId);

            if (!existeArticulo)
            {
                return NotFound(new { mensaje = "El artículo no existe." });
            }

            var movimientos = await _contexto.MovimientosInventario
                .Where(m => m.ArticuloId == articuloId && m.NegocioId == negocioId)
                .OrderByDescending(m => m.Fecha)
                .ToListAsync();

            return Ok(movimientos);
        }
    }
}