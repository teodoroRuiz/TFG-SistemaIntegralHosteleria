namespace TfgHosteleria.Api.Dtos
{
    public class CrearEmpleadoDto
    {
        public int UserId { get; set; }
        public string Nombre { get; set; } = string.Empty;
        public string Apellidos { get; set; } = string.Empty;
        public string? Telefono { get; set; }
        public string? Email { get; set; }
        public string? DNI { get; set; }
        public DateTime? FechaAlta { get; set; }
    }

    public class ActualizarEmpleadoDto
    {
        public string Nombre { get; set; } = string.Empty;
        public string Apellidos { get; set; } = string.Empty;
        public string? Telefono { get; set; }
        public string? Email { get; set; }
        public string? DNI { get; set; }
        public DateTime? FechaAlta { get; set; }
        public bool Activo { get; set; } = true;
    }

    public class CrearTurnoDto
    {
        public int? EmpleadoId { get; set; }
        public DateTime Fecha { get; set; }
        public TimeSpan HoraInicio { get; set; }
        public TimeSpan HoraFin { get; set; }
        public string? Notas { get; set; }
    }

    public class ActualizarTurnoDto
    {
        public int? EmpleadoId { get; set; }
        public DateTime Fecha { get; set; }
        public TimeSpan HoraInicio { get; set; }
        public TimeSpan HoraFin { get; set; }
        public string? Notas { get; set; }
        public bool Confirmado { get; set; }
    }

    public class CrearDisponibilidadDto
    {
        public int EmpleadoId { get; set; }
        public int DiaSemana { get; set; }
        public TimeSpan HoraInicio { get; set; }
        public TimeSpan HoraFin { get; set; }
    }
}
