using TfgHosteleria.Api.Models;

namespace TfgHosteleria.Api.Services
{
    public interface ITokenService
    {
        string CreateToken(User user, int? negocioId = null);
    }
}