using LogeHub.Application.Abstractions;
using LogeHub.Domain.Common;

namespace LogeHub.Application.UnitTests.Fakes;

/// <summary>Handwritten in-memory repository; evaluates specifications with LINQ to Objects.</summary>
public sealed class InMemoryRepository<T> : IRepository<T>
    where T : AggregateRoot
{
    public List<T> Items { get; } = [];

    public Task<T?> GetByIdAsync(Guid id, CancellationToken cancellationToken) =>
        Task.FromResult(Items.FirstOrDefault(i => i.Id == id));

    public Task<T?> FirstOrDefaultAsync(ISpecification<T> specification, CancellationToken cancellationToken) =>
        Task.FromResult(Evaluate(specification).FirstOrDefault());

    public Task<IReadOnlyList<T>> ListAsync(ISpecification<T> specification, CancellationToken cancellationToken) =>
        Task.FromResult<IReadOnlyList<T>>([.. Evaluate(specification)]);

    public Task<int> CountAsync(ISpecification<T> specification, CancellationToken cancellationToken) =>
        Task.FromResult(Evaluate(specification).Count());

    public Task<bool> ExistsAsync(Guid id, CancellationToken cancellationToken) =>
        Task.FromResult(Items.Any(i => i.Id == id));

    public void Add(T aggregate) => Items.Add(aggregate);

    public void Remove(T aggregate) => Items.Remove(aggregate);

    private IEnumerable<T> Evaluate(ISpecification<T> specification)
    {
        IEnumerable<T> query = Items;

        if (specification.Criteria is not null)
        {
            query = query.Where(specification.Criteria.Compile());
        }

        if (specification.OrderBy is not null)
        {
            query = query.OrderBy(specification.OrderBy.Compile(), Comparer<object>.Create(CompareByString));
        }
        else if (specification.OrderByDescending is not null)
        {
            query = query.OrderByDescending(specification.OrderByDescending.Compile(), Comparer<object>.Create(CompareByString));
        }

        if (specification.Skip is not null)
        {
            query = query.Skip(specification.Skip.Value);
        }

        if (specification.Take is not null)
        {
            query = query.Take(specification.Take.Value);
        }

        return query;
    }

    // Value objects are ordered by their string form, mirroring how the database orders the converted column.
    private static int CompareByString(object? x, object? y) =>
        string.CompareOrdinal(x?.ToString(), y?.ToString());
}
