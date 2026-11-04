using LogeHub.Domain.Common;

namespace LogeHub.Application.Abstractions;

/// <summary>Persistence for one aggregate root type. Changes are saved through <see cref="IUnitOfWork"/>.</summary>
public interface IRepository<T>
    where T : AggregateRoot
{
    Task<T?> GetByIdAsync(Guid id, CancellationToken cancellationToken);

    Task<T?> FirstOrDefaultAsync(ISpecification<T> specification, CancellationToken cancellationToken);

    Task<IReadOnlyList<T>> ListAsync(ISpecification<T> specification, CancellationToken cancellationToken);

    Task<int> CountAsync(ISpecification<T> specification, CancellationToken cancellationToken);

    Task<bool> ExistsAsync(Guid id, CancellationToken cancellationToken);

    void Add(T aggregate);

    void Remove(T aggregate);
}
