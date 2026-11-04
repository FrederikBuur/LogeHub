namespace LogeHub.Domain.Common;

/// <summary>
/// Base class for aggregate roots. Audit fields are set centrally by the persistence layer
/// when the aggregate is saved; aggregates never set them themselves.
/// </summary>
public abstract class AggregateRoot : Entity
{
    protected AggregateRoot(Guid id)
        : base(id)
    {
    }

    protected AggregateRoot()
    {
    }

    public DateTimeOffset CreatedAt { get; private set; }

    public DateTimeOffset UpdatedAt { get; private set; }

    /// <summary>Id of the member who created the aggregate.</summary>
    public Guid CreatedBy { get; private set; }
}
