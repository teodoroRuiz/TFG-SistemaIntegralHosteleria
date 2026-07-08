using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TfgHosteleria.Api.Data;
using TfgHosteleria.Api.Dtos;
using TfgHosteleria.Api.Models;

namespace TfgHosteleria.Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize]
    public class EmpleadosController : ControllerBase
    {
        private readonly AppDbContext _contexto;

        public EmpleadosController(AppDbContext contexto)
        {
            _contexto = contexto;
        }

        private int? ObtenerNegocioId()
        {
            var valor = User.FindFirst("negocioId")?.Value;
            return int.TryParse(valor, out var id) ? id : null;
        }

        // GET api/empleados
        [HttpGet]
        public async Task<ActionResult> ObtenerEmpleados()
        {
            var negocioId = ObtenerNegocioId();
            // 1) Traer de BD sin calcular rutas de disco en SQL
            var empleados = await _contexto.Empleados
                .Include(e => e.User)
                .Where(e => e.NegocioId == negocioId)
                .OrderBy(e => e.Apellidos)
                .Select(e => new
                {
                    e.Id,
                    e.UserId,
                    RolUsuario = e.User != null ? e.User.Role : null,
                    e.Nombre,
                    e.Apellidos,
                    e.Telefono,
                    e.Email,
                    e.DNI,
                    e.FechaAlta,
                    e.Activo,
                    e.FechaCreacion
                })
                .ToListAsync();

            // 2) En memoria: calcular FotoUrl comprobando si existe el archivo en disco
            var carpeta = Path.Combine(Directory.GetCurrentDirectory(), "Uploads", "Empleados");
            var extensiones = new[] { ".jpg", ".jpeg", ".png", ".webp" };

            var resultado = empleados.Select(e =>
            {
                string? fotoUrl = null;
                foreach (var ext in extensiones)
                {
                    if (System.IO.File.Exists(Path.Combine(carpeta, $"empleado_{e.Id}{ext}")))
                    {
                        fotoUrl = $"/uploads/Empleados/empleado_{e.Id}{ext}";
                        break;
                    }
                }
                return new
                {
                    e.Id,
                    e.UserId,
                    e.RolUsuario,
                    e.Nombre,
                    e.Apellidos,
                    e.Telefono,
                    e.Email,
                    e.DNI,
                    e.FechaAlta,
                    e.Activo,
                    e.FechaCreacion,
                    FotoUrl = fotoUrl
                };
            }).ToList();

            return Ok(resultado);
        }

        // GET api/empleados/{id}
        [HttpGet("{id}")]
        public async Task<ActionResult> ObtenerEmpleadoPorId(int id)
        {
            var negocioId = ObtenerNegocioId();
            var empleado = await _contexto.Empleados
                .Include(e => e.User)
                .FirstOrDefaultAsync(e => e.Id == id && e.NegocioId == negocioId);

            if (empleado == null)
                return NotFound(new { mensaje = "Empleado no encontrado." });

            return Ok(empleado);
        }

        // POST api/empleados
        [HttpPost]
        [Authorize(Roles = Roles.Propietario)]
        public async Task<ActionResult> CrearEmpleado(CrearEmpleadoDto dto)
        {
            var userExiste = await _contexto.Users.AnyAsync(u => u.Id == dto.UserId);
            if (!userExiste)
                return NotFound(new { mensaje = "El usuario no existe." });

            var yaAsignado = await _contexto.Empleados.AnyAsync(e => e.UserId == dto.UserId);
            if (yaAsignado)
                return BadRequest(new { mensaje = "Este usuario ya tiene un perfil de empleado." });

            var empleado = new Empleado
            {
                UserId = dto.UserId,
                Nombre = dto.Nombre,
                Apellidos = dto.Apellidos,
                Telefono = dto.Telefono,
                Email = dto.Email,
                DNI = dto.DNI,
                FechaAlta = dto.FechaAlta ?? DateTime.UtcNow,
                FechaCreacion = DateTime.UtcNow,
                NegocioId = ObtenerNegocioId()
            };

            _contexto.Empleados.Add(empleado);
            await _contexto.SaveChangesAsync();

            return CreatedAtAction(nameof(ObtenerEmpleadoPorId), new { id = empleado.Id },
                new { mensaje = "Empleado creado correctamente.", empleado.Id });
        }

        // PUT api/empleados/{id}
        [HttpPut("{id}")]
        [Authorize(Roles = $"{Roles.Propietario},{Roles.Encargado}")]
        public async Task<ActionResult> ActualizarEmpleado(int id, ActualizarEmpleadoDto dto)
        {
            var negocioId = ObtenerNegocioId();
            var empleado = await _contexto.Empleados
                .FirstOrDefaultAsync(e => e.Id == id && e.NegocioId == negocioId);

            if (empleado == null)
                return NotFound(new { mensaje = "Empleado no encontrado." });

            empleado.Nombre = dto.Nombre;
            empleado.Apellidos = dto.Apellidos;
            empleado.Telefono = dto.Telefono;
            empleado.Email = dto.Email;
            empleado.DNI = dto.DNI;
            empleado.FechaAlta = dto.FechaAlta;
            empleado.Activo = dto.Activo;

            await _contexto.SaveChangesAsync();

            return Ok(new { mensaje = "Empleado actualizado correctamente." });
        }

        // DELETE api/empleados/{id}
        [HttpDelete("{id}")]
        [Authorize(Roles = Roles.Propietario)]
        public async Task<ActionResult> EliminarEmpleado(int id)
        {
            var negocioId = ObtenerNegocioId();
            var empleado = await _contexto.Empleados
                .FirstOrDefaultAsync(e => e.Id == id && e.NegocioId == negocioId);

            if (empleado == null)
                return NotFound(new { mensaje = "Empleado no encontrado." });

            _contexto.Empleados.Remove(empleado);
            await _contexto.SaveChangesAsync();

            return Ok(new { mensaje = "Empleado eliminado correctamente." });
        }

        // POST api/empleados/{id}/foto
        [ApiExplorerSettings(IgnoreApi = true)]
        [HttpPost("{id}/foto")]
        [Authorize(Roles = $"{Roles.Propietario},{Roles.Encargado}")]
        [Authorize(Roles = $"{Roles.Propietario},{Roles.Encargado}")]

        public async Task<ActionResult> SubirFoto(int id, [FromForm] IFormFile archivo)
        {
            var negocioId = ObtenerNegocioId();
            var empleado = await _contexto.Empleados
                .FirstOrDefaultAsync(e => e.Id == id && e.NegocioId == negocioId);
            if (empleado == null)
                return NotFound(new { mensaje = "Empleado no encontrado." });

            if (archivo == null || archivo.Length == 0)
                return BadRequest(new { mensaje = "No se ha enviado ningún archivo." });

            var extensionesPermitidas = new[] { ".jpg", ".jpeg", ".png", ".webp" };
            var extension = Path.GetExtension(archivo.FileName).ToLower();
            if (!extensionesPermitidas.Contains(extension))
                return BadRequest(new { mensaje = "Solo se permiten archivos JPG, PNG o WebP." });

            if (archivo.Length > 5 * 1024 * 1024)
                return BadRequest(new { mensaje = "El archivo no puede superar los 5MB." });

            var carpeta = Path.Combine(Directory.GetCurrentDirectory(), "Uploads", "Empleados");
            if (!Directory.Exists(carpeta))
                Directory.CreateDirectory(carpeta);

            foreach (var f in Directory.GetFiles(carpeta, $"empleado_{id}.*"))
                System.IO.File.Delete(f);

            var nombreArchivo = $"empleado_{id}{extension}";
            var rutaCompleta = Path.Combine(carpeta, nombreArchivo);

            using (var stream = new FileStream(rutaCompleta, FileMode.Create))
                await archivo.CopyToAsync(stream);

            return Ok(new { mensaje = "Foto guardada correctamente.", fotoUrl = $"/uploads/Empleados/{nombreArchivo}" });
        }

        // GET api/empleados/{id}/foto
        [HttpGet("{id}/foto")]
        [AllowAnonymous]
        public async Task<ActionResult> ObtenerFoto(int id)
        {
            var empleado = await _contexto.Empleados.FindAsync(id);
            if (empleado == null)
                return NotFound();

            var carpeta = Path.Combine(Directory.GetCurrentDirectory(), "Uploads", "Empleados");
            var extensiones = new[] { ".jpg", ".jpeg", ".png", ".webp" };

            foreach (var ext in extensiones)
            {
                var rutaCompleta = Path.Combine(carpeta, $"empleado_{id}{ext}");
                if (System.IO.File.Exists(rutaCompleta))
                {
                    var bytes = await System.IO.File.ReadAllBytesAsync(rutaCompleta);
                    var contentType = ext is ".jpg" or ".jpeg" ? "image/jpeg"
                        : ext == ".png" ? "image/png"
                        : "image/webp";
                    return File(bytes, contentType);
                }
            }

            return NotFound();
        }
    }
}