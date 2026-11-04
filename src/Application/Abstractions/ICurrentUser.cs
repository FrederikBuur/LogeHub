namespace LogeHub.Application.Abstractions;

/// <summary>
/// The authenticated caller, taken from the validated Supabase JWT.
/// <see cref="Id"/> is the <c>sub</c> claim and doubles as the member id.
/// </summary>
public interface ICurrentUser
{
    bool IsAuthenticated { get; }

    /// <summary>The caller's id. Throws when no user is authenticated.</summary>
    Guid Id { get; }

    string? Email { get; }
}
