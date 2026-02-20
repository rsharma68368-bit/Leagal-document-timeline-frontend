/**
 * Map Supabase Auth API errors to user-friendly messages.
 * Supabase rate-limits auth emails (signup, magic link, reset); we show a clear message.
 */

export function getAuthErrorMessage(err: unknown): string {
  const message =
    err && typeof err === "object" && "message" in err && typeof (err as { message: string }).message === "string"
      ? (err as { message: string }).message
      : "";

  const lower = message.toLowerCase();
  if (lower.includes("email rate limit") || lower.includes("rate limit") && lower.includes("email")) {
    return "Too many sign-in emails were sent. Please wait about an hour and try again, or sign in with your password if you already have an account.";
  }
  if (lower.includes("invalid login credentials") || lower.includes("invalid credentials")) {
    return "Invalid email or password.";
  }
  if (lower.includes("email not confirmed")) {
    return "Please confirm your email using the link we sent you, then sign in.";
  }

  return message || "Something went wrong. Please try again.";
}
