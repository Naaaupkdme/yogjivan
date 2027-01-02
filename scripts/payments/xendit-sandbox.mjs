// Offline by default. Run only from a private test workstation, never from the website.
// https://docs.xendit.co/apidocs/create-session
// https://docs.xendit.co/apidocs/get-session
import { randomUUID } from "node:crypto";
import { pathToFileURL } from "node:url";

const api = "https://api.xendit.co/sessions";
const validId = /^ps-[A-Za-z0-9_-]{6,100}$/;
export function sample(ref) {
  if (!/^yj-test-[a-f0-9-]{36}$/.test(ref)) throw Error("Invalid sample reference");
  return {
    reference_id: ref, session_type: "PAY", mode: "PAYMENT_LINK",
    currency: "VND", country: "VN", amount: 100000,
    locale: "en", description: "TEST ONLY - Yoga checkout simulation",
    customer: { reference_id: ref + "-customer", type: "INDIVIDUAL",
      email: "yoga-checkout@example.invalid", individual_detail: { given_names: "Sample", surname: "Student" } }
  };
}

export function inspect(session, expected) {
  if (!validId.test(session?.payment_session_id ?? "") ||
      session.business_id !== expected.business || !expected.business ||
      session.payment_session_id !== expected.id ||
      session.session_type !== "PAY" || session.mode !== "PAYMENT_LINK" ||
      session.reference_id !== expected.ref || session.amount !== sample(expected.ref).amount ||
      session.currency !== "VND" || session.country !== "VN") return "REVIEW";
  if (["CANCELED","EXPIRED"].includes(session.status)) return "CLOSED";
  if (session.status === "COMPLETED") return "VERIFY_PAYMENT_SEPARATELY";
  if (session.status !== "ACTIVE" || !(Date.parse(session.expires_at) > Date.now())) return "REVIEW";
  const link=session.payment_link_url;
  if (typeof link !== "string" ||
      !(link === "https://checkout-staging.xendit.co/sessions/" + expected.id ||
      /^https:\/\/dev\.xen\.to\/[a-zA-Z0-9_-]+$/.test(link))) return "REVIEW";
  return "TEST_READY";
}

// A completed session alone never marks an order paid. This script has no ledger, mail or CRM writes.
export async function probe({key,business,confirm},send=fetch) {
  if (confirm !== "create-test" || !/^xnd_development_[A-Za-z0-9_-]+$/.test(key ?? "") ||
      !/^[0-9a-f]{24}$/i.test(business ?? "")) throw Error("Test settings missing or invalid");
  const ref="yj-test-"+randomUUID();
  const request=async(path,body)=>{
    const resp=await send(api+path,{
      method:body?"POST":"GET",redirect:"error",signal:AbortSignal.timeout(12000),
      headers:{"Content-Type":"application/json",Authorization:"Basic "+Buffer.from(key+":").toString("base64")},
      ...(body?{body:JSON.stringify(body)}:{})
    });
    if(!resp.ok) throw Error("HTTP "+resp.status);
    return resp.json();
  };
  const created=await request("",sample(ref));
  const id=created?.payment_session_id;
  if(!validId.test(id ?? "") || created.business_id!==business || created.reference_id!==ref)
    throw Error("Review account and session");
  const result=await request("/"+id);
  return inspect(result,{business,id,ref});
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  if (process.argv[2]!=="--create-test") console.log("Offline. No payment session created.");
  else {
    try {
      const status=await probe({key:process.env.YJ_XENDIT_TEST_KEY,business:process.env.YJ_XENDIT_TEST_BUSINESS_ID,confirm:"create-test"});
      console.log(status);
      if(status!=="TEST_READY") process.exitCode=1;
    } catch {
      console.error("Test incomplete. Check test credentials, channel access and existing test sessions before retrying.");
      process.exitCode=1;
    }
  }
}
