// Deterministic, text-only internal certificate, no external resources or scripts.
import {Buffer} from 'node:buffer';
function literal(value,max=180){
 const text=String(value??'').normalize('NFC').replace(/[\x00-\x1f\x7f-\x9f]/g,' ').slice(0,max);
 // Standard PDF Helvetica /WinAnsiEncoding preserves Portuguese accents.
 return [...text].map(c=>{const n=c.codePointAt(0);return n>=32&&n<=255?('\\()'.includes(c)?'\\'+c:c):'?';}).join('');
}
function wrap(value,n=62){
 const words=String(value??'').split(/\s+/).filter(Boolean),lines=[];let line='';
 for(const word of words){
  for(let i=0;i<word.length;i+=n){const part=word.slice(i,i+n);if(line.length+part.length+1>n){if(line)lines.push(line);line=part;}else line+=(line?' ':'')+part;}
 }
 if(line)lines.push(line);return lines.slice(0,4);
}
export function certificatePdf(row){
 if(!row||row.revoked_at||typeof row.id!=='string'||!/^[0-9a-f-]{36}$/i.test(row.id)||!Number.isInteger(row.hours)||row.hours<1||row.hours>10000)throw Error('certificate unavailable');
 const lines=['0.15 0.31 0.20 RG 2 w 34 34 774 527 re S','0.15 0.31 0.20 rg'];
 const text=(size,x,y,v)=>lines.push('BT /F1 '+size+' Tf '+x+' '+y+' Td ('+literal(v)+') Tj ET');
 text(26,66,493,'Ludicamente');text(36,66,431,'Certificado de conclusão');
 text(17,66,374,'Participante: '+String(row.participant_code));
 let y=332;for(const line of wrap(row.course_title)){text(18,66,y,line);y-=26;}
 text(16,66,213,'Carga horária: '+row.hours+' horas');
 text(15,66,181,'Emissão: '+String(row.issued_at).slice(0,10));
 text(12,66,130,'Identificador: '+row.id);
 text(11,66,98,'Verificação autenticada na administração do Ludicamente.');
 text(11,66,78,'Certificado interno de participação formativa. Não é habilitação profissional.');
 const stream=lines.join('\n');
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>','<< /Length '+Buffer.byteLength(stream,'latin1')+' >>\nstream\n'+stream+'\nendstream'];
 let pdf='%PDF-1.4\n%\xE2\xE3\xCF\xD3\n';const offsets=[0];
 objects.forEach((obj,i)=>{offsets.push(Buffer.byteLength(pdf,'latin1'));pdf+=(i+1)+' 0 obj\n'+obj+'\nendobj\n';});
 const xref=Buffer.byteLength(pdf,'latin1');
 pdf+='xref\n0 '+offsets.length+'\n0000000000 65535 f \n'+offsets.slice(1).map(x=>String(x).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n';
 return Buffer.from(pdf,'latin1');
}
