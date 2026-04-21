namespace TfgHosteleria.Api.Dtos
{
    public class CrearRatingDto
    {
        public int Puntuacion { get; set; } // 1 a 5
        public string? Comentario { get; set; }
    }
}