using LogeHub.Domain.Members;

namespace LogeHub.Domain.UnitTests.Members;

public sealed class DisplayNameTests
{
    [Fact]
    public void Create_TrimsWhitespace()
    {
        var result = DisplayName.Create("  Frederik  ");

        Assert.True(result.IsSuccess);
        Assert.Equal("Frederik", result.Value.Value);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    public void Create_RejectsEmpty(string? value)
    {
        var result = DisplayName.Create(value);

        Assert.True(result.IsFailure);
        Assert.Equal("Member.DisplayName.Empty", result.Error!.Code);
    }

    [Fact]
    public void Create_RejectsTooLong()
    {
        var result = DisplayName.Create(new string('a', DisplayName.MaxLength + 1));

        Assert.Equal("Member.DisplayName.TooLong", result.Error!.Code);
    }

    [Fact]
    public void Create_AcceptsMaxLength()
    {
        Assert.True(DisplayName.Create(new string('a', DisplayName.MaxLength)).IsSuccess);
    }

    [Fact]
    public void Equality_IsByValue()
    {
        Assert.Equal(DisplayName.Create("Kasper").Value, DisplayName.Create(" Kasper ").Value);
    }
}
