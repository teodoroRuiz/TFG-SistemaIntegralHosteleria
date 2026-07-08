using System;
using System.Collections.Generic;
using System.Text.Json.Serialization;

namespace TfgHosteleria.Api.Models
{
    public class Empleado
    {
        public int Id { get; set; }

        public int UserId { get; set; }
        public User? User { get; set; }

        public string Nombre { get; set; } = string.Empty;

        public string Apellidos { get; set; } = string.Empty;

        public string? Telefono { get; set; }

        public string? Email { get; set; }

        public string? DNI { get; set; }

        public DateTime? FechaAlta { get; set; }

        public bool Activo { get; set; } = true;

        public DateTime FechaCreacion { get; set; } = DateTime.UtcNow;

        [JsonIgnore]
        public ICollection<Turno> Turnos { get; set; } = new List<Turno>();

        [JsonIgnore]
        public ICollection<DisponibilidadEmpleado> Disponibilidades { get; set; } = new List<DisponibilidadEmpleado>();
        public int? NegocioId { get; set; }
    }
}
