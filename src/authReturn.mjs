// One owner of the PKCE exchange. Never display raw provider messages, codes or tokens.
const retry =
  "Sign-in could not finish. Start again in the same browser and use only the newest sign-in tab.";
export function explain(error) {
  const text = [error?.code, error?.message].join(" ");
  if (/access_denied|cancelled/i.test(text))
    return "Authorisation was declined. Try again when you’re ready.";
  if (
    /verifier|flow_state|expired|invalid_grant|bad_code|invalid.*code/i.test(
      text,
    )
  )
    return "This sign-in link expired or belongs to another tab. Start again in this Chrome tab, keep site storage enabled and finish here.";
  if (/unverified|email_not_confirmed|email.*verified/i.test(text))
    return "Verify your email address with your sign-in provider, then try again.";
  if (/external.*token|oauth.*token|invalid_client|provider.*token/i.test(text))
    return "Discord token exchange failed. The studio should check the Discord client ID and secret in Supabase and review Auth logs.";
  if (
    /email.*(missing|not found|obtain|retrieve)|unable to get.*email/i.test(
      text,
    )
  )
    return "Discord email unavailable. Check your verified Discord email and allow email access.";
  if (/identity_already_exists/i.test(text))
    return "Discord is already linked to another account. Sign out and choose Continue with Discord.";
  if (/network|fetch|timeout/i.test(text))
    return "Couldn’t reach the sign-in service. Check your connection and try again.";
  if (/server_error|unexpected_failure|provider/i.test(text))
    return "The sign-in provider returned an error. Ask the studio to check Supabase Auth logs for this attempt.";
  return retry;
}
export async function finish(client, url) {
  const fragment = new URLSearchParams(url.hash.slice(1));
  const get = (k) => url.searchParams.get(k) || fragment.get(k);
  const fail = (error) => ({ path: "/login", message: explain(error) });
  if (get("error") || get("error_code") || get("error_description"))
    return fail({
      code: get("error_code") || get("error"),
      message: get("error_description"),
    });
  if (!get("code"))
    return {
      path: "/login",
      message:
        "Discord sign-in did not return an authorisation code. Restart sign-in here. If it repeats, check the Supabase redirect URLs and Auth logs.",
    };
  try {
    await client.initialize();
    const { data, error } = await client.exchangeCodeForSession(get("code"));
    if (error || !data?.session) return fail(error);
    return {
      path:
        data.redirectType === "recovery" || url.pathname === "/reset-password"
          ? "/reset-password"
          : "/account",
    };
  } catch (error) {
    return fail(error);
  }
}
export function isReturn(url) {
  return [url.searchParams, new URLSearchParams(url.hash.slice(1))].some((p) =>
    ["code", "error", "error_code", "error_description"].some((k) => p.has(k)),
  );
}
