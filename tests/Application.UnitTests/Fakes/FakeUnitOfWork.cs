using LogeHub.Application.Abstractions;
using LogeHub.Domain.Common;

namespace LogeHub.Application.UnitTests.Fakes;

public sealed class FakeUnitOfWork : IUnitOfWork
{
    public int SaveCount { get; private set; }

    public Error? NextError { get; set; }

    public Task<Result> SaveChangesAsync(CancellationToken cancellationToken)
    {
        SaveCount++;
        return Task.FromResult(NextError is null ? Result.Success() : Result.Failure(NextError));
    }
}
