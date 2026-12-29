using LogeHub.Api.Shared.Evenings;
using LogeHub.Api.Shared.GamePlays;
using LogeHub.Api.Shared.Games;
using LogeHub.Api.Shared.Highscores;
using LogeHub.Api.Shared.Jokes;
using LogeHub.Api.Shared.Members;
using LogeHub.Api.Shared.Rsvps;
using Microsoft.EntityFrameworkCore;

namespace LogeHub.Api.Shared.Data;

public sealed class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Member> Members => Set<Member>();

    public DbSet<Evening> Evenings => Set<Evening>();

    public DbSet<Game> Games => Set<Game>();

    public DbSet<Joke> Jokes => Set<Joke>();

    public DbSet<Rsvp> Rsvps => Set<Rsvp>();

    public DbSet<Highscore> Highscores => Set<Highscore>();

    public DbSet<GamePlayCount> GamePlays => Set<GamePlayCount>();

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
            evening.ToTable("evenings", table => table.HasCheckConstraint("CK_evenings_type", """
                (type = 'evening' AND host_member_id IS NOT NULL AND season IS NOT NULL AND name IS NULL AND place IS NULL)
                OR (type = 'event' AND name IS NOT NULL AND host_member_id IS NULL AND season IS NULL AND theme IS NULL)
                """));
            evening.HasKey(e => e.Id);
            evening.Property(e => e.Id).HasColumnName("id").ValueGeneratedNever();
            // The default gave the rows from before events their type.
            evening.Property(e => e.Type).HasColumnName("type").HasMaxLength(20).HasDefaultValue(EveningTypes.Evening);
            evening.Property(e => e.Date).HasColumnName("date");
            evening.HasIndex(e => e.Date).IsUnique();
            evening.Property(e => e.Name).HasColumnName("name").HasMaxLength(Evening.NameMaxLength);
            evening.Property(e => e.Place).HasColumnName("place").HasMaxLength(Evening.PlaceMaxLength);
            evening.Property(e => e.HostMemberId).HasColumnName("host_member_id");
            evening.HasOne(e => e.Host).WithMany().HasForeignKey(e => e.HostMemberId).OnDelete(DeleteBehavior.Restrict);
            evening.Property(e => e.Theme).HasColumnName("theme").HasMaxLength(Evening.ThemeMaxLength);
            evening.Property(e => e.Season).HasColumnName("season");
            evening.Property(e => e.CreatedByMemberId).HasColumnName("created_by_member_id");
            evening.HasOne<Member>().WithMany().HasForeignKey(e => e.CreatedByMemberId).OnDelete(DeleteBehavior.Restrict);
            evening.Property(e => e.CreatedAt).HasColumnName("created_at");
            evening.Property(e => e.UpdatedAt).HasColumnName("updated_at");
        });

        modelBuilder.Entity<Game>(game =>
        {
            game.ToTable("games");
            game.HasKey(g => g.Id);
            game.Property(g => g.Id).HasColumnName("id").ValueGeneratedNever();
            // Unique ignoring case: a unique index on lower(name), created in the migration, since EF Core cannot model it.
            game.Property(g => g.Name).HasColumnName("name").HasMaxLength(Game.NameMaxLength);
            game.Property(g => g.Players).HasColumnName("players").HasMaxLength(Game.PlayersMaxLength);
            game.Property(g => g.Rules).HasColumnName("rules").HasMaxLength(Game.RulesMaxLength);
            game.Property(g => g.CreatedByMemberId).HasColumnName("created_by_member_id");
            game.HasOne<Member>().WithMany().HasForeignKey(g => g.CreatedByMemberId).OnDelete(DeleteBehavior.Restrict);
            game.Property(g => g.CreatedAt).HasColumnName("created_at");
            game.Property(g => g.UpdatedByMemberId).HasColumnName("updated_by_member_id");
            game.HasOne(g => g.UpdatedBy).WithMany().HasForeignKey(g => g.UpdatedByMemberId).OnDelete(DeleteBehavior.Restrict);
            game.Property(g => g.UpdatedAt).HasColumnName("updated_at");
        });

        modelBuilder.Entity<Joke>(joke =>
        {
            joke.ToTable("jokes");
            joke.HasKey(j => j.Id);
            joke.Property(j => j.Id).HasColumnName("id").ValueGeneratedNever();
            joke.Property(j => j.EveningId).HasColumnName("evening_id");
            // An evening with jokes cannot be deleted, so jokes never disappear by accident.
            joke.HasOne<Evening>().WithMany().HasForeignKey(j => j.EveningId).OnDelete(DeleteBehavior.Restrict);
            joke.Property(j => j.Text).HasColumnName("text").HasMaxLength(Joke.TextMaxLength);
            joke.Property(j => j.SaidByMemberId).HasColumnName("said_by_member_id");
            joke.HasOne(j => j.SaidBy).WithMany().HasForeignKey(j => j.SaidByMemberId).OnDelete(DeleteBehavior.Restrict);
            joke.Property(j => j.CreatedByMemberId).HasColumnName("created_by_member_id");
            joke.HasOne<Member>().WithMany().HasForeignKey(j => j.CreatedByMemberId).OnDelete(DeleteBehavior.Restrict);
            joke.Property(j => j.CreatedAt).HasColumnName("created_at");
            joke.Property(j => j.UpdatedAt).HasColumnName("updated_at");
        });

        modelBuilder.Entity<Rsvp>(rsvp =>
        {
            rsvp.ToTable("rsvps");
            rsvp.HasKey(r => new { r.EveningId, r.MemberId });
            rsvp.Property(r => r.EveningId).HasColumnName("evening_id");
            // Unlike jokes, answers never keep an evening from being deleted.
            rsvp.HasOne<Evening>().WithMany().HasForeignKey(r => r.EveningId).OnDelete(DeleteBehavior.Cascade);
            rsvp.Property(r => r.MemberId).HasColumnName("member_id");
            rsvp.HasOne<Member>().WithMany().HasForeignKey(r => r.MemberId).OnDelete(DeleteBehavior.Restrict);
            rsvp.Property(r => r.Coming).HasColumnName("coming");
            rsvp.Property(r => r.UpdatedAt).HasColumnName("updated_at");
        });

        modelBuilder.Entity<Highscore>(highscore =>
        {
            highscore.ToTable("highscores");
            highscore.HasKey(h => new { h.Game, h.MemberId });
            highscore.Property(h => h.Game).HasColumnName("game").HasMaxLength(Highscore.GameMaxLength);
            highscore.Property(h => h.MemberId).HasColumnName("member_id");
            highscore.HasOne(h => h.Member).WithMany().HasForeignKey(h => h.MemberId).OnDelete(DeleteBehavior.Restrict);
            highscore.Property(h => h.Score).HasColumnName("score");
            highscore.Property(h => h.AchievedAt).HasColumnName("achieved_at");
        });

        modelBuilder.Entity<GamePlayCount>(plays =>
        {
            plays.ToTable("game_plays");
            plays.HasKey(p => new { p.Game, p.MemberId });
            plays.Property(p => p.Game).HasColumnName("game").HasMaxLength(GamePlayCount.GameMaxLength);
            plays.Property(p => p.MemberId).HasColumnName("member_id");
            plays.HasOne<Member>().WithMany().HasForeignKey(p => p.MemberId).OnDelete(DeleteBehavior.Restrict);
            plays.Property(p => p.Count).HasColumnName("count");
        });
    }
}
