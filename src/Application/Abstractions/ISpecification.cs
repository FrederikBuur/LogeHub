using System.Linq.Expressions;

namespace LogeHub.Application.Abstractions;

/// <summary>Describes a query against one aggregate type, so repositories don't need a method per query.</summary>
public interface ISpecification<T>
{
    Expression<Func<T, bool>>? Criteria { get; }

    IReadOnlyList<Expression<Func<T, object>>> Includes { get; }

    Expression<Func<T, object>>? OrderBy { get; }

    Expression<Func<T, object>>? OrderByDescending { get; }

    int? Skip { get; }

    int? Take { get; }

    /// <summary>True when the result is read-only and doesn't need change tracking.</summary>
    bool AsNoTracking { get; }
}
