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
    public class FacturasController : ControllerBase
    {
        private readonly AppDbContext _contexto;

        public FacturasController(AppDbContext contexto)
        {
            _contexto = contexto;
        }

        private int? ObtenerNegocioId()
        {
            var valor = User.FindFirst("negocioId")?.Value;
            return int.TryParse(valor, out var id) ? id : null;
        }

        // GET api/facturas
        [HttpGet]
        public async Task<ActionResult> ObtenerFacturas()
        {
            var negocioId = ObtenerNegocioId();
            var facturas = await _contexto.Facturas
                .Include(f => f.Proveedor)
                .Include(f => f.Lineas)
                .Where(f => f.NegocioId == negocioId)
                .OrderByDescending(f => f.Fecha)
                .Select(f => new
                {
                    f.Id,
                    f.Numero,
                    f.ProveedorId,
                    NombreProveedor = f.Proveedor != null ? f.Proveedor.Nombre : null,
                    f.Fecha,
                    f.FechaVencimiento,
                    f.BaseImponible,
                    f.PorcentajeIva,
                    f.CuotaIva,
                    f.Total,
                    f.Concepto,
                    f.Estado,
                    f.DocumentoUrl,
                    f.FechaCreacion,
                    NumeroLineas = f.Lineas.Count
                })
                .ToListAsync();

            return Ok(facturas);
        }

        // GET api/facturas/{id}
        [HttpGet("{id}")]
        public async Task<ActionResult> ObtenerFacturaPorId(int id)
        {
            var negocioId = ObtenerNegocioId();
            var factura = await _contexto.Facturas
                .Include(f => f.Proveedor)
                .Include(f => f.Lineas)
                    .ThenInclude(l => l.Articulo)
                .Where(f => f.Id == id && f.NegocioId == negocioId)
                .Select(f => new
                {
                    f.Id,
                    f.Numero,
                    f.ProveedorId,
                    NombreProveedor = f.Proveedor != null ? f.Proveedor.Nombre : null,
                    f.Fecha,
                    f.FechaVencimiento,
                    f.BaseImponible,
                    f.PorcentajeIva,
                    f.CuotaIva,
                    f.Total,
                    f.Concepto,
                    f.Estado,
                    f.DocumentoUrl,
                    Lineas = f.Lineas.Select(l => new
                    {
                        l.Id,
                        l.ArticuloId,
                        NombreArticulo = l.Articulo != null ? l.Articulo.Nombre : null,
                        l.Descripcion,
                        l.Cantidad,
                        l.PrecioUnitario,
                        l.Subtotal
                    })
                })
                .FirstOrDefaultAsync();

            if (factura == null)
                return NotFound(new { mensaje = "Factura no encontrada." });

            return Ok(factura);
        }

        // POST api/facturas
        [HttpPost]
        [Authorize(Roles = $"{Roles.Propietario},{Roles.Encargado}")]
        public async Task<ActionResult> CrearFactura(CrearFacturaDto dto)
        {
            var negocioId = ObtenerNegocioId();

            var numeroExiste = await _contexto.Facturas.AnyAsync(f => f.Numero == dto.Numero && f.NegocioId == negocioId);
            if (numeroExiste)
                return BadRequest(new { mensaje = "Ya existe una factura con ese número." });

            if (dto.ProveedorId.HasValue)
            {
                var proveedorExiste = await _contexto.Proveedores.AnyAsync(p => p.Id == dto.ProveedorId && p.NegocioId == negocioId);
                if (!proveedorExiste)
                    return NotFound(new { mensaje = "El proveedor no existe." });
            }

            var cuotaIva = Math.Round(dto.BaseImponible * dto.PorcentajeIva / 100, 2);
            var total = dto.BaseImponible + cuotaIva;

            var factura = new Factura
            {
                Numero = dto.Numero,
                ProveedorId = dto.ProveedorId,
                Fecha = dto.Fecha,
                FechaVencimiento = dto.FechaVencimiento,
                BaseImponible = dto.BaseImponible,
                PorcentajeIva = dto.PorcentajeIva,
                CuotaIva = cuotaIva,
                Total = total,
                Concepto = dto.Concepto,
                Estado = dto.Estado,
                FechaCreacion = DateTime.UtcNow,
                NegocioId = negocioId
            };

            // Procesar líneas si las hay
            foreach (var lineaDto in dto.Lineas)
            {
                if (lineaDto.ArticuloId.HasValue)
                {
                    var articuloExiste = await _contexto.Articulos.AnyAsync(a => a.Id == lineaDto.ArticuloId && a.NegocioId == negocioId);
                    if (!articuloExiste)
                        return NotFound(new { mensaje = $"El artículo con id {lineaDto.ArticuloId} no existe." });
                }

                factura.Lineas.Add(new LineaFactura
                {
                    ArticuloId = lineaDto.ArticuloId,
                    Descripcion = lineaDto.Descripcion,
                    Cantidad = lineaDto.Cantidad,
                    PrecioUnitario = lineaDto.PrecioUnitario,
                    Subtotal = Math.Round(lineaDto.Cantidad * lineaDto.PrecioUnitario, 2),
                    NegocioId = negocioId
                });
            }

            _contexto.Facturas.Add(factura);
            await _contexto.SaveChangesAsync();

            return CreatedAtAction(nameof(ObtenerFacturaPorId), new { id = factura.Id }, new
            {
                mensaje = "Factura creada correctamente.",
                factura.Id,
                factura.Numero,
                factura.BaseImponible,
                factura.CuotaIva,
                factura.Total
            });
        }

        // PUT api/facturas/{id}
        [HttpPut("{id}")]
        [Authorize(Roles = $"{Roles.Propietario},{Roles.Encargado}")]
        public async Task<ActionResult> ActualizarFactura(int id, ActualizarFacturaDto dto)
        {
            var negocioId = ObtenerNegocioId();
            var factura = await _contexto.Facturas
                .FirstOrDefaultAsync(f => f.Id == id && f.NegocioId == negocioId);

            if (factura == null)
                return NotFound(new { mensaje = "Factura no encontrada." });

            var numeroExiste = await _contexto.Facturas
                .AnyAsync(f => f.Numero == dto.Numero && f.Id != id && f.NegocioId == negocioId);
            if (numeroExiste)
                return BadRequest(new { mensaje = "Ya existe otra factura con ese número." });

            if (dto.ProveedorId.HasValue)
            {
                var proveedorExiste = await _contexto.Proveedores.AnyAsync(p => p.Id == dto.ProveedorId && p.NegocioId == negocioId);
                if (!proveedorExiste)
                    return NotFound(new { mensaje = "El proveedor no existe." });
            }

            var cuotaIva = Math.Round(dto.BaseImponible * dto.PorcentajeIva / 100, 2);

            factura.Numero = dto.Numero;
            factura.ProveedorId = dto.ProveedorId;
            factura.Fecha = dto.Fecha;
            factura.FechaVencimiento = dto.FechaVencimiento;
            factura.BaseImponible = dto.BaseImponible;
            factura.PorcentajeIva = dto.PorcentajeIva;
            factura.CuotaIva = cuotaIva;
            factura.Total = dto.BaseImponible + cuotaIva;
            factura.Concepto = dto.Concepto;
            factura.Estado = dto.Estado;

            await _contexto.SaveChangesAsync();

            return Ok(new { mensaje = "Factura actualizada correctamente." });
        }

        // DELETE api/facturas/{id}
        [HttpDelete("{id}")]
        [Authorize(Roles = Roles.Propietario)]
        public async Task<ActionResult> EliminarFactura(int id)
        {
            var negocioId = ObtenerNegocioId();
            var factura = await _contexto.Facturas
                .FirstOrDefaultAsync(f => f.Id == id && f.NegocioId == negocioId);

            if (factura == null)
                return NotFound(new { mensaje = "Factura no encontrada." });

            _contexto.Facturas.Remove(factura);
            await _contexto.SaveChangesAsync();

            return Ok(new { mensaje = "Factura eliminada correctamente." });
        }

        // GET api/facturas/proximas-vencer
        [HttpGet("proximas-vencer")]
        public async Task<ActionResult> ObtenerProximasVencer([FromQuery] int dias = 7)
        {
            var negocioId = ObtenerNegocioId();
            var limite = DateTime.UtcNow.AddDays(dias);

            var facturas = await _contexto.Facturas
                .Include(f => f.Proveedor)
                .Where(f => f.NegocioId == negocioId
                         && f.Estado == EstadosFactura.Pendiente
                         && f.FechaVencimiento.HasValue
                         && f.FechaVencimiento <= limite
                         && f.FechaVencimiento >= DateTime.UtcNow)
                .OrderBy(f => f.FechaVencimiento)
                .Select(f => new
                {
                    f.Id,
                    f.Numero,
                    NombreProveedor = f.Proveedor != null ? f.Proveedor.Nombre : null,
                    f.FechaVencimiento,
                    f.Total,
                    f.Estado,
                    DiasRestantes = (int)(f.FechaVencimiento!.Value - DateTime.UtcNow).TotalDays
                })
                .ToListAsync();

            return Ok(facturas);
        }

        // GET api/facturas/resumen-iva
        [HttpGet("resumen-iva")]
        [Authorize(Roles = Roles.Propietario)]
        public async Task<ActionResult> ObtenerResumenIva(
            [FromQuery] DateTime? desde,
            [FromQuery] DateTime? hasta)
        {
            var negocioId = ObtenerNegocioId();
            var query = _contexto.Facturas.Where(f => f.NegocioId == negocioId && f.Activo);

            if (desde.HasValue) query = query.Where(f => f.Fecha >= desde);
            if (hasta.HasValue) query = query.Where(f => f.Fecha <= hasta);

            var resumen = await query
                .GroupBy(f => f.PorcentajeIva)
                .Select(g => new
                {
                    PorcentajeIva = g.Key,
                    BaseImponibleTotal = g.Sum(f => f.BaseImponible),
                    CuotaIvaTotal = g.Sum(f => f.CuotaIva),
                    TotalFacturas = g.Sum(f => f.Total),
                    NumeroFacturas = g.Count()
                })
                .OrderBy(r => r.PorcentajeIva)
                .ToListAsync();

            return Ok(resumen);
        }

        // ================================================================
// AÑADIR estos métodos al final de FacturasController.cs
// (antes del último corchete de cierre de la clase)
// ================================================================

        // CU20 — Exportar facturas a CSV
        // GET api/facturas/exportar-csv
        [HttpGet("exportar-csv")]
        [Authorize(Roles = Roles.Propietario)]
        public async Task<ActionResult> ExportarCsv(
            [FromQuery] DateTime? desde,
            [FromQuery] DateTime? hasta)
        {
            var negocioId = ObtenerNegocioId();
            var query = _contexto.Facturas
                .Include(f => f.Proveedor)
                .Where(f => f.NegocioId == negocioId && f.Activo)
                .AsQueryable();

            if (desde.HasValue) query = query.Where(f => f.Fecha >= desde);
            if (hasta.HasValue) query = query.Where(f => f.Fecha <= hasta);

            var facturas = await query
                .OrderByDescending(f => f.Fecha)
                .ToListAsync();

            var sb = new System.Text.StringBuilder();

            // Cabecera
            sb.AppendLine("Numero;Proveedor;Fecha;FechaVencimiento;BaseImponible;PorcentajeIVA;CuotaIVA;Total;Estado;Concepto");

            // Filas
            foreach (var f in facturas)
            {
                sb.AppendLine(
                    $"{f.Numero};" +
                    $"{(f.Proveedor != null ? f.Proveedor.Nombre : "")};" +
                    $"{f.Fecha:dd/MM/yyyy};" +
                    $"{(f.FechaVencimiento.HasValue ? f.FechaVencimiento.Value.ToString("dd/MM/yyyy") : "")};" +
                    $"{f.BaseImponible};" +
                    $"{f.PorcentajeIva}%;" +
                    $"{f.CuotaIva};" +
                    $"{f.Total};" +
                    $"{f.Estado};" +
                    $"{f.Concepto ?? ""}"
                );
            }

            var bytes = System.Text.Encoding.UTF8.GetBytes(sb.ToString());
            var nombreArchivo = $"facturas_{DateTime.UtcNow:yyyyMMdd}.csv";

            return File(bytes, "text/csv", nombreArchivo);
        }

        // CU15 — Adjuntar documento a una factura (PDF o imagen)
        // POST api/facturas/{id}/documento
        [ApiExplorerSettings(IgnoreApi = true)]
        [HttpPost("{id}/documento")]
        [Authorize(Roles = $"{Roles.Propietario},{Roles.Encargado}")]
        public async Task<ActionResult> SubirDocumento(int id, [FromForm] IFormFile archivo)
        {
            var negocioId = ObtenerNegocioId();
            var factura = await _contexto.Facturas
                .FirstOrDefaultAsync(f => f.Id == id && f.NegocioId == negocioId);

            if (factura == null)
                return NotFound(new { mensaje = "Factura no encontrada." });

            if (archivo == null || archivo.Length == 0)
                return BadRequest(new { mensaje = "No se ha enviado ningún archivo." });

            // Solo permitimos PDF e imágenes
            var extensionesPermitidas = new[] { ".pdf", ".jpg", ".jpeg", ".png" };
            var extension = Path.GetExtension(archivo.FileName).ToLower();

            if (!extensionesPermitidas.Contains(extension))
                return BadRequest(new { mensaje = "Solo se permiten archivos PDF, JPG o PNG." });

            // Tamaño máximo 10MB
            if (archivo.Length > 10 * 1024 * 1024)
                return BadRequest(new { mensaje = "El archivo no puede superar los 10MB." });

            // Carpeta de almacenamiento
            var carpeta = Path.Combine(Directory.GetCurrentDirectory(), "Uploads", "Facturas");
            if (!Directory.Exists(carpeta))
                Directory.CreateDirectory(carpeta);

            // Nombre único para evitar colisiones
            var nombreArchivo = $"factura_{id}_{DateTime.UtcNow:yyyyMMddHHmmss}{extension}";
            var rutaCompleta = Path.Combine(carpeta, nombreArchivo);

            using (var stream = new FileStream(rutaCompleta, FileMode.Create))
            {
                await archivo.CopyToAsync(stream);
            }

            // Guardar la ruta relativa en la factura
            factura.DocumentoUrl = $"/uploads/facturas/{nombreArchivo}";
            await _contexto.SaveChangesAsync();

            return Ok(new
            {
                mensaje = "Documento adjuntado correctamente.",
                documentoUrl = factura.DocumentoUrl
            });
        }

        // GET api/facturas/{id}/documento — Descargar el documento
        [HttpGet("{id}/documento")]
        [AllowAnonymous]
        public async Task<ActionResult> DescargarDocumento(int id)
        {
            var factura = await _contexto.Facturas.FindAsync(id);

            if (factura == null)
                return NotFound(new { mensaje = "Factura no encontrada." });

            if (string.IsNullOrEmpty(factura.DocumentoUrl))
                return NotFound(new { mensaje = "Esta factura no tiene documento adjunto." });

            var carpeta = Path.Combine(Directory.GetCurrentDirectory(), "Uploads", "Facturas");
            var nombreArchivo = Path.GetFileName(factura.DocumentoUrl);
            var rutaCompleta = Path.Combine(carpeta, nombreArchivo);

            if (!System.IO.File.Exists(rutaCompleta))
                return NotFound(new { mensaje = "El archivo no se encontró en el servidor." });

            var extension = Path.GetExtension(nombreArchivo).ToLower();
            var contentType = extension switch
            {
                ".pdf" => "application/pdf",
                ".jpg" or ".jpeg" => "image/jpeg",
                ".png" => "image/png",
                _ => "application/octet-stream"
            };

            var bytes = await System.IO.File.ReadAllBytesAsync(rutaCompleta);
            return File(bytes, contentType, nombreArchivo);
        }
    }
}