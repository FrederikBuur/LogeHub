using LogeHub.Domain.Common;

namespace LogeHub.Domain.UnitTests;

public sealed class ResultTests
{
    [Fact]
    public void Success_ExposesValue()
    {
        Result<int> result = 42;

        Assert.True(result.IsSuccess);
        Assert.Null(result.Error);
        Assert.Equal(42, result.Value);
    }

    [Fact]
    public void Failure_ExposesError()
    {
        var error = Error.NotFound("Thing.NotFound", "Not found.");

        Result<int> result = error;

        Assert.True(result.IsFailure);
        Assert.Same(error, result.Error);
    }

    [Fact]
    public void Value_ThrowsOnFailure()
    {
        Result<int> result = Error.Conflict("Thing.Conflict", "Conflict.");

        Assert.Throws<InvalidOperationException>(() => result.Value);
    }
}
