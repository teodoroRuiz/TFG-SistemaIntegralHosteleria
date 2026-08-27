using System;

namespace TfgHosteleria.Api.Models
{
    public class ArticuloProveedor
    {
        public int Id { get; set; }

        public int ArticuloId { get; set; }
        public Articulo? Articulo { get; set; }

        public int ProveedorId { get; set; }
        public Proveedor? Proveedor { get; set; }

        public decimal? PrecioCompra { get; set; }

        public string? ReferenciaProveedor { get; set; }

        public bool EsProveedorPrincipal { get; set; } = false;

        public DateTime FechaCreacion { get; set; } = DateTime.UtcNow;
        public int? NegocioId { get; set; }
    }
}