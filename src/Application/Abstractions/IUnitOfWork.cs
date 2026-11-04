using LogeHub.Domain.Common;

namespace LogeHub.Application.Abstractions;

/// <summary>Commits all tracked changes in one transaction.</summary>
public interface IUnitOfWork
{
    /// <summary>
    /// Saves changes. Returns a <see cref="ErrorType.Conflict"/> error when another member
    /// changed the same aggregate in the meantime (optimistic concurrency).
    /// </summary>
    Task<Result> SaveChangesAsync(CancellationToken cancellationToken);
}
