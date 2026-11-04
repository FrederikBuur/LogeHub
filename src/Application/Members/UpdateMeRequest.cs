using System.ComponentModel.DataAnnotations;

namespace LogeHub.Application.Members;

/// <summary>Body of <c>PUT /api/me</c>. Omit the display name to keep the current one (or the default on first login).</summary>
public sealed record UpdateMeRequest
{
    [StringLength(Domain.Members.DisplayName.MaxLength, MinimumLength = 1)]
    public string? DisplayName { get; init; }
}
