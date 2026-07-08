using System;
using System.Collections.Generic;
using System.Text.Json.Serialization;

namespace TfgHosteleria.Api.Models
{
    public class Articulo
    {
        public int Id { get; set; }

        public string Nombre { get; set; } = string.Empty;

        public string? Descripcion { get; set; }

        public string Unidad { get; set; } = string.Empty;

        public decimal StockActual { get; set; }

        public decimal StockMinimo { get; set; }

        public decimal? CosteMedio { get; set; }

        public string? Categoria { get; set; }

        public bool Activo { get; set; } = true;

        public DateTime FechaCreacion { get; set; } = DateTime.UtcNow;

        [JsonIgnore]
        public ICollection<ArticuloProveedor> ArticulosProveedor { get; set; } = new List<ArticuloProveedor>();
        public int? NegocioId { get; set; }
    }
}