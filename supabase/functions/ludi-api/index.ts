// Deploy only after the dedicated project's database and security checks pass.
import { Buffer } from "node:buffer";
import {createLudiHandler} from "../../../backend/ludi-http.mjs";
import {createSupabaseRuntime} from "../../../backend/supabase-rest-store.mjs";
import {createProviderKeyTester} from "../../../backend/provider-key-test.mjs";
import {createYoutubeDiscovery} from "../../../backend/youtube-discovery.mjs";
const env=(name:string)=>Deno.env.get(name)||"";
const master=Buffer.from(env("LUDI_MASTER_KEY"),"base64");
const url=env("SUPABASE_URL");
const project=env("LUDI_PROJECT_REF");
// Fail closed; log configuration names only, never secret values.
const issues:string[]=[];
if(!project)issues.push("LUDI_PROJECT_REF_MISSING");
else if(project!=="ykaqppdkhknslurwwpmx")issues.push("LUDI_PROJECT_REF_MISMATCH");
if(url.replace(/\/$/,"")!=="https://"+project+".supabase.co")issues.push("SUPABASE_URL_PROJECT_MISMATCH");
if(master.length!==32)issues.push("LUDI_MASTER_KEY_INVALID_LENGTH");
if(issues.length)throw Error("Ludicamente configuration: "+issues.join(", "));
const runtime=createSupabaseRuntime({url,publicKey:env("LUDI_AUTH_PUBLIC_KEY")||env("SUPABASE_ANON_KEY"),serviceKey:env("LUDI_SERVER_KEY")||env("SUPABASE_SERVICE_ROLE_KEY"),masterKey:master});
const youtubeDiscovery=env("LUDI_YOUTUBE_DISCOVERY_ENABLED")==="true"?createYoutubeDiscovery({key:env("LUDI_YOUTUBE_DATA_KEY"),cursorSecret:master}):undefined;
const providerKeyTester=env("LUDI_PROVIDER_KEY_TEST_ENABLED")!=="false"?createProviderKeyTester():undefined;
Deno.serve(createLudiHandler({...runtime,adminSessionGateEnabled:env("LUDI_ADMIN_SESSION_GATE_ENABLED")==="true",youtubeDiscovery,providerKeyTester,masterKey:master,origins:["https://ludica-mente.github.io"],enabled:env("LUDI_AI_ENABLED")==="true",uploadsEnabled:env("LUDI_UPLOAD_ENABLED")==="true",invitesEnabled:env("LUDI_INVITES_ENABLED")==="true",videosEnabled:env("LUDI_VIDEO_LIBRARY_ENABLED")==="true"}));
