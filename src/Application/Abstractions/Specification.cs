using System.Linq.Expressions;

namespace LogeHub.Application.Abstractions;

/// <summary>Base class for named specifications such as <c>MembersByNameSpec</c>.</summary>
public abstract class Specification<T> : ISpecification<T>
{
    private readonly List<Expression<Func<T, object>>> _includes = [];

    public Expression<Func<T, bool>>? Criteria { get; private set; }

    public IReadOnlyList<Expression<Func<T, object>>> Includes => _includes;

    public Expression<Func<T, object>>? OrderBy { get; private set; }

    public Expression<Func<T, object>>? OrderByDescending { get; private set; }

    public int? Skip { get; private set; }

    public int? Take { get; private set; }

    public bool AsNoTracking { get; private set; }

    protected void Where(Expression<Func<T, bool>> criteria) => Criteria = criteria;

    protected void Include(Expression<Func<T, object>> include) => _includes.Add(include);

    protected void OrderByAscending(Expression<Func<T, object>> keySelector) => OrderBy = keySelector;

    protected void OrderByDescendingKey(Expression<Func<T, object>> keySelector) => OrderByDescending = keySelector;

    protected void Page(int skip, int take)
    {
        Skip = skip;
        Take = take;
    }

    protected void ReadOnly() => AsNoTracking = true;
}
