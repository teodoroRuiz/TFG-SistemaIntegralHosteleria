using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TfgHosteleria.Api.Data;
using TfgHosteleria.Api.Dtos;
using TfgHosteleria.Api.Models;
using TfgHosteleria.Api.Services;


namespace TfgHosteleria.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private readonly AppDbContext _context;
        private readonly ITokenService _tokenService;
        private readonly PasswordService _passwordService;

        public AuthController(
            AppDbContext context,
            ITokenService tokenService,
            PasswordService passwordService)
        {
            _context = context;
            _tokenService = tokenService;
            _passwordService = passwordService;
        }

        [HttpPost("register")]
        public async Task<IActionResult> Register(RegisterDto dto)
        {
            var emailExists = await _context.Users.AnyAsync(u => u.Email == dto.Email);

            if (emailExists)
            {
                return BadRequest(new { message = "El correo ya está registrado." });
            }

            var role = dto.Role;

            if (role != Roles.Propietario &&
                role != Roles.Encargado &&
                role != Roles.Empleado)
            {
                role = Roles.Empleado;
            }

            var user = new User
            {
                Name = dto.Name,
                Email = dto.Email,
                PasswordHash = _passwordService.HashPassword(dto.Password),
                Role = role
            };

            _context.Users.Add(user);
            await _context.SaveChangesAsync();

            var token = _tokenService.CreateToken(user);

            return Ok(new AuthResponseDto
            {
                Token = token,
                Name = user.Name,
                Email = user.Email,
                Role = user.Role,
                Id = user.Id
            });
        }

        [HttpPost("login")]
        public async Task<IActionResult> Login(LoginDto dto)
        {
            var user = await _context.Users.FirstOrDefaultAsync(u => u.Email == dto.Email);

            if (user == null || !_passwordService.VerifyPassword(dto.Password, user.PasswordHash))
            {
                return Unauthorized(new { message = "Credenciales incorrectas." });
            }

            if (!user.IsActive)
            {
                return Unauthorized(new { message = "Usuario inactivo." });
            }

            // ── LÓGICA MULTI-NEGOCIO ──────────────────────────────────────

            if (user.Role == Roles.Propietario)
            {
                var negocios = await _context.Negocios
                    .Where(n => n.PropietarioId == user.Id && n.Activo)
                    .Select(n => new NegocioDto { Id = n.Id, Nombre = n.Nombre, Tipo = n.Tipo })
                    .ToListAsync();

                if (negocios.Count == 0)
                {
                    // Propietario sin negocios todavía: el frontend debe ofrecer crear uno.
                    // Se genera un token "provisional" sin negocioId para poder llamar a /api/negocios.
                    var tokenProvisional = _tokenService.CreateToken(user);

                    return Ok(new AuthResponseDto
                    {
                        Token = tokenProvisional,
                        Name = user.Name,
                        Email = user.Email,
                        Role = user.Role,
                        Id = user.Id,
                        Negocios = new List<NegocioDto>()
                    });
                }

                if (negocios.Count == 1)
                {
                    var token = _tokenService.CreateToken(user, negocios[0].Id);
                    return Ok(new AuthResponseDto
                    {
                        Token = token,
                        Name = user.Name,
                        Email = user.Email,
                        Role = user.Role,
                        Id = user.Id
                    });
                }

                // Varios negocios: token provisional (sin negocioId) + lista para elegir
                var tokenSeleccion = _tokenService.CreateToken(user);

                return Ok(new AuthResponseDto
                {
                    Token = tokenSeleccion,
                    Name = user.Name,
                    Email = user.Email,
                    Role = user.Role,
                    Id = user.Id,
                    Negocios = negocios
                });
            }
            else
            {
                // Encargado / Empleado: tienen exactamente un negocio asignado en UsuariosNegocio
                var asignacion = await _context.UsuariosNegocio
                    .FirstOrDefaultAsync(un => un.UserId == user.Id);

                int? negocioId = asignacion?.NegocioId;

                var token = _tokenService.CreateToken(user, negocioId);

                return Ok(new AuthResponseDto
                {
                    Token = token,
                    Name = user.Name,
                    Email = user.Email,
                    Role = user.Role,
                    Id = user.Id
                });
            }
        }

        [Authorize(Roles = Roles.Propietario)]
        [HttpPost("seleccionar-negocio")]
        public async Task<IActionResult> SeleccionarNegocio([FromBody] int negocioId)
        {
            var userId = ObtenerUserId();

            var negocio = await _context.Negocios
                .FirstOrDefaultAsync(n => n.Id == negocioId && n.PropietarioId == userId && n.Activo);

            if (negocio == null)
            {
                return Forbid();
            }

            var user = await _context.Users.FindAsync(userId);
            if (user == null)
            {
                return NotFound();
            }

            var token = _tokenService.CreateToken(user, negocioId);

            return Ok(new AuthResponseDto
            {
                Token = token,
                Name = user.Name,
                Email = user.Email,
                Role = user.Role,
                Id = user.Id
            });
        }

        private int ObtenerUserId()
        {
            var idStr =
                User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value ??
                User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

            return int.Parse(idStr!);
        }

        private int? ObtenerNegocioId()
        {
            var valor = User.FindFirst("negocioId")?.Value;
            return int.TryParse(valor, out var id) ? id : null;
        }

        [Authorize]
        [HttpGet("me")]
        public IActionResult Me()
        {
            var id =
                User.FindFirst(JwtRegisteredClaimNames.Sub)?.Value ??
                User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

            var name =
                User.FindFirst(ClaimTypes.Name)?.Value ??
                User.Identity?.Name;

            var email =
                User.FindFirst(JwtRegisteredClaimNames.Email)?.Value ??
                User.FindFirst(ClaimTypes.Email)?.Value ??
                User.FindFirst("email")?.Value;

            var role =
                User.FindFirst(ClaimTypes.Role)?.Value ??
                User.FindFirst("role")?.Value;

            return Ok(new
            {
                Id = id,
                Name = name,
                Email = email,
                Role = role
            });
        }

        [Authorize(Roles = Roles.Propietario)]
        [HttpGet("only-owner")]
        public IActionResult OnlyOwner()
        {
            return Ok(new { message = "Solo puede entrar el propietario." });
        }

        [HttpGet("test-db")]
        public async Task<IActionResult> TestDb()
        {
            var articulosCount = await _context.Articulos.CountAsync();
            return Ok(new { articulos = articulosCount });
        }

        [Authorize(Roles = Roles.Propietario)]
        [HttpPost("crear-empleado")]
        public async Task<IActionResult> CrearEmpleado(EmpleadoDto dto)
        {
            var emailExists = await _context.Users.AnyAsync(u => u.Email == dto.Email);
            if (emailExists)
                return BadRequest(new { message = "El correo ya está registrado." });

            var user = new User
            {
                Name = $"{dto.Nombre} {dto.Apellidos}",
                Email = dto.Email,
                PasswordHash = _passwordService.HashPassword(dto.Password),
                Role = dto.Role ?? Roles.Empleado
            };

            _context.Users.Add(user);
            await _context.SaveChangesAsync();

            var negocioId = ObtenerNegocioId();

            var empleado = new TfgHosteleria.Api.Models.Empleado
            {
                UserId = user.Id,
                Nombre = dto.Nombre,
                Apellidos = dto.Apellidos,
                Telefono = dto.Telefono,
                Email = dto.Email,
                DNI = dto.DNI,
                FechaAlta = dto.FechaAlta ?? DateTime.UtcNow,
                FechaCreacion = DateTime.UtcNow,
                NegocioId = negocioId
            };

            _context.Empleados.Add(empleado);

            if (negocioId.HasValue)
            {
                _context.UsuariosNegocio.Add(new UsuarioNegocio
                {
                    UserId = user.Id,
                    NegocioId = negocioId.Value,
                    FechaAsignacion = DateTime.UtcNow
                });
            }

            await _context.SaveChangesAsync();

            return Ok(new
            {
                mensaje = "Empleado creado correctamente.",
                empleadoId = empleado.Id,
                userId = user.Id,
                nombre = user.Name,
                email = user.Email,
                role = user.Role
            });
        }
    }
}