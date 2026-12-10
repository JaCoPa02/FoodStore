export default function sanitizeError(err) {
  if (!err) {
    return "Something went wrong. Please try again.";
  }

  const status = err?.status ?? err?.response?.status;

  // Errors that carry an HTTP status come from the API. Never surface their
  // raw messages — map them to polite, generic explanations instead.
  if (status) {
    switch (status) {
      case 400:
        return "The request couldn't be completed. Please check your information and try again.";
      case 401:
        return "You need to be signed in to do this. Please sign in and try again.";
      case 403:
        return "You're not allowed to do this. Please contact support if you believe this is a mistake.";
      case 404:
        return "We couldn't find what you're looking for. It may have been removed.";
      case 409:
        return "This action conflicts with the current state of your order. Please refresh and try again.";
      case 422:
        return "The information provided couldn't be processed. Please check your details and try again.";
      case 500:
      case 502:
      case 503:
      case 504:
        return "Our servers are having trouble. Please try again in a moment.";
      default:
        return "Something went wrong. Please try again.";
    }
  }

  // Client-side errors thrown deliberately in the codebase are already
  // user-facing messages. Anything unexpected falls back to a generic message.
  if (err.message && typeof err.message === "string" && err.message.trim()) {
    return err.message;
  }

  return "Something went wrong. Please try again.";
}
