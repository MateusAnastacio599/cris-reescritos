export function publicImageURL(value){
 let url;try{url=new URL(String(value).trim());}catch{throw Error('Informe uma URL completa de imagem.');}
 const host=url.hostname.toLowerCase().replace(/\.$/,'');
 if(!['https:','http:'].includes(url.protocol)||url.username||url.password||!host.includes('.')||
  /^\d+\.\d+\.\d+\.\d+$/.test(host)||host.includes(':')||/(^|\.)(localhost|local|localdomain|internal|home|lan)$/.test(host)||url.href.length>4096)
  throw Error('Use uma URL pública http/https, sem endereço local ou autenticação.');
 return url;
}
