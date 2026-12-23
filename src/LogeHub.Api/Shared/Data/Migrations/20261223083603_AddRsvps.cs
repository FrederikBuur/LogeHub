using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace LogeHub.Api.Shared.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddRsvps : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "rsvps",
                columns: table => new
                {
                    evening_id = table.Column<Guid>(type: "uuid", nullable: false),
                    member_id = table.Column<Guid>(type: "uuid", nullable: false),
                    coming = table.Column<bool>(type: "boolean", nullable: false),
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_rsvps", x => new { x.evening_id, x.member_id });
                    table.ForeignKey(
                        name: "FK_rsvps_evenings_evening_id",
                        column: x => x.evening_id,
                        principalTable: "evenings",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_rsvps_members_member_id",
                        column: x => x.member_id,
                        principalTable: "members",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_rsvps_member_id",
                table: "rsvps",
                column: "member_id");

            // Like the other tables: block Supabase's REST API, which would otherwise expose the table.
            migrationBuilder.Sql("ALTER TABLE rsvps ENABLE ROW LEVEL SECURITY;");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "rsvps");
        }
    }
}
