// Token generation, expiry, rate limits and verification belong to Supabase.
export async function requestCode(
  client,
  recovery,
  email,
  password,
  resend = false,
) {
  const { data, error } = recovery
    ? await client.resetPasswordForEmail(email)
    : resend
      ? await client.resend({ type: "signup", email })
      : await client.signUp({ email, password });
  if (error) throw error;
  // An immediate session means the project does not enforce confirmation.
  if (!recovery && data?.session) {
    await client.signOut({ scope: "local" });
    throw Error(
      "Email confirmation is disabled. Ask the studio to enable Confirm email in Supabase before registering.",
    );
  }
}
export async function verifyCode(client, recovery, email, token) {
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
  return data.session.user.id;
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
