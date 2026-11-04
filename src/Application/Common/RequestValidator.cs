using System.ComponentModel.DataAnnotations;
using LogeHub.Domain.Common;

namespace LogeHub.Application.Common;

/// <summary>Validates request DTOs with the built-in DataAnnotations attributes.</summary>
public static class RequestValidator
{
    public static Result Validate<T>(T request)
        where T : class
    {
        ArgumentNullException.ThrowIfNull(request);

        var results = new List<ValidationResult>();
        var context = new ValidationContext(request);
        if (Validator.TryValidateObject(request, context, results, validateAllProperties: true))
        {
            return Result.Success();
        }

        var fields = results
            .SelectMany(r => (r.MemberNames.Any() ? r.MemberNames : [string.Empty])
                .Select(member => (member, message: r.ErrorMessage ?? "Invalid value.")))
            .GroupBy(x => x.member, StringComparer.Ordinal)
            .ToDictionary(g => g.Key, g => g.Select(x => x.message).ToArray(), StringComparer.Ordinal);

        return Result.Failure(Error.Validation("Request.Invalid", "One or more fields are invalid.", fields));
    }
}
