using System;
using System.Collections.Generic;
using System.Text.Json.Serialization;

namespace TfgHosteleria.Api.Models
{
    public class Factura
    {
        public int Id { get; set; }

        public string Numero { get; set; } = string.Empty;

        public int? ProveedorId { get; set; }
        public Proveedor? Proveedor { get; set; }

        public DateTime Fecha { get; set; }

        public DateTime? FechaVencimiento { get; set; }

        public decimal BaseImponible { get; set; }

        public decimal PorcentajeIva { get; set; } = 21;

        public decimal CuotaIva { get; set; }

        public decimal Total { get; set; }

        public string? Concepto { get; set; }

        public string Estado { get; set; } = EstadosFactura.Pendiente;

        public string? DocumentoUrl { get; set; }

        public bool Activo { get; set; } = true;

        public DateTime FechaCreacion { get; set; } = DateTime.UtcNow;

        [JsonIgnore]
        public ICollection<LineaFactura> Lineas { get; set; } = new List<LineaFactura>();
        public int? NegocioId { get; set; }
    }
}
