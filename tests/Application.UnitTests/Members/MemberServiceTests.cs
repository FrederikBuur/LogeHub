using LogeHub.Application.Members;
using LogeHub.Application.UnitTests.Fakes;
using LogeHub.Domain.Common;
using LogeHub.Domain.Members;

namespace LogeHub.Application.UnitTests.Members;

public sealed class MemberServiceTests
{
    private readonly InMemoryRepository<Member> _members = new();
    private readonly FakeUnitOfWork _unitOfWork = new();
    private readonly FakeCurrentUser _currentUser = new();
    private readonly MemberService _service;

    public MemberServiceTests()
    {
        _service = new MemberService(_members, _unitOfWork, _currentUser);
    }

    private static CancellationToken Ct => TestContext.Current.CancellationToken;

    [Fact]
    public async Task GetMe_ReturnsForbiddenWhenNotRegistered()
    {
        var result = await _service.GetMeAsync(Ct);

        Assert.Equal(ErrorType.Forbidden, result.Error!.Type);
        Assert.Equal("Member.NotRegistered", result.Error.Code);
    }

    [Fact]
    public async Task UpsertMe_RegistersOnFirstCall()
    {
        var result = await _service.UpsertMeAsync(new UpdateMeRequest(), Ct);

        Assert.True(result.IsSuccess);
        Assert.Equal(_currentUser.Id, result.Value.Id);
        Assert.Equal("frederik", result.Value.DisplayName);
        Assert.Single(_members.Items);
        Assert.Equal(1, _unitOfWork.SaveCount);
    }

    [Fact]
    public async Task UpsertMe_UpdatesDisplayNameAndEmailOnLaterCalls()
    {
        await _service.UpsertMeAsync(new UpdateMeRequest(), Ct);
        _currentUser.Email = "new@example.dk";

        var result = await _service.UpsertMeAsync(new UpdateMeRequest { DisplayName = "Fred" }, Ct);

        Assert.Equal("Fred", result.Value.DisplayName);
        Assert.Equal("new@example.dk", result.Value.Email);
        Assert.Single(_members.Items);
    }

    [Fact]
    public async Task UpsertMe_KeepsDisplayNameWhenOmitted()
    {
        await _service.UpsertMeAsync(new UpdateMeRequest { DisplayName = "Fred" }, Ct);

        var result = await _service.UpsertMeAsync(new UpdateMeRequest(), Ct);

        Assert.Equal("Fred", result.Value.DisplayName);
    }

    [Fact]
    public async Task UpsertMe_RejectsTooLongDisplayName()
    {
        var result = await _service.UpsertMeAsync(
            new UpdateMeRequest { DisplayName = new string('a', DisplayName.MaxLength + 1) },
            Ct);

        Assert.Equal(ErrorType.Validation, result.Error!.Type);
        Assert.NotNull(result.Error.Fields);
        Assert.Contains(nameof(UpdateMeRequest.DisplayName), result.Error.Fields!.Keys);
        Assert.Empty(_members.Items);
    }

    [Fact]
    public async Task UpsertMe_RejectsWhitespaceDisplayName()
    {
        var result = await _service.UpsertMeAsync(new UpdateMeRequest { DisplayName = "   " }, Ct);

        Assert.Equal("Member.DisplayName.Empty", result.Error!.Code);
    }

    [Fact]
    public async Task UpsertMe_FailsWhenTokenHasNoEmail()
    {
        _currentUser.Email = null;

        var result = await _service.UpsertMeAsync(new UpdateMeRequest(), Ct);

        Assert.Equal("Member.Email.Missing", result.Error!.Code);
    }

    [Fact]
    public async Task UpsertMe_ReturnsConflictFromUnitOfWork()
    {
        _unitOfWork.NextError = Error.Conflict("Concurrency.Conflict", "Conflict.");

        var result = await _service.UpsertMeAsync(new UpdateMeRequest(), Ct);

        Assert.Equal(ErrorType.Conflict, result.Error!.Type);
    }

    [Fact]
    public async Task List_ReturnsMembersSortedByName()
    {
        _members.Add(Member.Register(Guid.NewGuid(), EmailAddress.Create("kasper@example.dk").Value).Value);
        _members.Add(Member.Register(Guid.NewGuid(), EmailAddress.Create("anders@example.dk").Value).Value);

        var result = await _service.ListAsync(Ct);

        Assert.Equal(["anders", "kasper"], result.Select(m => m.DisplayName));
    }

    [Fact]
    public async Task IsRegistered_ReflectsRepository()
    {
        Assert.False(await _service.IsRegisteredAsync(Ct));

        await _service.UpsertMeAsync(new UpdateMeRequest(), Ct);

        Assert.True(await _service.IsRegisteredAsync(Ct));
    }
}
