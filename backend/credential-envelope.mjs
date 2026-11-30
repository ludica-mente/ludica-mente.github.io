import {Buffer} from 'node:buffer';
// Server only. Master key is an independent 32-byte secret held by the runtime,
// never supplied by the browser or stored with envelopes. AAD binds to provider id.
import {createCipheriv,createDecipheriv,randomBytes} from 'node:crypto';
const valid=(master,id)=>{if(!Buffer.isBuffer(master)||master.length!==32||typeof id!=='string'||!/^[-a-zA-Z0-9_]{1,120}$/.test(id))throw Error('invalid credential configuration');};
export function sealCredential(secret,master,id){
 valid(master,id);if(typeof secret!=='string'||secret.length<8||secret.length>4096)throw Error('invalid credential');
 const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',master,iv);cipher.setAAD(Buffer.from('ludi:provider:v1:'+id));
 const encrypted=Buffer.concat([cipher.update(secret,'utf8'),cipher.final()]);
 return {version:1,iv:iv.toString('base64'),ciphertext:encrypted.toString('base64'),tag:cipher.getAuthTag().toString('base64')};
}
export function openCredential(envelope,master,id){
 valid(master,id);if(envelope?.version!==1)throw Error('unsupported credential version');
 const decipher=createDecipheriv('aes-256-gcm',master,Buffer.from(envelope.iv,'base64'));decipher.setAAD(Buffer.from('ludi:provider:v1:'+id));decipher.setAuthTag(Buffer.from(envelope.tag,'base64'));
 return Buffer.concat([decipher.update(Buffer.from(envelope.ciphertext,'base64')),decipher.final()]).toString('utf8');
}
