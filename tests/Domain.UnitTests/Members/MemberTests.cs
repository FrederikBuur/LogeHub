using LogeHub.Domain.Members;

namespace LogeHub.Domain.UnitTests.Members;

public sealed class MemberTests
{
    private static readonly EmailAddress Email = EmailAddress.Create("frederik@example.dk").Value;

    [Fact]
    public void Register_UsesAuthUserIdAsMemberId()
    {
        var authUserId = Guid.NewGuid();

        var member = Member.Register(authUserId, Email).Value;

        Assert.Equal(authUserId, member.Id);
    }

    [Fact]
    public void Register_DefaultsDisplayNameToEmailLocalPart()
    {
        var member = Member.Register(Guid.NewGuid(), Email).Value;

        Assert.Equal("frederik", member.DisplayName.Value);
    }

    [Fact]
    public void Register_UsesGivenDisplayName()
    {
        var member = Member.Register(Guid.NewGuid(), Email, DisplayName.Create("Fred").Value).Value;

        Assert.Equal("Fred", member.DisplayName.Value);
    }

    [Fact]
    public void Register_RejectsEmptyId()
    {
        Assert.Equal("Member.Id.Empty", Member.Register(Guid.Empty, Email).Error!.Code);
    }

    [Fact]
    public void Rename_ChangesDisplayName()
    {
        var member = Member.Register(Guid.NewGuid(), Email).Value;

        member.Rename(DisplayName.Create("Freddy").Value);

        Assert.Equal("Freddy", member.DisplayName.Value);
    }

    [Fact]
    public void SyncEmail_ChangesEmail()
    {
        var member = Member.Register(Guid.NewGuid(), Email).Value;

        member.SyncEmail(EmailAddress.Create("new@example.dk").Value);

        Assert.Equal("new@example.dk", member.Email.Value);
    }
}
