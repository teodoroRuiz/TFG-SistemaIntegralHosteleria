namespace TfgHosteleria.Api.Dtos
{
    // El auto-registro público solo crea Propietarios (ver AuthController.Register),
    // por eso no lleva campo Role.
    public class RegisterDto
    {
        public string Name { get; set; } = "";
        public string Email { get; set; } = "";
        public string Password { get; set; } = "";
    }
}