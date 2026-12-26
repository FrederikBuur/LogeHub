import type { ApiError } from '../api/client'

/** The Danish error text per field, for the fields that have one. */
export type FieldErrors<Field extends string> = Partial<Record<Field, string>>

/** Turns the API's validation codes into texts. `texts` has the text for each code, per field. */
export function fieldErrorsFrom<Field extends string>(error: ApiError, texts: Record<Field, Record<string, string>>) {
  const errors: FieldErrors<Field> = {}
  for (const field of Object.keys(texts) as Field[]) {
    const code = error.errors[field]?.[0]
    if (code) errors[field] = texts[field][code] ?? 'Ugyldig værdi.'
  }
  return errors
}

/** The error below a field, if it has one. The field points to it with `aria-describedby`: `{field}-error`. */
export function FieldError<Field extends string>({ field, errors }: { field: Field; errors: FieldErrors<Field> }) {
  return (
    errors[field] && (
      <p id={`${field}-error`} className="pong-error" role="alert">
        {errors[field]}
      </p>
    )
  )
}
