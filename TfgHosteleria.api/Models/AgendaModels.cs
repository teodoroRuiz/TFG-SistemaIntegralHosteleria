using System;

namespace TfgHosteleria.Api.Models
{
    public class Evento
    {
        public int Id { get; set; }

        public string Titulo { get; set; } = string.Empty;

        public string? Descripcion { get; set; }

        public DateTime FechaInicio { get; set; }

        public DateTime FechaFin { get; set; }

        public bool EsRecurrente { get; set; } = false;

        // "diario" | "semanal" | "mensual" | null
        public string? ReglaRecurrencia { get; set; }

        public bool Activo { get; set; } = true;

        public DateTime FechaCreacion { get; set; } = DateTime.UtcNow;
        public int? NegocioId { get; set; }
    }

    public class Tarea
    {
        public int Id { get; set; }

        public string Titulo { get; set; } = string.Empty;

        public string? Descripcion { get; set; }

        public DateTime? FechaLimite { get; set; }

        public string Estado { get; set; } = EstadosTarea.Pendiente;

        public int? EmpleadoId { get; set; }
        public Empleado? Empleado { get; set; }

        public bool Activo { get; set; } = true;

        public DateTime FechaCreacion { get; set; } = DateTime.UtcNow;
        public int? NegocioId { get; set; }
    }
}
