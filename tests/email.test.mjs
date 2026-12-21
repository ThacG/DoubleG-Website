import test from "node:test";
import assert from "node:assert/strict";
import { requestCode, verifyCode, changePassword } from "../src/emailCode.mjs";
const email = "user@example.org";
test("registration and recovery preserve leading zeros and never confuse flows", async () => {
  const calls = [];
  const api = new Proxy(
    {},
    {
      get(_, key) {
        return async (args) => {
          calls.push([key, args]);
          return key === "verifyOtp"
            ? { data: { session: { user: { id: "u", email } } } }
            : {
                data: {
                  user: { id: "u", identities: [{ provider: "email" }] },
                },
              };
        };
      },
    },
  );
  const id = await requestCode(api, false, " USER@example.org ", "password");
  await requestCode(api, false, email, undefined, true);
  await verifyCode(api, false, email, "012345", id);
  await requestCode(api, true, email);
  await verifyCode(api, true, email, "000000");
  assert.deepEqual(calls, [
    ["signUp", { email, password: "password" }],
    ["resend", { email, type: "signup" }],
    ["verifyOtp", { email, type: "email", token: "012345" }],
    ["resetPasswordForEmail", email],
    ["verifyOtp", { email, type: "recovery", token: "000000" }],
  ]);
});
test("invalid and expired codes fail closed", async () => {
  let calls = 0;
  const api = {
    verifyOtp: async () => {
      calls++;
      return { error: { message: "expired" } };
    },
  };
  for (const code of ["", "12345", "1234567", "12345x", "123456"])
    await assert.rejects(verifyCode(api, true, email, code));
  assert.equal(calls, 1);
});
test("recovery checks account and confirmation before writing", async () => {
  let writes = 0;
  const api = {
    getUser: async () => ({ data: { user: { id: "ab" } } }),
    updateUser: async () => {
      writes++;
      return {};
    },
  };
  for (const args of [
    ["ab", "pass1234", "pass9999"],
    ["cd", "pass1234", "pass1234"],
    [null, "pass1234", "pass1234"],
  ])
    await assert.rejects(changePassword(api, ...args));
  assert.equal(writes, 0);
  await changePassword(api, "ab", "pass1234", "pass1234");
  assert.equal(writes, 1);
});
test("existing confirmed accounts cannot start a second registration", async () => {
  for (const answer of [
    { error: { code: "user_already_exists" } },
    { error: { code: "email_exists" } },
    { data: { user: { id: "mask", identities: [] } } },
    { data: { user: { id: "existing", email_confirmed_at: "2026-01-01" } } },
  ])
    await assert.rejects(
      requestCode({ signUp: async () => answer }, false, email, "password"),
      /sign in/i,
    );
});
test("unknown addresses only attempt recovery and never create a user or reach password update", async () => {
  for (const answer of [{ data: {} }, { error: { code: "user_not_found" } }]) {
    let calls = 0;
    const api = {
      resetPasswordForEmail: async (e) => {
        assert.equal(e, email);
        calls++;
        return answer;
      },
      verifyOtp: async () => ({ data: { session: null } }),
    };
    await requestCode(api, true, email);
    await requestCode(api, true, email, undefined, true);
    assert.equal(calls, 2);
    await assert.rejects(
      verifyCode(api, true, email, "123456"),
      /Unable to verify/,
    );
  }
});
test("wrong email or different signup session cannot complete verification", async () => {
  for (const recovery of [true, false]) {
    let closed = false;
    const api = {
      verifyOtp: async () => ({
        data: {
          session: {
            user: {
              id: "other",
              email: recovery ? "other@example.org" : email,
            },
          },
        },
      }),
      signOut: async () => {
        closed = true;
      },
    };
    await assert.rejects(
      verifyCode(api, recovery, email, "000123", "expected"),
      /does not match/,
    );
    assert.ok(closed);
  }
});

