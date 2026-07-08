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
    public class EstadisticasController : ControllerBase
    {
        private readonly AppDbContext _contexto;

        public EstadisticasController(AppDbContext contexto)
        {
            _contexto = contexto;
        }

        private int? ObtenerNegocioId()
        {
            var valor = User.FindFirst("negocioId")?.Value;
            return int.TryParse(valor, out var id) ? id : null;
        }

        // ─────────────────────────────────────────────────────────────
        // CU21 — Dashboard con KPIs principales
        // GET api/estadisticas/dashboard
        // ─────────────────────────────────────────────────────────────
        [HttpGet("dashboard")]
        [Authorize(Roles = $"{Roles.Propietario},{Roles.Encargado}")]
        public async Task<ActionResult> ObtenerDashboard()
        {
            var negocioId = ObtenerNegocioId();
            var ahora = DateTime.UtcNow;
            var inicioMes = new DateTime(ahora.Year, ahora.Month, 1, 0, 0, 0, DateTimeKind.Utc);
            var finMes = inicioMes.AddMonths(1).AddTicks(-1);
            var en7Dias = ahora.AddDays(7);

            // Gastos del mes actual
            var gastosMes = await _contexto.Facturas
                .Where(f => f.NegocioId == negocioId && f.Activo && f.Fecha >= inicioMes && f.Fecha <= finMes)
                .SumAsync(f => (decimal?)f.Total) ?? 0;

            // Facturas pendientes de pago
            var facturasPendientes = await _contexto.Facturas
                .CountAsync(f => f.NegocioId == negocioId && f.Activo && f.Estado == EstadosFactura.Pendiente);

            var importePendiente = await _contexto.Facturas
                .Where(f => f.NegocioId == negocioId && f.Activo && f.Estado == EstadosFactura.Pendiente)
                .SumAsync(f => (decimal?)f.Total) ?? 0;

            // Próximos vencimientos (7 días)
            var proximosVencimientos = await _contexto.Facturas
                .CountAsync(f => f.NegocioId == negocioId
                              && f.Activo
                              && f.Estado == EstadosFactura.Pendiente
                              && f.FechaVencimiento.HasValue
                              && f.FechaVencimiento <= en7Dias
                              && f.FechaVencimiento >= ahora);

            // Artículos con stock bajo
            var articulosStockBajo = await _contexto.Articulos
                .CountAsync(a => a.NegocioId == negocioId && a.Activo && a.StockActual <= a.StockMinimo);

            // Artículos con mayor consumo (top 5 por salidas del mes)
            var topConsumo = await _contexto.MovimientosInventario
                .Include(m => m.Articulo)
                .Where(m => m.NegocioId == negocioId && m.Tipo == "salida" && m.Fecha >= inicioMes)
                .GroupBy(m => new { m.ArticuloId, m.Articulo!.Nombre, m.Articulo.Unidad })
                .Select(g => new
                {
                    g.Key.ArticuloId,
                    g.Key.Nombre,
                    g.Key.Unidad,
                    TotalConsumido = g.Sum(m => m.Cantidad)
                })
                .OrderByDescending(x => x.TotalConsumido)
                .Take(5)
                .ToListAsync();

            // Proveedor con mayor gasto del mes
            var topProveedores = await _contexto.Facturas
                .Include(f => f.Proveedor)
                .Where(f => f.NegocioId == negocioId && f.Activo && f.Fecha >= inicioMes && f.Proveedor != null)
                .GroupBy(f => new { f.ProveedorId, f.Proveedor!.Nombre })
                .Select(g => new
                {
                    g.Key.ProveedorId,
                    g.Key.Nombre,
                    TotalGasto = g.Sum(f => f.Total),
                    NumeroFacturas = g.Count()
                })
                .OrderByDescending(x => x.TotalGasto)
                .Take(3)
                .ToListAsync();

            // Turnos sin asignar próximos
            var turnosSinAsignar = await _contexto.Turnos
                .CountAsync(t => t.NegocioId == negocioId && t.EmpleadoId == null && t.Fecha >= ahora.Date);

            // Tareas vencidas
            var tareasVencidas = await _contexto.Tareas
                .CountAsync(t => t.NegocioId == negocioId
                              && t.Activo
                              && t.Estado != EstadosTarea.Completada
                              && t.FechaLimite.HasValue
                              && t.FechaLimite < ahora);

            // Notificaciones no leídas
            var notificacionesPendientes = await _contexto.Notificaciones
                .CountAsync(n => n.NegocioId == negocioId && !n.Leida);

            return Ok(new
            {
                FechaConsulta = ahora,
                Periodo = new { Inicio = inicioMes, Fin = finMes },
                Gastos = new
                {
                    GastosMes = Math.Round(gastosMes, 2),
                    FacturasPendientes = facturasPendientes,
                    ImportePendiente = Math.Round(importePendiente, 2),
                    ProximosVencimientos = proximosVencimientos
                },
                Inventario = new
                {
                    ArticulosStockBajo = articulosStockBajo,
                    TopConsumoMes = topConsumo
                },
                Personal = new
                {
                    TurnosSinAsignar = turnosSinAsignar,
                    TareasVencidas = tareasVencidas
                },
                Alertas = new
                {
                    NotificacionesPendientes = notificacionesPendientes
                },
                TopProveedores = topProveedores
            });
        }

        // ─────────────────────────────────────────────────────────────
        // CU22 — Informe de gastos por periodo con filtros
        // GET api/estadisticas/gastos-por-periodo
        // ─────────────────────────────────────────────────────────────
        [HttpGet("gastos-por-periodo")]
        [Authorize(Roles = Roles.Propietario)]
        public async Task<ActionResult> ObtenerGastosPorPeriodo(
            [FromQuery] DateTime? desde,
            [FromQuery] DateTime? hasta,
            [FromQuery] int? proveedorId,
            [FromQuery] string? estado)
        {
            var negocioId = ObtenerNegocioId();
            var query = _contexto.Facturas
                .Include(f => f.Proveedor)
                .Where(f => f.NegocioId == negocioId && f.Activo)
                .AsQueryable();

            if (desde.HasValue) query = query.Where(f => f.Fecha >= desde);
            if (hasta.HasValue) query = query.Where(f => f.Fecha <= hasta);
            if (proveedorId.HasValue) query = query.Where(f => f.ProveedorId == proveedorId);
            if (!string.IsNullOrEmpty(estado)) query = query.Where(f => f.Estado == estado);

            var facturas = await query
                .OrderByDescending(f => f.Fecha)
                .Select(f => new
                {
                    f.Id,
                    f.Numero,
                    f.Fecha,
                    f.FechaVencimiento,
                    NombreProveedor = f.Proveedor != null ? f.Proveedor.Nombre : null,
                    f.BaseImponible,
                    f.PorcentajeIva,
                    f.CuotaIva,
                    f.Total,
                    f.Estado,
                    f.Concepto
                })
                .ToListAsync();

            var resumen = new
            {
                TotalFacturas = facturas.Count,
                SumaBaseImponible = Math.Round(facturas.Sum(f => f.BaseImponible), 2),
                SumaCuotaIva = Math.Round(facturas.Sum(f => f.CuotaIva), 2),
                SumaTotal = Math.Round(facturas.Sum(f => f.Total), 2),
                Filtros = new { desde, hasta, proveedorId, estado }
            };

            return Ok(new { Resumen = resumen, Facturas = facturas });
        }

        // ─────────────────────────────────────────────────────────────
        // CU23 — Comparativo mes a mes
        // GET api/estadisticas/comparativo-mensual
        // ─────────────────────────────────────────────────────────────
        [HttpGet("comparativo-mensual")]
        [Authorize(Roles = $"{Roles.Propietario},{Roles.Encargado}")]
        public async Task<ActionResult> ObtenerComparativoMensual([FromQuery] int meses = 12)
        {
            var negocioId = ObtenerNegocioId();
            var hasta = DateTime.UtcNow;
            var desde = new DateTime(hasta.Year, hasta.Month, 1, 0, 0, 0, DateTimeKind.Utc)
                            .AddMonths(-(meses - 1));

            var facturas = await _contexto.Facturas
                .Where(f => f.NegocioId == negocioId && f.Activo && f.Fecha >= desde)
                .ToListAsync();

            var movimientos = await _contexto.MovimientosInventario
                .Where(m => m.NegocioId == negocioId && m.Fecha >= desde)
                .ToListAsync();

            var resultado = new List<object>();

            for (int i = 0; i < meses; i++)
            {
                var inicioMes = desde.AddMonths(i);
                var finMes = inicioMes.AddMonths(1).AddTicks(-1);

                var facturasMes = facturas
                    .Where(f => f.Fecha >= inicioMes && f.Fecha <= finMes)
                    .ToList();

                var entradasMes = movimientos
                    .Where(m => m.Tipo == "entrada" && m.Fecha >= inicioMes && m.Fecha <= finMes)
                    .Sum(m => m.Cantidad);

                var salidasMes = movimientos
                    .Where(m => m.Tipo == "salida" && m.Fecha >= inicioMes && m.Fecha <= finMes)
                    .Sum(m => m.Cantidad);

                resultado.Add(new
                {
                    Año = inicioMes.Year,
                    Mes = inicioMes.Month,
                    NombreMes = inicioMes.ToString("MMM yyyy"),
                    GastoTotal = Math.Round(facturasMes.Sum(f => f.Total), 2),
                    BaseImponibleTotal = Math.Round(facturasMes.Sum(f => f.BaseImponible), 2),
                    NumeroFacturas = facturasMes.Count,
                    FacturasPagadas = facturasMes.Count(f => f.Estado == EstadosFactura.Pagada),
                    FacturasPendientes = facturasMes.Count(f => f.Estado == EstadosFactura.Pendiente),
                    MovimientosEntrada = entradasMes,
                    MovimientosSalida = salidasMes
                });
            }

            return Ok(resultado);
        }

        // ─────────────────────────────────────────────────────────────
        // CU24 — Indicador de coste por categoría
        // GET api/estadisticas/gastos-por-categoria
        // ─────────────────────────────────────────────────────────────
        [HttpGet("gastos-por-categoria")]
        [Authorize(Roles = $"{Roles.Propietario},{Roles.Encargado}")]
        public async Task<ActionResult> ObtenerGastosPorCategoria(
            [FromQuery] DateTime? desde,
            [FromQuery] DateTime? hasta)
        {
            var negocioId = ObtenerNegocioId();
            var query = _contexto.LineasFactura
                .Include(l => l.Articulo)
                .Include(l => l.Factura)
                .Where(l => l.NegocioId == negocioId && l.Articulo != null && l.Factura != null && l.Factura.Activo)
                .AsQueryable();

            if (desde.HasValue) query = query.Where(l => l.Factura!.Fecha >= desde);
            if (hasta.HasValue) query = query.Where(l => l.Factura!.Fecha <= hasta);

            var porCategoria = await query
                .GroupBy(l => l.Articulo!.Categoria ?? "Sin categoría")
                .Select(g => new
                {
                    Categoria = g.Key,
                    GastoTotal = Math.Round(g.Sum(l => l.Subtotal), 2),
                    NumeroLineas = g.Count(),
                    NumeroArticulos = g.Select(l => l.ArticuloId).Distinct().Count()
                })
                .OrderByDescending(x => x.GastoTotal)
                .ToListAsync();

            var totalGeneral = porCategoria.Sum(c => c.GastoTotal);

            var resultado = porCategoria.Select(c => new
            {
                c.Categoria,
                c.GastoTotal,
                c.NumeroLineas,
                c.NumeroArticulos,
                PorcentajeSobreTotal = totalGeneral > 0
                    ? Math.Round((double)c.GastoTotal / (double)totalGeneral * 100, 1)
                    : 0
            });

            return Ok(new
            {
                TotalGeneral = Math.Round(totalGeneral, 2),
                Categorias = resultado
            });
        }

        // ─────────────────────────────────────────────────────────────
        // CU22 — Gastos por proveedor (ranking)
        // GET api/estadisticas/gastos-por-proveedor
        // ─────────────────────────────────────────────────────────────
        [HttpGet("gastos-por-proveedor")]
        [Authorize(Roles = $"{Roles.Propietario},{Roles.Encargado}")]
        public async Task<ActionResult> ObtenerGastosPorProveedor(
            [FromQuery] DateTime? desde,
            [FromQuery] DateTime? hasta)
        {
            var negocioId = ObtenerNegocioId();
            var query = _contexto.Facturas
                .Include(f => f.Proveedor)
                .Where(f => f.NegocioId == negocioId && f.Activo && f.Proveedor != null)
                .AsQueryable();

            if (desde.HasValue) query = query.Where(f => f.Fecha >= desde);
            if (hasta.HasValue) query = query.Where(f => f.Fecha <= hasta);

            var porProveedor = await query
                .GroupBy(f => new { f.ProveedorId, f.Proveedor!.Nombre })
                .Select(g => new
                {
                    g.Key.ProveedorId,
                    g.Key.Nombre,
                    GastoTotal = Math.Round(g.Sum(f => f.Total), 2),
                    BaseImponibleTotal = Math.Round(g.Sum(f => f.BaseImponible), 2),
                    NumeroFacturas = g.Count(),
                    FacturasPendientes = g.Count(f => f.Estado == EstadosFactura.Pendiente),
                    UltimaFactura = g.Max(f => f.Fecha)
                })
                .OrderByDescending(x => x.GastoTotal)
                .ToListAsync();

            var totalGeneral = porProveedor.Sum(p => p.GastoTotal);

            var resultado = porProveedor.Select(p => new
            {
                p.ProveedorId,
                p.Nombre,
                p.GastoTotal,
                p.BaseImponibleTotal,
                p.NumeroFacturas,
                p.FacturasPendientes,
                p.UltimaFactura,
                PorcentajeSobreTotal = totalGeneral > 0
                    ? Math.Round((double)p.GastoTotal / (double)totalGeneral * 100, 1)
                    : 0
            });

            return Ok(new
            {
                TotalGeneral = Math.Round(totalGeneral, 2),
                Proveedores = resultado
            });
        }

        // ─────────────────────────────────────────────────────────────
        // CU25 — Alertas basadas en tendencias
        // GET api/estadisticas/alertas-tendencia
        // ─────────────────────────────────────────────────────────────
        [HttpGet("alertas-tendencia")]
        [Authorize(Roles = $"{Roles.Propietario},{Roles.Encargado}")]
        public async Task<ActionResult> ObtenerAlertasTendencia()
        {
            var negocioId = ObtenerNegocioId();
            var ahora = DateTime.UtcNow;
            var inicioMesActual = new DateTime(ahora.Year, ahora.Month, 1, 0, 0, 0, DateTimeKind.Utc);
            var inicioMesAnterior = inicioMesActual.AddMonths(-1);
            var finMesAnterior = inicioMesActual.AddTicks(-1);

            var alertas = new List<object>();

            // Comparar gasto total mes actual vs mes anterior
            var gastoMesActual = await _contexto.Facturas
                .Where(f => f.NegocioId == negocioId && f.Activo && f.Fecha >= inicioMesActual)
                .SumAsync(f => (decimal?)f.Total) ?? 0;

            var gastoMesAnterior = await _contexto.Facturas
                .Where(f => f.NegocioId == negocioId && f.Activo && f.Fecha >= inicioMesAnterior && f.Fecha <= finMesAnterior)
                .SumAsync(f => (decimal?)f.Total) ?? 0;

            if (gastoMesAnterior > 0)
            {
                var variacionGasto = (gastoMesActual - gastoMesAnterior) / gastoMesAnterior * 100;
                if (Math.Abs(variacionGasto) >= 20)
                {
                    alertas.Add(new
                    {
                        Tipo = "variacion_gasto",
                        Severidad = variacionGasto > 0 ? "advertencia" : "info",
                        Mensaje = variacionGasto > 0
                            ? $"El gasto este mes ha aumentado un {Math.Round(variacionGasto, 1)}% respecto al mes anterior."
                            : $"El gasto este mes ha disminuido un {Math.Round(Math.Abs(variacionGasto), 1)}% respecto al mes anterior.",
                        ValorActual = Math.Round(gastoMesActual, 2),
                        ValorAnterior = Math.Round(gastoMesAnterior, 2),
                        Variacion = Math.Round(variacionGasto, 1)
                    });
                }
            }

            // Artículos con consumo creciente (más salidas este mes que el anterior)
            var salidasMesActual = await _contexto.MovimientosInventario
                .Include(m => m.Articulo)
                .Where(m => m.NegocioId == negocioId && m.Tipo == "salida" && m.Fecha >= inicioMesActual)
                .GroupBy(m => new { m.ArticuloId, m.Articulo!.Nombre })
                .Select(g => new { g.Key.ArticuloId, g.Key.Nombre, Total = g.Sum(m => m.Cantidad) })
                .ToListAsync();

            var salidasMesAnterior = await _contexto.MovimientosInventario
                .Where(m => m.NegocioId == negocioId && m.Tipo == "salida" && m.Fecha >= inicioMesAnterior && m.Fecha <= finMesAnterior)
                .GroupBy(m => m.ArticuloId)
                .Select(g => new { ArticuloId = g.Key, Total = g.Sum(m => m.Cantidad) })
                .ToListAsync();

            foreach (var actual in salidasMesActual)
            {
                var anterior = salidasMesAnterior.FirstOrDefault(s => s.ArticuloId == actual.ArticuloId);
                if (anterior != null && anterior.Total > 0)
                {
                    var variacion = (actual.Total - anterior.Total) / anterior.Total * 100;
                    if (variacion >= 50)
                    {
                        alertas.Add(new
                        {
                            Tipo = "consumo_creciente",
                            Severidad = "advertencia",
                            Mensaje = $"El consumo de '{actual.Nombre}' ha aumentado un {Math.Round(variacion, 1)}% respecto al mes anterior.",
                            ArticuloId = actual.ArticuloId,
                            NombreArticulo = actual.Nombre,
                            ConsumoActual = actual.Total,
                            ConsumoAnterior = anterior.Total,
                            Variacion = Math.Round(variacion, 1)
                        });
                    }
                }
            }

            // Proveedor con incremento anómalo de gasto
            var gastoProveedorActual = await _contexto.Facturas
                .Include(f => f.Proveedor)
                .Where(f => f.NegocioId == negocioId && f.Activo && f.Fecha >= inicioMesActual && f.Proveedor != null)
                .GroupBy(f => new { f.ProveedorId, f.Proveedor!.Nombre })
                .Select(g => new { g.Key.ProveedorId, g.Key.Nombre, Total = g.Sum(f => f.Total) })
                .ToListAsync();

            var gastoProveedorAnterior = await _contexto.Facturas
                .Where(f => f.NegocioId == negocioId && f.Activo && f.Fecha >= inicioMesAnterior && f.Fecha <= finMesAnterior)
                .GroupBy(f => f.ProveedorId)
                .Select(g => new { ProveedorId = g.Key, Total = g.Sum(f => f.Total) })
                .ToListAsync();

            foreach (var actual in gastoProveedorActual)
            {
                var anterior = gastoProveedorAnterior.FirstOrDefault(p => p.ProveedorId == actual.ProveedorId);
                if (anterior != null && anterior.Total > 0)
                {
                    var variacion = (actual.Total - anterior.Total) / anterior.Total * 100;
                    if (variacion >= 30)
                    {
                        alertas.Add(new
                        {
                            Tipo = "gasto_proveedor_anomalo",
                            Severidad = "advertencia",
                            Mensaje = $"El gasto con '{actual.Nombre}' ha aumentado un {Math.Round(variacion, 1)}% respecto al mes anterior.",
                            ProveedorId = actual.ProveedorId,
                            NombreProveedor = actual.Nombre,
                            GastoActual = Math.Round(actual.Total, 2),
                            GastoAnterior = Math.Round(anterior.Total, 2),
                            Variacion = Math.Round(variacion, 1)
                        });
                    }
                }
            }

            return Ok(new
            {
                FechaAnalisis = ahora,
                MesActual = inicioMesActual.ToString("MMM yyyy"),
                MesAnterior = inicioMesAnterior.ToString("MMM yyyy"),
                TotalAlertas = alertas.Count,
                Alertas = alertas
            });
        }

        // ─────────────────────────────────────────────────────────────
        // CU06 — Consumo medio por periodo
        // GET api/estadisticas/consumo-medio
        // ─────────────────────────────────────────────────────────────
        [HttpGet("consumo-medio")]
        [Authorize(Roles = $"{Roles.Propietario},{Roles.Encargado}")]
        public async Task<ActionResult> ObtenerConsumoMedio(
            [FromQuery] DateTime? desde,
            [FromQuery] DateTime? hasta,
            [FromQuery] int? articuloId)
        {
            var negocioId = ObtenerNegocioId();
            var fechaDesde = desde ?? DateTime.UtcNow.AddMonths(-3);
            var fechaHasta = hasta ?? DateTime.UtcNow;

            var query = _contexto.MovimientosInventario
                .Include(m => m.Articulo)
                .Where(m => m.NegocioId == negocioId
                         && m.Tipo == "salida"
                         && m.Fecha >= fechaDesde
                         && m.Fecha <= fechaHasta)
                .AsQueryable();

            if (articuloId.HasValue)
                query = query.Where(m => m.ArticuloId == articuloId);

            var movimientos = await query.ToListAsync();

            var diasPeriodo = (fechaHasta - fechaDesde).TotalDays;
            var mesesPeriodo = diasPeriodo / 30.0;

            var resultado = movimientos
                .GroupBy(m => new { m.ArticuloId, m.Articulo?.Nombre, m.Articulo?.Unidad, m.Articulo?.Categoria })
                .Select(g => new
                {
                    g.Key.ArticuloId,
                    Nombre = g.Key.Nombre ?? "Desconocido",
                    Unidad = g.Key.Unidad ?? "",
                    Categoria = g.Key.Categoria ?? "Sin categoría",
                    TotalConsumido = Math.Round(g.Sum(m => m.Cantidad), 2),
                    ConsumoDiario = Math.Round(g.Sum(m => m.Cantidad) / (decimal)diasPeriodo, 3),
                    ConsumoMensual = Math.Round(g.Sum(m => m.Cantidad) / (decimal)mesesPeriodo, 2),
                    NumeroMovimientos = g.Count()
                })
                .OrderByDescending(x => x.TotalConsumido)
                .ToList();

            return Ok(new
            {
                Periodo = new
                {
                    Desde = fechaDesde,
                    Hasta = fechaHasta,
                    DiasAnalizados = Math.Round(diasPeriodo, 0)
                },
                Articulos = resultado
            });
        }

        // ─────────────────────────────────────────────────────────────
        // CU07 — Valoración de stock (coste medio)
        // GET api/estadisticas/valoracion-stock
        // ─────────────────────────────────────────────────────────────
        [HttpGet("valoracion-stock")]
        [Authorize(Roles = $"{Roles.Propietario},{Roles.Encargado}")]
        public async Task<ActionResult> ObtenerValoracionStock()
        {
            var negocioId = ObtenerNegocioId();
            var articulos = await _contexto.Articulos
                .Where(a => a.NegocioId == negocioId && a.Activo)
                .ToListAsync();

            var valoracion = articulos
                .Select(a => new
                {
                    a.Id,
                    a.Nombre,
                    a.Categoria,
                    a.Unidad,
                    a.StockActual,
                    a.CosteMedio,
                    ValorStock = a.CosteMedio.HasValue
                        ? Math.Round(a.StockActual * a.CosteMedio.Value, 2)
                        : (decimal?)null,
                    TieneCoste = a.CosteMedio.HasValue
                })
                .OrderByDescending(a => a.ValorStock)
                .ToList();

            var totalConCoste = valoracion.Where(a => a.TieneCoste).ToList();

            return Ok(new
            {
                FechaConsulta = DateTime.UtcNow,
                ResumenGeneral = new
                {
                    TotalArticulos = articulos.Count,
                    ArticulosConCoste = totalConCoste.Count,
                    ArticulosSinCoste = articulos.Count - totalConCoste.Count,
                    ValorTotalStock = Math.Round(totalConCoste.Sum(a => a.ValorStock ?? 0), 2)
                },
                PorCategoria = valoracion
                    .GroupBy(a => a.Categoria ?? "Sin categoría")
                    .Select(g => new
                    {
                        Categoria = g.Key,
                        ValorTotal = Math.Round(g.Sum(a => a.ValorStock ?? 0), 2),
                        NumeroArticulos = g.Count()
                    })
                    .OrderByDescending(c => c.ValorTotal)
                    .ToList(),
                Articulos = valoracion
            });
        }
    }
}