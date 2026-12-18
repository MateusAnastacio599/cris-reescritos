// Presentation only. This module does not calculate or mutate character rules.
export const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const PALETTE = [
  ['#c62c35', 'Carmim'], ['#d5ac57', 'Âmbar'], ['#6eaf91', 'Sálvia'],
  ['#53a6be', 'Petróleo'], ['#9a86d2', 'Ametista'], ['#c5cbd4', 'Prata']
];
export function safeImage(value) {
  if (typeof value !== 'string') return '';
  if (/^data:image\/(png|jpeg|webp|gif);base64,[\w+/]+=*$/.test(value)) return value;
  try { const url = new URL(value); return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password ? url.href : ''; }
  catch { return ''; }
}
export const safeColor = value => /^#[a-f\d]{6}$/i.test(value || '') ? value.toLowerCase() : null;
const bound = (n, min, max, fallback) => Number.isFinite(Number(n)) ? Math.min(max, Math.max(min, Number(n))) : fallback;
export const SKILL_COLORS={d4:'#778396',d6:'#53b58e',d8:'#569de0',d10:'#ae83de',d12:'#d7b361',d20:'#de8d5b'};
export function themeValues(source = {}, fallback = '#c62c35') {
  return {
    ...source,
    accent: safeColor(source.accent) || safeColor(fallback) || '#c62c35',
    layout: 'cinematic',
    colorStrength: bound(source.colorStrength, 0, 100, 65),
    skillSort: source.skillSort==='training'?'training':'name',
    skillFilter: source.skillFilter==='trained'?'trained':'all',
    skillColors: Object.fromEntries(Object.entries(SKILL_COLORS).map(([die,color])=>[die,safeColor(source.skillColors?.[die])||color])),
    artScale: bound(source.artScale, 70, 150, 100),
    artX: bound(source.artX, 0, 100, 50),
    artY: bound(source.artY, 0, 100, 100),
    backgroundDim: bound(source.backgroundDim, 25, 90, 65),
    background: safeImage(source.background)
  };
}
function luminance(hex) {
  const c = [1,3,5].map(i => parseInt(hex.slice(i, i+2), 16) / 255).map(v => v <= .04045 ? v/12.92 : ((v+.055)/1.055)**2.4);
  return .2126*c[0] + .7152*c[1] + .0722*c[2];
}
export function accentInk(hex) {
  const l = luminance(safeColor(hex) || '#c62c35');
  return (l+.05)/.05 > 1.05/(l+.05) ? '#090b10' : '#ffffff';
}
// Name text needs contrast on the dark stage, including for a custom black accent.
export function accentTitle(hex) {
  const c = safeColor(hex) || '#c62c35';
  const rgb = [1,3,5].map(i => parseInt(c.slice(i,i+2),16));
  for (let amount=0; amount<=1; amount+=.05) {
    const candidate = '#'+rgb.map(v => Math.round(v+(255-v)*amount).toString(16).padStart(2,'0')).join('');
    if ((luminance(candidate)+.05)/(.00335+.05)>=4.5) return candidate;
  }
  return '#ffffff';
}
export function applyTheme(root, source) {
  const t = themeValues(source);
  for (const [name,value] of Object.entries({
    '--su-name':'#f3eee5','--vs-accent':t.accent, '--vc-ink':accentInk(t.accent), '--vc-title':accentTitle(t.accent),
    '--vc-art-scale':t.artScale/100, '--vc-art-x':t.artX+'%', '--vc-art-y':t.artY+'%', '--vc-dim':t.backgroundDim/100,'--su-strength':t.colorStrength/100
  })) root.style.setProperty(name, String(value));
  return t;
}
export function dieIcon(value, {small=false} = {}) {
  const face = [4,6,8,10,12,20].includes(Number(String(value).replace(/^d/,''))) ? Number(String(value).replace(/^d/,'')) : 4;
  const polygons = {4:'24,3 46,43 2,43',6:'24,2 45,13 45,36 24,47 3,36 3,13',8:'24,1 44,24 24,47 4,24',10:'24,1 44,17 37,38 24,47 11,38 4,17',12:'24,1 46,17 38,43 10,43 2,17',20:'24,1 46,14 43,37 24,47 5,37 2,14'};
  return `<svg class="vc-dice${small?' vc-dice-small':''}" viewBox="0 0 48 48" aria-hidden="true" focusable="false"><polygon points="${polygons[face]}"/><path d="M24 3 24 45M5 15 43 35M5 35 43 15"/><text x="24" y="29">${face}</text></svg>`;
}
export function resourceTrack(current, max, label) {
  const top = Math.max(0, Number(max)||0), now = Math.max(0, Number(current)||0);
  const slots = Math.max(1, Math.min(32, top));
  // Above 32 points each segment represents a share; numeric values remain exact.
  const fraction = top ? Math.min(1, now/top) : 0;
  return `<span class="vc-pips" role="progressbar" aria-label="${escapeHTML(label)}" aria-valuemin="0" aria-valuemax="${top}" aria-valuenow="${Math.min(top,now)}" aria-valuetext="${now} de ${top}">${Array.from({length:slots}, (_,i) => `<i aria-hidden="true" style="--fill:${Math.max(0,Math.min(1, fraction*slots-i))*100}%"></i>`).join('')}</span>`;
}
// Original neutral placeholder, not a borrowed character illustration.
export function emptyArt() {
  return `<svg class="vc-empty-art" viewBox="0 0 240 440" aria-hidden="true" focusable="false"><defs><linearGradient id="vc-silhouette" x2="1" y2="1"><stop stop-color="#35424e"/><stop offset="1" stop-color="#11151e"/></linearGradient></defs><path fill="url(#vc-silhouette)" d="M94 30Q120 8 146 30L149 76 139 92 155 104 179 128 199 251 176 263 162 198 159 273 150 401 167 420 164 431 122 431 117 298 109 430 68 430 66 418 83 399 77 275 80 196 65 261 43 250 60 128 85 104 101 92 91 73Z"/><path d="m101 100 17 27 22-27m-23 28 2 142m-37-126 18 123m55-123-17 123" fill="none" stroke="currentColor" stroke-opacity=".2" stroke-width="2"/></svg>`;
}
export function artMarkup(portrait, name) {
  const src = safeImage(portrait);
  return src ? `<img class="vc-token" src="${escapeHTML(src)}" alt="Retrato de ${escapeHTML(name)}" decoding="async">` : `${emptyArt()}<figcaption>Seu personagem, sua história.<br>Escolha um retrato em Aparência.</figcaption>`;
}