import { validate, authIssue } from "../src/authFields.mjs";
test("registration and reset identify the exact field and recheck both values", () => {
  for (const mode of ["register", "new"]) {
    const password = "abc12345";
    const valid = { email, password, repeat: password };
    assert.deepEqual(validate(mode, valid), {});
    assert.match(validate(mode, { ...valid, repeat: "" }).repeat, /again/);
    assert.match(
      validate(mode, { ...valid, password: "ABC12345" }).repeat,
      /match/,
    );
    assert.match(
      validate(mode, { ...valid, repeat: "abc12345 " }).repeat,
      /match/,
    );
    for (const short of ["1234567", "123456💙"]) {
      const errors = validate(mode, {
        ...valid,
        password: short,
        repeat: short,
      });
      assert.match(errors.password, /8 characters/);
      assert.ok(!errors.repeat);
    }
  }
  assert.deepEqual(validate("login", { email, password: "old" }), {});
  assert.match(validate("login", { email }).password, /password/);
});
test("invalid input never contacts the provider", async () => {
  const noCalls = new Proxy(
    {},
    {
      get() {
        throw Error("Unexpected provider call");
      },
    },
  );
  await assert.rejects(
    requestCode(noCalls, false, email, "1234567"),
    /8 characters/,
  );
  await assert.rejects(
    changePassword(noCalls, "u", "short", "short"),
    /8 characters/,
  );
  await assert.rejects(
    changePassword(noCalls, "u", "12345678", "12345679"),
    /don’t match/,
  );
  for (const address of [
    "",
    "a",
    "a@",
    "@example.org",
    "a@example",
    "a..b@example.org",
    "a@a..com",
    "a b@abc.org",
  ]) {
    await assert.rejects(requestCode(noCalls, true, address), /email/);
  }
  assert.deepEqual(
    validate("recover", { email: " A+test@sub.example.org " }),
    {},
  );
  for (const token of ["12345678", "12a456", "12345", ""]) {
    assert.match(validate("code", { token }).token, /6-digit/);
    await assert.rejects(verifyCode(noCalls, true, email, token), /6-digit/);
  }
});
test("safe messages for service, login and code errors keep raw details private", () => {
  for (const [err, match, field] of [
    [{ code: "same_password" }, /different/, "password"],
    [{ code: "weak_password" }, /stronger/, "password"],
    [{ code: "invalid_credentials" }, /incorrect/],
    [{ code: "session_expired" }, /session/],
    [{ code: "otp_expired" }, /newest/, "token"],
    [{ code: "email_not_confirmed" }, /Verify/],
    [{ status: 429 }, /Wait/],
    [{ code: "request_timeout" }, /timed out/],
    [{ name: "AuthRetryableFetchError" }, /connection/],
    [{ status: 502, name: "AuthRetryableFetchError" }, /temporarily/],
    [{ name: "AuthSessionMissingError" }, /session/],
    [{ code: "mystery" }, /support/],
  ]) {
    const issue = authIssue({ ...err, message: "raw PRIVATE info" }, "new");
    assert.match(issue.message, match);
    assert.doesNotMatch(issue.message, /PRIVATE/);
    assert.equal(issue.field, field);
  }
});
test("verification and update distinguish service failures from invalid codes", async () => {
  const error = { code: "over_request_rate_limit" };
  await assert.rejects(
    verifyCode({ verifyOtp: async () => ({ error }) }, true, email, "123456"),
    (e) => e === error,
  );
  await assert.rejects(
    changePassword(
      { getUser: async () => ({ error }) },
      "u",
      "12345678",
      "12345678",
    ),
    (e) => e === error,
  );
  const same = { code: "same_password" };
  await assert.rejects(
    changePassword(
      {
        getUser: async () => ({ data: { user: { id: "u" } } }),
        updateUser: async () => ({ error: same }),
      },
      "u",
      "12345678",
      "12345678",
    ),
    (e) => e === same,
  );
});
