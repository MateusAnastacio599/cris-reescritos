// Parse the official CLI's quoted env export without executing shell code.
export function parseStackEnv(text){
 if(text.trim().startsWith('{'))return JSON.parse(text);
 return Object.fromEntries(text.split('\n').filter(l=>/^[A-Z_]+=/.test(l)).map(l=>{const i=l.indexOf('='),raw=l.slice(i+1).trim();let value=raw;if(raw.startsWith('"'))value=JSON.parse(raw);else if(raw.startsWith("'")&&raw.endsWith("'"))value=raw.slice(1,-1).replaceAll("'\\''", "'");return [l.slice(0,i),value];}));
}
