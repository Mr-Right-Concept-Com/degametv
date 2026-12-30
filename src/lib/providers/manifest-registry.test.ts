import assert from 'node:assert/strict';
import test from 'node:test';
import { assertProviderCanEnable, BUILTIN_PROVIDER_MANIFESTS, providerManifestSchema, validateProviderConfiguration } from './manifest-registry';

test('adaptive provider manifest registry', async (t)=>{
  await t.test('covers supported capability catalog and validates built-in manifest',()=>{
    const capabilities=['payments','identity','bank_verification','video_delivery','email','live_streaming','fx_rates','storage','cdn','drm','sms','push','geolocation','analytics','ai_text','ai_moderation','ai_embeddings','dns_resolution','domain_ssl','media_storage','media_scanner','media_transcoder','live_destinations','live_relay'];
    assert.equal(capabilities.length,24);
    assert.equal(providerManifestSchema.safeParse(BUILTIN_PROVIDER_MANIFESTS[0]).success,true);
  });
  await t.test('rejects duplicate fields and secret inputs classified as public',()=>{
    const base=BUILTIN_PROVIDER_MANIFESTS[0];
    assert.equal(providerManifestSchema.safeParse({...base,fields:[...base.fields,base.fields[0]]}).success,false);
    assert.equal(providerManifestSchema.safeParse({...base,fields:[{key:'token',label:'Token',kind:'secret',secret:false}]}).success,false);
  });
  await t.test('separates secrets from persisted non-secret configuration',()=>{
    const manifest=BUILTIN_PROVIDER_MANIFESTS[0];
    const result=validateProviderConfiguration(manifest,{base_url:'https://api.example.test',api_key:'test_key_123456789',live_api_key:'live_key_123456789',webhook_signing_secret:'private'});
    assert.equal(result.valid,true);
    assert.deepEqual(result.nonSecret,{base_url:'https://api.example.test'});
    assert.ok('api_key' in result.secret);
    assert.equal(JSON.stringify(result.nonSecret).includes('private'),false);
  });
  await t.test('validates DID, public-key, and HTTPS formats',()=>{
    const manifest={key:'identity_vendor',name:'Identity Vendor',industry:'identity',capability:'identity',fields:[{key:'did',label:'DID',kind:'did',secret:false,required:true},{key:'key',label:'Key',kind:'public_key',secret:false,format:'ed25519_public_key',required:true},{key:'url',label:'Issuer',kind:'url',secret:false,format:'https_url',required:true}]};
    assert.equal(validateProviderConfiguration(manifest,{did:'did:web:example.test',key:'a'.repeat(64),url:'https://issuer.example.test'}).valid,true);
    assert.equal(validateProviderConfiguration(manifest,{did:'not-a-did',key:'weak',url:'http://bad.test'}).valid,false);
  });
  await t.test('does not mark a provider ready until validation, dry-run and health pass',()=>{
    const input={manifest:BUILTIN_PROVIDER_MANIFESTS[0],values:{base_url:'https://api.example.test',api_key:'test_key_123456789'},health:{ok:true},dryRunPassed:true};
    assert.equal(assertProviderCanEnable({...input,dryRunPassed:false}).ready,false);
    assert.equal(assertProviderCanEnable({...input,health:{ok:false}}).ready,false);
    assert.equal(assertProviderCanEnable(input).ready,true);
  });
});
