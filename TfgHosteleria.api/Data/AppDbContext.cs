using Microsoft.EntityFrameworkCore;
using TfgHosteleria.Api.Models;

namespace TfgHosteleria.Api.Data
{
    public class AppDbContext : DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options)
            : base(options)
        {
        }

        // ── Existentes ──────────────────────────────────────────
        public DbSet<User> Users => Set<User>();
        public DbSet<Articulo> Articulos => Set<Articulo>();
        public DbSet<MovimientoInventario> MovimientosInventario => Set<MovimientoInventario>();
        public DbSet<Proveedor> Proveedores => Set<Proveedor>();
        public DbSet<ArticuloProveedor> ArticulosProveedor => Set<ArticuloProveedor>();

        // ── Facturas ─────────────────────────────────────────────
        public DbSet<Factura> Facturas => Set<Factura>();
        public DbSet<LineaFactura> LineasFactura => Set<LineaFactura>();

        // ── Personal ─────────────────────────────────────────────
        public DbSet<Empleado> Empleados => Set<Empleado>();
        public DbSet<Turno> Turnos => Set<Turno>();
        public DbSet<DisponibilidadEmpleado> DisponibilidadesEmpleado => Set<DisponibilidadEmpleado>();

        // ── Agenda ───────────────────────────────────────────────
        public DbSet<Evento> Eventos => Set<Evento>();
        public DbSet<Tarea> Tareas => Set<Tarea>();

        // ── Notificaciones ───────────────────────────────────────
        public DbSet<Notificacion> Notificaciones => Set<Notificacion>();
        public DbSet<RatingProveedor> RatingsProveedor => Set<RatingProveedor>();

        // ── Chat interno ──────────────────────────────────────────────────
        public DbSet<MensajeChat> MensajesChat => Set<MensajeChat>();

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // ── Inventario ───────────────────────────────────────
            modelBuilder.Entity<ArticuloProveedor>()
                .HasOne(ap => ap.Articulo)
                .WithMany(a => a.ArticulosProveedor)
                .HasForeignKey(ap => ap.ArticuloId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<ArticuloProveedor>()
                .HasOne(ap => ap.Proveedor)
                .WithMany(p => p.ArticulosProveedor)
                .HasForeignKey(ap => ap.ProveedorId)
                .OnDelete(DeleteBehavior.Cascade);

            // ── Facturas ─────────────────────────────────────────
            modelBuilder.Entity<Factura>()
                .HasOne(f => f.Proveedor)
                .WithMany()
                .HasForeignKey(f => f.ProveedorId)
                .OnDelete(DeleteBehavior.SetNull);

            modelBuilder.Entity<LineaFactura>()
                .HasOne(l => l.Factura)
                .WithMany(f => f.Lineas)
                .HasForeignKey(l => l.FacturaId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<LineaFactura>()
                .HasOne(l => l.Articulo)
                .WithMany()
                .HasForeignKey(l => l.ArticuloId)
                .OnDelete(DeleteBehavior.SetNull);

            // ── Personal ─────────────────────────────────────────
            modelBuilder.Entity<Empleado>()
                .HasOne(e => e.User)
                .WithMany()
                .HasForeignKey(e => e.UserId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<Turno>()
                .HasOne(t => t.Empleado)
                .WithMany(e => e.Turnos)
                .HasForeignKey(t => t.EmpleadoId)
                .OnDelete(DeleteBehavior.SetNull);

            modelBuilder.Entity<DisponibilidadEmpleado>()
                .HasOne(d => d.Empleado)
                .WithMany(e => e.Disponibilidades)
                .HasForeignKey(d => d.EmpleadoId)
                .OnDelete(DeleteBehavior.Cascade);

            // ── Agenda ───────────────────────────────────────────
            modelBuilder.Entity<Tarea>()
                .HasOne(t => t.Empleado)
                .WithMany()
                .HasForeignKey(t => t.EmpleadoId)
                .OnDelete(DeleteBehavior.SetNull);

            // Decimales con precisión explícita
            modelBuilder.Entity<Factura>()
                .Property(f => f.BaseImponible).HasPrecision(18, 2);
            modelBuilder.Entity<Factura>()
                .Property(f => f.CuotaIva).HasPrecision(18, 2);
            modelBuilder.Entity<Factura>()
                .Property(f => f.Total).HasPrecision(18, 2);
            modelBuilder.Entity<LineaFactura>()
                .Property(l => l.PrecioUnitario).HasPrecision(18, 2);
            modelBuilder.Entity<LineaFactura>()
                .Property(l => l.Subtotal).HasPrecision(18, 2);

            modelBuilder.Entity<RatingProveedor>()
                .HasOne(r => r.Proveedor)
                .WithMany()
                .HasForeignKey(r => r.ProveedorId)
                .OnDelete(DeleteBehavior.Cascade);

            modelBuilder.Entity<MensajeChat>()
                .HasOne(m => m.User)
                .WithMany()
                .HasForeignKey(m => m.UserId)
                .OnDelete(DeleteBehavior.Cascade);

        }
    }
}