export class HttpError extends Error {
  readonly statusCode: number;
  readonly code: string;
  readonly headers?: Record<string, string>;

  constructor(
    statusCode: number,
    message: string,
    code: string,
    options?: {
      headers?: Record<string, string>;
    }
  ) {
    super(message);
    this.name = "HttpError";
    this.statusCode = statusCode;
    this.code = code;
    this.headers = options?.headers;
  }
}

export function badRequestError(message: string, code = "bad_request"): HttpError {
  return new HttpError(400, message, code);
}

export function unauthorizedError(message = "Unauthorized request."): HttpError {
  return new HttpError(401, message, "unauthorized");
}

export function forbiddenError(message = "Forbidden request."): HttpError {
  return new HttpError(403, message, "forbidden");
}

export function notFoundError(message: string, code = "not_found"): HttpError {
  return new HttpError(404, message, code);
}

export function conflictError(message: string, code = "conflict"): HttpError {
  return new HttpError(409, message, code);
}

export function tooManyRequestsError(message: string, retryAfterSeconds?: number): HttpError {
  return new HttpError(429, message, "rate_limited", {
    headers:
      typeof retryAfterSeconds === "number"
        ? {
            "retry-after": String(retryAfterSeconds)
          }
        : undefined
  });
}

export function serviceUnavailableError(message: string, code = "service_unavailable"): HttpError {
  return new HttpError(503, message, code);
}
