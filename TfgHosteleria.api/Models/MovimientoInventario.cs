using System;
using System.ComponentModel.DataAnnotations.Schema;

namespace TfgHosteleria.Api.Models
{
    public class MovimientoInventario
    {
        public int Id { get; set; }

        public int ArticuloId { get; set; }

        [ForeignKey("ArticuloId")]
        public Articulo? Articulo { get; set; }

        public decimal Cantidad { get; set; }

        public string Tipo { get; set; } = string.Empty;

        public string? Motivo { get; set; }

        public DateTime Fecha { get; set; } = DateTime.UtcNow;
        public int? NegocioId { get; set; }
    }
}