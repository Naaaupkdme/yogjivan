// Runs against disposable Supabase Auth, PostgREST and Mailpit in CI.
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";

const api = process.env.API_URL;
const anon = process.env.ANON_KEY;
const admin = process.env.SERVICE_ROLE_KEY;
assert.equal(new URL(api).hostname, "127.0.0.1", "This test is restricted to a disposable loopback stack.");
const mail = process.env.INBUCKET_URL ?? process.env.MAILPIT_URL ?? "http://127.0.0.1:54324";
assert.equal(new URL(mail).hostname, "127.0.0.1");
const site = "http://127.0.0.1:3000/member";

async function post(path, data, bearer = anon, apikey = anon) {
  return fetch(new URL(path, api), {
    method: "POST", headers: { apikey, authorization: `Bearer ${bearer}`, "content-type": "application/json" },
    body: JSON.stringify(data),
  });
}

async function success(response, step) {
  if (!response.ok) {
    const error = await response.json().catch(() => null);
    const code = typeof error?.error_code === "string" && /^[a-z_]+$/.test(error.error_code) ? error.error_code : "unknown";
    throw new Error(`${step} failed with HTTP ${response.status} (${code})`);
  }
  return response.json();
}

function totp(secret) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let value = 0;
  let bits = 0;
  const bytes = [];
  for (const c of secret.toUpperCase().replace(/=+$/, "")) {
    const index = alphabet.indexOf(c);
    assert.ok(index >= 0, "Invalid authenticator setup value");
    value = (value << 5) | index;
    bits += 5;
    if (bits >= 8) { bits -= 8; bytes.push((value >> bits) & 255); }
  }
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  const hash = createHmac("sha1", Buffer.from(bytes)).update(counter).digest();
  return String((hash.readUInt32BE(hash.at(-1) & 15) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

const email = "ci-member-auth@example.test";
const password = "Disposable-Test-Password-Not-Shared-24";
await success(await post("/auth/v1/admin/users", { email, password, email_confirm: true }, admin, admin), "disposable account");
await success(await post(`/auth/v1/otp?redirect_to=${encodeURIComponent(site)}`, { email, create_user: false }), "email link request");
let message;
for (let attempt = 0; attempt < 20 && !message; attempt++) {
  const response = await fetch(`${mail}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`);
  if (response.ok) message = (await response.json()).messages?.[0];
  if (!message) await new Promise(resolve => setTimeout(resolve, 500));
}
assert.ok(message, "Mailpit must receive the synthetic sign-in email");
const emailBody = await (await fetch(`${mail}/api/v1/message/${message.ID}`)).json();
const link = `${emailBody.Text ?? ""} ${emailBody.HTML ?? ""}`.replaceAll("&amp;", "&")
  .match(/https?:\/\/[^"\s<>]+\/auth\/v1\/verify\?[^"\s<>]+/)?.[0];
assert.ok(link, "Magic verification link missing");
assert.equal(new URL(link).hostname, "127.0.0.1");
const emailVerify = await fetch(link, { redirect: "manual" });
assert.ok([302, 303].includes(emailVerify.status));
const returned = new URL(emailVerify.headers.get("location"));
assert.equal(returned.origin + returned.pathname, site);
assert.ok(new URLSearchParams(returned.hash.slice(1)).get("access_token"), "Missing session in local magic-link callback");

const first = await success(await post("/auth/v1/token?grant_type=password", { email, password }), "email and password");
const factors = await success(await post("/auth/v1/factors", { factor_type: "totp", friendly_name: "disposable authenticator" }, first.access_token), "MFA enroll");
const challenge = await success(await post(`/auth/v1/factors/${factors.id}/challenge`, {}, first.access_token), "MFA challenge");
const verified = await success(await post(`/auth/v1/factors/${factors.id}/verify`,
  { challenge_id: challenge.id, code: totp(factors.totp.secret) }, first.access_token), "MFA verify");
const readJwt = (token) => JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString());
assert.equal(readJwt(first.access_token).aal, "aal1");
assert.equal(readJwt(verified.access_token).aal, "aal2");

const google = await fetch(new URL(`/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(site)}`, api),
  { redirect: "manual", headers: { apikey: anon } });
assert.ok([302, 303].includes(google.status), "Google provider redirect missing");
const destination = new URL(google.headers.get("location"));
assert.equal(destination.hostname, "accounts.google.com");
assert.ok(destination.searchParams.get("state"), "Missing OAuth state");
console.log("PASS: real isolated email link, password and TOTP MFA. Google redirect and state checked with a dummy OAuth client; real Google consent remains a hosted test.");
