// Turns API ProblemDetails into Danish messages for the UI, keyed by the stable error code.
const messages: Record<string, string> = {
  "Member.NotRegistered": "Du er ikke registreret som medlem endnu.",
  "Member.DisplayName.Empty": "Navnet må ikke være tomt.",
  "Member.DisplayName.TooLong": "Navnet må højst være 50 tegn.",
  "Member.Email.Missing": "Din konto mangler en e-mailadresse.",
  "Member.Email.Invalid": "E-mailadressen er ugyldig.",
  "Concurrency.Conflict": "Nogen har ændret dette imens. Genindlæs og prøv igen.",
  "Request.Invalid": "Et eller flere felter er ugyldige.",
};

interface Problem {
  code?: string;
  status?: number;
}

function isProblem(value: unknown): value is Problem {
  return typeof value === "object" && value !== null;
}

export function problemMessage(error: unknown): string {
  if (isProblem(error)) {
    if (error.code && messages[error.code]) {
      return messages[error.code] ?? "";
    }
    if (error.status === 401) {
      return "Din session er udløbet. Log ind igen.";
    }
  }
  return "Noget gik galt. Prøv igen om lidt.";
}
