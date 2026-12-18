using LogeHub.Api.Shared.Members;
using Microsoft.EntityFrameworkCore;

namespace LogeHub.Api.Shared.Data;

public sealed class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Member> Members => Set<Member>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Member>(member =>
        {
            member.ToTable("members");
            member.HasKey(m => m.Id);
            member.Property(m => m.Id).HasColumnName("id").ValueGeneratedNever();
            member.Property(m => m.Name).HasColumnName("name").HasMaxLength(Member.NameMaxLength);
            member.Property(m => m.Email).HasColumnName("email").IsRequired();
            member.Property(m => m.CreatedAt).HasColumnName("created_at");
        });
    }
}
