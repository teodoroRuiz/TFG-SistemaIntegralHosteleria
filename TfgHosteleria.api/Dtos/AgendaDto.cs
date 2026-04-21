namespace TfgHosteleria.Api.Dtos
{
    public class CrearEventoDto
    {
        public string Titulo { get; set; } = string.Empty;
        public string? Descripcion { get; set; }
        public DateTime FechaInicio { get; set; }
        public DateTime FechaFin { get; set; }
        public bool EsRecurrente { get; set; } = false;
        public string? ReglaRecurrencia { get; set; }
    }

    public class ActualizarEventoDto
    {
        public string Titulo { get; set; } = string.Empty;
        public string? Descripcion { get; set; }
        public DateTime FechaInicio { get; set; }
        public DateTime FechaFin { get; set; }
        public bool EsRecurrente { get; set; } = false;
        public string? ReglaRecurrencia { get; set; }
        public bool Activo { get; set; } = true;
    }

    public class CrearTareaDto
    {
        public string Titulo { get; set; } = string.Empty;
        public string? Descripcion { get; set; }
        public DateTime? FechaLimite { get; set; }
        public int? EmpleadoId { get; set; }
    }

    public class ActualizarTareaDto
    {
        public string Titulo { get; set; } = string.Empty;
        public string? Descripcion { get; set; }
        public DateTime? FechaLimite { get; set; }
        public string Estado { get; set; } = string.Empty;
        public int? EmpleadoId { get; set; }
        public bool Activo { get; set; } = true;
    }
}
