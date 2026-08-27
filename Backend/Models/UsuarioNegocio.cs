using System;

namespace TfgHosteleria.Api.Models
{
    public class UsuarioNegocio
    {
        public int Id { get; set; }

        public int UserId { get; set; }
        public User? User { get; set; }

        public int NegocioId { get; set; }
        public Negocio? Negocio { get; set; }

        public DateTime FechaAsignacion { get; set; } = DateTime.UtcNow;
    }
}