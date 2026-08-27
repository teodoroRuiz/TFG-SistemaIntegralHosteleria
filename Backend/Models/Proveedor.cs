using System;
using System.Collections.Generic;
using System.Text.Json.Serialization;

namespace TfgHosteleria.Api.Models
{
    public class Proveedor
    {
        public int Id { get; set; }

        public string Nombre { get; set; } = string.Empty;

        public string? CIF { get; set; }

        public string? Telefono { get; set; }

        public string? Email { get; set; }

        public string? Direccion { get; set; }

        public string? PersonaContacto { get; set; }

        public bool Activo { get; set; } = true;

        public DateTime FechaCreacion { get; set; } = DateTime.UtcNow;

        [JsonIgnore]
        public ICollection<ArticuloProveedor> ArticulosProveedor { get; set; } = new List<ArticuloProveedor>();
        public int? NegocioId { get; set; }
    }
}