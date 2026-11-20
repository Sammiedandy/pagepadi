/** An error with an HTTP status that route handlers turn into a JSON response. */
export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message)
  }
}

export const notFound = (what = 'Not found.') => new HttpError(404, what)
export const forbidden = (why = 'You do not have access to this.') => new HttpError(403, why)
export const badRequest = (why: string) => new HttpError(400, why)
export const conflict = (why: string) => new HttpError(409, why)
