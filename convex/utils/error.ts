export function parseUnknownError(error: unknown): string {
  if (error === undefined) {
    return "undefined";
  }
  if (error === null) {
    return "null";
  }

  if (typeof error === "string") {
    return error;
  } else if (error instanceof Error) {
    return error.message;
  } else if (typeof error === "object") {
    return JSON.stringify(error);
  } else {
    return String(error);
  }
}
