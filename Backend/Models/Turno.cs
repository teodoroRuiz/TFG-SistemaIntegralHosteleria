using System;

namespace TfgHosteleria.Api.Models
{
    public class Turno
    {
        public int Id { get; set; }

        public int? EmpleadoId { get; set; }
        public Empleado? Empleado { get; set; }

        public DateTime Fecha { get; set; }

        public TimeSpan HoraInicio { get; set; }

        public TimeSpan HoraFin { get; set; }

        public string? Notas { get; set; }

        public bool Confirmado { get; set; } = false;

        public DateTime FechaCreacion { get; set; } = DateTime.UtcNow;
        public int? NegocioId { get; set; }
    }
}
