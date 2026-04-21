using TfgHosteleria.Api.Models;

namespace TfgHosteleria.Api.Dtos
{
    public class CrearFacturaDto
    {
        public string Numero { get; set; } = string.Empty;
        public int? ProveedorId { get; set; }
        public DateTime Fecha { get; set; }
        public DateTime? FechaVencimiento { get; set; }
        public decimal BaseImponible { get; set; }
        public decimal PorcentajeIva { get; set; } = 21;
        public string? Concepto { get; set; }
        public string Estado { get; set; } = EstadosFactura.Pendiente;
        public List<CrearLineaFacturaDto> Lineas { get; set; } = new();
    }

    public class CrearLineaFacturaDto
    {
        public int? ArticuloId { get; set; }
        public string Descripcion { get; set; } = string.Empty;
        public decimal Cantidad { get; set; }
        public decimal PrecioUnitario { get; set; }
    }

    public class ActualizarFacturaDto
    {
        public string Numero { get; set; } = string.Empty;
        public int? ProveedorId { get; set; }
        public DateTime Fecha { get; set; }
        public DateTime? FechaVencimiento { get; set; }
        public decimal BaseImponible { get; set; }
        public decimal PorcentajeIva { get; set; } = 21;
        public string? Concepto { get; set; }
        public string Estado { get; set; } = EstadosFactura.Pendiente;
    }
}
