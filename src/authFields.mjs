export class FormIssue extends Error {
  constructor(message, field) {
    super(message);
    this.field = field;
  }
}

export function emailError(value) {
  const email = value.trim();
  if (!email) return "Enter your email address.";
  const parts = email.split("@");
  const [name, host] = parts;
  if (
    parts.length !== 2 ||
    email.length > 254 ||
    !name ||
    name.length > 64 ||
    !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+$/i.test(name) ||
    name.startsWith(".") ||
    name.endsWith(".") ||
    name.includes("..") ||
    !host.includes(".") ||
    host
      .split(".")
      .some(
        (label) => !/^([a-z0-9]|[a-z0-9][a-z0-9-]{0,61}[a-z0-9])$/i.test(label),
      )
  )
    return "Enter a valid email address, like alex@example.com.";
}
export function passwordError(value) {
  if (!value) return "Enter a password.";
  if (Array.from(value).length < 8) return "Use at least 8 characters.";
}
export function repeatError(password, repeat) {
  if (!repeat) return "Enter the password again.";
  if (password !== repeat)
    return "Passwords don’t match. Enter the same password in both fields.";
}
export function codeError(token) {
  if (!/^[0-9]{6}$/.test(token))
    return "Enter the 6-digit code from your email.";
}

export function validate(
  mode,
  { email = "", password = "", repeat = "", token = "" },
) {
  const errors = {};
  if (mode === "code") errors.token = codeError(token);
  else {
    if (mode !== "new") errors.email = emailError(email);
    if (mode === "login")
      errors.password = password ? undefined : "Enter your password.";
    if (mode === "register" || mode === "new") {
      errors.password = passwordError(password);
      errors.repeat = repeatError(password, repeat);
    }
  }
  return Object.fromEntries(Object.entries(errors).filter(([, v]) => v));
}

export function authIssue(error, mode) {
  if (error instanceof FormIssue) return error;
  const code =
    error?.name === "AuthSessionMissingError"
      ? "session_not_found"
      : error?.name === "AuthWeakPasswordError"
        ? "weak_password"
        : error?.code;
  const issue = (message, field) => new FormIssue(message, field);
  if (
    error?.status === 429 ||
    [
      "over_email_send_rate_limit",
      "over_request_rate_limit",
      "over_sms_send_rate_limit",
    ].includes(code)
  )
    return issue("Too many attempts. Wait a minute before trying again.");
  if (
    code === "request_timeout" ||
    ["AbortError", "TimeoutError"].includes(error?.name)
  )
    return issue("The request timed out. Check your connection and try again.");
  if (error?.status >= 500)
    return issue(
      "The sign-in service is temporarily unavailable. Please try again later.",
    );
  if (
    error?.status === 0 ||
    error?.name === "AuthRetryableFetchError" ||
    /network|failed to fetch|fetch failed|load failed/i.test(error?.message)
  )
    return issue(
      "Couldn’t reach the sign-in service. Check your connection and try again.",
    );
  switch (code) {
    case "invalid_credentials":
    case "user_not_found":
    case "user_banned":
      if (mode === "code")
        return issue(
          "This code is incorrect or expired. Use the newest code or request another.",
          "token",
        );
      return issue(
        "Email or password is incorrect. Check both or reset your password.",
      );
    case "email_not_confirmed":
      return issue(
        "Verify your email before signing in. Check your inbox and spam folder.",
      );
    case "email_address_invalid":
    case "email_address_not_authorized":
      return issue(
        "We can’t send a code to this address. Check the email or use another one.",
        ["code", "resend"].includes(mode) ? undefined : "email",
      );
    case "otp_expired":
      return issue(
        "This code is incorrect or expired. Use the newest code or request another.",
        "token",
      );
    case "same_password":
      return issue(
        "Choose a password different from your current one.",
        "password",
      );
    case "weak_password":
      return issue(
        "Choose a stronger password. Try a longer mix of letters, numbers and symbols.",
        "password",
      );
    case "signup_disabled":
      return issue(
        "Registration is temporarily closed. Please try again later.",
      );
    case "email_provider_disabled":
    case "otp_disabled":
      return issue(
        "Email sign-in is unavailable. Try Discord or contact support.",
      );
    case "identity_already_exists":
      return issue(
        "This Discord account is already linked. Sign out and continue with Discord.",
      );
    case "manual_linking_disabled":
      return issue("Discord linking is unavailable. Contact studio support.");
    case "session_expired":
    case "session_not_found":
    case "refresh_token_not_found":
    case "bad_jwt":
    case "reauthentication_needed":
      return issue(
        mode === "new"
          ? "Your session expired. Request a new recovery code."
          : "Your session expired. Sign in again.",
      );
  }
  if (mode === "code")
    return issue(
      "Unable to verify this code. Check the newest email or request another code.",
      "token",
    );
  return issue(
    "We couldn’t finish that request. Try again or contact studio support.",
  );
}
