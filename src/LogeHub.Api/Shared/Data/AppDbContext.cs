using LogeHub.Api.Shared.Evenings;
using LogeHub.Api.Shared.Members;
using Microsoft.EntityFrameworkCore;

namespace LogeHub.Api.Shared.Data;

public sealed class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Member> Members => Set<Member>();

    public DbSet<Evening> Evenings => Set<Evening>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Member>(member =>
        {
            member.ToTable("members");
            member.HasKey(m => m.Id);
            member.Property(m => m.Id).HasColumnName("id").ValueGeneratedNever();
            member.Property(m => m.UserId).HasColumnName("user_id");
            member.HasIndex(m => m.UserId).IsUnique();
            member.Property(m => m.Name).HasColumnName("name").HasMaxLength(Member.NameMaxLength);
            member.Property(m => m.Email).HasColumnName("email").IsRequired();
            member.HasIndex(m => m.Email).IsUnique();
            member.Property(m => m.CreatedAt).HasColumnName("created_at");
        });

        modelBuilder.Entity<Evening>(evening =>
        {
            evening.ToTable("evenings");
            evening.HasKey(e => e.Id);
            evening.Property(e => e.Id).HasColumnName("id").ValueGeneratedNever();
            evening.Property(e => e.Date).HasColumnName("date");
            evening.HasIndex(e => e.Date).IsUnique();
            evening.Property(e => e.HostMemberId).HasColumnName("host_member_id");
            evening.HasOne(e => e.Host).WithMany().HasForeignKey(e => e.HostMemberId).OnDelete(DeleteBehavior.Restrict);
            evening.Property(e => e.Theme).HasColumnName("theme").HasMaxLength(Evening.ThemeMaxLength);
            evening.Property(e => e.Season).HasColumnName("season");
            evening.Property(e => e.CreatedByMemberId).HasColumnName("created_by_member_id");
            evening.HasOne<Member>().WithMany().HasForeignKey(e => e.CreatedByMemberId).OnDelete(DeleteBehavior.Restrict);
            evening.Property(e => e.CreatedAt).HasColumnName("created_at");
            evening.Property(e => e.UpdatedAt).HasColumnName("updated_at");
        });
    }
}
