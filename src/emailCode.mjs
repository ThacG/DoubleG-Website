// Token generation, expiry, rate limits and verification belong to Supabase.
export async function requestCode(
  client,
  recovery,
  email,
  password,
  resend = false,
) {
  email = email.trim().toLowerCase();
  // Recovery must never use signInWithOtp, which can create users.
  const { data, error } = recovery
    ? await client.resetPasswordForEmail(email)
    : resend
      ? await client.resend({ type: "signup", email })
      : await client.signUp({ email, password });
  const duplicate = ["email_exists", "user_already_exists"].includes(
    error?.code,
  );
  if (!recovery && duplicate)
    throw Error(
      "This email is already registered. Sign in or use Forgot password.",
    );
  // Keep the same recovery prompt even if the provider reports an unknown user.
  if (recovery && error?.code === "user_not_found") return;
  if (error) throw error;
  // An immediate session means the project does not enforce confirmation.
  if (!recovery && data?.session) {
    await client.signOut({ scope: "local" });
    throw Error(
      "Email confirmation is disabled. Ask the studio to enable Confirm email in Supabase before registering.",
    );
  }
  if (!recovery && !resend) {
    // Confirmed duplicates can come back as a synthetic Supabase user.
    if (data?.user?.identities?.length === 0 || data?.user?.email_confirmed_at)
      throw Error(
        "Unable to register this email. If you already have an account, sign in or use Forgot password.",
      );
    if (!data?.user?.id) throw Error("Registration failed. Try again.");
    return data.user.id;
  }
}
export async function verifyCode(client, recovery, email, token, signupId) {
  email = email.trim().toLowerCase();
  if (!/^[0-9]{6}$/.test(token)) throw Error("Enter all six digits.");
  const { data, error } = await client.verifyOtp({
    email,
    token,
    type: recovery ? "recovery" : "email",
  });
  if (error || !data?.session?.user?.id)
    throw Error(
      "Unable to verify this code. Check the newest email or request another code.",
    );
  const user = data.session.user;
  if (
    user.email?.toLowerCase() !== email ||
    (!recovery && user.id !== signupId)
  ) {
    await client.signOut({ scope: "local" });
    throw Error("This code does not match your request. Start again.");
  }
  return user.id;
}
export async function changePassword(client, id, password, repeat) {
  if (!id || password.length < 8 || password !== repeat)
    throw Error(
      "Use at least eight characters and make sure both passwords match.",
    );
  const { data, error } = await client.getUser();
  if (error || data?.user?.id !== id)
    throw Error("This session changed. Request another recovery code.");
  const result = await client.updateUser({ password });
  if (result.error) throw result.error;
}
