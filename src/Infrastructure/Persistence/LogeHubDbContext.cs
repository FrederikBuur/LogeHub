using LogeHub.Application.Abstractions;
using LogeHub.Domain.Common;
using LogeHub.Domain.Members;
using Microsoft.EntityFrameworkCore;

namespace LogeHub.Infrastructure.Persistence;

public sealed class LogeHubDbContext(DbContextOptions<LogeHubDbContext> options) : DbContext(options), IUnitOfWork
{
    /// <summary>Shadow property mapped to Postgres' system column <c>xmin</c>, used as a concurrency token.</summary>
    internal const string ConcurrencyTokenProperty = "Version";

    public DbSet<Member> Members => Set<Member>();

    async Task<Result> IUnitOfWork.SaveChangesAsync(CancellationToken cancellationToken)
    {
        try
        {
            await SaveChangesAsync(cancellationToken);
            return Result.Success();
        }
        catch (DbUpdateConcurrencyException)
        {
            return Result.Failure(Error.Conflict(
                "Concurrency.Conflict",
                "Someone else changed this in the meantime. Reload and try again."));
        }
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(LogeHubDbContext).Assembly);

        // Centralized for every aggregate root: audit columns and optimistic concurrency via xmin.
        foreach (var entityType in modelBuilder.Model.GetEntityTypes()
                     .Where(t => typeof(AggregateRoot).IsAssignableFrom(t.ClrType)))
        {
            var entity = modelBuilder.Entity(entityType.ClrType);
            entity.Property(nameof(AggregateRoot.CreatedAt)).IsRequired();
            entity.Property(nameof(AggregateRoot.UpdatedAt)).IsRequired();
            entity.Property(nameof(AggregateRoot.CreatedBy)).IsRequired();
            entity.Property<uint>(ConcurrencyTokenProperty).IsRowVersion();
        }
    }
}
