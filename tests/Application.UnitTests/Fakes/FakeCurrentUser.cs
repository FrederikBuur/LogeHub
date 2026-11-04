using LogeHub.Application.Abstractions;

namespace LogeHub.Application.UnitTests.Fakes;

public sealed class FakeCurrentUser : ICurrentUser
{
    public bool IsAuthenticated => true;

    public Guid Id { get; set; } = Guid.NewGuid();

    public string? Email { get; set; } = "frederik@example.dk";
}
