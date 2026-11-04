using LogeHub.Application.Abstractions;
using LogeHub.Domain.Common;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;

namespace LogeHub.Infrastructure.Persistence;

/// <summary>Sets <c>CreatedAt</c>, <c>UpdatedAt</c> and <c>CreatedBy</c> on every aggregate root when saving.</summary>
public sealed class AuditInterceptor(ICurrentUser currentUser, TimeProvider timeProvider) : SaveChangesInterceptor
{
    public override InterceptionResult<int> SavingChanges(DbContextEventData eventData, InterceptionResult<int> result)
    {
        ArgumentNullException.ThrowIfNull(eventData);
        ApplyAudit(eventData.Context);
        return base.SavingChanges(eventData, result);
    }

    public override ValueTask<InterceptionResult<int>> SavingChangesAsync(
        DbContextEventData eventData,
        InterceptionResult<int> result,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(eventData);
        ApplyAudit(eventData.Context);
        return base.SavingChangesAsync(eventData, result, cancellationToken);
    }

    private void ApplyAudit(DbContext? context)
    {
        if (context is null)
        {
            return;
        }

        var now = timeProvider.GetUtcNow();

        foreach (var entry in context.ChangeTracker.Entries<AggregateRoot>())
        {
            switch (entry.State)
            {
                case EntityState.Added:
                    entry.Property(a => a.CreatedAt).CurrentValue = now;
                    entry.Property(a => a.UpdatedAt).CurrentValue = now;
                    entry.Property(a => a.CreatedBy).CurrentValue = currentUser.Id;
                    break;
                case EntityState.Modified:
                    entry.Property(a => a.UpdatedAt).CurrentValue = now;
                    entry.Property(a => a.CreatedAt).IsModified = false;
                    entry.Property(a => a.CreatedBy).IsModified = false;
                    break;
            }
        }
    }
}
