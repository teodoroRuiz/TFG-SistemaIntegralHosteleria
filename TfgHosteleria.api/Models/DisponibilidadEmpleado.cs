using System;

namespace TfgHosteleria.Api.Models
{
    public class DisponibilidadEmpleado
    {
        public int Id { get; set; }

        public int EmpleadoId { get; set; }
        public Empleado? Empleado { get; set; }

        // 0 = Lunes, 1 = Martes ... 6 = Domingo
        public int DiaSemana { get; set; }

        public TimeSpan HoraInicio { get; set; }

        public TimeSpan HoraFin { get; set; }

        public DateTime FechaCreacion { get; set; } = DateTime.UtcNow;
        public int? NegocioId { get; set; }
    }
}
