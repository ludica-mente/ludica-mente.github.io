// Deploy only after the dedicated project's database and security checks pass.
import { Buffer } from "node:buffer";
import {createLudiHandler} from "../../../backend/ludi-http.mjs";
import {createSupabaseRuntime} from "../../../backend/supabase-rest-store.mjs";
const env=(name:string)=>Deno.env.get(name)||"";
const master=Buffer.from(env("LUDI_MASTER_KEY"),"base64");
const url=env("SUPABASE_URL");
const project=env("LUDI_PROJECT_REF");
if(!project||url.replace(/\/$/,"")!=="https://"+project+".supabase.co"||master.length!==32)throw Error("Ludicamente deployment not configured");
const runtime=createSupabaseRuntime({url,publicKey:env("LUDI_AUTH_PUBLIC_KEY")||env("SUPABASE_ANON_KEY"),serviceKey:env("LUDI_SERVER_KEY")||env("SUPABASE_SERVICE_ROLE_KEY"),masterKey:master});
Deno.serve(createLudiHandler({...runtime,masterKey:master,origins:["https://ludica-mente.github.io"],enabled:env("LUDI_AI_ENABLED")==="true",uploadsEnabled:env("LUDI_UPLOAD_ENABLED")==="true",invitesEnabled:env("LUDI_INVITES_ENABLED")==="true",videosEnabled:env("LUDI_VIDEO_LIBRARY_ENABLED")==="true"}));
