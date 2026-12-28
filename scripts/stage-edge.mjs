// Creates a disposable Supabase CLI project directory, never deploys.
import {mkdirSync,copyFileSync,readFileSync,writeFileSync,existsSync} from 'node:fs';
import {resolve,join,dirname} from 'node:path';
const dest=process.argv[2];if(!dest)throw Error('Informe diretório novo de staging.');const root=resolve(dest);
if(existsSync(root))throw Error('Diretório já existe; não sobrescrever.');
const copy=(from,to)=>{mkdirSync(dirname(to),{recursive:true});copyFileSync(from,to);};
const shared=join(root,'supabase','functions','_shared','ludi');
for(const name of ['ludi-http.mjs','admin-operations.mjs','certificate-pdf.mjs','supabase-rest-store.mjs','credential-envelope.mjs','ai-gateway-service.mjs','ai-gateway-policy.mjs','ludi-router.mjs','provider-adapters.mjs','youtube-discovery.mjs','provider-key-test.mjs'])copy(join('backend',name),join(shared,'backend',name));
copy('shared/ai-provider-catalog.mjs',join(shared,'shared','ai-provider-catalog.mjs'));
copy('shared/admin-modules.mjs',join(shared,'shared','admin-modules.mjs'));
copy('shared/video-library.mjs',join(shared,'shared','video-library.mjs'));
copy('shared/ludi-content-scope.mjs',join(shared,'shared','ludi-content-scope.mjs'));
const entry=join(root,'supabase','functions','ludi-api','index.ts');mkdirSync(dirname(entry),{recursive:true});
writeFileSync(entry,readFileSync('supabase/functions/ludi-api/index.ts','utf8').replaceAll('../../../backend/','../_shared/ludi/backend/'));
writeFileSync(join(root,'supabase','config.toml'),'project_id = "ludicamente"\n[functions.ludi-api]\nverify_jwt = false\n');
// The endpoint independently verifies the user JWT via Auth before any RPC.
writeFileSync(join(root,'deno.json'),JSON.stringify({nodeModulesDir:'auto',compilerOptions:{types:['npm:@types/node@22.20.7']}},null,2));
console.log('Pacote de implantação preparado sem segredos.');
