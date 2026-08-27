namespace TfgHosteleria.Api.Dtos
{
    public class EmpleadoDto
    {
        public string Nombre { get; set; } = string.Empty;
        public string Apellidos { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string Password { get; set; } = string.Empty;
        public string? Role { get; set; }
        public string? Telefono { get; set; }
        public string? DNI { get; set; }
        public DateTime? FechaAlta { get; set; }
    }
}