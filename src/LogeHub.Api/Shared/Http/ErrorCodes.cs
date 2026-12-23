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
    public const string DateTaken = "date_taken";
    public const string EveningInPast = "evening_in_past";
    public const string EveningHasJokes = "evening_has_jokes";
    public const string HostIsComing = "host_is_coming";
    public const string NameTaken = "name_taken";
    public const string PhotoInvalid = "photo_invalid";
    public const string PhotoTooLarge = "photo_too_large";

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
    public const string NotFound = "not_found";
    public const string Min = "min";
    public const string Max = "max";
    public const string NotAllowed = "not_allowed";
    public const string InFuture = "in_future";
}
