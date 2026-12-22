using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace LogeHub.Api.Shared.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddJokes : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "jokes",
                columns: table => new
                {
                    id = table.Column<Guid>(type: "uuid", nullable: false),
                    evening_id = table.Column<Guid>(type: "uuid", nullable: false),
                    text = table.Column<string>(type: "character varying(500)", maxLength: 500, nullable: false),
                    said_by_member_id = table.Column<Guid>(type: "uuid", nullable: true),
                    created_by_member_id = table.Column<Guid>(type: "uuid", nullable: false),
                    created_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false),
                    updated_at = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_jokes", x => x.id);
                    table.ForeignKey(
                        name: "FK_jokes_evenings_evening_id",
                        column: x => x.evening_id,
                        principalTable: "evenings",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_jokes_members_created_by_member_id",
                        column: x => x.created_by_member_id,
                        principalTable: "members",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_jokes_members_said_by_member_id",
                        column: x => x.said_by_member_id,
                        principalTable: "members",
                        principalColumn: "id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_jokes_created_by_member_id",
                table: "jokes",
                column: "created_by_member_id");

            migrationBuilder.CreateIndex(
                name: "IX_jokes_evening_id",
                table: "jokes",
                column: "evening_id");

            migrationBuilder.CreateIndex(
                name: "IX_jokes_said_by_member_id",
                table: "jokes",
                column: "said_by_member_id");

            // Like the other tables: block Supabase's REST API, which would otherwise expose the table.
            migrationBuilder.Sql("ALTER TABLE jokes ENABLE ROW LEVEL SECURITY;");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "jokes");
        }
    }
}
