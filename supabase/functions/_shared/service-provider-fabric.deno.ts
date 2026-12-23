import {
  resolveServiceProviderCandidates,
  routeServiceProvider,
  type ServiceProviderRuntimeConfig,
  type ServiceCapabilityAdapter,
} from "./service-provider-fabric.ts";

const provider=(overrides:Partial<ServiceProviderRuntimeConfig>={}):ServiceProviderRuntimeConfig=>({
  id:"id",capability:"email",provider_key:"resend",enabled:true,is_live:false,priority:100,
  health_status:"healthy",base_url:"https://api.example.com",endpoints:{send_email:"/send"},
  settings:{supported_regions:["NG"],supported_currencies:["NGN"]},credential:"test-secret",
  ...overrides,
});

Deno.test("provider router filters disabled, unhealthy, wrong-mode and incomplete bindings",()=>{
  const rows=[
    provider({provider_key:"disabled",enabled:false}),
    provider({provider_key:"unhealthy",health_status:"unhealthy",priority:1}),
    provider({provider_key:"live",is_live:true,priority:2}),
    provider({provider_key:"missing-secret",credential:"",priority:3}),
    provider({provider_key:"eligible",priority:4}),
  ];
  const result=resolveServiceProviderCandidates(rows,{capability:"email",mode:"test",region:"NG",currency:"NGN"});
  if(result.length!==1||result[0].provider_key!=="eligible")throw new Error("Only the eligible test provider should route.");
});

Deno.test("provider router applies region and currency restrictions and default-before-priority ordering",()=>{
  const rows=[
    provider({provider_key:"priority-one",priority:1}),
    provider({provider_key:"wrong-region",priority:0,se¶»§q«^