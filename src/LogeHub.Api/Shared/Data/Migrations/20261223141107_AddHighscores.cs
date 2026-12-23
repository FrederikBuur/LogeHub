using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace LogeHub.Api.Shared.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddHighscores : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "highscores",
                columns: table => new
                {
                    game = table.Column<string>(type: "character varying(30)", maxLength: 30, nullable: false),
                    member_id = table.Column<Guid>(type: "uuid", nullable: false),
                    score = table.Column<int>(type: "integer", nullable: false),
                    achieved_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_highscores", x => new { x.game, x.member_id });
                    table.ForeignKey(
                        name: "FK_highscores_members_member_id",
                        column: x => x.member_id,
                        principalTable: "members",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_highscores_member_id",
                table: "highscores",
                column: "member_id");

            // Like the other tables: block Supabase's REST API, which would otherwise expose the table.
            migrationBuilder.Sql("ALTER TABLE highscores ENABLE ROW LEVEL SECURITY;");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "highscores");
        }
    }
}
