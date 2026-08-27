using System;

namespace TfgHosteleria.Api.Models
{
    public class Negocio
    {
        public int Id { get; set; }

        public string Nombre { get; set; } = string.Empty;

        public string? Tipo { get; set; }

        public string? Direccion { get; set; }

        public int PropietarioId { get; set; }
        public User? Propietario { get; set; }

        public bool Activo { get; set; } = true;

        public DateTime FechaCreacion { get; set; } = DateTime.UtcNow;
    }
}