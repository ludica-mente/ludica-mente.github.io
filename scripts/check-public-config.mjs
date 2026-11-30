// Reject accidental secrets before Vite embeds public environment variables.
import {loadEnv} from 'vite';
const env={...loadEnv('production',process.cwd(),'VITE_'),...process.env};
const url=env.VITE_LUDI_SUPABASE_URL||'',key=env.VITE_LUDI_SUPABASE_PUBLISHABLE_KEY||'';
if(url||key){if(!/^https:\/\/[a-z0-9]+\.supabase\.co\/?$/.test(url)||!/^sb_publishable_[A-Za-z0-9_-]+$/.test(key))throw Error('Configuração pública inválida: use somente URL e chave publishable.');}
for(const name of Object.keys(env))if(/^VITE_/i.test(name)&&/SECRET|SERVICE_ROLE|MASTER_KEY|PASSWORD/i.test(name))throw Error('Variável privada proibida no build público.');
console.log('Configuração pública validada.');
