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
            // Nota: Negocios, UsuariosNegocio, MensajesChat y el resto de columnas
            // NegocioId ya existen físicamente en la base de datos (aplicadas fuera
            // del historial de EF). Esta migración solo añade lo que realmente falta
            // para que el historial de EF quede alineado con la BD real.

            migrationBuilder.AddColumn<int>(
                name: "NegocioId",
                table: "ArticulosProveedor",
                type: "integer",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "NegocioId",
                table: "LineasFactura",
                type: "integer",
                nullable: true);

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

            migrationBuilder.CreateIndex(
                name: "IX_ArticulosProveedor_NegocioId",
                table: "ArticulosProveedor",
                column: "NegocioId");

            migrationBuilder.CreateIndex(
                name: "IX_LineasFactura_NegocioId",
                table: "LineasFactura",
                column: "NegocioId");

            migrationBuilder.CreateIndex(
                name: "IX_Negocios_PropietarioId",
                table: "Negocios",
                column: "PropietarioId");

            migrationBuilder.CreateIndex(
                name: "IX_UsuariosNegocio_NegocioId",
                table: "UsuariosNegocio",
                column: "NegocioId");

            migrationBuilder.CreateIndex(
                name: "IX_RatingsProveedor_NegocioId",
                table: "RatingsProveedor",
                column: "NegocioId");

            migrationBuilder.CreateIndex(
                name: "IX_RatingsProveedor_ProveedorId",
                table: "RatingsProveedor",
                column: "ProveedorId");

            migrationBuilder.AddForeignKey(
                name: "FK_ArticulosProveedor_Negocios_NegocioId",
                table: "ArticulosProveedor",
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
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_ArticulosProveedor_Negocios_NegocioId",
                table: "ArticulosProveedor");

            migrationBuilder.DropForeignKey(
                name: "FK_LineasFactura_Negocios_NegocioId",
                table: "LineasFactura");

            migrationBuilder.DropTable(
                name: "RatingsProveedor");

            migrationBuilder.DropIndex(
                name: "IX_ArticulosProveedor_NegocioId",
                table: "ArticulosProveedor");

            migrationBuilder.DropIndex(
                name: "IX_LineasFactura_NegocioId",
                table: "LineasFactura");

            migrationBuilder.DropIndex(
                name: "IX_Negocios_PropietarioId",
                table: "Negocios");

            migrationBuilder.DropIndex(
                name: "IX_UsuariosNegocio_NegocioId",
                table: "UsuariosNegocio");

            migrationBuilder.DropColumn(
                name: "NegocioId",
                table: "ArticulosProveedor");

            migrationBuilder.DropColumn(
                name: "NegocioId",
                table: "LineasFactura");
        }
    }
}
