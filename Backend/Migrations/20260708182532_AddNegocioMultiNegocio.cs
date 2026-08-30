using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace TfgHosteleria.api.Migrations
{
    /// <inheritdoc />
    public partial class AddNegocioMultiNegocio : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "NegocioId",
                table: "Turnos",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "NegocioId",
                table: "Tareas",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "NegocioId",
                table: "Proveedores",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "NegocioId",
                table: "Notificaciones",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "NegocioId",
                table: "MovimientosInventario",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "NegocioId",
                table: "LineasFactura",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "NegocioId",
                table: "Facturas",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "NegocioId",
                table: "Eventos",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "NegocioId",
                table: "Empleados",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "NegocioId",
                table: "DisponibilidadesEmpleado",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "NegocioId",
                table: "ArticulosProveedor",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "NegocioId",
                table: "Articulos",
                type: "integer",
                nullable: true);

            migrationBuilder.CreateTable(
                name: "Negocios",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    Nombre = table.Column<string>(type: "text", nullable: false),
                    Tipo = table.Column<string>(type: "text", nullable: true),
                    Direccion = table.Column<string>(type: "text", nullable: true),
                    PropietarioId = table.Column<int>(type: "integer", nullable: false),
                    Activo = table.Column<bool>(type: "boolean", nullable: false),
                    FechaCreacion = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Negocios", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Negocios_Users_PropietarioId",
                        column: x => x.PropietarioId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "RatingsProveedor",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    ProveedorId = table.Column<int>(type: "integer", nullable: false),
                    Puntuacion = table.Column<int>(type: "integer", nullable: false),
                    Comentario = table.Column<string>(type: "text", nullable: true),
                    FechaCreacion = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    NegocioId = table.Column<int>(type: "integer", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_RatingsProveedor", x => x.Id);
                    table.ForeignKey(
                        name: "FK_RatingsProveedor_Negocios_NegocioId",
                        column: x => x.NegocioId,
                        principalTable: "Negocios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_RatingsProveedor_Proveedores_ProveedorId",
                        column: x => x.ProveedorId,
                        principalTable: "Proveedores",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "UsuariosNegocio",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    UserId = table.Column<int>(type: "integer", nullable: false),
                    NegocioId = table.Column<int>(type: "integer", nullable: false),
                    FechaAsignacion = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_UsuariosNegocio", x => x.Id);
                    table.ForeignKey(
                        name: "FK_UsuariosNegocio_Negocios_NegocioId",
                        column: x => x.NegocioId,
                        principalTable: "Negocios",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_UsuariosNegocio_Users_UserId",
                        column: x => x.UserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_Turnos_NegocioId",
                table: "Turnos",
                column: "NegocioId");

            migrationBuilder.CreateIndex(
                name: "IX_Tareas_NegocioId",
                table: "Tareas",
                column: "NegocioId");

            migrationBuilder.CreateIndex(
                name: "IX_Proveedores_NegocioId",
                table: "Proveedores",
                column: "NegocioId");

            migrationBuilder.CreateIndex(
                name: "IX_Notificaciones_NegocioId",
                table: "Notificaciones",
                column: "NegocioId");

            migrationBuilder.CreateIndex(
                name: "IX_MovimientosInventario_NegocioId",
                table: "MovimientosInventario",
                column: "NegocioId");

            migrationBuilder.CreateIndex(
                name: "IX_LineasFactura_NegocioId",
                table: "LineasFactura",
                column: "NegocioId");

            migrationBuilder.CreateIndex(
                name: "IX_Facturas_NegocioId",
                table: "Facturas",
                column: "NegocioId");

            migrationBuilder.CreateIndex(
                name: "IX_Eventos_NegocioId",
                table: "Eventos",
                column: "NegocioId");

            migrationBuilder.CreateIndex(
                name: "IX_Empleados_NegocioId",
                table: "Empleados",
                column: "NegocioId");

            migrationBuilder.CreateIndex(
                name: "IX_DisponibilidadesEmpleado_NegocioId",
                table: "DisponibilidadesEmpleado",
                column: "NegocioId");

            migrationBuilder.CreateIndex(
                name: "IX_ArticulosProveedor_NegocioId",
                table: "ArticulosProveedor",
                column: "NegocioId");

            migrationBuilder.CreateIndex(
                name: "IX_Articulos_NegocioId",
                table: "Articulos",
                column: "NegocioId");

            migrationBuilder.CreateIndex(
                name: "IX_Negocios_PropietarioId",
                table: "Negocios",
                column: "PropietarioId");

            migrationBuilder.CreateIndex(
                name: "IX_RatingsProveedor_NegocioId",
                table: "RatingsProveedor",
                column: "NegocioId");

            migrationBuilder.CreateIndex(
                name: "IX_RatingsProveedor_ProveedorId",
                table: "RatingsProveedor",
                column: "ProveedorId");

            migrationBuilder.CreateIndex(
                name: "IX_UsuariosNegocio_NegocioId",
                table: "UsuariosNegocio",
                column: "NegocioId");

            migrationBuilder.CreateIndex(
                name: "IX_UsuariosNegocio_UserId_NegocioId",
                table: "UsuariosNegocio",
                columns: new[] { "UserId", "NegocioId" },
                unique: true);

            migrationBuilder.AddForeignKey(
                name: "FK_Articulos_Negocios_NegocioId",
                table: "Articulos",
                column: "NegocioId",
                principalTable: "Negocios",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_ArticulosProveedor_Negocios_NegocioId",
                table: "ArticulosProveedor",
                column: "NegocioId",
                principalTable: "Negocios",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_DisponibilidadesEmpleado_Negocios_NegocioId",
                table: "DisponibilidadesEmpleado",
                column: "NegocioId",
                principalTable: "Negocios",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_Empleados_Negocios_NegocioId",
                table: "Empleados",
                column: "NegocioId",
                principalTable: "Negocios",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_Eventos_Negocios_NegocioId",
                table: "Eventos",
                column: "NegocioId",
                principalTable: "Negocios",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_Facturas_Negocios_NegocioId",
                table: "Facturas",
                column: "NegocioId",
                principalTable: "Negocios",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_LineasFactura_Negocios_NegocioId",
                table: "LineasFactura",
                column: "NegocioId",
                principalTable: "Negocios",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_MovimientosInventario_Negocios_NegocioId",
                table: "MovimientosInventario",
                column: "NegocioId",
                principalTable: "Negocios",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_Notificaciones_Negocios_NegocioId",
                table: "Notificaciones",
                column: "NegocioId",
                principalTable: "Negocios",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_Proveedores_Negocios_NegocioId",
                table: "Proveedores",
                column: "NegocioId",
                principalTable: "Negocios",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_Tareas_Negocios_NegocioId",
                table: "Tareas",
                column: "NegocioId",
                principalTable: "Negocios",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);

            migrationBuilder.AddForeignKey(
                name: "FK_Turnos_Negocios_NegocioId",
                table: "Turnos",
                column: "NegocioId",
                principalTable: "Negocios",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Articulos_Negocios_NegocioId",
                table: "Articulos");

            migrationBuilder.DropForeignKey(
                name: "FK_ArticulosProveedor_Negocios_NegocioId",
                table: "ArticulosProveedor");

            migrationBuilder.DropForeignKey(
                name: "FK_DisponibilidadesEmpleado_Negocios_NegocioId",
                table: "DisponibilidadesEmpleado");

            migrationBuilder.DropForeignKey(
                name: "FK_Empleados_Negocios_NegocioId",
                table: "Empleados");

            migrationBuilder.DropForeignKey(
                name: "FK_Eventos_Negocios_NegocioId",
                table: "Eventos");

            migrationBuilder.DropForeignKey(
                name: "FK_Facturas_Negocios_NegocioId",
                table: "Facturas");

            migrationBuilder.DropForeignKey(
                name: "FK_LineasFactura_Negocios_NegocioId",
                table: "LineasFactura");

            migrationBuilder.DropForeignKey(
                name: "FK_MovimientosInventario_Negocios_NegocioId",
                table: "MovimientosInventario");

            migrationBuilder.DropForeignKey(
                name: "FK_Notificaciones_Negocios_NegocioId",
                table: "Notificaciones");

            migrationBuilder.DropForeignKey(
                name: "FK_Proveedores_Negocios_NegocioId",
                table: "Proveedores");

            migrationBuilder.DropForeignKey(
                name: "FK_Tareas_Negocios_NegocioId",
                table: "Tareas");

            migrationBuilder.DropForeignKey(
                name: "FK_Turnos_Negocios_NegocioId",
                table: "Turnos");

            migrationBuilder.DropTable(
                name: "RatingsProveedor");

            migrationBuilder.DropTable(
                name: "UsuariosNegocio");

            migrationBuilder.DropTable(
                name: "Negocios");

            migrationBuilder.DropIndex(
                name: "IX_Turnos_NegocioId",
                table: "Turnos");

            migrationBuilder.DropIndex(
                name: "IX_Tareas_NegocioId",
                table: "Tareas");

            migrationBuilder.DropIndex(
                name: "IX_Proveedores_NegocioId",
                table: "Proveedores");

            migrationBuilder.DropIndex(
                name: "IX_Notificaciones_NegocioId",
                table: "Notificaciones");

            migrationBuilder.DropIndex(
                name: "IX_MovimientosInventario_NegocioId",
                table: "MovimientosInventario");

            migrationBuilder.DropIndex(
                name: "IX_LineasFactura_NegocioId",
                table: "LineasFactura");

            migrationBuilder.DropIndex(
                name: "IX_Facturas_NegocioId",
                table: "Facturas");

            migrationBuilder.DropIndex(
                name: "IX_Eventos_NegocioId",
                table: "Eventos");

            migrationBuilder.DropIndex(
                name: "IX_Empleados_NegocioId",
                table: "Empleados");

            migrationBuilder.DropIndex(
                name: "IX_DisponibilidadesEmpleado_NegocioId",
                table: "DisponibilidadesEmpleado");

            migrationBuilder.DropIndex(
                name: "IX_ArticulosProveedor_NegocioId",
                table: "ArticulosProveedor");

            migrationBuilder.DropIndex(
                name: "IX_Articulos_NegocioId",
                table: "Articulos");

            migrationBuilder.DropColumn(
                name: "NegocioId",
                table: "Turnos");

            migrationBuilder.DropColumn(
                name: "NegocioId",
                table: "Tareas");

            migrationBuilder.DropColumn(
                name: "NegocioId",
                table: "Proveedores");

            migrationBuilder.DropColumn(
                name: "NegocioId",
                table: "Notificaciones");

            migrationBuilder.DropColumn(
                name: "NegocioId",
                table: "MovimientosInventario");

            migrationBuilder.DropColumn(
                name: "NegocioId",
                table: "LineasFactura");

            migrationBuilder.DropColumn(
                name: "NegocioId",
                table: "Facturas");

            migrationBuilder.DropColumn(
                name: "NegocioId",
                table: "Eventos");

            migrationBuilder.DropColumn(
                name: "NegocioId",
                table: "Empleados");

            migrationBuilder.DropColumn(
                name: "NegocioId",
                table: "DisponibilidadesEmpleado");

            migrationBuilder.DropColumn(
                name: "NegocioId",
                table: "ArticulosProveedor");

            migrationBuilder.DropColumn(
                name: "NegocioId",
                table: "Articulos");
        }
    }
}
