using System;

namespace TfgHosteleria.Api.Models
{
    public class MensajeChat
    {
        public int Id { get; set; }

        public int UserId { get; set; }
        public User? User { get; set; }

        public string Texto { get; set; } = string.Empty;

        public DateTime FechaCreacion { get; set; } = DateTime.UtcNow;

        public bool Activo { get; set; } = true;

        public int? NegocioId { get; set; }
    }
}