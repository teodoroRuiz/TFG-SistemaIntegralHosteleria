using System;

namespace TfgHosteleria.Api.Models
{
    public class RatingProveedor
    {
        public int Id { get; set; }

        public int ProveedorId { get; set; }
        public Proveedor? Proveedor { get; set; }

        public int Puntuacion { get; set; }

        public string? Comentario { get; set; }

        public DateTime FechaCreacion { get; set; } = DateTime.UtcNow;
        public int? NegocioId { get; set; }
    }
}