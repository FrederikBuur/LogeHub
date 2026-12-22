using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace LogeHub.Api.Shared.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddEvents : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AlterColumn<int>(
                name: "season",
                table: "evenings",
                type: "integer",
                nullable: true,
                oldClrType: typeof(int),
                oldType: "integer");

            migrationBuilder.AlterColumn<Guid>(
                name: "host_member_id",
                table: "evenings",
                type: "uuid",
                nullable: true,
                oldClrType: typeof(Guid),
                oldType: "uuid");

            migrationBuilder.AddColumn<string>(
                name: "name",
                table: "evenings",
                type: "character varying(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "place",
                table: "evenings",
                type: "character varying(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "type",
                table: "evenings",
                type: "character varying(20)",
                maxLength: 20,
                nullable: false,
                defaultValue: "evening");

            migrationBuilder.AddCheckConstraint(
                name: "CK_evenings_type",
                table: "evenings",
                sql: "(type = 'evening' AND host_member_id IS NOT NULL AND season IS NOT NULL AND name IS NULL AND place IS NULL)\nOR (type = 'event' AND name IS NOT NULL AND host_member_id IS NULL AND season IS NULL AND theme IS NULL)");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropCheckConstraint(
                name: "CK_evenings_type",
                table: "evenings");

            migrationBuilder.DropColumn(
                name: "name",
                table: "evenings");

            migrationBuilder.DropColumn(
                name: "place",
                table: "evenings");

            migrationBuilder.DropColumn(
                name: "type",
                table: "evenings");

            migrationBuilder.AlterColumn<int>(
                name: "season",
                table: "evenings",
                type: "integer",
                nullable: false,
                defaultValue: 0,
                oldClrType: typeof(int),
                oldType: "integer",
                oldNullable: true);

            migrationBuilder.AlterColumn<Guid>(
                name: "host_member_id",
                table: "evenings",
                type: "uuid",
                nullable: false,
                defaultValue: new Guid("00000000-0000-0000-0000-000000000000"),
                oldClrType: typeof(Guid),
                oldType: "uuid",
                oldNullable: true);
        }
    }
}
