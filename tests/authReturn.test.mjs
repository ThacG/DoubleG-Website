import test from "node:test";
import assert from "node:assert/strict";
import { isReturn, finish } from "../src/authReturn.mjs";
import { createClient } from "@supabase/supabase-js";
const make = (p) => new URL(p, "https://doublegstudios.netlify.app");
test("homepage and account callbacks exchange exactly once and persist a Supabase session", async () => {
  for (const path of ["/", "/account", "/reset-password"]) {
    const store = new Map([
      ["sb-test-auth-token-code-verifier", JSON.stringify("test-verifier")],
    ]);
    let calls = 0;
    const client = createClient("https://test.supabase.co", "example", {
      auth: {
        flowType: "pkce",
        detectSessionInUrl: false,
        autoRefreshToken: false,
        storage: {
          getItem: (k) => store.get(k) ?? null,
          setItem: (k, v) => store.set(k, v),
          removeItem: (k) => store.delete(k),
        },
      },
      global: {
        fetch: async (url, init) => {
          calls++;
          assert.equal(JSON.parse(init.body).code_verifier, "test-verifier");
          assert.equal(JSON.parse(init.body).auth_code, "example");
          return Response.json({
            user: { id: "test-user" },
            access_token: "example-access",
            refresh_token: "example-refresh",
            expires_in: 3600,
            token_type: "bearer",
          });
        },
      },
    });
    const url = make(path + "?code=example");
    assert.ok(isReturn(url));
    const result = await finish(client.auth, url);
    assert.equal(result.path, path === "/reset-password" ? path : "/account");
    assert.equal(calls, 1);
    assert.equal(
      (await client.auth.getSession()).data.session.user.id,
      "test-user",
    );
    assert.ok(store.has("sb-test-auth-token"));
  }
});
test("provider errors on root and in fragments never reveal raw data", async () => {
  for (const sep of ["?", "#"]) {
    const url = make(
      "/" +
        sep +
        "error=server_error&error_description=Unable+to+exchange+external+token+PRIVATE",
    );
    assert.ok(isReturn(url));
    const result = await finish(null, url);
    assert.equal(result.path, "/login");
    assert.match(result.message, /Discord token/);
    assert.doesNotMatch(result.message, /PRIVATE/);
  }
});
test("lost verifier gives recovery steps, regular navigation is untouched", async () => {
  assert.equal(isReturn(make("/contracts?roll=112")), false);
  const result = await finish(
    {
      initialize: async () => {},
      exchangeCodeForSession: async () => ({
        error: { code: "pkce_code_verifier_not_found" },
      }),
    },
    make("/?code=a"),
  );
  assert.match(result.message, /tab/);
});
