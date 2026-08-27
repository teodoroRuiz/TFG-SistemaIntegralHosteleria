using TfgHosteleria.Api.Models;

namespace TfgHosteleria.Api.Dtos
{
    public class RegisterDto
    {
        public string Name { get; set; } = "";
        public string Email { get; set; } = "";
        public string Password { get; set; } = "";
        public string Role { get; set; } = Roles.Empleado;
    }
}