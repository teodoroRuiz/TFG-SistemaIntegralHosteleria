using System.ComponentModel.DataAnnotations.Schema;
using System.Text.Json.Serialization;

namespace TfgHosteleria.Api.Models
{
    public class LineaFactura
    {
        public int Id { get; set; }

        public int FacturaId { get; set; }

        [JsonIgnore]
        public Factura? Factura { get; set; }

        public int? ArticuloId { get; set; }
        public Articulo? Articulo { get; set; }

        public string Descripcion { get; set; } = string.Empty;

        public decimal Cantidad { get; set; }

        public decimal PrecioUnitario { get; set; }

        public decimal Subtotal { get; set; }
        public int? NegocioId { get; set; }
    }
}
