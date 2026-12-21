using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace LogeHub.Api.Shared.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddEveningSeason : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "season",
                table: "evenings",
                type: "integer",
                nullable: false,
                defaultValue: 1);

            // Evenings created before seasons existed belong to season 1. New evenings always send a season.
            migrationBuilder.Sql("ALTER TABLE evenings ALTER COLUMN season DROP DEFAULT;");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "season",
                table: "evenings");
        }
    }
}