export function orderedSkills(skills,{skillSort='name',skillFilter='all'}={}){
 const list=skills.filter(s=>skillFilter!=='trained'||Number(s.die.slice(1))>4);const names=new Intl.Collator('pt-BR',{sensitivity:'base'});
 return [...list].sort((a,b)=>(skillSort==='training'?Number(b.die.slice(1))-Number(a.die.slice(1)):0)||names.compare(a.name,b.name));
}
export function navIcon(name){const paths={plus:'M12 5v14M5 12h14',shield:'M12 3 3 7v6c0 5 9 9 9 9s9-4 9-9V7z',spark:'m12 2 2 7 8 3-8 2-2 8-2-8-8-2 8-3z',sheet:'M4 3h16v18H4zM8 7h8M8 11h8M8 15h4',abilities:'m12 2 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z',inventory:'M5 8h14v13H5zM9 8V4h6v4M5 13h14M10 12v3h4v-3',story:'M3 4h7l2 2 2-2h7v16h-7l-2 2-2-2H3zM12 6v15',edit:'m4 16 12-12 4 4L8 20H4zM14 6l4 4',back:'m14 5-7 7 7 7',more:'M12 4v1M12 11v1M12 18v1',close:'m5 5 14 14M19 5 5 19'};return `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${paths[name]||paths.sheet}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;}
