// Normalize Auth's SVG into an inert image data URL. No network or DOM injection.
export function totpQrImage(value:unknown):string{
 if(typeof value!=='string'||!value||value.length>2000000)return '';
 let svg=value.trim();
 const data=svg.match(/^data:image\/svg\+xml((?:;[^,]*)?),([\s\S]*)$/i);
 if(/^data:/i.test(svg)&&!data)return '';
 try{
  if(data){
   svg=data[2];
   if(/;base64(?:;|$)/i.test(data[1]))svg=atob(svg);
   else if(!svg.includes('<svg'))svg=decodeURIComponent(svg);
  }else if(/^%3c/i.test(svg))svg=decodeURIComponent(svg);
 }catch{return '';}
 // Some SVG encoders include XML declarations, comments and a DOCTYPE.
 const start=svg.search(/<svg(?:\s|>)/i),end=svg.toLowerCase().lastIndexOf('</svg>');
 if(start<0||end<start)return '';
 const image=svg.slice(start,end+6);
 return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(image);
}
