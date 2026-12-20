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
    provider({provider_key:"wrong-region",priority:0,settings:{supported_regions:["GH"],supported_currencies:["NGN"]}}),
    provider({provider_key:"default",priority:99,settings:{is_default:true,supported_regions:["NG"],supported_currencies:["NGN"]}}),
  ];
  const result=resolveServiceProviderCandidates(rows,{capability:"email",mode:"test",region:"NG",currency:"NGN"});
  if(result.map(item=>item.provider_key).join(",")!=="default,priority-one")throw new Error("Default provider must precede priority fallback and incompatible regions must be excluded.");
});

Deno.test("provider router returns null when no capability adapter is registered",()=>{
  const adapterMap=new Map<string,ServiceCapabilityAdapter<unknown,unknown>>();
  const result=routeServiceProvider([provider()],adapterMap,{capability:"email",mode:"test",region:"NG",currency:"NGN"});
  if(result!==null)throw new Error("Unregistered provider adapter must fail closed.");
});

Deno.test("provider router binds the exact capability and provider adapter",()=>{
  const config=provider({provider_key:"resend"});
  const adapter:ServiceCapabilityAdapter<string,string>={
    capability:"email",providerKey:"resend",
    healthCheck:async()=>({ok:true,mode:"test",message:"ok"}),
    execute:async value=>value,
  };
  const result=routeServiceProvider([config],new Map([["email:resend",adapter]]),{capability:"email",mode:"test"});
  if(result?.provider.provider_key!=="resend"||result.adapter!==adapter)throw new Error("Expected exact registered adapter.");
});
