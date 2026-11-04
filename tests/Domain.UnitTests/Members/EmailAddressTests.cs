using LogeHub.Domain.Members;

namespace LogeHub.Domain.UnitTests.Members;

public sealed class EmailAddressTests
{
    [Fact]
    public void Create_NormalizesToLowerCase()
    {
        var result = EmailAddress.Create(" Frederik@Example.DK ");

        Assert.Equal("frederik@example.dk", result.Value.Value);
        Assert.Equal("frederik", result.Value.LocalPart);
    }

    [Theory]
    [InlineData("no-at-sign")]
    [InlineData("@example.dk")]
    [InlineData("frederik@")]
    [InlineData("a@b@c.dk")]
    public void Create_RejectsInvalidShape(string value)
    {
        Assert.Equal("Member.Email.Invalid", EmailAddress.Create(value).Error!.Code);
    }

    [Fact]
    public void Create_RejectsEmpty()
    {
        Assert.Equal("Member.Email.Empty", EmailAddress.Create(" ").Error!.Code);
    }
}
