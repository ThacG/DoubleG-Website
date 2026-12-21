import {
  FormIssue,
  emailError,
  passwordError,
  repeatError,
  codeError,
} from "./authFields.mjs";

function check(message, field) {
  if (message) throw new FormIssue(message, field);
}

// Token generation, expiry, rate limits and verification belong to Supabase.
export async function requestCode(
  client,
  recovery,
  email,
  password,
  resend = false,
) {
  email = email.trim().toLowerCase();
  check(emailError(email), "email");
  if (!recovery && !resend) check(passwordError(password), "password");
  // Recovery must never use signInWithOtp, which can create users.
  const { data, error } = recovery
    ? await client.resetPasswordForEmail(email)
    : resend
      ? await client.resend({ type: "signup", email })
      : await client.signUp({ email, password });
  if (recovery && ["user_not_found", "user_banned"].includes(error?.code))
    return;
  if (
    !recovery &&
    ["email_exists", "user_already_exists"].includes(error?.code)
  )
    throw new FormIssue(
      "This email is already registered. Sign in or use Forgot password.",
      resend ? undefined : "email",
    );
  if (error) throw error;
  if (!recovery && data?.session) {
    await client.signOut({ scope: "local" });
    throw new FormIssue(
      "Email confirmation is unavailable. Contact studio support.",
    );
  }
  if (!recovery && !resend) {
    if (data?.user?.identities?.length === 0 || data?.user?.email_confirmed_at)
      throw new FormIssue(
        "Unable to register this email. If you already have an account, sign in or use Forgot password.",
        "email",
      );
    if (!data?.user?.id) throw new FormIssue("Registration failed. Try again.");
    return data.user.id;
  }
}
export async function verifyCode(client, recovery, email, token, signupId) {
  email = email.trim().toLowerCase();
  check(emailError(email), "email");
  check(codeError(token), "token");
  const { data, error } = await client.verifyOtp({
    email,
    token,
    type: recovery ? "recovery" : "email",
  });
  if (error) throw error;
  const user = data?.session?.user;
  if (!user?.id)
    throw new FormIssue(
      "Unable to verify this code. Check the newest email or request another code.",
      "token",
    );
  if (
    user.email?.toLowerCase() !== email ||
    (!recovery && user.id !== signupId)
  ) {
    await client.signOut({ scope: "local" });
    throw new FormIssue("This code does not match your request. Start again.");
  }
  return user.id;
}
export async function changePassword(client, id, password, repeat) {
  check(passwordError(password), "password");
  check(repeatError(password, repeat), "repeat");
  const changed = "Your session changed. Request a new recovery code.";
  if (!id) throw new FormIssue(changed);
  const { data, error } = await client.getUser();
  if (error) throw error;
  if (data?.user?.id !== id) throw new FormIssue(changed);
  const result = await client.updateUser({ password });
  if (result.error) throw result.error;
}
