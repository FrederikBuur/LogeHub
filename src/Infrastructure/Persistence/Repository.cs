using LogeHub.Application.Abstractions;
using LogeHub.Domain.Common;
using LogeHub.Infrastructure.Persistence.Specifications;
using Microsoft.EntityFrameworkCore;

namespace LogeHub.Infrastructure.Persistence;

/// <summary>EF Core repository for one aggregate root type.</summary>
public class Repository<T>(LogeHubDbContext dbContext) : IRepository<T>
    where T : AggregateRoot
{
    protected LogeHubDbContext DbContext { get; } = dbContext;

    protected DbSet<T> Set => DbContext.Set<T>();

    public virtual Task<T?> GetByIdAsync(Guid id, CancellationToken cancellationToken) =>
        Set.FirstOrDefaultAsync(a => a.Id == id, cancellationToken);

    public Task<T?> FirstOrDefaultAsync(ISpecification<T> specification, CancellationToken cancellationToken) =>
        SpecificationEvaluator.Apply(Set, specification).FirstOrDefaultAsync(cancellationToken);

    public async Task<IReadOnlyList<T>> ListAsync(ISpecification<T> specification, CancellationToken cancellationToken) =>
        await SpecificationEvaluator.Apply(Set, specification).ToListAsync(cancellationToken);

    public Task<int> CountAsync(ISpecification<T> specification, CancellationToken cancellationToken) =>
        SpecificationEvaluator.ApplyCriteria(Set, specification).CountAsync(cancellationToken);

    public Task<bool> ExistsAsync(Guid id, CancellationToken cancellationToken) =>
        Set.AnyAsync(a => a.Id == id, cancellationToken);

    public void Add(T aggregate) => Set.Add(aggregate);

    public void Remove(T aggregate) => Set.Remove(aggregate);
}
