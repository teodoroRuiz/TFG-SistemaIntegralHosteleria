namespace TfgHosteleria.Api.Dtos
{
    public class NegocioDto
    {
        public int Id { get; set; }
        public string Nombre { get; set; } = string.Empty;
        public string? Tipo { get; set; }
    }
}