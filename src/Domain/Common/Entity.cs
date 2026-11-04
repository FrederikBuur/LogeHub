namespace LogeHub.Domain.Common;

/// <summary>Base class for entities: identity is the <see cref="Id"/>, not the attribute values.</summary>
public abstract class Entity
{
    protected Entity(Guid id)
    {
        Id = id;
    }

    /// <summary>Required by EF Core to materialize entities.</summary>
    protected Entity()
    {
    }

    public Guid Id { get; private set; }

    public override bool Equals(object? obj) =>
        obj is Entity other && other.GetType() == GetType() && other.Id == Id;

    public override int GetHashCode() => HashCode.Combine(GetType(), Id);
}
