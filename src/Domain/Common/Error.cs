namespace LogeHub.Domain.Common;

/// <summary>The category of an expected failure. The API maps each type to an HTTP status code.</summary>
public enum ErrorType
{
    Validation,
    NotFound,
    Conflict,
    Forbidden,
}

/// <summary>An expected business failure. Codes are stable and used by the frontend to pick Danish texts.</summary>
public sealed record Error(string Code, string Message, ErrorType Type)
{
    /// <summary>Field-level validation messages keyed by field name, when the error is a validation error.</summary>
    public IReadOnlyDictionary<string, string[]>? Fields { get; init; }

    public static Error Validation(string code, string message) => new(code, message, ErrorType.Validation);

    public static Error Validation(string code, string message, IReadOnlyDictionary<string, string[]> fields) =>
        new(code, message, ErrorType.Validation) { Fields = fields };

    public static Error NotFound(string code, string message) => new(code, message, ErrorType.NotFound);

    public static Error Conflict(string code, string message) => new(code, message, ErrorType.Conflict);

    public static Error Forbidden(string code, string message) => new(code, message, ErrorType.Forbidden);
}
