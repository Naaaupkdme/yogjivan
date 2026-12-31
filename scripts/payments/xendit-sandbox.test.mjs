import test from "node:test";
import assert from "node:assert/strict";
import {probe,sample,inspect} from "./xendit-sandbox.mjs";
const ref="yj-test-00000000-0000-0000-0000-000000000000";
const business="b".repeat(24),id="ps-demo-1234",expected={business,id,ref};
const base={...sample(ref),business_id:business,payment_session_id:id,status:"ACTIVE",
  payment_link_url:"https://checkout-staging.xendit.co/sessions/"+id,expires_at:"2099-01-01T00:00:00Z"};
const settings={business,key:"xnd_development_DUMMY",confirm:"create-test"};
for(const [name,patch,expect="REVIEW"] of [
  ["active staging",{},"TEST_READY"],["test short URL",{payment_link_url:"https://dev.xen.to/example"},"TEST_READY"],
  ["no live URL",{payment_link_url:"https://checkout.xendit.co/sessions/"+id}],
  ["host suffix",{payment_link_url:"https://dev.xen.to.example.org/demo"}],
  ["unknown status",{status:"PENDING"}],["expired",{status:"EXPIRED"},"CLOSED"],
  ["canceled",{status:"CANCELED"},"CLOSED"],["no grant on completion",{status:"COMPLETED"},"VERIFY_PAYMENT_SEPARATELY"],
  ["stale",{expires_at:"2001-01-01T00:00:00Z"}],["wrong merchant",{business_id:"other"}],
  ["wrong session",{payment_session_id:"ps-elsewhere"}],["wrong reference",{reference_id:"other"}],
  ["wrong currency",{currency:"SGD"}],["wrong amount",{amount:1}],["wrong country",{country:"SG"}],
  ["no saved card",{session_type:"SAVE"}],["unexpected mode",{mode:"COMPONENTS"}]
]) test(name,()=>assert.equal(inspect({...base,...patch},expected),expect));
for (const [key,value] of [["key","wrong-environment"],["business",""],["confirm",""]]) {
 test("block invalid "+key+" before network",async()=>{
   let calls=0;
   await assert.rejects(probe({...settings,[key]:value},async()=>{calls++}));
   assert.equal(calls,0);
 });
}
test("mock create and retrieve from fixed API only",async()=>{
  let calls=0,post;
  const status=await probe(settings,async(url,opts)=>{
    assert.equal(opts.redirect,"error");
    assert.equal(url,"https://api.xendit.co/sessions"+(calls?"/"+id:""));
    assert.equal(opts.method,calls?"GET":"POST");
    if(!calls++) post=JSON.parse(opts.body);
    return Response.json({...base,...post});
  });
  assert.equal(calls,2); assert.equal(status,"TEST_READY");
});
test("no automatic second attempt on rejection",async()=>{
  let calls=0;
  await assert.rejects(probe(settings,async()=>{calls++;return new Response("",{status:403})}));
  assert.equal(calls,1);
});
