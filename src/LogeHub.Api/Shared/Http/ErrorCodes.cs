using Microsoft.AspNetCore.Http.HttpResults;

namespace LogeHub.Api.Shared.Http;

/// <summary>
/// Machine-readable error codes returned in problem details as <c>code</c>.
/// The frontend maps them to Danish messages.
/// </summary>
public static class ErrorCodes
{
    public const string NotInvited = "not_invited";
    public const string NameRequired = "name_required";
    public const string NameAlreadySet = "name_already_set";

    public static ProblemHttpResult Problem(int statusCode, string code) =>
        TypedResults.Problem(statusCode: statusCode, extensions: new Dictionary<string, object?> { ["code"] = code });
}

/// <summary>
/// Machine-readable validation error codes, used as the messages in validation problem details
/// (<c>errors: { "name": ["required"] }</c>). The frontend maps them to Danish messages.
/// </summary>
public static class ValidationCodes
{
    public const string Required = "required";
    public const string MaxLength = "max_length";
}
