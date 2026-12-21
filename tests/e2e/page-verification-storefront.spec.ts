import { test, expect } from "@playwright/test";
const url=process.env.VITE_SUPABASE_URL?.replace(/\/$/,"");
const anon=process.env.VITE_SUPABASE_ANON_KEY;
const owner=process.env.DEGAME_PAGE_OWNER_ACCESS_TOKEN;
const reviewer=process.env.DEGAME_PAGE_REVIEWER_ACCESS_TOKEN;
const pageId=process.env.DEGAME_PAGE_VERIFICATION_STAGING_ID;
const businessVerificationId=process.env.DEGAME_VERIFIED_BUSINESS_RECORD_ID;
const contactEmail=process.env.DEGAME_PAGE_STOREFRONT_CONTACT_EMAIL;
const publicAppUrl=process.env.DEGAME_PUBLIC_APP_URL?.replace(/\\/$/,"");
const publicHandle=process.env.DEGAME_PAGE_PUBLIC_HANDLE;
const publicUiReady=Boolean(publicAppUrl&&publicHandle);
const ready=Boolean(url&&anon&&owner&&reviewer&&pageId&&businessVerificationId&&contactEmail);
const headers=(token:string)=>({apikey:anon!,Authorization:`Bearer ${token}`,"Content-Type":"application/json"});

test.describe("Page verification and storefront lifecycle — staging",()=>{
 test.skip(!ready,"Requires a verified business identity, isolated staging Page owner and super-admin reviewer. Test publishes a real staging storefront.");
 test("submits seller identity, reviews verification and publishes legal storefront",async({request})=>{
  const submit=await request.post(`${url}/rest/v1/rpc/submit_page_verification_request`,{
   headers:headers(owner!),data:{p_page_id:pageId,p_business_verification_id:businessVerificationId},
  });
  const submitText=await submit.text();expect(submit.ok(),submitText).toBeTruthy();
  const requestId=JSON.parse(submitText).id;expect(requestId).toBeTruthy();

  const review=await request.post(`${url}/functions/v1/review-page-verification`,{
   headers:headers(reviewer!),data:{requestId,decision:"approved",note:"Verified staging seller identity."},
  });
  const reviewText=await review.text();expect(review.ok(),reviewText).toBeTruthy();
  expect(JSON.parse(reviewText).review.status).toBe("approved");

  const save=await request.post(`${url}/rest/v1/rpc/upsert_page_storefront`,{
   headers:headers(owner!),data:{p_page_id:pageId,p_is_published:true,p_business_verification_id:businessVerificationId,
    p_contact_email:contactEmail,
    p_return_policy:"Staging storefront returns are handled within the published return window.",
    p_terms_of_sale:"Staging purchases are subject to the published seller terms and applicable law."},
  });
  const saveText=await save.text();expect(save.ok(),saveText).toBeTruthy();
  expect(JSON.parse(saveText).is_published).toBe(true);

  const publicRead=await request.get(`${url}/rest/v1/page_storefronts?page_id=eq.${pageId}&select=is_published,legal_seller_name,contact_email,return_policy,terms_of_sale`,{
   headers:{apikey:anon!},
  });
  const publicText=await publicRead.text();expect(publicRead.ok(),publicText).toBeTruthy();
  const rows=JSON.parse(publicText);expect(rows).toHaveLength(1);expect(rows[0].is_published).toBe(true);
  expect(rows[0].legal_seller_name).toBeTruthy();
 });
});