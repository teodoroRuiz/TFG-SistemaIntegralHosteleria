using System;

namespace TfgHosteleria.Api.Models
{
    public class Notificacion
    {
        public int Id { get; set; }

        public string Tipo { get; set; } = string.Empty;

        public string Mensaje { get; set; } = string.Empty;

        public bool Leida { get; set; } = false;

        public string? EntidadTipo { get; set; }
        public int? EntidadId { get; set; }

        public DateTime FechaCreacion { get; set; } = DateTime.UtcNow;
        public int? NegocioId { get; set; }
    }
}
