// Ters Köşe: Steam arayüzüne giydirilen tema. İsimlere değil sayfanın yapısına bakar.
(() => {
if (window.__zx) window.__zx.kapat(true);
if (document.querySelector('input[type=password]')) return 'atlandi: giris ekrani';
const W = window, D = document, setler = {}, siralar = {}, sonKostum = {}; let sira = [];
let anaMi = false, kuyruk = null, haber = null, aktif = null, buyuk = false, sonTik = Date.now(), kacan = 0, kapali = false, varyasyon = 'persona', varyasyonlar = [];
const zamanlar = [], dinler = [], hatalar = [];
const kur = (t, f, o) => { D.addEventListener(t, f, o); dinler.push([t, f, o]); };

// ---- depo: resim, film ve sesler pencerede bir kez durur; tema yenilenince ya da varyasyon degisince baştan yuklenmez
const depo = W.__zxDepo ||= { v: new Map(), gelen: new Map(), kare: new Map(), dizin: new WeakMap(), yazi: new Set(),
  sil() { for (const x of depo.v.values()) if (typeof x === 'string') URL.revokeObjectURL(x); delete W.__zxDepo; },
  temizle(l) { const k = new Set(l); for (const [a, x] of depo.v) if (!k.has(a)) { if (typeof x === 'string') URL.revokeObjectURL(x); depo.v.delete(a); depo.kare.delete(x); } } };

// ---- renk yardimcilari
const hex = h => { h = h.slice(1); if (h.length < 5) h = [...h].map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16)); };
const hsl = ([r, g, b]) => { r /= 255; g /= 255; b /= 255; const M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m, l = (M + m) / 2; let h = 0;
  if (d) h = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l]; };
let dil = 'en'; const cv = (tr, en) => dil === 'tr' ? tr : en;                                    // Steam Türkçeyse Türkçe, değilse İngilizce
const kar = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const yaz = (c, a) => a >= 1 ? `rgb(${c.join(',')})` : `rgba(${c.join(',')},${+a.toFixed(3)})`;
const parlak = c => (c[0] * .299 + c[1] * .587 + c[2] * .114);

function cevir(c, a, p, arka, tur) {                       // Steam rengi -> kostum rengi
  const [h, s, l] = hsl(c);
  if (s > .55 && h > 190 && h < 235 && l > .3) return yaz(l > .72 ? kar(p.vurgu, [255, 255, 255], .45) : p.vurgu, a);
  if (arka && s > .3 && h > 75 && h < 165 && l > .22) return yaz(l < .4 ? kar(p.oyna, p.zemin, .18) : p.oyna, a);
  if (s > .45 && !(h > 185 && h < 240)) return null;  // uyari, indirim, durum renkleri aynen kalir
  if (arka && l >= .42 && a > .5) return yaz(kar(p.panel, p.soluk, .12 + (l - .42) * .3), a);
  if (tur === 'color' || tur === 'fill') return yaz(kar(p.soluk, p.yazi, Math.max(0, Math.min(1, l < .42 ? .5 - l : (l - .42) / .42))), a);
  if (l < .42) return yaz(kar(p.zemin, p.panel, Math.min(1, l / .3)), a);
  return yaz(kar(p.soluk, p.yazi, Math.min(1, (l - .42) / .42)), a);
}
const RENK = /#[0-9a-f]{3,8}\b|rgba?\([^)]*\)/gi;
const OZ = ['color', 'background-color', 'background-image', 'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color', 'box-shadow', 'fill', 'stroke', 'outline-color', 'text-shadow'];
// Steam'in kurallarina dokunmadan, sadece bu pencerede kullanilanlarin boyali kopyasini cikarir.
const boyali = new CSSStyleSheet(); let dizin = null, siniflar = new Set(), kuralSay = 0, stilSay = -1;
const ON = r => r.selectorText !== undefined ? r.selectorText : r instanceof CSSMediaRule ? '@media ' + r.conditionText : r instanceof CSSSupportsRule ? '@supports ' + r.conditionText : W.CSSContainerRule && r instanceof CSSContainerRule ? '@container ' + (r.containerName || '') + ' ' + r.containerQuery : W.CSSLayerBlockRule && r instanceof CSSLayerBlockRule ? '@layer ' + r.name : null;
function* kurallar(list, on, href) {
  for (const r of list) {
    const b = ON(r); if (b === null) continue;
    if (r.style && r.selectorText !== undefined) {
      let g = null;
      for (const o of OZ) { let v = r.style.getPropertyValue(o); if (!v || v.includes('data:')) continue; if (v.includes('url(')) v = v.replace(/url\("?([^")]+)"?\)/g, (m, u) => { try { return `url("${new URL(u, href)}")`; } catch (e) { return m; } }); (g ||= []).push([o, v, r.style.getPropertyPriority(o)]); }
      if (r.style.length) for (let i = 0; i < r.style.length; i++) { const o = r.style[i]; if (o[0] !== '-' || o[1] !== '-') continue; const v = r.style.getPropertyValue(o); RENK.lastIndex = 0; if (RENK.test(v)) (g ||= []).push([o, v, r.style.getPropertyPriority(o)]); }
      if (g) yield [on, b, g];
    }
    if (r.cssRules && r.cssRules.length) yield* kurallar(r.cssRules, on.concat(b), href);
  }
}
const dizinli = s => { let l; try { l = s.cssRules; } catch (e) { return []; } if (!l) return []; const d = depo.dizin.get(s); if (d && d.say === l.length && d.tam) return d.l; return null; };
function* dizinYap() {                                  // yeni gelen stil dosyalarini okur, arada nefes aldirir
  for (const s of [...D.styleSheets]) { if (dizinli(s)) continue; const l = s.cssRules, d = { say: l.length, l: [], tam: false }; let i = 0; for (const k of kurallar(l, [], s.href || D.baseURI)) { k.push(cls(k[1])); d.l.push(k); if (++i % 60 === 0) yield; } d.tam = true; depo.dizin.set(s, d); }
}
const nefes = () => new Promise(c => D.hidden ? setTimeout(c, 0) : requestAnimationFrame(() => setTimeout(c, 0)));
async function dilimle(u, ms, dur) { let t = performance.now(); for (const _ of u) if (performance.now() - t > ms) { await nefes(); if (dur && dur()) return; t = performance.now(); } }
let dizinIs = null; const dizinHazirla = () => dizinIs ||= dilimle(dizinYap(), 5).finally(() => { dizinIs = null; });
const cls = t => { const m = t.replace(/:(not|has)\([^)]*\)/g, '').match(/\.-?[_a-zA-Z][\w-]*|\.\\3\d [\w-]*/g); return m ? m.map(x => x.slice(1)) : null; };
function siniflariTopla() { let yeni = false; for (const e of D.getElementsByTagName('*')) { const c = e.getAttribute('class'); if (!c) continue; if (siniflar.has(c)) continue; siniflar.add(c); for (const t of c.split(/\s+/)) if (!siniflar.has('.' + t)) { siniflar.add('.' + t); yeni = true; } } return yeni; }
function renkle(o, v) {
  const p = aktif.p; if (renkle.p !== p) { renkle.p = p; renkle.m = (renkle.k ||= new Map()).get(p) || renkle.k.set(p, new Map()).get(p); }
  const arka = o.startsWith('background') || o.startsWith('--'), an = (arka ? 'a' : o.includes('shadow') ? 'g' : o === 'color' || o === 'fill' ? 'y' : 'k') + v;
  let y = renkle.m.get(an); if (y !== undefined) return y;
  y = v.includes('url(') ? v : v.replace(RENK, m => { let c, a = 1;
    if (m[0] === '#') { c = hex(m); if (m.length === 9) a = parseInt(m.slice(7), 16) / 255; if (m.length === 5) a = parseInt(m[4], 16) / 15; }
    else { if (/[a-z]/i.test(m.slice(m.indexOf('(')))) return m; const n = m.match(/[\d.]+/g).map(Number); c = n.slice(0, 3); if (n.length > 3) a = n[3]; }
    if (o.includes('shadow') && hsl(c)[2] < .12) return m;
    return a ? (cevir(c, a, p, arka, o) || m) : m; });
  renkle.m.set(an, y); return y;
}
function kopya(var_) {                                   // listeyi sadece ana pencere okur
  if (!dizin || stilSay !== D.styleSheets.length) { for (const _ of dizinYap()); dizin = [...D.styleSheets].flatMap(s => dizinli(s) || []); stilSay = D.styleSheets.length; }
  const c = []; kuralSay = 0;
  for (const k of dizin) {
    const t = k[3]; if (t && !t.some(var_)) continue;
    try { let q = k[1] + '{'; for (const [o, v, on] of k[2]) q += o + ':' + renkle(o, v) + (on ? '!important;' : ';'); q += '}'; for (let i = k[0].length - 1; i >= 0; i--) q = k[0][i] + '{' + q + '}'; c.push(q); kuralSay++; } catch (e) { hatalar.push(String(e).slice(0, 90) + ' ' + k[1].slice(0, 60)); }
  }
  return c.join('\n');
}
function haberVer(x) { if (haber) { const h = haber; haber = null; h(x); } else kuyruk = { ...(kuyruk || {}), ...x }; }
function boya() {
  if (anaMi) { const im = siniflar.size + '|' + D.styleSheets.length, o = boya.k ||= new Map(); let c = o.get(aktif.ad); if (!c || c.im !== im) { const css = kopya(x => siniflar.has('.' + x)); o.set(aktif.ad, c = { im, css, say: kuralSay }); } kuralSay = c.say; boyali.replaceSync(c.css); }
  else haberVer({ s: [...siniflar].filter(x => x[0] === '.' && !x.includes(' ')).map(x => x.slice(1)), kostum: aktif.ad });
}
const gerek = () => { const y = siniflariTopla(); return y || (anaMi && stilSay !== D.styleSheets.length); };

// ---- resimden renk
function resimdenRenk(img) {
  const k = D.createElement('canvas'); k.width = 64; k.height = 40; const x = k.getContext('2d'); x.drawImage(img, 0, 0, 64, 40);
  const d = x.getImageData(0, 0, 64, 40).data, kova = Array.from({ length: 24 }, () => [0, 0, 0, 0]);
  for (let i = 0; i < d.length; i += 4) { const c = [d[i], d[i + 1], d[i + 2]], [h, s, l] = hsl(c), g = s * Math.max(0, 1 - Math.abs(l - .5) * 1.9); const q = kova[Math.floor(h / 15) % 24]; q[0] += g; for (let j = 0; j < 3; j++) q[j + 1] += c[j] * g; }
  const en = [...kova].sort((a, b) => b[0] - a[0])[0]; let v = en[0] > 5 ? en.slice(1).map(t => Math.round(t / en[0])) : [120, 200, 255];
  while (parlak(v) < 120) v = kar(v, [255, 255, 255], .12);
  return { vurgu: v, zemin: kar(v, [6, 6, 10], .94), panel: kar(v, [12, 12, 18], .8), oyna: v, yazi: [255, 255, 255], soluk: kar(v, [205, 208, 215], .8) };
}

// ---- elle cizilmis sekiller: hepsi rastgele, hicbiri duz degil
const rast = (a, b) => a + Math.random() * (b - a);
function yirtik(n, dy, sol, sag) {                      // kagit gibi yirtilmis kenar; yuzde ile, her boya uyar
  const t = [], b = []; let x = rast(0, sol);
  for (let i = 0; i <= n; i++) { const k = i / n, kx = sol + (100 - sol - sag) * k + (i && i < n ? rast(-2.2, 2.2) : 0); t.push([kx + rast(0, sag * .5), Math.random() < .22 ? rast(dy, dy * 2.1) : rast(0, dy)]); b.push([kx - sol * .8 * (1 - k * .4) + rast(0, 1.5), 100 - (Math.random() < .22 ? rast(dy, dy * 2.1) : rast(0, dy))]); }
  t.push([100 - rast(0, sag * .4), rast(28, 46)], [100 - rast(sag * .5, sag), rast(54, 72)]); b.unshift([rast(sol * .5, sol), rast(55, 75)], [rast(0, sol * .4), rast(30, 48)]);
  const son = b.splice(0, 2); return 'polygon(' + [...t, ...b.reverse(), ...son].map(([x, y]) => `${Math.max(0, Math.min(100, x)).toFixed(1)}% ${Math.max(0, Math.min(100, y)).toFixed(1)}%`).join(',') + ')';
}
// Ustune gelince tusun kendisi kaymaz, etrafina yirtik beyaz cerceve acilir: kayan ya da daralan tus farenin altindan kacip titrer.
function tasan(n) { const q = (y, u) => `calc(${y}% ${u < 0 ? '-' : '+'} ${Math.abs(u).toFixed(1)}px)`, u = () => rast(2, 9), t = [];
  for (let i = 0; i <= n; i++) t.push([q(i / n * 100, i ? i < n ? 0 : u() : -u()), q(0, -u())]); t.push([q(100, u()), '48%']);
  for (let i = n; i >= 0; i--) t.push([q(i / n * 100, i ? i < n ? 0 : u() : -u()), q(100, u())]); t.push([q(0, -u()), '56%']); return `polygon(${t.map(x => x.join(' ')).join(',')})`; }
const kipir = (ad, ...a) => `@keyframes ${ad}{` + [0, 27, 61].map(y => `${y}%{clip-path:${yirtik(...a)}}`).join('') + '}';
const egri = p => { let y = ''; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], o = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; y += i ? `Q${a[0].toFixed(1)} ${a[1].toFixed(1)} ${o[0].toFixed(1)} ${o[1].toFixed(1)}` : `M${((p[p.length - 1][0] + a[0]) / 2).toFixed(1)} ${((p[p.length - 1][1] + a[1]) / 2).toFixed(1)}Q${a[0].toFixed(1)} ${a[1].toFixed(1)} ${o[0].toFixed(1)} ${o[1].toFixed(1)}`; } return y + 'Z'; };
const yuvar = (cx, cy, r, boz, n) => egri(Array.from({ length: n }, (_, i) => { const a = i / n * 6.283 + rast(-.15, .15), q = r * rast(1 - boz, 1 + boz); return [cx + Math.cos(a) * q, cy + Math.sin(a) * q]; }));
const SEKIL = {
  leke() { const n = Math.round(rast(13, 19)), t = []; for (let i = 0; i < n; i++) { const a = i / n * 6.283; const uz = Math.random() < .34; t.push([50 + Math.cos(a - .1) * rast(17, 24), 50 + Math.sin(a - .1) * rast(17, 24)]); if (uz) { const r = rast(34, 50); t.push([50 + Math.cos(a) * r, 50 + Math.sin(a) * r], [50 + Math.cos(a + .06) * r, 50 + Math.sin(a + .06) * r]); } } let y = egri(t); for (let i = 0; i < 4; i++) { const a = rast(0, 6.28), r = rast(38, 54); y += yuvar(50 + Math.cos(a) * r, 50 + Math.sin(a) * r, rast(1.5, 5), .4, 7); } return y; },
  yirtik() { const t = [], n = 9; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rast(-.3, .3), r = rast(18, 48); t.push([50 + Math.cos(a) * r, 50 + Math.sin(a) * r * .72]); } return 'M' + t.map(x => x.map(v => v.toFixed(1)).join(' ')).join('L') + 'Z'; },
  firca() { let y = ''; const e = rast(-10, 10); for (let k = 0; k < 4; k++) { const b = rast(-4, 12), u = rast(70, 104), o = 38 + k * 7 + rast(-2, 2), ka = rast(2, 6), t = [], a = []; for (let i = 0; i <= 7; i++) { const x = b + (u - b) * i / 7, ic = Math.sin(Math.min(1, i / 7 * 1.15 + .1) * 3) * ka, m = o + e * i / 7 + rast(-1.3, 1.3); t.push([x, m - ic]); a.unshift([x, m + ic]); } y += egri([...t, ...a]); } return y; },
  damla() { const r = rast(28, 42), dis = yuvar(50, 50, r, .13, 11), ic = yuvar(50 + rast(-5, 5), 50 + rast(-5, 5), r * rast(.66, .82), .16, 9); return dis + ic + yuvar(50 - r * .35, 50 - r * .4, rast(3, 6), .5, 6); }
};
const ciz = (t, renk) => `<svg viewBox="0 0 100 100"><path fill="${renk}" fill-rule="evenodd" d="${SEKIL[t]()}"/><path fill="${renk}" fill-rule="evenodd" d="${SEKIL[t]()}"/></svg>`;

// ---- bicim
const css = () => { const p = aktif.p, v = yaz(p.vurgu, 1), z = yaz(p.zemin, 1), koyu = parlak(p.vurgu) > 110 ? z : '#fff', oy = parlak(p.oyna) > 110 ? '#0a0a0e' : '#fff';
const F = `'zxfont','Bahnschrift Condensed','Bahnschrift','Arial Narrow',Impact,sans-serif`;
return `
#zx-ark,#zx-dev,#zx-gecis{position:fixed;pointer-events:none}
#zx-ark{inset:0;z-index:-1;overflow:hidden;background:${z}}
#zx-ark i{position:absolute;inset:0 0 0 var(--zx-sol,0px);background-size:cover;background-repeat:no-repeat;transition:opacity .45s,transform .5s cubic-bezier(.2,.8,.2,1);opacity:0;transform:scale(1.03) translate(var(--kay,0px,0px))}
#zx-ark i.on{opacity:1}
#zx-ark p{position:absolute;inset:0 0 0 var(--zx-sol,0px);margin:0;z-index:1;overflow:hidden}
#zx-ark s{position:absolute;left:0;top:0;will-change:transform}
#zx-ark s svg,.zx-kiy svg{width:100%;height:100%;overflow:visible;display:block}
#zx-ark s path:last-child,#zx-ark s.iki path:first-child{display:none}#zx-ark s.iki path:last-child{display:inline}
.zx-kiy path:first-child{animation:zxa .14s step-end infinite}.zx-kiy path:last-child{animation:zxb .14s step-end infinite}
.zx-kiy{position:fixed;z-index:2147482500;pointer-events:none}
#zx-kesit{position:fixed;left:-7vw;right:-7vw;top:33vh;height:34vh;z-index:2147482900;pointer-events:none;display:flex;align-items:center;justify-content:center}
#zx-kesit b,#zx-kesit u{position:absolute;inset:0}
#zx-kesit b:nth-child(1){background:#fff;animation:zxk5 .31s step-end infinite}
#zx-kesit b:nth-child(2){inset:9px 0;background:${v};animation:zxk4 .27s step-end infinite}
#zx-kesit u{inset:24px 0 22px;background-color:${z};background-size:cover;background-position:center 35%;filter:brightness(.7);animation:zxk5 .36s step-end infinite reverse}
#zx-kesit em{position:relative;display:flex;font:italic 900 min(8.5vw,16vh)/1 ${F};color:#fff;white-space:nowrap;text-shadow:5px 5px 0 ${z},8px 9px 0 ${v}}
#zx-kesit em span{display:inline-block;animation:zxharf .42s step-end infinite}
@keyframes zxharf{0%{transform:translateY(var(--y)) rotate(var(--r)) scale(var(--k))}33%{transform:translate(2px,calc(var(--y) - 3px)) rotate(calc(var(--r) + 2.5deg)) scale(var(--k))}66%{transform:translate(-2px,calc(var(--y) + 2px)) rotate(calc(var(--r) - 2deg)) scale(calc(var(--k)*1.03))}}
#zx-ark i:nth-child(2):after{content:"";position:absolute;inset:0;background:${aktif.oyunUst ? `linear-gradient(180deg,${yaz(p.zemin, 1)} ${aktif.oyunUst}%,${yaz(p.zemin, aktif.oyunKara ?? .5)} ${aktif.oyunUst + 6}%)` : yaz(p.zemin, aktif.oyunKara ?? .5)}}
#zx-ark:after{content:"";position:absolute;inset:0;will-change:transform;background:
 linear-gradient(180deg,${z} 0,${yaz(p.zemin, .94)} 80px,${yaz(p.zemin, 0)} 150px),
 radial-gradient(circle at 1px 1px,rgba(${p.zemin.join(',')},var(--zx-nokta,.36)) 1.2px,transparent 1.6px) 0 0/7px 7px,
 linear-gradient(180deg,rgba(${p.zemin.join(',')},var(--zx-ust,${aktif.kara.toFixed(3)})) 0%,rgba(${p.zemin.join(',')},var(--zx-orta,${Math.min(.85, aktif.kara + .16).toFixed(3)})) 45%,rgba(${p.zemin.join(',')},var(--zx-alt,.86)) 100%)}
${aktif.oyunUst ? `#zx-ark video.zx-c-oyun{top:${aktif.oyunUst}%;height:${100 - aktif.oyunUst}%}` : ''}
#zx-dev{left:var(--zx-sol,0px);right:0;bottom:-2vh;z-index:-1;font:italic 900 min(17vw,24vh)/.82 ${F};text-transform:uppercase;letter-spacing:-.03em;color:transparent;-webkit-text-stroke:2px ${yaz(p.vurgu, .75)};transform:rotate(-4deg) translateX(-30px);transform-origin:0 100%;opacity:0;transition:opacity .2s,transform .35s cubic-bezier(.1,.9,.2,1);white-space:nowrap;overflow:visible}
#zx-dev.on{opacity:1;transform:rotate(-4deg)}
#zx-gecis{inset:0;z-index:2147483000;overflow:hidden}
#zx-gecis b{position:absolute;left:-12%;width:124%}
${kipir('zxk4', 26, 7, 1, 1)}${kipir('zxk5', 22, 9, 1, 1)}
@keyframes zxa{0%{opacity:1}50%{opacity:0}}@keyframes zxb{0%{opacity:0}50%{opacity:1}}
#zx-alt{position:fixed;right:22px;bottom:54px;z-index:2147482000;display:flex;gap:10px;align-items:center}
#zx-ses,#zx-faldugme,#zx-var{border:0;cursor:pointer;padding:7px 15px;background:${yaz(p.zemin, .88)};color:${yaz(p.yazi, 1)};font:italic 800 14px/1 ${F};text-transform:uppercase;letter-spacing:.03em;clip-path:${yirtik(7, 10, 7, 8)}}
#zx-ses:hover,#zx-ses[aria-expanded=true],#zx-faldugme:hover,#zx-var:hover{background:#fff;color:#0a0a0e}
#zx-sespanel{position:fixed;z-index:2147483200;width:392px;max-width:calc(100vw - 24px);box-sizing:border-box;padding:24px 28px 22px;background:${yaz(p.zemin, .97)};color:#fff;font:italic 800 17px/1.1 ${F};text-transform:uppercase;letter-spacing:.02em;filter:drop-shadow(-7px 7px 0 ${v});clip-path:polygon(0 9px,38% 3px,100% 0,calc(100% - 7px) 52%,100% calc(100% - 6px),46% 100%,8px calc(100% - 4px),3px 44%)}
#zx-sespanel header,#zx-sespanel footer{display:flex;align-items:center;justify-content:space-between;gap:12px}#zx-sespanel header{margin-bottom:14px}#zx-sespanel header b{font:italic 800 27px/1.1 ${F}!important}#zx-sespanel footer{justify-content:flex-end;margin-top:12px}
#zx-sespanel button{border:0;cursor:pointer;padding:8px 15px;background:#fff;color:#0a0a0e;font:italic 800 15px/1 ${F};text-transform:uppercase;clip-path:polygon(0 6%,100% 0,97% 100%,3% 92%)}#zx-sespanel button:hover{background:${v};color:${koyu}}#zx-sespanel button:focus-visible{outline:3px solid ${v};outline-offset:-4px}
#zx-sespanel label{display:grid;grid-template-columns:132px 1fr 40px;align-items:center;gap:12px;height:40px;cursor:pointer}#zx-sespanel label:first-of-type{height:46px;font-size:20px}#zx-sespanel output{text-align:right;font-variant-numeric:tabular-nums}
#zx-sespanel input{-webkit-appearance:none;appearance:none;width:100%;height:28px;margin:0;padding:0;border:0;background:none;cursor:pointer;outline:0}#zx-sespanel input::-webkit-slider-runnable-track{height:10px;background:linear-gradient(90deg,${v} var(--d),rgba(255,255,255,.22) 0);transform:skewX(-20deg)}#zx-sespanel input::-webkit-slider-thumb{-webkit-appearance:none;width:15px;height:26px;margin-top:-8px;background:#fff;border:0;border-radius:0}#zx-sespanel input:hover::-webkit-slider-thumb,#zx-sespanel input:active::-webkit-slider-thumb{box-shadow:0 0 0 3px ${v}}#zx-sespanel input:focus-visible::-webkit-slider-thumb{box-shadow:0 0 0 3px ${v}}#zx-sespanel.kapali label{opacity:.4}
#zx-var{border-bottom:2px solid ${v};padding:7px 13px;font-size:13px;opacity:.92}
#zx-var:disabled{opacity:.5;cursor:wait}
#zx-tarih{position:fixed;right:18px;top:35px;z-index:40;display:flex;gap:9px;align-items:center;cursor:pointer;-webkit-app-region:no-drag;font:italic 800 13px/.98 ${F};text-transform:uppercase;color:${yaz(p.yazi, 1)}}
#zx-tarih b{font-size:35px;line-height:.8;color:${v};transform:rotate(-5deg);text-shadow:2px 2px 0 ${z}}#zx-tarih svg{width:29px;height:29px;margin-left:9px}#zx-tarih .zx-soluk{opacity:.72;margin-left:5px}#zx-tarih u{width:92px;height:11px;margin-left:4px;background:${z};border:2px solid #fff;transform:skewX(-18deg);text-decoration:none;overflow:hidden}#zx-tarih u s{display:block;height:100%;background:${v};transition:width .6s}#zx-tarih img{height:58px;margin:-12px -4px -10px 12px;transform:rotate(-5deg);filter:drop-shadow(0 2px 3px rgba(0,0,0,.6))}#zx-tarih em{position:relative;background:#fff;color:#0a0a0e;text-shadow:none;padding:7px 15px 7px 17px;font:inherit;font-size:14px;clip-path:polygon(0 46%,6% 34%,5% 6%,38% 0,97% 5%,100% 52%,96% 97%,50% 92%,7% 100%,7% 62%)}#zx-tarih b.zx-derece{font-size:27px;transform:rotate(-3deg)}#zx-tarih b.zx-evet{font-size:20px;transform:rotate(-3deg)}
.zx-film{position:fixed;inset:0;width:100vw;height:100vh;object-fit:cover;z-index:2147482700}#zx-film-kostum{z-index:2147483100}#zx-film-oyna,#zx-film-gecis{pointer-events:none}#zx-film-gecis{z-index:2147483050}#zx-flas{position:fixed;inset:0;background:#fff;z-index:2147482690;pointer-events:none}
#zx-ark video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .4s}#zx-ark video.hazir{opacity:1}#zx-ark video.kapali{opacity:0}
#zx-ark video.zx-c-sis{z-index:3}#zx-ark video.zx-c-sis.hazir{opacity:.85}
#zx-solkat{position:absolute;left:0;top:var(--zx-solust,0px);bottom:0;width:var(--zx-sol,0px);z-index:2;overflow:hidden;background:${z}}
#zx-ark #zx-solkat i{inset:0;filter:brightness(${aktif.solParlak || 1});opacity:1;transition:none;transform:none}
#zx-ozel{position:fixed;inset:0;z-index:2147481000;pointer-events:none;opacity:0;transition:opacity 1.2s}
#zx-ozel.karanlik{opacity:.72;background:radial-gradient(circle at 78% 12%,#7dff6a,#0c8f58 45%,#06452e);mix-blend-mode:color}
#zx-ozel.kanal{opacity:1;background:repeating-linear-gradient(0deg,rgba(0,0,0,.34) 0 2px,transparent 2px 5px),linear-gradient(180deg,transparent 0,rgba(255,240,120,.16) 48%,transparent 56%);animation:zxkanal 2.6s linear infinite}
@keyframes zxkanal{from{background-position:0 0,0 -100vh}to{background-position:0 0,0 100vh}}
#zx-fal{position:fixed;inset:0;z-index:2147483300;background:radial-gradient(circle at 32% 50%,${yaz(kar(p.zemin, p.vurgu, .3), .96)},${yaz(p.zemin, .97)} 62%);display:flex;align-items:center;font:italic 800 18px/1.1 ${F};color:#fff;cursor:pointer;overflow:hidden}
#zx-fal .deste{position:relative;flex:0 0 46%;height:62vh;perspective:1400px;pointer-events:none}#zx-fal .deste img{position:absolute;left:50%;top:50%;height:min(56vh,536px);margin:calc(min(56vh,536px)*-.5) 0 0 calc(min(56vh,536px)*-.355);border-radius:10px;box-shadow:0 14px 34px rgba(0,0,0,.6)}#zx-fal .deste img.acik{box-shadow:-12px 10px 0 ${v},-18px 16px 0 #fff}
#zx-fal .soz{flex:1;padding-right:5vw;cursor:default}#zx-fal h3{margin:0;font-size:26px;color:${v};text-transform:uppercase}#zx-fal h2{margin:8px 0 14px;line-height:.98;text-transform:none;text-shadow:4px 4px 0 ${z},7px 7px 0 ${v}}#zx-fal p{margin:0 0 26px;font-size:23px}
#zx-fal .soz{position:relative;z-index:2}#zx-fal .kisi{position:absolute;right:-1vw;bottom:0;width:39vw;height:92vh;object-fit:contain;object-position:100% 100%;z-index:0;pointer-events:none;filter:drop-shadow(-12px 7px 0 ${v}) drop-shadow(4px -3px 0 #fff)}#zx-fal .deste{transition:flex-basis .32s cubic-bezier(.2,.9,.3,1)}#zx-fal.kisili .deste{flex-basis:32%}#zx-fal.kisili .deste img{height:min(48vh,25.5vw);margin:calc(min(48vh,25.5vw)*-.5) 0 0 calc(min(48vh,25.5vw)*-.355)}#zx-fal.kisili .soz{flex:0 0 32vw;padding-right:0}#zx-fal.kisili .laflar{max-width:none}#zx-fal.kisili h2{overflow-wrap:break-word;text-wrap:balance}#zx-fal.kisili blockquote>span{font-size:min(31px,1.75vw);padding:29px 38px 27px}#zx-fal.kisili button{font-size:min(20px,1.15vw);padding:14px 24px;margin-right:10px}#zx-fal.rank.kisili h1{font-size:min(8.6vw,17vh)}) drop-shadow(4px -3px 0 #fff) brightness(.8)}
${(ortak['kart_' + aktif.ad + '_0'] || ortak['kart_' + varyasyon + '_0']) ? (varyasyon === 'jojo' ? `#zx-fal .deste img{border-radius:0;box-shadow:none!important;margin-left:calc(min(56vh,536px)*-.344);filter:drop-shadow(0 12px 14px rgba(0,0,0,.6))}#zx-fal .deste img.acik{filter:drop-shadow(-12px 9px 0 ${v}) drop-shadow(4px -3px 0 #fff)}#zx-fal.kisili .deste img{height:min(52vh,28vw);margin:calc(min(52vh,28vw)*-.5) 0 0 calc(min(52vh,28vw)*-.344)}#zx-bag img{height:132px!important;border-radius:0!important;box-shadow:none!important;margin:-6px 6px -6px 0;filter:drop-shadow(-5px 4px 0 ${v}) drop-shadow(0 6px 8px rgba(0,0,0,.6))}` : `#zx-fal .deste img{border-radius:0;box-shadow:none!important;margin-left:calc(min(56vh,536px)*-.276);filter:drop-shadow(0 12px 14px rgba(0,0,0,.6))}#zx-fal .deste img.acik{filter:drop-shadow(-12px 9px 0 ${v}) drop-shadow(4px -3px 0 #fff)}#zx-fal.kisili .deste img{height:min(54vh,29vw);margin:calc(min(54vh,29vw)*-.5) 0 0 calc(min(54vh,29vw)*-.276)}#zx-bag img{height:142px!important;border-radius:0!important;box-shadow:none!important;margin:-8px 4px -8px 0;filter:drop-shadow(-5px 4px 0 ${v}) drop-shadow(0 6px 8px rgba(0,0,0,.6))}`) : ''}
#zx-fal .laflar{margin:0 0 30px;max-width:min(40vw,760px)}#zx-fal blockquote{position:relative;margin:0 0 14px;width:fit-content;max-width:100%;text-shadow:none;transform:rotate(-1.2deg)}#zx-fal blockquote+blockquote{margin:26px 0 14px 3vw;transform:rotate(1deg)}#zx-fal blockquote>span{display:block;padding:29px 46px 27px;background:#fff;color:#0a0a0e;text-align:center;text-wrap:balance;font-size:min(33px,2.6vw);line-height:1.14;letter-spacing:.022em;clip-path:polygon(0 11px,34% 4px,100% 0,calc(100% - 13px) 47%,calc(100% - 2px) calc(100% - 7px),52% calc(100% - 2px),14px 100%,6px 58%)}#zx-fal blockquote b{position:absolute;left:20px;top:-10px;z-index:1;padding:5px 15px 6px;background:#0a0a0e;color:#fff;font-size:18px;line-height:1;letter-spacing:.03em;text-transform:uppercase;white-space:nowrap;transform:rotate(-2deg);box-shadow:0 0 0 2px #fff}#zx-fal .laflar{padding-top:10px}#zx-fal.rank blockquote>span{padding:20px 42px}#zx-fal cite{display:block;width:fit-content;padding:4px 12px;background:#0a0a0e;font:inherit;font-size:18px;text-shadow:none}
#zx-fal.rank h1{margin:2px 0 0;font-size:min(9.5vw,17vh);line-height:.86;text-transform:uppercase;color:#fff;text-shadow:5px 5px 0 ${z},9px 9px 0 ${v};transform:rotate(-3deg)}#zx-fal.rank h2{font-size:min(2.6vw,34px);margin:26px 0 0;text-shadow:2px 2px 0 ${z}}#zx-fal .sayi{position:relative;height:min(24vh,220px);width:460px;margin:6px 0 18px}#zx-fal .sayi>*{position:absolute;left:0;top:0;font-size:min(24vh,220px);line-height:1;color:${v};text-shadow:5px 5px 0 #0a0a0e,-2px -2px 0 #fff;transform-origin:30% 50%}#zx-fal .sayi>i{color:#fff}
#zx-bag{position:absolute;right:26px;z-index:12;display:flex;align-items:center;gap:0;cursor:pointer;font:italic 800 14px/1.1 ${F};color:#fff;text-align:left}#zx-bag *{pointer-events:none}#zx-bag img{height:128px;border-radius:5px;transform:rotate(-6deg);z-index:1;box-shadow:-5px 5px 0 ${v},0 8px 16px rgba(0,0,0,.6);transition:transform .16s}#zx-bag:hover img{transform:rotate(3deg) scale(1.08)}#zx-bag>div{margin-left:-16px;padding:15px 34px 15px 34px;background:${yaz(p.zemin, .95)};clip-path:polygon(2% 9%,40% 0,100% 7%,97% 52%,99% 91%,55% 100%,0 93%)}#zx-bag small{display:block;font-size:14px;color:${yaz(kar(p.vurgu, [255, 255, 255], .35), 1)};text-transform:uppercase;white-space:nowrap}#zx-bag small.alt{color:#fff;text-transform:none;font-size:15px}#zx-bag small.max{white-space:normal;max-width:226px;line-height:1.16;text-wrap:balance}#zx-bag strong{display:block;font-size:37px;line-height:.98;margin:2px 0 5px;text-transform:uppercase;text-shadow:3px 3px 0 ${v};white-space:nowrap}#zx-bag p{display:flex;gap:4px;margin:0 0 7px}#zx-bag u{width:13px;height:11px;background:rgba(255,255,255,.2);transform:skewX(-20deg)}#zx-bag u.d{background:${v}}
#zx-fal button{border:0;cursor:pointer;margin-right:14px;padding:14px 30px;background:${v};color:${koyu};font:italic 800 21px/1 ${F};text-transform:uppercase;clip-path:${yirtik(8, 10, 5, 6)}}#zx-fal button.iki{background:#fff;color:#0a0a0e}#zx-fal button:hover{clip-path:${tasan(6)};box-shadow:0 0 0 12px #fff}#zx-fal button.iki:hover{box-shadow:0 0 0 12px ${v}}#zx-fal button:focus-visible,#zx-faldugme:focus-visible,#zx-ses:focus-visible,#zx-var:focus-visible{outline:3px solid #fff;outline-offset:-5px}
#zx-gecis img{position:absolute;left:0;top:0;height:62vh;z-index:3;filter:drop-shadow(-6px 5px 0 ${v}) drop-shadow(3px -2px 0 #fff)}
#zx-gecis q{position:absolute;left:0;top:0;width:4px;height:100vh;background:#fff;transform-origin:50% 0;z-index:2;quotes:none}#zx-gecis q:before,#zx-gecis q:after{content:none}
#zx-takvim{position:fixed;inset:0;z-index:2147483200;pointer-events:none;display:flex;align-items:center;justify-content:center;gap:5.5vw}
#zx-takvim div{display:flex;flex-direction:column;align-items:center;width:13.5vw;filter:drop-shadow(0 8px 10px rgba(0,0,0,.6))}#zx-takvim div:nth-child(3){z-index:2}
#zx-takvim p{margin:0;display:flex;transform:rotate(var(--e))}#zx-takvim p img{height:17vh;margin:0 -.5vw}#zx-takvim div>img{height:9.5vh;margin-top:-2.6vh}
#zx-kar{position:fixed;left:-7vw;right:-7vw;top:33vh;height:calc(34vh - 25px);z-index:2147482950;pointer-events:none;transform:rotate(-4.8deg);clip-path:inset(-70vh -10vw 0 -10vw)}
#zx-kar img{position:absolute;right:11vw;bottom:-7%;height:min(57vh,600px);filter:drop-shadow(-7px 5px 0 ${v}) drop-shadow(3px -2px 0 #fff)}
#zx-kesit.kisili em{margin-right:33vw}
#zx-dugme{position:relative;border:0;cursor:pointer;padding:9px 20px 9px 22px;background:${v};color:${koyu};font:italic 800 17px/1 ${F};text-transform:uppercase;letter-spacing:.04em;clip-path:${yirtik(7, 12, 9, 10)};-webkit-app-region:no-drag}
#zx-dugme:hover{clip-path:${tasan(5)};box-shadow:0 0 0 12px #fff}
#zx-dugme:focus-visible{outline:3px solid #fff;outline-offset:-5px}
html[zx]{background:${z}!important}html[zx] body{background:none!important}
[zx-cam]{background:transparent!important;backdrop-filter:none!important}
[zx-sol]{background:linear-gradient(180deg,${yaz(p.zemin, aktif.solKara ?? .68)},${yaz(p.zemin, (aktif.solKara ?? .68) + .16)})!important;box-shadow:inset -5px 0 0 ${v}}
[zx-nav]{font-family:${F}!important;font-style:italic!important;font-weight:800!important;font-size:22px!important;letter-spacing:.02em;z-index:0}
[zx-nav] *{font:inherit!important}
[zx-nav]:hover,[zx-nav]:hover *,[zx-nav][zx-secili],[zx-nav][zx-secili] *{color:${koyu}!important;text-shadow:none!important}
[zx-nav]:before{clip-path:${yirtik(8, 9, 3, 4)};content:"";position:absolute;inset:-6px -7px;z-index:-1;background:${v};transform:rotate(-1.2deg) scaleX(0);transform-origin:0 50%;transition:transform .16s cubic-bezier(.2,.9,.2,1)}
[zx-nav]:hover:before,[zx-nav][zx-secili]:before{transform:rotate(-1.2deg) scaleX(1)}
[zx-nav]:after,[zx-nav] *:after{display:none!important}
[zx-yer]{position:relative}
[zx-gizle]{opacity:0!important}
html[zx] body{text-shadow:0 1px 2px ${yaz(p.zemin, .9)},0 0 6px ${yaz(p.zemin, .6)}}
[zx-afis]{background:${z}!important}
[zx-satir]{z-index:0;transition:padding .14s,color .1s}
[zx-satir]:before{content:"";position:absolute!important;inset:1px 10px 1px 4px;z-index:-1;background:#fff;clip-path:${yirtik(13, 9, 3, 3.5)};transform:scaleX(0);transform-origin:0 50%;transition:transform .15s cubic-bezier(.2,.9,.2,1)}
[zx-satir]:hover:before{transform:scaleX(1)}
[zx-satir][zx-f="1"]:hover>*{transform:translate(1px,-1px) rotate(.4deg)}
[zx-satir][zx-f="2"]:hover>*{transform:translate(-1px,1px) rotate(-.4deg)}
${[1, 2].map(f => `#zx-dugme[zx-f="${f}"]{clip-path:${yirtik(7, 12, 9, 10)}}[zx-nav][zx-f="${f}"]:before{clip-path:${yirtik(8, 9, 3, 4)}}[zx-satir][zx-f="${f}"]:before{clip-path:${yirtik(13, 9, 3, 3.5)}}[zx-satir][zx-secili][zx-f="${f}"]:after{clip-path:${yirtik(11, 12, 3, 5)}!important}[zx-oyna][zx-f="${f}"]{clip-path:${yirtik(9, 9, 6, 7)}!important}#zx-dugme[zx-f="${f}"]:hover{clip-path:${tasan(5)}}[zx-oyna][zx-f="${f}"]:hover{clip-path:${tasan(7)}!important}`).join('\n')}
[zx-satir]:hover,[zx-satir]:hover *{color:#0a0a0e!important;text-shadow:none!important}
[zx-satir][zx-secili]{background:transparent!important}
[zx-satir][zx-secili]:before{background:${v};transform:scaleX(1)}
[zx-satir][zx-secili]:after{content:"";position:absolute!important;inset:-1px 1px -3px 9px;z-index:-2;background:#fff;clip-path:${yirtik(11, 12, 3, 5)}}
[zx-satir][zx-secili],[zx-satir][zx-secili] *{color:${koyu}!important;font-weight:700;text-shadow:none!important}
[zx-kapak]{transition:transform .18s cubic-bezier(.2,.9,.2,1),box-shadow .18s!important}
[zx-kapak]:hover{transform:scale(1.055) rotate(-1.6deg)!important;box-shadow:9px 9px 0 ${v},12px 12px 0 #fff!important;z-index:5}
[zx-oyna]{clip-path:${yirtik(9, 9, 6, 7)};border-radius:0!important}
[zx-oyna]:hover{clip-path:${tasan(7)}!important;box-shadow:0 0 0 12px #fff!important;transform:none!important;z-index:5}
[zx-oyna],[zx-oyna] *{color:${oy}!important;font-family:${F}!important;font-style:italic!important;font-weight:800!important;text-shadow:none!important}
@media(prefers-reduced-motion:reduce){#zx-gecis,#zx-ark p{display:none}[zx-kapak]:hover{transform:none!important}}
`; };
const okunur = () => { const p = aktif.p; return `[zx-koyu]{color:#0a0a0e!important;text-shadow:none!important}[zx-acik]{color:${yaz(kar(p.soluk, p.yazi, .45), 1)}!important;opacity:1!important}path[zx-koyu],circle[zx-koyu],rect[zx-koyu],polygon[zx-koyu]{fill:#0a0a0e!important}path[zx-acik],circle[zx-acik],rect[zx-acik],polygon[zx-acik]{fill:${yaz(p.yazi, 1)}!important}`; };
const bicim = new CSSStyleSheet(), bicim2 = new CSSStyleSheet();

// ---- sahne parcalari
const sesAyar = a => { sesAcik = !!a; if (!sesAcik) sustur(); if (sesDugme) { sesDugme.textContent = sesAcik ? cv('Ses ayarı', 'Sound') : cv('Ses kapalı', 'Sound off'); } if (sesAcik) cal('tik', .3); };
const el = (t, id, ic) => { const e = D.createElement(t); e.id = id; if (ic) e.innerHTML = ic; D.body.appendChild(e); return e; };
const otekiVar = () => varyasyonlar[(varyasyonlar.indexOf(varyasyon) + 1) % varyasyonlar.length], varYaz = () => { if (!varDugme) return; const j = otekiVar() === 'jojo'; varDugme.innerHTML = dil !== 'tr' ? 'Switch to ' + (j ? 'JoJo' : 'Persona') : j ? '<span lang="en">JoJo</span>\u2019ya geç' : '<span lang="en">Persona</span>\u2019ya geç'; varDugme.title = cv('Öbür kostüm takımına geç', 'Switch to the other costume set'); };
let falDugme, solkat, ozel, ark, dev, gecis, dugme, sesDugme, varDugme, tarih, alt;
function sahne() { ark = el('div', 'zx-ark', '<i></i><i></i><p></p><div id="zx-solkat"></div>'); solkat = ark.lastChild; dev = el('div', 'zx-dev'); ozel = el('div', 'zx-ozel'); gecis = el('div', 'zx-gecis');
  dugme = el('button', 'zx-dugme'); dugme.lang = 'en'; alt = el('div', 'zx-alt'); if (anaMi) { sesDugme = el('button', 'zx-ses'); sesDugme.lang = dil; sesDugme.textContent = cv('Ses ayarı', 'Sound'); sesDugme.setAttribute('aria-expanded', 'false'); sesDugme.onclick = () => sesPaneli(); falDugme = el('button', 'zx-faldugme'); falDugme.lang = dil; falDugme.textContent = cv('Ne oynasam?', 'What to play?'); falDugme.title = cv('Kartlar kütüphanenden bir oyun seçsin', 'Let the cards pick a game from your library'); falDugme.onclick = falBak; falDugme.style.display = arkaVar() ? '' : 'none'; if (varyasyonlar.length > 1) { varDugme = el('button', 'zx-var'); varDugme.lang = dil; varYaz(); varDugme.onclick = () => { const v = otekiVar(), ad = (siralar[v] || []).includes(sonKostum[v]) ? sonKostum[v] : (siralar[v] || [])[0]; if (ad) { giy(ad, true); haberVer({ ad }); } else { varDugme.disabled = true; varDugme.textContent = '...'; haberVer({ varyasyon: v }); } }; alt.append(varDugme); } alt.append(falDugme, sesDugme); tarih = el('div', 'zx-tarih'); tarih.lang = dil; tarih.onclick = () => { if (gece.an) return; const su = aktif.karanlikv ? 22000 : 12000; onizle = Date.now() + su; gece.oynat = true; tarihYaz(); gece.oynat = false; setTimeout(tarihYaz, su + 100); }; } alt.append(dugme); dugme.title = cv('Kostüm değiştir', 'Change costume'); dugme.onclick = () => { const y = sira[(sira.indexOf(aktif.ad) + 1) % sira.length]; haberVer({ ad: y }); giy(y, true); }; }
let efektAd = null;
const TURLER = { baloncuk: ['damla', 'damla', 'leke'], kiymik: ['leke', 'yirtik', 'firca'], cizgi: ['firca', 'firca', 'leke'] };
function parcacik() { const k = ark.children[2], t = aktif.efekt || 'kiymik'; if (efektAd === aktif.ad) return; efektAd = aktif.ad; k.className = 'zx-' + t; k.innerHTML = ''; const v = yaz(aktif.p.vurgu, 1);
  parcalar = []; for (let i = 0; i < (t === 'yok' ? 0 : 5); i++) { const e = D.createElement('s'), tur = (TURLER[t] || TURLER.kiymik)[i % 3], b = tur === 'firca' ? rast(60, 190) : rast(16, 78); e.style.cssText = `width:${b.toFixed(0)}px;height:${b.toFixed(0)}px;opacity:${rast(.25, .62).toFixed(2)}`; e.innerHTML = ciz(tur, i % 4 === 3 ? '#fff' : v); k.append(e); parcalar.push({ e, i, yan: t === 'cizgi', an: null }); } akit(); }
function akit() {                                       // her parcaya kendine ait kivrimli bir yol
  const g = W.innerWidth, h = W.innerHeight; if (sakin()) return;
  for (const p of parcalar) { if (p.an) p.an.cancel(); const n = 7, x = rast(-.05, 1) * g, sal = rast(30, 130), d = rast(-1, 1) * 320, f = rast(0, 6.28), y0 = rast(-.1, .55) * h, kare = [];
    for (let i = 0; i <= n; i++) { const o = i / n, s = Math.sin(o * 11 + f) * sal; kare.push({ transform: p.yan ? `translate(${(-240 + o * (g + 480)).toFixed(0)}px,${(y0 + (1 - o) * h * .6 + s * .6).toFixed(0)}px) rotate(${(-24 + Math.cos(o * 11 + f) * 13).toFixed(1)}deg)` : `translate(${(x + s).toFixed(0)}px,${((1.12 - o * 1.35) * h).toFixed(0)}px) rotate(${(d * o + s * .3).toFixed(0)}deg)` }); }
    const sure = p.yan ? rast(5000, 11000) : rast(9000, 20000); p.an = p.e.animate(kare, { duration: sure, iterations: Infinity, delay: -rast(0, sure) }); }
  uykuAyar();
}
function uykuAyar() { canliAyar(); const u = D.documentElement.hasAttribute('zx-uyu') || D.hidden || oyunSayfasi; if (ark) ark.children[2].style.visibility = oyunSayfasi ? 'hidden' : ''; for (const p of parcalar) if (p.an) u ? p.an.pause() : p.an.play(); }
let parcalar = [], tik = 0;
function saat() {                                       // kagit kenari titremesi: saniyede 10 vurus
  if (kapali || D.hidden || !ark || D.documentElement.hasAttribute('zx-uyu') || sakin()) return; tik++;
  for (const p of parcalar) if ((tik + p.i) % 2 === 0) p.e.classList.toggle('iki');
  if (tik % 2) { const f = String(tik >> 1 & 1 ? 1 : (tik >> 2) % 2 * 2); for (const e of D.querySelectorAll('[zx-secili],[zx-oyna],#zx-dugme,[zx-satir]:hover,[zx-nav]:hover')) e.setAttribute('zx-f', f); }
}
const sakin = () => W.matchMedia('(prefers-reduced-motion:reduce)').matches;
function patlat(x, y, n) { if (sakin()) return; const v = yaz(aktif.p.vurgu, 1), z = yaz(aktif.p.zemin, 1);
  const at = (tur, boy, renk, kare, sure) => { const e = D.createElement('div'); e.className = 'zx-kiy'; e.style.cssText = `left:${x - boy / 2}px;top:${y - boy / 2}px;width:${boy}px;height:${boy}px`; e.innerHTML = ciz(tur, renk); D.body.append(e); e.animate(kare, { duration: sure, easing: 'cubic-bezier(.12,.75,.3,1)' }).onfinish = () => e.remove(); };
  const d = rast(0, 360), m = n > 10 ? 1.7 : 1;
  at('leke', 128 * m, z, [{ transform: `rotate(${d}deg) scale(.2)` }, { transform: `rotate(${d + 14}deg) scale(1.25)`, offset: .3 }, { transform: `rotate(${d + 8}deg) scale(1.1,.9)`, opacity: 1, offset: .7 }, { transform: `rotate(${d + 20}deg) scale(1.3)`, opacity: 0 }], 460);
  at('leke', 98 * m, v, [{ transform: `rotate(${d + 90}deg) scale(.1)` }, { transform: `rotate(${d + 70}deg) scale(1.2,1)`, offset: .3 }, { transform: `rotate(${d + 82}deg) scale(.9,1.1)`, offset: .65 }, { transform: `rotate(${d + 60}deg) scale(0)` }], 430);
  for (let i = 0; i < n; i++) { const a = rast(0, 6.283), u = rast(45, 175) * m, g = a * 57.3, tur = i % 3 ? 'leke' : 'firca'; at(tur, (tur === 'firca' ? rast(46, 120) : rast(12, 44)) * m, i % 3 === 1 ? '#fff' : v, [{ transform: `rotate(${g}deg) scale(.4)` }, { transform: `translate(${Math.cos(a) * u * .8}px,${Math.sin(a) * u * .8}px) rotate(${g + rast(-20, 20)}deg) scale(1.1)`, offset: .45 }, { transform: `translate(${Math.cos(a) * u}px,${Math.sin(a) * u + 26}px) rotate(${g + rast(-40, 40)}deg) scale(0)` }], rast(340, 620)); } }
function kesit(ad) { if (sakin() || kesit.acik) return; kesit.acik = true; setTimeout(() => kesit.acik = false, 2600); cal('oyna', .55); tepki(420); if (aktif.oynav) film(aktif.oynav, aktif.oynaFilm || {}, 'oyna');
  if (aktif.oynaOnce) { const f = el('div', 'zx-flas'); f.animate([{ opacity: 0 }, { opacity: .85, offset: .12 }, { opacity: 0 }], { duration: 420 }).onfinish = () => f.remove(); setTimeout(() => kapali || serit(ad), aktif.oynaOnce); } else serit(ad); }
function serit(ad) { if (D.getElementById('zx-kesit')) return; const k = el('div', 'zx-kesit', '<b></b><b></b><u></u><em></em>'), [,, u, em] = k.children; u.style.backgroundImage = `url(${aktif.ana})`;
  for (const h of ad) { const e = D.createElement('span'); e.textContent = h; e.style.cssText = `--r:${rast(-9, 9).toFixed(1)}deg;--y:${rast(-.1, .1).toFixed(2)}em;--k:${rast(.88, 1.2).toFixed(2)};animation-delay:-${rast(0, .5).toFixed(2)}s`; if (h === ' ') e.style.width = '.28em'; em.append(e); }
  em.style.fontSize = `min(${Math.min(8.5, (aktif.oyna ? 108 : 165) / Math.max(8, ad.length)).toFixed(2)}vw,16vh)`;
  const kis = aktif.oyna, sure = kis || aktif.oynav ? 1850 : 1250;
  if (kis) { const c = el('div', 'zx-kar', '<img>'), g = c.firstChild; g.src = kis; k.classList.add('kisili');
    g.animate([{ transform: 'translate(46vw,8%) rotate(9deg)' }, { transform: 'translate(-3vw,0) rotate(-3deg)', offset: .2 }, { transform: 'translate(0,0) rotate(0)', offset: .27 }, { transform: 'translate(-1.6vw,0) rotate(-1deg)', offset: .84 }, { transform: 'translate(52vw,4%) rotate(7deg)' }], { duration: sure, easing: 'cubic-bezier(.3,.1,.3,1)', fill: 'both' }).onfinish = () => c.remove(); }
  k.animate([{ transform: 'rotate(-9deg) scale(1.2,0)' }, { transform: 'rotate(-3deg) scale(1,1.14)', offset: .1 }, { transform: 'rotate(-5.5deg) scale(1)', offset: .18 }, { transform: 'rotate(-4.5deg) scale(1.02)', offset: .84 }, { transform: 'rotate(-1deg) scale(1.15,0)' }], { duration: sure, easing: 'cubic-bezier(.3,.1,.3,1)' }).onfinish = () => k.remove();
  em.animate([{ transform: 'translateX(65vw) skewX(-30deg)' }, { transform: 'translateX(-1vw) skewX(8deg)', offset: .16 }, { transform: 'translateX(1.5vw) skewX(-4deg)', offset: .24 }, { transform: 'translateX(-2vw) skewX(-6deg)', offset: .82 }, { transform: 'translateX(-95vw) skewX(24deg)' }], { duration: sure, easing: 'cubic-bezier(.3,.1,.3,1)' }); }
// ---- ses: bir kere cozulur, hafizada kalir
let sesci = null, sesAcik = true, sonHover = 0; const cozulmus = new Map();
const calan = {}; let cozucu = null;
function coz(s, ne) { const k = s.ad + ne; if (!cozulmus.has(k)) cozulmus.set(k, (cozucu ||= new OfflineAudioContext(1, 1, 44100)).decodeAudioData(s.ses[ne].slice(0)).then(b => { cozulmus.set(k, b); return b; }, () => null)); return cozulmus.get(k); }
function sesleriHazirla() { if (!anaMi || !aktif) return; clearTimeout(sesleriHazirla.z); const no = sesleriHazirla.no = (sesleriHazirla.no || 0) + 1; sesleriHazirla.z = setTimeout(async () => { const s = aktif, l = Object.keys(s.ses || {}).map(k => [s, k]); for (const x of Object.values(setler)) if (x !== s && x.ses && x.ses.kostum) l.push([x, 'kostum']); for (const [x, k] of l) { if (kapali || no !== sesleriHazirla.no) return; if (cozulmus.has(x.ad + k)) continue; await coz(x, k); await new Promise(c => setTimeout(c, 25)); } }, 700); }   // ilk basista gecikmesin, ama hepsi ayni anda da cozulmesin
const SESLER = [['genel', ['Hepsi', 'Master']], ['tik', ['Tıklama', 'Clicks']], ['gecis', ['Geçişler', 'Transitions']], ['oyna', ['Oyna tuşu', 'Play button']], ['dil', ['Karakterler', 'Characters']], ['kart', ['Fal ve Rank Up', 'Tarot & Rank Up']]], duzey = {}; let yol = null, sesPanel = null;
const sesGrup = ne => /^(gecis|kostum|karanlik)/.test(ne) ? 'gecis' : ne === 'oyna' ? 'oyna' : ne === 'dil' || ne === 'tepki' ? 'dil' : ne === 'kart' || ne === 'bag' ? 'kart' : 'tik', seviye = k => ((duzey[k] ?? 100) / 100) ** 1.6;   // kulaga esit gelsin diye egri
function cikis(ne) {
  if (!yol || yol.c !== sesci) { const son = sesci.createDynamicsCompressor(); son.threshold.value = -3; son.knee.value = 0; son.ratio.value = 20; son.attack.value = .002; son.release.value = .12; son.connect(sesci.destination); yol = { c: sesci, g: {} }; for (const [k] of SESLER) { const g = yol.g[k] = sesci.createGain(); g.gain.value = seviye(k); g.connect(k === 'genel' ? son : yol.g.genel); } }
  return yol.g[sesGrup(ne)]; }
function duzeyAyar(k, v) { duzey[k] = Math.max(0, Math.min(150, Math.round(v))); if (yol && yol.c === sesci) yol.g[k].gain.setTargetAtTime(seviye(k), sesci.currentTime, .02); }
const sesOrnek = k => k === 'gecis' ? cal(Object.keys(aktif.ses || {}).find(x => /^gecis_/.test(x)) || 'kostum', .42) : k === 'oyna' ? cal('oyna', .55) : k === 'dil' ? cal('tepki', .7) : k === 'kart' ? kartSesi('ses_cevir', .6) : cal('tik', .5);
function sesPaneli(ac) {
  if (sesPanel) { const p = sesPanel; sesPanel = null; W.removeEventListener('pointerdown', sesPaneli.dis, true); W.removeEventListener('keydown', sesPaneli.tus, true); p.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(12px)' }], { duration: 110, fill: 'both' }).onfinish = () => p.remove(); if (sesDugme) sesDugme.setAttribute('aria-expanded', 'false'); return; } if (ac === false) return;
  const p = sesPanel = el('div', 'zx-sespanel', `<header><b>${cv('Ses ayarı', 'Sound')}</b><button class="kis"></button></header>${SESLER.map(([k, ad]) => `<label data-k="${k}"><span>${cv(...ad)}</span><input type="range" min="0" max="150" step="5"><output></output></label>`).join('')}<footer><button class="sifir">${cv('Sıfırla', 'Reset')}</button></footer>`); p.lang = dil; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', cv('Ses ayarı', 'Sound'));
  const kis = p.querySelector('.kis'), yaz2 = () => { p.classList.toggle('kapali', !sesAcik); kis.textContent = sesAcik ? cv('Sesi kapat', 'Mute') : cv('Sesi aç', 'Unmute'); p.querySelectorAll('label').forEach(l => { const v = duzey[l.dataset.k] ?? 100, i = l.children[1]; i.value = v; i.style.setProperty('--d', v / 1.5 + '%'); l.children[2].textContent = v; }); }, kaydet = () => haberVer({ sesler: { ...duzey } });
  p.oninput = e => { duzeyAyar(e.target.closest('label').dataset.k, +e.target.value); yaz2(); }; p.onchange = e => { kaydet(); sesOrnek(e.target.closest('label').dataset.k); };
  kis.onclick = () => { sesAyar(!sesAcik); haberVer({ ses: sesAcik ? 1 : 0 }); yaz2(); }; p.querySelector('.sifir').onclick = () => { SESLER.forEach(([k]) => duzeyAyar(k, 100)); kaydet(); yaz2(); cal('tik', .5); };
  yaz2(); const r = sesDugme.getBoundingClientRect(); p.style.bottom = W.innerHeight - r.top + 12 + 'px'; p.style.right = Math.max(12, W.innerWidth - r.right - 60) + 'px'; p.animate([{ opacity: 0, transform: 'translateY(16px) rotate(1deg)' }, { opacity: 1, transform: 'none' }], { duration: 150, easing: 'cubic-bezier(.1,.9,.2,1)' }); sesDugme.setAttribute('aria-expanded', 'true');
  sesPaneli.dis = e => { if (!e.target.closest || !e.target.closest('#zx-sespanel,#zx-ses')) sesPaneli(false); }; sesPaneli.tus = e => { if (e.key === 'Escape') { sesPaneli(false); sesDugme.focus(); } }; W.addEventListener('pointerdown', sesPaneli.dis, true); W.addEventListener('keydown', sesPaneli.tus, true); }
const sesSira = {}, sustur = ne => { for (const k in calan) if ((!ne || k === ne) && calan[k]) { const z = sesci.currentTime; calan[k].g.gain.setTargetAtTime(0, z, .06); calan[k].n.stop(z + .4); calan[k] = null; } };
function sesSec(ne) { const l = Object.keys(aktif.ses).filter(k => k === ne || k.replace(/_\d+$/, '') === ne).sort(), k = aktif.ad + ne; if (l.length < 2) return l[0]; const i = sesSira[k] = ((sesSira[k] ?? -1) + 1) % l.length; return l[i]; }   // ses_tik_1, ses_tik_2...: sirayla
function cal(ne, guc) { if (!sesAcik || !aktif || !aktif.ses || D.hidden) return; const hangi = sesSec(ne); if (!hangi) return;
  try { sesci ||= new AudioContext({ latencyHint: 'interactive' }); if (sesci.state === 'suspended') { sesci.resume(); if (ne === 'hover') return; }
    const s = aktif, oynat = b => { if (!b || kapali) return; const z = sesci.currentTime, o = calan[ne]; if (o) { o.g.gain.setTargetAtTime(0, z, .03); o.n.stop(z + .2); } const n = sesci.createBufferSource(), g = sesci.createGain(); g.gain.value = guc * (s.sesGuc || 1); n.buffer = b; n.connect(g).connect(cikis(ne)); n.start(); calan[ne] = { n, g }; n.onended = () => { if (calan[ne] && calan[ne].n === n) calan[ne] = null; }; };
    const b = coz(s, hangi); b && b.then ? b.then(oynat) : oynat(b); } catch (e) {} }
// ---- karakter sesleri: tarot/ses/<tema>/<kart>_<sira>, bag, max. Sirayla konusur, yenisi eskisini susturur
const dilVar = l => l.map(x => `dil_${aktif.ad}_${x}`).filter(k => ortak[k]);
async function konus(l, bekle, guc) { sustur('dil'); const nobet = konus.no = (konus.no || 0) + 1; l = dilVar(l); if (!l.length || !sesAcik || D.hidden) return; try { sesci ||= new AudioContext({ latencyHint: 'interactive' }); sesci.resume(); if (bekle) await bekleMs(bekle);
  for (const k of l) { if (!cozulmus.has(k)) cozulmus.set(k, await sesci.decodeAudioData(ortak[k].slice(0))); if (nobet !== konus.no || !sesAcik || kapali) return; const n = sesci.createBufferSource(), g = sesci.createGain(); g.gain.value = guc || .8; n.buffer = cozulmus.get(k); n.connect(g).connect(cikis('dil')); n.start(); calan.dil = { n, g }; await new Promise(c => n.onended = c); if (nobet !== konus.no) return; calan.dil = null; await bekleMs(180); } } catch (e) {} }
let tepkiSay = 0; const tepki = b => setTimeout(() => { if (!kapali && !(calan.dil)) cal('tepki', .7); }, b || 0);   // ana karakterin kisa sesi: ses_tepki_1, _2...
const sus = () => { konus.no = (konus.no || 0) + 1; sustur('dil'); sustur('kart'); };
async function kartSesi(ad, guc) { if (!sesAcik || !ortak[ad] || D.hidden) return; try { sesci ||= new AudioContext({ latencyHint: 'interactive' }); if (sesci.state === 'suspended') await Promise.race([sesci.resume(), bekleMs(200)]); const k = 'ortak' + ad; if (!cozulmus.has(k)) cozulmus.set(k, await sesci.decodeAudioData(ortak[ad].slice(0))); sustur('kart'); const n = sesci.createBufferSource(), g = sesci.createGain(); g.gain.value = guc; n.buffer = cozulmus.get(k); n.connect(g).connect(cikis('kart')); n.start(); calan.kart = { n, g }; } catch (e) {} }
// ---- film: sadece oynarken var olur
const hazirFilm = new Map(); let filmde = 0;
function filmAc(url) { const v = D.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = url; return v; }
function filmleriHazirla() {                            // siradaki gecis, oyna ve bir sonraki kostum
  if (!anaMi || !buyuk || !aktif || kapali || sakin()) return; const sonra = setler[sira[(sira.indexOf(aktif.ad) + 1) % sira.length]], g = gecisSec(), l = [g && aktif[g], aktif.oynav, sonra && sonra.kostum, (setler[sonKostum[otekiVar()]] || {}).kostum].filter((x, i, y) => x && y.indexOf(x) === i);
  for (const [u, v] of hazirFilm) if (!l.includes(u)) { v.removeAttribute('src'); v.load(); hazirFilm.delete(u); } const ac = () => { if (kapali || no !== filmleriHazirla.no) return; const u = l.find(x => !hazirFilm.has(x)); if (!u) return; if (!filmde) { const v = filmAc(u); hazirFilm.set(u, v); v.load(); } setTimeout(ac, 480); }; const no = filmleriHazirla.no = (filmleriHazirla.no || 0) + 1; ac(); }
let siradaki = null;
function gecisSec(tuket) {                              // siradaki gecisi simdiden belirler; 'halat' resimli gecis demek
  if (!siradaki || siradaki.ad !== aktif.ad) { const kl = Object.keys(aktif).filter(k => /^gecisv_/.test(k)); if (aktif.gecis) kl.push('halat'); const l = kl.length > 1 ? kl.filter(k => aktif.ad + k !== gecisSec.son) : kl; siradaki = { ad: aktif.ad, k: l[Math.floor(Math.random() * l.length)] || null }; }
  const k = siradaki.k; if (tuket) { gecisSec.son = aktif.ad + k; siradaki = null; } return k === 'halat' && !tuket ? null : k; }
function film(url, ayar, sinif, kapaninca) {
  const v = hazirFilm.get(url) || filmAc(url); hazirFilm.delete(url); filmde++; canliAyar(); let birakildi = false; const birak = () => { if (!birakildi) { birakildi = true; filmde--; canliAyar(); } };
  v.id = 'zx-film-' + sinif; v.className = 'zx-film'; if (ayar.suzgec) v.style.filter = ayar.suzgec; let bitti = false, dendi = false;
  const kapandi = () => { if (!dendi) { dendi = true; kapaninca && kapaninca(); if (kapaninca) birak(); } }, bitir = () => { if (bitti) return; bitti = true; kapandi(); birak(); setTimeout(filmleriHazirla, 350); const tk = D.getElementById('zx-takvim'); if (sinif === 'kostum' && tk && dendi === 2) tk.remove(); v.animate(ayar.cikis === 'sol' ? [{ transform: 'none' }, { transform: 'translateX(-105%)' }] : ayar.cikis === 'buyu' ? [{ transform: 'none', opacity: 1 }, { transform: 'scale(2.1) translateY(12%)', opacity: 0 }] : [{ opacity: 1 }, { opacity: 0 }], { duration: ayar.cikis ? 240 : ayar.solma ? 260 : 60, easing: ayar.cikis ? 'ease-in' : 'linear', fill: 'both' }).onfinish = () => { v.removeAttribute('src'); v.load(); v.remove(); }; };
  v.onplaying = () => { v.onplaying = null; const sn = (v.duration || 2) / v.playbackRate * 1000; setTimeout(kapandi, sn * (ayar.an ?? .3)); setTimeout(bitir, sn + 400); };
  v.onended = v.onerror = bitir; v.onclick = () => { dendi || kapandi(); dendi = 2; bitir(); }; setTimeout(bitir, ayar.enCok || 6500); D.body.append(v); v.playbackRate = ayar.hiz || 1; v.defaultPlaybackRate = ayar.hiz || 1; v.play().catch(bitir); if (ayar.solma) v.animate([{ opacity: 0 }, { opacity: 1 }], 160);
}
const canlilar = {}; let solAcik = 'v';
function canliAyar() {                                  // hareketli resimler yalnizca gorunurken doner
  if (!ark || !aktif) return; const uyku = D.hidden || D.documentElement.hasAttribute('zx-uyu');
  const oz = aktif.ozelv && ozel.className ? aktif.ozelv : null, y = { ana: [ark.children[0], oz || aktif.anav, !oyunSayfasi, oz ? 'center' : aktif.konum], oyun: [ark.children[1], oz || aktif.oyunv, oyunSayfasi, oz ? 'center' : aktif.oyunKonum], sol: [solkat, aktif.solv, solAcik === 'v', aktif.solKonum], sis: [ark, aktif.sis, true, 'center'] };
  for (const ad in y) { const [kap, u, acik, konum] = y[ad]; let v = canlilar[ad];
    if (v && v.dataset.u !== (u || '')) { v.removeAttribute('src'); v.load(); v.remove(); v = canlilar[ad] = null; }
    if (!u || sakin()) continue;
    if (!v) { if (!acik || uyku) continue; const t = performance.now(), kal = Math.max((canliAyar.sakin || 0) - t, (canliAyar.son || -1e9) + 420 - t); if (filmde || kal > 0) { clearTimeout(canliAyar.z); canliAyar.z = setTimeout(() => kapali || canliAyar(), Math.max(80, kal)); continue; } canliAyar.son = t; v = canlilar[ad] = D.createElement('video'); v.className = 'zx-c-' + ad; v.dataset.u = u; v.muted = v.loop = v.playsInline = true; v.src = u; v.style.objectPosition = konum || 'center'; v.onplaying = () => v.classList.add('hazir'); v.onerror = () => v.classList.remove('hazir'); kap.append(v); }
    v.classList.toggle('kapali', !acik); acik && !uyku && !filmde ? v.play().catch(() => {}) : v.pause();
  }
}
// ---- sol pano: oyun sectikce degisir
function solKoy(url, yumusak) { const e = D.createElement('i'); e.style.backgroundImage = `url(${url})`; e.style.backgroundPosition = aktif.solKonum || 'center'; solkat.append(e);
  const bitir = () => [...solkat.querySelectorAll('i')].forEach(x => x !== e && x.remove());
  if (yumusak && !sakin()) e.animate([{ transform: 'translateX(-112%) skewX(-14deg)' }, { transform: 'translateX(3%) skewX(3deg)', offset: .7 }, { transform: 'none' }], { duration: 430, easing: 'cubic-bezier(.2,.8,.2,1)' }).onfinish = bitir; else bitir(); }
function solDegis() { const l = Object.keys(aktif).filter(k => /^sol_\d+$/.test(k)); if (!l.length || !solkat) return; const h = [...l, ...(aktif.solv ? ['v'] : [])].filter(k => k !== solAcik); solAcik = h[Math.floor(Math.random() * h.length)];
  if (solAcik === 'v') [...solkat.querySelectorAll('i')].forEach(x => x.animate([{ transform: 'none' }, { transform: 'translateX(112%) skewX(-12deg)' }], { duration: 320, easing: 'ease-in' }).onfinish = () => x.remove()); else solKoy(aktif[solAcik], true); canliAyar(); }
function solKur() { if (!solkat) return; const l = Object.keys(aktif).filter(k => /^sol_\d+$/.test(k)); solkat.querySelectorAll('i').forEach(x => x.remove()); solAcik = aktif.solv ? 'v' : l.length ? l[0] : 'sol'; solkat.style.cssText = aktif.sol ? `background-image:url(${aktif.sol});background-size:cover;background-position:${aktif.solKonum || 'center'}` : ''; if (solAcik !== 'v') solKoy(aktif[solAcik] || aktif.ana); }
const AY = 29.530588853, evre = t => (((t - Date.UTC(2000, 0, 6, 18, 14)) / 864e5) % AY + AY) % AY;
let havaVeri = null, onayVeri = null, onayId = null, onizle = 0; const onayBekleyen = new Map();
const HAVA = k => k === 0 ? ['gunes', cv('açık', 'clear')] : k <= 2 ? ['parca', cv('parçalı bulutlu', 'partly cloudy')] : k === 3 ? ['bulut', cv('kapalı', 'overcast')] : k <= 48 ? ['sis', cv('sisli', 'foggy')] : k <= 57 ? ['yagmur', cv('çiseliyor', 'drizzling')] : k <= 67 || (k >= 80 && k <= 82) ? ['yagmur', cv('yağmurlu', 'rainy')] : k <= 77 || k === 85 || k === 86 ? ['kar', cv('karlı', 'snowy')] : ['simsek', cv('fırtınalı', 'stormy')];
const BULUT = 'M6 18a4 4 0 0 1 .6-8 5.6 5.6 0 0 1 10.7 1.3A3.5 3.5 0 0 1 17.4 18Z';
const HSVG = { gunes: '<circle cx="12" cy="12" r="5"/><path d="M12 1l1 4h-2zM12 23l1-4h-2zM1 12l4 1v-2zM23 12l-4 1v-2zM4 4l3.5 2.2-1.3 1.3zM20 4l-2.2 3.5-1.3-1.3zM4 20l2.2-3.5 1.3 1.3zM20 20l-3.5-2.2 1.3-1.3z"/>', parca: `<circle cx="16.5" cy="7.5" r="4"/><path fill="#fff" d="${BULUT}"/>`, bulut: `<path fill="#fff" d="${BULUT}"/>`, sis: '<path d="M3 7h15v2H3zM6 11h15v2H6zM3 15h13v2H3z" fill="#fff"/>', yagmur: `<path fill="#fff" d="${BULUT}" transform="translate(0 -4)"/><path d="M7 16l-1.5 5h2zM12 16l-1.5 5h2zM17 16l-1.5 5h2z"/>`, kar: `<path fill="#fff" d="${BULUT}" transform="translate(0 -4)"/><circle cx="7" cy="18" r="1.4"/><circle cx="12" cy="20" r="1.4"/><circle cx="17" cy="18" r="1.4"/>`, simsek: `<path fill="#fff" d="${BULUT}" transform="translate(0 -4)"/><path d="M13 13l-4 6h3l-1 4 5-6h-3z"/>` };
function ozelSaat() {                                   // her oyunun kendi gece hali
  const n = new Date(), s = n.getHours(), dene = Date.now() < onizle, h = aktif.hud || 'ay', yagis = havaVeri && ['yagmur', 'simsek'].includes(HAVA(havaVeri.kod)[0]);
  return h === 'ay' && (dene || s === 0) ? 'karanlik' : h === 'hava' && (dene || (s === 0 && yagis)) ? 'kanal' : h === 'onay' && (dene || (s >= 1 && s < 6)) ? 'uyku' : '';
}
// ---- karanlik saat gecisi: oyundan karanlik.webm (yaninda ses_karanlik.wav). Dosya yoksa eskisi gibi yavasca yesile doner
const gece = { an: false, no: 0, oynat: false };
function geceBitir() { gece.no++; gece.an = false; D.querySelectorAll('#zx-film-karanlik').forEach(e => e.click()); }
function geceBak(z, dene) {                             // ekranda hangi hal gorunsun; gerekiyorsa filmi baslatir
  const acik = ozel.className === 'karanlik'; if (gece.an) return acik ? 'karanlik' : ''; if (!z || !aktif.karanlikv) return z;
  const gun = new Date().toDateString(); if (!gece.oynat && (dene || depo.gece === gun)) return z;
  if (!anaMi || sakin() || D.hidden || !D.hasFocus() || filmde || D.querySelector('#zx-fal,#zx-ru,#zx-kesit')) return z;      // oyundayken cikmasin; Steam'e donunce oynar
  gece.oynat = false; if (!dene) depo.gece = gun; gece.an = true; const no = ++gece.no, bitti = () => { if (no !== gece.no || kapali) return; gece.an = false; ozel.className = 'karanlik'; tarihYaz(); };
  cal('karanlik', .8); film(aktif.karanlikv, { solma: 1, an: .85, enCok: 13000, ...(aktif.karanlikFilm || {}) }, 'karanlik', bitti); return acik ? 'karanlik' : ''; }
function tarihYaz() { if (!tarih || !aktif) return; const n = new Date(), h = aktif.hud || 'ay', gecis_ = h === 'ay', z = gecis_ ? geceBak(ozelSaat(), Date.now() < onizle) : ozelSaat(), v = yaz(aktif.p.vurgu, 1); if (!gecis_ && gece.an) geceBitir(); if (ozel.className !== z) { ozel.className = z; canliAyar(); } let sag = '';
  if (h === 'ay') { const e = evre(n), q = e / AY, x = 9 * Math.cos(q * 6.2832), b = q < .5, kal = Math.round(((AY / 2 - e) % AY + AY) % AY);
    sag = `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="${yaz(aktif.p.zemin, 1)}"/><path fill="${z ? '#b6ff5c' : '#ffe31a'}" d="M12 3A9 9 0 0 ${b ? 1 : 0} 12 21A${Math.max(.01, Math.abs(x)).toFixed(2)} 9 0 0 ${b === (x > 0) ? 0 : 1} 12 3Z"/></svg><span>${z ? cv('Karanlık<br>saat', 'Dark<br>Hour') : kal === 0 || kal === 30 ? cv('Bu gece<br>dolunay', 'Full moon<br>tonight') : cv('Dolunaya<br>' + kal + ' gün', 'Full moon<br>in ' + kal + (kal === 1 ? ' day' : ' days'))}</span>`; }
  else if (h === 'hava') sag = z ? `<svg viewBox="0 0 24 24" fill="${v}">${HSVG.yagmur}</svg><span>${cv('Gece yarısı<br>kanalı', 'Midnight<br>Channel')}</span>` : havaVeri ? `<svg viewBox="0 0 24 24" fill="${v}">${HSVG[HAVA(havaVeri.kod)[0]]}</svg><b class="zx-derece">${Math.round(havaVeri.derece)}°</b><span>${cv('Bugün', 'Today')}<br>${HAVA(havaVeri.kod)[1]}</span><span class="zx-soluk">${cv('Yarın', 'Tomorrow')}<br>${HAVA(havaVeri.yarin)[1]}</span>` : '';
  else if (z) sag = (aktif.gece ? `<img src="${aktif.gece}">` : '') + cv('<em>Bugünlük yeter,<br>hadi uyuyalım!</em>', '<em>Enough for today,<br>let\u2019s go to bed!</em>');
  else if (oyunSayfasi) { const y = onayVeri, bek = y === '...'; sag = `<span>${cv('Bu oyun kalbini<br>çaldı mı?', 'Did this game<br>steal your heart?')}</span><u><s style="width:${typeof y === 'number' ? y : 0}%"></s></u><b class="zx-evet">${bek ? '...' : y == null ? cv('oy yok', 'no votes') : cv('EVET %' + String(y).replace('.', ','), 'YES ' + y + '%')}</b>`; }
  const t = `<b>${n.getDate()}</b><span>${n.toLocaleDateString(cv('tr', 'en-US'), { month: 'long' })}<br>${n.toLocaleDateString(cv('tr', 'en-US'), { weekday: 'long' })}</span>` + sag; if (tarihYaz.son !== t) tarih.innerHTML = tarihYaz.son = t;
  tarih.title = h === 'onay' && !z && oyunSayfasi && onayBilgi ? onayBilgi : ''; }
let onayBilgi = '';
function aktifOyunId() {
  const w = W.innerWidth, solSag = parseFloat(getComputedStyle(D.documentElement).getPropertyValue('--zx-sol')) || 0; let logo = null;
  for (const g of D.images) { const r = g.getBoundingClientRect(); if (!r.width || r.top > 480) continue; const s = g.currentSrc || g.src;
    if (r.width > w * .4 && r.height > 80 && /hero|header/.test(s) && !g.hasAttribute('zx-gizle')) { const id = kimlikten(g); if (id) return id; }
    if (!logo && r.left >= solSag && /logo/.test(s) && !g.closest('#zx-bag,#zx-fal,#zx-ru')) logo = kimlikten(g); }
  if (logo) return logo;
  const sat = D.querySelector('[zx-satir][zx-secili]'), sid = sat && kimlikten(sat.querySelector('img'));
  return sid || (bagEl && /^\d+$/.test(bagEl.dataset.id || '') ? bagEl.dataset.id : null);
}
function onayYorumla(v) {
  if (v && typeof v === 'object') { const y = v.y ?? null, oy = v.oy || 0; return [y, y == null ? cv('Steam inceleme oyu bulunamadı', 'No Steam reviews found') : cv(`Steam incelemeleri: %${String(y).replace('.', ',')} olumlu (${oy.toLocaleString('tr-TR')} oy)`, `Steam reviews: ${y}% positive (${oy.toLocaleString('en-US')} votes)`)]; }
  return [typeof v === 'number' ? v : null, ''];
}
function onayBak() { if ((aktif.hud || '') !== 'onay') return; const onb = depo.onay ||= {}; let y = null, id = null, b = '';
  if (oyunSayfasi) { id = aktifOyunId();
    if (id && id in onb) [y, b] = onayYorumla(onb[id]);
    else if (id) { y = '...'; b = cv('Steam incelemeleri yükleniyor...', 'Loading Steam reviews...'); const son = onayBekleyen.get(id) || 0; if (Date.now() - son > 15000) { onayBekleyen.set(id, Date.now()); haberVer({ onayIstek: id }); } } }
  if (y !== onayVeri || id !== onayId || b !== onayBilgi || onayBak.o !== oyunSayfasi) { onayVeri = y; onayId = id; onayBilgi = b; onayBak.o = oyunSayfasi; tarihYaz(); } }
// ---- fal: kartlar karisir, kutuphaneden bir oyun cikar
const ortak = {}, ARKANA = ["Fool", "Magician", "Priestess", "Empress", "Emperor", "Hierophant", "Lovers", "Chariot", "Justice", "Hermit", "Fortune", "Strength", "Hanged Man", "Death", "Temperance", "Devil", "Tower", "Star", "Moon", "Sun", "Judgement", "World"], LAF = {"mavi": {"1": [["Junpei Iori", "Tray ben? What is that, French?!"]], "3": [["Mitsuru Kirijo", "Good boy. You get a treat."]], "4": [["Akihiko Sanada", "What am I, the chairman?!"]], "5": [["Shinjiro Aragaki", "Are you into this sort of thing?!? That's fine, but..."]], "6": [["Junpei Iori", "This is a tough case, even for Junpei Iori, Ace Detective."], ["Yukari Takeba", "Ace Detective? More like Stupei, Ace Defective."]], "7": [["Aigis", "Commencing ignore mode."]], "11": [["Koromaru", "Woof, woof!"]], "15": [["Tanaka", "I'll upload your picture to a dating site for ex-convicts."]], "16": [["Mutatsu", "I guess that sounds funny comin' from an alcohol-drinkin', cigar-smokin' monk, eh?"]], "18": [["Nozomi Suemitsu", "We eat! Our belly grows!"]], "21": [["Fuuka Yamagishi", "What do you think Christmas is about?"], ["Makoto Yuki", "Consumerism."]]}, "sari": {"0": [["Yu Narukami", "I'm sexier when I'm soaked."]], "1": [["Yosuke Hanamura", "Is there an HR department I can report you to?"]], "2": [["Yukiko Amagi", "Go! Go! Yaso-High! Go! To! Hell!"]], "4": [["Kanji Tatsumi", "Holy shit, the wardrobe malfunction was mine!"]], "6": [["Rise Kujikawa", "You dumb bear, that's my line!"]], "7": [["Chie Satonaka", "Dude, I was sitting right next to you! I even talked to you!"]], "8": [["Nanako Dojima", "Every day's great at your Junes!"]], "10": [["Naoto Shirogane", "Sorry, Teddie. Only people have human rights."]], "17": [["Teddie", "I gotta pee."]]}, "kirmizi": {"0": [["Igor", "Your rehabilitation will soon begin."]], "1": [["Morgana", "It's almost scary how good I am!"]], "3": [["Haru Okumura", "Give us back our tears!"]], "4": [["Yusuke Kitagawa", "This is prepawsterous! ...or something like that."]], "5": [["Sojiro Sakura", "A teacher and her student... So this sort of thing really does happen, huh?"]], "6": [["Ann Takamaki", "We're gonna die! We're so gonna die!"]], "7": [["Ryuji Sakamoto", "I think I cracked my ass..."]], "8": [["Goro Akechi", "I can't believe you actually did that."]], "9": [["Futaba Sakura", "Ugh, go to hell, Inari."]], "11": [["Justine", "Are you not ashamed, Caroline?"], ["Caroline", "My heart can't take this!"]], "12": [["Munehisa Iwai", "...with good prices for a punk like you."]], "13": [["Tae Takemi", "But maybe it was just what my careless little guinea pig deserved, huh?"]], "14": [["Sadayo Kawakami", "Wait, laundry!? Did you really have to call me for that?"]], "16": [["Shinya Oda", "Who is this guy? Your friend?"]], "19": [["Toranosuke Yoshida", "The highlight, though, was your yelling."]], "20": [["Sae Niijima", "It's hard to believe that a student could manage this alone."]]}}, ROMA = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI'];
const bekleMs = t => new Promise(c => setTimeout(c, t)), sonFal = [];
function izgara() { let e = D.querySelector('[zx-sol] [zx-satir]'); while (e && e !== D.body) { const o = getComputedStyle(e).overflowY; if (/auto|scroll/.test(o) && e.scrollHeight >= e.clientHeight) return e; e = e.parentElement; } return null; }
function satirlar(g) { const u = g.getBoundingClientRect(), l = []; for (const i of g.querySelectorAll('img')) { let e = i; while (e.parentElement && e.parentElement !== g && (e.getBoundingClientRect().width < u.width * .55 || getComputedStyle(e).cursor !== 'pointer')) e = e.parentElement; const r = e.getBoundingClientRect(), ad = e.textContent.trim(); if (ad && r.height > 16 && r.height < 46) l.push({ ad, e, id: kimlikten(i) || ad, y: g.scrollTop + r.top - u.top }); } return l; }
const kimlikten = g => { const m = g && (g.currentSrc || g.src || '').match(/(?:assets|customimages|librarycache|apps)\/(\d{2,9})(?=[\/_.]|p\.)/); return m ? m[1] : null; };
const OZEL = { 1113000: 0, 1687950: 1, 2161700: 21 };          // P4G, P5R, P3R kendi kartlarina
function arkanaBul(id) { if (id in OZEL) return OZEL[id]; let h = 2166136261; for (const c of String(id)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return (h >>> 0) % 22; }   // her oyunun karti hep ayni
const yazi = t => { const e = D.createElement('i'); e.textContent = t; return e.innerHTML; };
const maxSoz = (k, n) => (aktif[k] || 'Thou hast established a genuine bond...').replace('{}', arkAd(n));
const arkAd = n => (aktif.arkanaAd || {})[n] || ARKANA[n];
const kartRes = n => ortak[`kart_${aktif.ad}_${n}`] || ortak[`kart_${varyasyon}_${n}`] || ortak['k' + n], kartArka = () => ortak[`kart_${aktif.ad}_arka`] || ortak[`kart_${varyasyon}_arka`] || ortak.arka, arkaVar = () => !!(ortak.arka || ortak[`kart_${varyasyon}_arka`] || (aktif && ortak[`kart_${aktif.ad}_arka`]));   // her temanin/varyasyonun kendi destesi, yoksa ortak deste
const lafi = n => ((ortak.laflar || {})[aktif.ad] || {})[n] || (LAF[aktif.ad] || {})[n] || [[aktif.kahraman || '', aktif.bagSoz || 'I am thou, thou art I...']];
const sonLaf = {};
function lafSec(n, sesli) { n = kisiNo(n);                                   // sesli replikler ve eski yazilar arasindan, ust uste ayni gelmesin
  const t = aktif.ad, l = ortak.laflar || {}, yazili = (l[t] || {})[n] || (LAF[t] || {})[n], sv = (l.sesli || {})[t] || {}, m = sv[n] ? n : yazili ? null : [21, 1].find(x => sv[x]);
  let h = [...(m != null ? sv[m] : []).map(x => ({ l: [[x.kim, x.en]], s: [x.ses] })), ...(yazili && !(sesli && m != null && sv[m]) ? [{ l: yazili, s: [n + '_t'] }] : [])]; if (!h.length) h = [{ l: lafi(n), s: [n + '_t'] }];
  const k = t + n, y = h.length > 1 ? h.filter(x => x.l[0][1] !== sonLaf[k]) : h, c = y[Math.floor(Math.random() * y.length)]; sonLaf[k] = c.l[0][1]; return c; }
const sozler = l => '<div class="laflar">' + l.map(([kim, laf]) => `<blockquote lang="en">${kim ? `<b>${yazi(kim)}</b>` : ''}<span>${yazi(laf)}</span></blockquote>`).join('') + '</div>';
function sar(k) { for (const e of k.querySelectorAll('blockquote>span')) { e.style.width = ''; const r = D.createRange(), cs = getComputedStyle(e); r.selectNodeContents(e); const q = [...r.getClientRects()]; if (!q.length) continue; const o = e.parentElement.style; o.transform = 'none'; const l = [...r.getClientRects()]; o.transform = ''; e.style.boxSizing = 'border-box'; e.style.width = Math.ceil(Math.max(...l.map(x => x.right)) - Math.min(...l.map(x => x.left)) + parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight) + 2) + 'px'; } }   // kutu yaziya tam otursun
const kisiNo = n => { if (ortak[`kisi_${aktif.ad}_${n}`]) return n; const l = []; for (let i = 0; i < 40; i++) if (ortak[`kisi_${aktif.ad}_${i}`]) l.push(i); return l.length ? l[n % l.length] : n; };   // kadro 22 kisi degilse kartlar kadroya dagilir
const kisiVar = n => ortak[`kisi_${aktif.ad}_${kisiNo(n)}`] || ortak[`kisi_${aktif.ad}_21`] || ortak[`kisi_${aktif.ad}_1`];                       // portre yoksa temanin kahramani
function kisiKoy(k, n) { k.querySelectorAll('.kisi').forEach(e => e.remove()); const y = kisiVar(n); k.classList.toggle('kisili', !!y); if (!y) return; const e = D.createElement('img'); e.className = 'kisi'; e.src = y; k.prepend(e); e.animate([{ transform: 'translateX(38vw) rotate(5deg)', opacity: 0 }, { transform: 'translateX(-1.5vw) rotate(-1deg)', opacity: 1, offset: .7 }, { transform: 'none', opacity: 1 }], { duration: 460, easing: 'cubic-bezier(.2,.9,.3,1)' }); }
function boyaKart(e, n, tur) { kartSesi('ses_cevir', .6); return e.animate([{ transform: 'scale(1) rotateY(0)' }, { transform: 'scale(1.2) rotateY(90deg)' }], { duration: 170, easing: 'ease-in', fill: 'both' }).finished.then(() => { e.src = kartRes(n); e.classList.add('acik'); e.animate([{ transform: 'scale(1.2) rotateY(-90deg)' }, { transform: 'scale(1.22) rotateY(12deg) rotate(-5deg)', offset: .6 }, { transform: 'scale(1.12) rotate(-3deg)' }], { duration: 420, easing: 'ease-out', fill: 'both' }); const r = e.parentElement.getBoundingClientRect(); patlat(r.left + r.width / 2, r.top + r.height / 2, 18); }); }

// ---- bag seviyesi: oynadikca 1'den 10'a
const ESIK = [0, 1, 3, 6, 10, 18, 30, 50, 80, 120]; let baglar = {}, bagEl = null, bagSure = null, bagAday = '';
const rutbe = s => s ? ESIK.filter(x => s >= x).length : 0;
function saatOku(t) { t = t.toLowerCase(); if (/dakikadan|less than/.test(t)) return .01; const m = t.match(/\d[\d.,]*/); if (!m) return null; let q = m[0].replace(/[.,]$/, ''); q = /^\d{1,3}(\.\d{3})+(,\d+)?$/.test(q) ? q.replace(/\./g, '').replace(',', '.') : /^\d{1,3}(,\d{3})+(\.\d+)?$/.test(q) ? q.replace(/,/g, '') : q.replace(',', '.'); return /dakika|\bdk|min/.test(t) ? q / 60 : /saat|\bsa\b|hour|hr/.test(t) ? +q : null; }
function sureBul(kap) {                                 // "Oynama Suresi" basliginin yanindaki deger
  const g = D.createTreeWalker(kap, NodeFilter.SHOW_TEXT); let say = 0;
  for (let t = g.nextNode(); t && say++ < 4000; t = g.nextNode()) { const y = t.data.trim(); if (y.length > 16 || !/^(oynama süresi|play ?t[iı]me)$/.test(y.toLocaleLowerCase('tr'))) continue; let e = t.parentElement; if (!e || !e.offsetWidth || e.closest('#zx-bag')) continue;
    for (let i = 0; i < 3 && e; i++, e = e.parentElement) { const d = e.textContent.replace(y, '').trim(); if (d) { const s = d.length < 40 ? saatOku(d) : null; if (s != null) return s; break; } } }
  return 0; }
function bagBak() {
  if (!anaMi || !arkaVar()) return; const w = W.innerWidth; let g = null;
  if (oyunSayfasi) for (const x of D.images) { const r = x.getBoundingClientRect(); if (r.width > w * .4 && r.height > 80 && /hero|header/.test(x.currentSrc || x.src) && !x.hasAttribute('zx-gizle')) { g = x; break; } }
  if (!g) { if (bagEl) { bagEl.remove(); bagEl = null; } bagAday = ''; return; }
  const gr = g.getBoundingClientRect(); let kap = g.parentElement; while (kap && kap !== D.body && kap.getBoundingClientRect().height < gr.height + 90) kap = kap.parentElement; if (!kap || kap === D.body || kap.querySelector('[zx-sol]')) return;
  const sat = D.querySelector('[zx-satir][zx-secili]'), id = kimlikten(g) || (sat && (kimlikten(sat.querySelector('img')) || sat.textContent.trim())); if (!id) return;
  const sure = sureBul(kap), ad = (sat && sat.textContent.trim()) || '', aday = id + '|' + sure; if (aday !== bagAday) { bagAday = aday; clearTimeout(bagBak.z); bagBak.z = setTimeout(() => { if (!kapali) bagBak(); }, 700); if (bagEl && bagEl.dataset.id !== String(id)) { bagEl.remove(); bagEl = null; } bagBak.an = Date.now(); return; }
  if (Date.now() - bagBak.an < 650) return;             // sayfa otursun, eski oyunun suresi yeniye yazilmasin
  const r = rutbe(sure), n = arkanaBul(id), eski = baglar[id]; bagSure = sure;
  if (!bagEl || !bagEl.isConnected || bagEl.parentElement !== kap) { if (bagEl) bagEl.remove(); bagEl = D.createElement('div'); bagEl.id = 'zx-bag'; bagEl.lang = dil; if (getComputedStyle(kap).position === 'static') kap.setAttribute('zx-yer', ''); kap.append(bagEl); bagEl.style.top = Math.round(gr.top - kap.getBoundingClientRect().top + gr.height - 156) + 'px'; bagEl.animate([{ transform: 'translateX(120%) rotate(6deg)' }, { transform: 'translateX(-3%) rotate(-2deg)', offset: .75 }, { transform: 'none' }], { duration: 380, easing: 'ease-out' }); }
  const imza = [id, r, Math.round(sure * 10), aktif.ad].join(); if (bagEl.dataset.imza !== imza) { bagEl.dataset.imza = imza; bagEl.dataset.id = id; const kal = r && r < 10 ? ESIK[r] - sure : 0, sayi = kal >= 1 ? Math.ceil(kal - .001) : Math.max(1, Math.ceil(kal * 60 - .01)), sa = sayi + (kal >= 1 ? cv(' saat', sayi === 1 ? ' hour' : ' hours') : cv(' dakika', sayi === 1 ? ' minute' : ' minutes'));
    bagEl.innerHTML = `<img src="${kartRes(n)}"><div><small><span lang="en">${aktif.bagAd || 'Social Link'} · ${arkAd(n)}</span></small><strong lang="en">${r ? 'Rank ' + (r === 10 ? 'Max' : r) : 'Unawakened'}</strong><p>${Array.from({ length: 10 }, (_, i) => `<u class="${i < r ? 'd' : ''}"></u>`).join('')}</p><small class="alt${r === 10 ? ' max' : ''}">${r === 10 ? `<span lang="en">${yazi(maxSoz('maxKart', n))}</span>` : r ? cv(`Rank ${r + 1} için ${sa} daha`, `${sa} to Rank ${r + 1}`) : `<span lang="en">${yazi(aktif.bagSoz || 'I am thou, thou art I...')}</span>`}</small></div>`;
    bagEl.title = r ? cv('Tıkla: Rank Up sahnesini oynat', 'Click: play the Rank Up scene') : ''; bagEl.onclick = e => { e.stopPropagation(); if (r) rankAtla(n, Math.max(0, r - 1), r, ad); }; }
  if (eski !== r) { baglar[id] = r; haberVer({ bag: { ...baglar } }); if (eski !== undefined && r > eski) rankAtla(n, eski, r, ad); }
}
// ---- anlik oyuncu sayisi: Oynama Suresi'nin yanina, Steam'in kendi kutusuyla ayni bicimde
const OYET = [/^(oynama süresi|play ?t[iı]me)$/, /^(son oynama|last played)$/, /^(gerekli alan|disk alanı|space requ[iı]red|s[iı]ze on d[iı]sk)$/], KISI = '<svg viewBox="0 0 24 24" width="26" height="26" fill="currentColor"><circle cx="8.5" cy="7.5" r="4"/><path d="M1 20c0-4.4 3.2-7 7.5-7s7.5 2.6 7.5 7z"/><path d="M15 3.8a4 4 0 0 1 0 7.4 6 6 0 0 0 0-7.4zM17.8 20H23c0-3.9-2.3-6.3-5.9-6.9 1.4 1.7 1.1 4.3.7 6.9z"/></svg>';
function oyuncuSil() { D.querySelectorAll('.zx-oyuncu').forEach(e => e.remove()); }
function oyuncuBak() {
  const id = oyunSayfasi && bagEl && bagEl.isConnected && /^\d+$/.test(bagEl.dataset.id || '') ? bagEl.dataset.id : null; if (!id) { oyuncuSil(); return; }
  const onb = depo.oyuncu ||= {}, k = onb[id] ||= { n: null, t: 0 }, simdi = Date.now(); if (!D.hidden && simdi > k.t) { k.t = simdi + 60000; haberVer({ oyuncuIstek: id }); }
  if (k.n == null) { oyuncuSil(); return; }
  const g = D.createTreeWalker(bagEl.parentElement, NodeFilter.SHOW_TEXT), bul = [[], [], []]; let say = 0;
  for (let t = g.nextNode(); t && say++ < 4000; t = g.nextNode()) { const y = t.data.trim(); if (y.length < 8 || y.length > 16) continue; const i = OYET.findIndex(r => r.test(y.toLocaleLowerCase('tr'))), e = t.parentElement; if (i >= 0 && e.offsetWidth && !e.closest('#zx-bag,.zx-oyuncu')) bul[i].push([e, y]); }
  const kalan = new Set(D.querySelectorAll('.zx-oyuncu')), yazi_ = k.n.toLocaleString(cv('tr-TR', 'en-US'));
  for (const [bas, y] of bul.find(l => l.length) || []) {
    const ic = bas.parentElement, deger = bas.nextElementSibling, kutu = ic && ic.parentElement; if (!deger || !kutu) continue; let yer = kutu; if (/tool-tip/.test(kutu.parentElement.className)) yer = kutu.parentElement;
    let e = yer.nextElementSibling; if (!e || !e.classList.contains('zx-oyuncu')) {
      const bos = x => { const c = x.cloneNode(false); c.removeAttribute('id'); c.removeAttribute('style'); return c; }, a = bos(bas), b = bos(deger), i = bos(ic), re = ic.previousElementSibling; e = bos(kutu); e.classList.add('zx-oyuncu');
      a.textContent = cv('Anlık Oyuncu', 'Players Now'); if (y === y.toLocaleUpperCase('tr')) a.textContent = a.textContent.toLocaleUpperCase(dil); i.append(a, b); if (re && re.querySelector('svg')) { const r = bos(re); r.innerHTML = KISI; e.append(r); } e.append(i); yer.after(e); }
    kalan.delete(e); const b = e.lastElementChild.lastElementChild; if (b.textContent !== yazi_) b.textContent = yazi_;
    const p = e.parentElement.getBoundingClientRect(), en = Math.round(p.width) + '|' + yazi_.length; if (e.dataset.en !== en) { e.dataset.en = en; e.style.display = ''; const r = e.getBoundingClientRect(); if (r.right > p.right + 1 || r.top > yer.getBoundingClientRect().top + 12) e.style.display = 'none'; }   // dar pencerede sigmiyorsa hic gorunmesin
  }
  kalan.forEach(e => e.remove());
}
// ---- oyunlarin kendi Rank Up sahnesi. Film kartin ustunde durur; kartin yeri delik, alttan o oyunun kendi karti gorunur
function dortgen(e, w, h, q) {                          // w x h kutuyu dort koseye oturtan matrix3d
  const [x0, y0, x1, y1, x2, y2, x3, y3] = q, dx1 = x1 - x2, dx2 = x3 - x2, sx = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, sy = y0 - y1 + y2 - y3, b = dx1 * dy2 - dx2 * dy1 || 1e-6, g = (sx * dy2 - dx2 * sy) / b, k = (dx1 * sy - sx * dy1) / b;
  e.style.transform = `matrix3d(${[(x1 - x0 + g * x1) / w, (y1 - y0 + g * y1) / w, 0, g / w, (x3 - x0 + k * x3) / h, (y3 - y0 + k * y3) / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1].map(v => +v.toFixed(9)).join()})`; }
const RKCSS = `#zx-ru{position:fixed;inset:0;z-index:2147483300;overflow:hidden;cursor:pointer;color:#fff}#zx-ru .s{position:absolute;left:50%;top:50%;width:1600px;height:900px;margin:-450px 0 0 -800px}#zx-ru .s>*{position:absolute;left:0;top:0;white-space:nowrap;line-height:1;transform-origin:0 0}#zx-ru video{width:1600px;height:900px}#zx-ru .k{visibility:hidden;will-change:transform}#zx-ru b,#zx-ru i,#zx-ru em{font-style:normal;font-weight:400}
#zx-ru.p3{background:#04061a}#zx-ru.p3 .no{font:400 440px zxrkfont_archivo,"Arial Black",Arial;letter-spacing:-.07em}#zx-ru.p3 .rk{font:700 52px Arial,Helvetica,sans-serif;letter-spacing:-.04em}#zx-ru.p3 .ar{font:400 128px zxrkfont_belleza,Candara,sans-serif;letter-spacing:-.03em}#zx-ru.p3 .ad{width:900px;height:78px;background:linear-gradient(90deg,transparent,rgba(1,2,14,.94) 12% 62%,transparent)}#zx-ru.p3 .ad span{position:absolute;left:205px;top:17px;font:400 42px/1.05 zxrkfont_belleza,Candara,sans-serif;transform-origin:0 50%}#zx-ru.p3 .ad span:first-letter{color:#3fd0ee}#zx-ru.p3 .mx{font:400 215px zxrkfont_archivo,"Arial Black",Arial;font-style:italic;letter-spacing:-.06em;background:linear-gradient(100deg,#1457ff,#35c3ff);-webkit-background-clip:text;color:transparent;text-shadow:none}#zx-ru.p3 .sz{font:400 32px zxrkfont_belleza,Candara,sans-serif;color:#dcecff;white-space:normal!important;width:640px;line-height:1.15!important}
#zx-ru.p5{background:#000}#zx-ru.p5 .no,#zx-ru.p5 .ar{font:italic 900 300px FFF;color:#ffff3a}#zx-ru.p5 .ar{font-style:normal}#zx-ru.p5 .ad{font:700 40px zxrkfont_belleza,Candara,sans-serif;-webkit-text-stroke:.8px #fff}#zx-ru.p5 .ab{font:700 32px zxrkfont_belleza,Candara,sans-serif;color:#ffff8c;-webkit-text-stroke:.5px #ffff8c}#zx-ru.p5 .ac{font:400 30px/1.12 zxrkfont_belleza,Candara,sans-serif;white-space:normal!important;width:560px;-webkit-text-stroke:.4px #fff}#zx-ru.p5 .yl{width:22px;height:22px;background:#4a4a4a;clip-path:polygon(50% 0,62% 35%,100% 35%,69% 57%,81% 95%,50% 72%,19% 95%,31% 57%,0 35%,38% 35%)}#zx-ru.p5 .yl.d{background:#ffff3a}
#zx-ru.p4{background:rgba(6,5,0,.62)}#zx-ru.p4 .bn{width:2200px;height:43px;margin-left:-300px;background:#f9a10a;box-shadow:inset 0 5px 0 #fffbd0,inset 0 -5px 0 #fffbd0}#zx-ru.p4 .st{width:2200px;height:60px;margin-left:-300px;background:rgba(8,7,10,.82)}#zx-ru.p4 .rk{font:400 40px zxrkfont_archivo,Arial;transform:scale(1.25,1)}#zx-ru.p4 .no{font:italic 900 78px FFF;color:#f07800;-webkit-text-stroke:9px #fff;paint-order:stroke fill}#zx-ru.p4 .ar{font:700 34px "Arial Narrow",Arial,sans-serif}#zx-ru.p4 .ad{font:400 38px zxrkfont_belleza,Candara,sans-serif;letter-spacing:.04em}#zx-ru.p4 .sg{width:57px;height:17px;border-radius:5px;background:#de6a05}#zx-ru.p4 .sg.d{background:#fff}`;
async function rankFilm(n, yeni, ad, c) {
  const url = x => ortak[`rk_${aktif.ad}_${x}`], k = el('div', 'zx-ru', '<div class="s"></div>'), s = k.lastChild, st0 = new CSSStyleSheet(), tam = yeni === 10; st0.replaceSync(RKCSS.replace(/FFF/g, `'zxfont','Bahnschrift Condensed','Arial Narrow',Impact,sans-serif`)); D.adoptedStyleSheets = [...D.adoptedStyleSheets, st0]; k.className = c.tur; k.lang = 'en'; s.style.transform = `scale(${Math.max(W.innerWidth / 1600, W.innerHeight / 900)})`;
  const ko = (cl, x, y, ic) => { const e = D.createElement('div'); e.className = cl; e.style.left = x + 'px'; e.style.top = y + 'px'; if (ic instanceof Node) e.append(ic); else if (ic != null) e.textContent = ic; s.append(e); return e; }, sprite = (x, r) => { const e = D.createElement('img'); e.src = url(x); e.style.cssText = `left:${r[0]}px;top:${r[1]}px;width:${r[2]}px;height:${r[3]}px;transform-origin:50% 50%`; s.append(e); return e; };
  const kw = 400, kh = c.tur === 'p5' ? 726 : 564, kart = D.createElement('img'); kart.className = 'k'; kart.src = kartRes(n); kart.style.width = kw + 'px'; kart.style.height = kh + 'px'; dortgen(kart, kw, kh, c.kart[0].slice(1)); s.append(kart);
  const v = filmAc(url('film')); filmde++; canliAyar(); let bitti = false, cikis; const anim = [], g = (e, f, ms, d, o) => { const a = e.animate(f, { duration: ms, delay: d, easing: 'cubic-bezier(.1,.9,.2,1)', fill: 'both', ...o }); a.pause(); anim.push(a); return e; }, gel = (e, d) => g(e, [{ opacity: 0 }, { opacity: 1 }], 70, d);
  const sig = (e, en) => { const w = e.offsetWidth; if (w > en) { const t = e.style.transform; e.style.transform = `${t} scaleX(${(en / w).toFixed(3)})`; } return e; };
  const kapat = () => { if (bitti) return; bitti = true; clearTimeout(cikis); sus(); k.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, fill: 'both' }).onfinish = () => { v.removeAttribute('src'); v.load(); k.remove(); D.adoptedStyleSheets = D.adoptedStyleSheets.filter(x => x !== st0); filmde--; canliAyar(); }; }; k.onclick = kapat; let son = 5400;
  if (c.tur === 'p3') {
    s.append(v); c.yildiz.slice(0, yeni).forEach((r, i) => g(sprite('yildiz', r), [{ opacity: 0, transform: 'scale(3.4) rotate(50deg)' }, { opacity: 1, transform: 'none' }], 260, 3000 + i * (tam ? 60 : 85)));
    if (tam) g(ko('mx', 1085, 540, 'MAX'), [{ opacity: 0, translate: '260px 0' }, { opacity: .9, translate: '0 0' }], 260, 3750);
    const ru = sprite('rankup', c.rankup); g(ru, [{ opacity: 0, translate: '-560px 0' }, { opacity: 1, translate: '-30px 0', offset: .16 }, { opacity: 1, translate: '14px 0', offset: .9 }, { opacity: 0, translate: '40px 0' }], 1330, 1370, { easing: 'linear' });
    const y = [[ko('ad', 690, 693, (() => { const p = D.createElement('span'); p.textContent = ad; return p; })()), 0], [ko('rk', 902, 512, 'RANK'), 0], [ko('ar', 900, 562, arkAd(n)), 0], [ko('no', tam ? 552 : yeni === 1 ? 610 : 578, 418, String(yeni)), -40]]; if (tam) y[3][0].style.transform = 'scaleX(.66)'; for (const [e, d] of y) g(e, [{ opacity: 0, translate: '-260px 0' }, { opacity: 1, translate: '0 0' }], 230, 2650 + d);
    sig(y[0][0].firstChild, 560); sig(y[2][0], 640); if (tam) g(ko('sz', 900, 786, maxSoz('maxSoz', n)), [{ opacity: 0 }, { opacity: 1 }], 500, 4000);
  } else if (c.tur === 'p5') {
    s.append(v); const e = ko('ad', 622, 457, ad); sig(e, 285); e.style.transform = 'rotate(-26.5deg) skewX(-8deg) ' + e.style.transform; gel(e, 1560); const f = ko('ar', 766, 474, arkAd(n)); f.style.fontSize = '92px'; sig(f, 86); f.style.transform = 'skewY(-11deg) ' + f.style.transform; gel(f, 1560);
    for (let i = 0; i < 10; i++) { const t = ko('yl' + (i < yeni ? ' d' : ''), 778 + i * 22.6, 577 - i * 5.1); gel(t, 1560); if (i < yeni) g(t, [{ scale: 1 }, { scale: 2 }, { scale: 1 }], 260, 3450 + i * 70, { fill: 'none', easing: 'ease-out' }); }
    const no = ko('no', tam ? 1002 : 1014, tam ? 352 : 316, String(yeni)); if (tam) no.style.fontSize = '250px'; sig(no, tam ? 128 : 134); no.style.transform = 'skewY(-9deg) ' + no.style.transform; gel(no, 1560); if (tam) { const m = ko('no', 1118, 470, 'MAX'); m.style.fontSize = '70px'; m.style.transform = 'skewY(-9deg)'; gel(m, 1560); }
    const kal = tam ? 0 : ESIK[yeni] - bagSure, sa = kal >= 1 ? `${Math.ceil(kal - .001)} more hours` : `${Math.max(1, Math.ceil(kal * 60 - .01))} more minutes`, a = ko('ab', 868, 612, tam ? 'Rank Max' : `Rank ${yeni + 1}`), b = ko('ac', 868, 654, tam ? maxSoz('maxSoz', n) : kal > 0 ? `Play ${sa} to reach the next rank.` : aktif.bagSoz || ''); a.style.transform = 'rotate(-2deg)'; gel(a, 1560); gel(b, 1560);
    const ru = sprite('rankup', [917, 286, 381, 281]); g(ru, [{ transform: 'translate(-60px,-15px) scale(1.95)' }, { transform: 'none' }], 110, 2040, { easing: 'ease-in' }); g(ru, [{ opacity: 0 }, { opacity: 1, offset: .001 }, { opacity: 1, offset: .92 }, { opacity: 0 }], 1340, 2040, { easing: 'linear' });
  } else {
    g(ko('bn', 0, 738), [{ transform: 'translateX(-2000px)' }, { transform: 'none' }], 200, 60); const st = ko('st', 0, 781); g(st, [{ transform: 'translateX(2000px)' }, { transform: 'none' }], 260, 640); s.append(v);
    c.harf.forEach((r, i) => g(sprite('harf' + i, r), [{ opacity: 0, translate: '0 40px' }, { opacity: 1, translate: '0 -105px', offset: .3 }, { opacity: 1, translate: '0 0', offset: .62 }, { translate: '0 -34px', offset: .8 }, { opacity: 1, translate: '0 0' }], 620, 430 + i * 90, { easing: 'ease-out' }));
    gel(ko('rk', 386, 742, 'Rank'), 760); const no = ko('no', tam ? 527 : 532, tam ? 716 : 690, tam ? 'Max' : String(yeni)); if (tam) no.style.fontSize = '54px'; g(no, [{ opacity: 0, scale: 2.6 }, { opacity: 1, scale: 1 }], 200, 1250); for (let i = 0; i < 10; i++) { const x = 640 + i * 66.8; gel(ko('sg', x, 751), 760); if (i < yeni) g(ko('sg d', x, 751), [{ opacity: 0, translate: '700px 0' }, { opacity: 1, translate: '0 0' }], 240, 900 + i * 45); }
    const f = ko('ar', 422, 792, arkAd(n)); gel(f, 820); const e = ko('ad', 640, 789, ad); sig(e, 900); gel(e, 820); if (tam) { const z = ko('ad', 425, 600, maxSoz('maxSoz', n)); z.style.cssText += 'white-space:normal;width:500px;font-size:36px;line-height:1.2;letter-spacing:.01em;text-shadow:0 2px 10px #000'; g(z, [{ opacity: 0 }, { opacity: 1 }], 500, 1700); } son = 4700;
  }
  if (tam) son += 1600; const cevir = (_, m) => { if (!k.isConnected || bitti) return; const t = (m ? m.mediaTime : v.currentTime) + .012, l = c.kart; if (t >= l[0][0]) { let i = l.length - 1; while (i && l[i][0] > t) i--; const a = l[i]; dortgen(kart, kw, kh, a.slice(1)); kart.style.visibility = 'visible'; } v.requestVideoFrameCallback ? v.requestVideoFrameCallback(cevir) : requestAnimationFrame(cevir); };
  v.onerror = kapat; v.onplaying = () => { v.onplaying = null; anim.forEach(a => a.play()); kartSesi(`rk_${aktif.ad}_ses`, aktif.bagGuc || .7); konus([dilVar(['bag']).length ? 'bag' : n + '_t'], c.tur === 'p4' ? 1500 : 2900); cevir(); cikis = setTimeout(kapat, son); }; k.animate([{ opacity: 0 }, { opacity: 1 }], 120); setTimeout(kapat, 12000); await v.play().catch(kapat);
}
async function rankAtla(n, once, yeni, ad) { if (D.getElementById('zx-fal') || D.getElementById('zx-ru') || D.hidden) return; const rkc = ((ortak.laflar || {}).rk || {})[aktif.ad]; if (rkc && rkc.tur !== 'jj' && ortak[`rk_${aktif.ad}_film`] && !sakin()) return rankFilm(n, yeni, ad, rkc); const k = el('div', 'zx-fal', '<div class="deste"></div><div class="soz"></div>'), deste = k.firstChild, soz = k.lastChild; k.className = 'rank'; k.lang = dil; const kapat = () => { if (k.isConnected && !k.bitti) { k.bitti = 1; sus(); k.animate([{ opacity: 1 }, { opacity: 0 }], 200).onfinish = () => k.remove(); } }; k.onclick = kapat; k.animate([{ opacity: 0 }, { opacity: 1 }], 160);
  const fu = rkc && !sakin() && ortak[`rk_${aktif.ad}_film`]; if (fu) { const v = filmAc(fu); v.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;object-fit:cover;z-index:-1;transition:filter .3s'; k.prepend(v); filmde++; canliAyar(); const iv = setInterval(() => { if (!k.isConnected) { clearInterval(iv); filmde--; canliAyar(); v.removeAttribute('src'); v.load(); } }, 200); kartSesi(`rk_${aktif.ad}_ses`, .7); await v.play().catch(() => {}); await bekleMs(rkc.an * 1000); if (!k.isConnected || k.bitti) return; v.style.filter = 'brightness(.34) saturate(.8)'; }
  else cal(aktif.ses && aktif.ses.bag ? 'bag' : 'kostum', aktif.bagGuc || .6); const e = D.createElement('img'); e.src = kartArka(); deste.append(e); await e.animate([{ transform: 'translateY(80vh) rotate(-30deg)' }, { transform: 'none' }], { duration: 300, easing: 'cubic-bezier(.1,.9,.3,1)', fill: 'both' }).finished; await boyaKart(e, n); if (!k.isConnected) return; kisiKoy(k, n);
  const jr = rkc && rkc.tur === 'jj' && dilVar(['bag']).length ? (() => { const l = lafSec(n, true), b = { l: [[aktif.kahraman || '', ((ortak.laflar || {}).bagYazi || {})[aktif.ad] || aktif.bagSoz || '']], s: ['bag'] }; return yeni === 10 || (kisiNo(n) === 1 && Math.random() < .34) ? b : l; })() : null;   // karttaki karakter kendi repligini soyler; Rank Max'ta kahramanin sozu
  soz.innerHTML = `<h3 lang="en">${ROMA[n]} · ${arkAd(n)}</h3><h1 lang="en">Rank up!</h1><h2 class="oyun"></h2><div class="sayi"><i>${once}</i><b>${yeni === 10 ? 'MAX' : yeni}</b></div>${jr ? sozler(jr.l) : `<blockquote lang="en"><span>${yazi(((ortak.laflar || {}).bagYazi || {})[aktif.ad] || (yeni === 10 ? maxSoz('maxSoz', n) : aktif.bagSoz || 'I am thou, thou art I...'))}</span></blockquote>`}`; soz.querySelector('.oyun').textContent = ad; sar(soz); { const rs = jr ? jr.s : [yeni === 10 && dilVar(['max']).length ? 'max' : 'bag']; konus(dilVar(rs).length ? rs : [n + '_t'], 700); }
  soz.animate([{ transform: 'translateX(20vw) skewX(-14deg)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.1,.9,.2,1)' });
  const [eskiS, yeniS] = soz.querySelector('.sayi').children; eskiS.animate([{ transform: 'none', opacity: 1 }, { transform: 'none', opacity: 1, offset: .6 }, { transform: 'translateY(-60%) rotate(-20deg)', opacity: 0 }], { duration: 800, fill: 'both' }); yeniS.animate([{ transform: 'scale(4) rotate(18deg)', opacity: 0 }, { transform: 'scale(4) rotate(18deg)', opacity: 0, offset: .6 }, { transform: 'scale(.88) rotate(-7deg)', opacity: 1, offset: .82 }, { transform: 'scale(1) rotate(-4deg)', opacity: 1 }], { duration: 1000, fill: 'both' });
  await bekleMs(800); if (!k.isConnected) return; const q = yeniS.getBoundingClientRect(); patlat(q.left + q.width / 2, q.top + q.height / 2, 22); await bekleMs(4200); kapat(); }

async function falBak() { if (D.getElementById('zx-fal') || !arkaVar()) return; const g = izgara(); if (!g) return; const ilk = g.scrollTop, k = el('div', 'zx-fal', '<div class="deste"></div><div class="soz"></div>'), deste = k.firstChild, soz = k.lastChild, kapat = geri => { sus(); if (geri) g.scrollTop = ilk; k.animate([{ opacity: 1 }, { opacity: 0 }], 180).onfinish = () => k.remove(); };
  k.lang = dil; k.onclick = e => { if (e.target === k) kapat(true); }; k.animate([{ opacity: 0 }, { opacity: 1 }], 200);
  const hepsi = new Map(); let tam = false; (async () => { for (let y = 0; y <= g.scrollHeight && !kapali; y += g.clientHeight * .8) { g.scrollTop = y; await bekleMs(45); for (const s of satirlar(g)) if (!hepsi.has(s.ad)) hepsi.set(s.ad, [s.y, s.id]); } tam = true; })();
  const cek = async () => { sus(); soz.innerHTML = ''; deste.innerHTML = ''; k.querySelectorAll('.kisi').forEach(e => e.remove()); k.classList.remove('kisili'); const kart = Array.from({ length: 9 }, () => { const e = D.createElement('img'); e.src = kartArka(); deste.append(e); return e; });
    await kartSesi('ses', .6);
    kart.forEach((e, i) => { const a = i - 4, y = i % 2 ? 1 : -1; e.animate([{ transform: 'translateY(90vh) rotate(0)' }, { transform: `translate(${a * 4.6 + 6}vw,${Math.abs(a) * 1.6}vh) rotate(${a * 5}deg)`, offset: .16 }, { transform: `translate(${a * 4.6 + 6}vw,${Math.abs(a) * 1.6}vh) rotate(${a * 5}deg)`, offset: .46 }, { transform: `translate(${y * 13}vw,${a}vh) rotate(${y * 9}deg)`, offset: .58 }, { transform: `translate(${-y * 6}vw,0) rotate(${-y * 4}deg)`, offset: .7 }, { transform: `translate(${y * 8}vw,${-a}vh) rotate(${y * 6}deg)`, offset: .82 }, { transform: 'none' }], { duration: 1950, easing: 'ease-in-out', fill: 'both' }); });
    await bekleMs(1950); for (let i = 0; i < 60 && !tam; i++) await bekleMs(100); if (!k.isConnected) return;
    const l = [...hepsi].filter(([ad]) => !sonFal.includes(ad)); if (!l.length) { soz.innerHTML = cv('<h2>Liste boş</h2><p>Soldaki filtreyi kaldırıp tekrar dene.</p>', '<h2>The list is empty</h2><p>Clear the filter on the left and try again.</p>'); return; }
    const [ad, [y, id]] = l[Math.floor(Math.random() * l.length)], n = arkanaBul(id), rk = baglar[id]; sonFal.push(ad); if (sonFal.length > Math.min(12, hepsi.size / 2)) sonFal.shift(); g.scrollTop = Math.max(0, y - g.clientHeight / 2);
    kart.slice(0, 8).forEach(e => e.remove()); await boyaKart(kart[8], n); if (!k.isConnected) return; kisiKoy(k, n);
    const laf = lafSec(n);
    soz.innerHTML = `<h3 lang="en">${ROMA[n]} · ${arkAd(n)}${rk ? ' · Rank ' + (rk === 10 ? 'Max' : rk) : ''}</h3><h2></h2>${sozler(laf.l)}<div><button lang="en">So this is my fate</button><button class="iki" lang="en">Draw again</button></div>`; const h = soz.querySelector('h2'); h.textContent = ad; h.style.fontSize = k.classList.contains('kisili') ? `min(${Math.max(2.5, Math.min(4.6, 62 / Math.max(8, ad.length))).toFixed(2)}vw,10vh)` : `min(${Math.min(5.4, 62 / Math.max(8, ad.length) * 1.55).toFixed(2)}vw,11vh)`; sar(soz); konus(laf.s, 420); soz.animate([{ transform: 'translateX(12vw)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.1,.9,.2,1)' });
    const [git, yine] = soz.querySelectorAll('button'); yine.onclick = cek; git.onclick = async () => { g.scrollTop = Math.max(0, y - g.clientHeight / 2); await bekleMs(120); const s = satirlar(g).find(x => x.ad === ad); kapat(false); if (s) s.e.click(); }; };
  cek(); }

// ---- takvim: dunden bugune, gercek tarihle
function takvim() { if (!aktif && !hedef) return; const a = setler[hedef]; if (!a || !a.tk_r0) return; const k = el('div', 'zx-takvim'), n = new Date(); 
  for (let g = -2; g <= 2; g++) { const t = new Date(n.getFullYear(), n.getMonth(), n.getDate() + g), e = D.createElement('div'); e.innerHTML = `<p>${[...String(t.getDate())].map(r => `<img src="${a['tk_r' + r]}">`).join('')}</p><img src="${a['tk_g' + t.getDay()]}">`; e.style.setProperty('--e', rast(-6, 6).toFixed(1) + 'deg'); k.append(e);
    const uz = Math.abs(g), kucuk = `translateY(${g % 2 ? 14 : -8}px) scale(${1 - uz * .13})`; if (g === 0) e.animate([{ transform: kucuk + ' scale(.8)' }, { transform: kucuk + ' scale(.8)', offset: .36 }, { transform: 'scale(1.95) rotate(-7deg)', offset: .46 }, { transform: 'scale(1.6) rotate(2deg)', offset: .54 }, { transform: 'scale(1.66)' }], { duration: a.takvimSure || 2300, fill: 'both' }); else if (g === -1) e.animate([{ transform: 'scale(1.6)' }, { transform: 'scale(1.6)', offset: .32 }, { transform: 'scale(.86) rotate(-6deg)', offset: .46 }, { transform: 'scale(.86)' }], { duration: a.takvimSure || 2300, fill: 'both' }); else e.style.transform = kucuk; }
  k.animate([{ transform: 'translateX(19vw)', opacity: 0 }, { transform: 'translateX(19vw)', opacity: 1, offset: .1 }, { transform: 'translateX(19vw)', offset: .32 }, { transform: 'translateX(-2vw)', offset: .45 }, { transform: 'translateX(0)', opacity: 1, offset: .52 }, { transform: 'translateX(0)', opacity: 1, offset: .93 }, { transform: 'scale(1.15)', opacity: 0 }], { duration: a.takvimSure || 2300, fill: 'both' }).onfinish = () => k.remove(); }

function supur() { if (!gecis || sakin() || gecis.childElementCount || D.getElementById('zx-film-gecis')) return; const p = aktif.p, r = [yaz(p.zemin, 1), yaz(p.vurgu, 1), '#fff', yaz(p.zemin, 1), yaz(p.vurgu, 1), yaz(p.zemin, 1)]; let biten = 0;
  const gk = gecisSec(true);
  if (gk && gk !== 'halat') { const k = gk, fa = (aktif.gecisFilm || {})[k.slice(7)] || {}; film(aktif[k], fa, 'gecis'); const sn = 'gecis_' + k.slice(7); if (aktif.ses && aktif.ses[sn]) fa.sesBekle ? setTimeout(() => cal(sn, fa.sesGuc || .42), fa.sesBekle) : cal(sn, fa.sesGuc || .42); if (fa.serit === 0) return; }
  else if (gk === 'halat') { const g = D.createElement('img'), ip = D.createElement('q'); g.src = aktif.gecis; gecis.append(ip, g); const yol = o => [(-30 + o * 150), 16 + Math.sin(o * Math.PI) * 26], kare = Array.from({ length: 9 }, (_, i) => { const [x, y] = yol(i / 8); return { transform: `translate(${x}vw,${y}vh) rotate(${(-26 + i * 6.5).toFixed(1)}deg)` }; });
    g.animate(kare, { duration: 820, easing: 'cubic-bezier(.35,.2,.55,.9)', fill: 'both' }).onfinish = () => { g.remove(); ip.remove(); }; ip.animate(Array.from({ length: 9 }, (_, i) => { const [x, y] = yol(i / 8), dx = x + 14 - 50, dy = y + 12 + 30; return { transform: `translate(50vw,-30vh) rotate(${(Math.atan2(-dx * W.innerWidth, dy * W.innerHeight) * 57.3).toFixed(1)}deg) scaleY(${(Math.hypot(dx * W.innerWidth, dy * W.innerHeight) / 100 / W.innerHeight).toFixed(3)})` }; }), { duration: 820, easing: 'cubic-bezier(.35,.2,.55,.9)', fill: 'both' }); }
  r.forEach((renk, i) => { const e = D.createElement('b'), h = i === 2 ? rast(12, 20) : rast(34, 54); e.style.cssText = `top:${(i === 2 ? rast(25, 60) : -12 + i * 17 + rast(-5, 5)).toFixed(0)}vh;height:${h.toFixed(0)}vh;background:${renk};clip-path:${yirtik(17, 9, 11, 15)}`; gecis.append(e); const g = rast(-13, -4), hiz = rast(400, 560) * (aktif.gecis ? 1.65 : 1);
    e.animate([{ transform: `translateX(-125%) rotate(${g}deg)` }, { transform: `translateX(${rast(-6, 6).toFixed(0)}%) rotate(${g + rast(-3, 3)}deg) scaleY(1.12)`, offset: .48 }, { transform: `translateX(130%) rotate(${g + rast(-4, 4)}deg)` }], { duration: hiz, delay: i * 26, easing: 'cubic-bezier(.45,.05,.45,1)', fill: 'both' }).onfinish = () => { if (++biten === r.length) gecis.innerHTML = ''; }; }); }

// ---- sayfayi okuyup isaretleme
const sinif = new WeakMap(); let oyunSayfasi = false, isaretli = 0;
const im = (e, a) => { if (!e.hasAttribute(a)) { if (/satir|nav|kapak/.test(a) && getComputedStyle(e).position === 'static') e.setAttribute('zx-yer', ''); e.setAttribute(a, ''); isaretli++; } };
const sil = (e, a) => e.hasAttribute(a) && e.removeAttribute(a);
function alfa(cs) { const m = cs.backgroundColor.match(/[\d.]+/g); return !m ? 0 : m.length > 3 ? +m[3] : 1; }
function secili(e, olc) { const c = e.className + '|' + (e.parentElement ? e.parentElement.className : ''); if (sinif.get(e) === c) return; sil(e, 'zx-secili'); const h = e.matches(':hover'); if (olc(getComputedStyle(e))) im(e, 'zx-secili'); if (!h) sinif.set(e, c); }
function tara() {
  if (kapali || !buyuk) return;
  const w = W.innerWidth, h = W.innerHeight, alan = w * h; let sol = null;
  const yigin = [...D.body.children].filter(e => !e.id.startsWith('zx-')).map(e => [e, 0]);
  let say = 0;
  while (yigin.length && say++ < 900) {
    const [e, der] = yigin.pop(); if (der > 40 || !e.getBoundingClientRect) continue; const r = e.getBoundingClientRect(), a = r.width * r.height;
    if (a && a < alan * .06) continue;
    if (/^(IMG|VIDEO|CANVAS|SVG)$/i.test(e.tagName)) continue;
    if (a) {
      const solMu = r.left < 14 && r.width > 150 && r.width < Math.min(620, w * .45) && r.height > h * .55;
      if (solMu && (!sol || !sol.contains(e))) sol = e;
      else if ((r.width > w * .4 && r.height > h * .3) || (sol && sol.contains(e) && r.height > h * .3)) {
        if (!e.hasAttribute('zx-cam')) { const cs = getComputedStyle(e); if (cs.visibility !== 'hidden' && !/trigger/.test(e.className) && (cs.position !== 'fixed' || r.width > w * .9)) if (alfa(cs) > .3 || /gradient/.test(cs.backgroundImage)) im(e, 'zx-cam'); }
      }
    }
    for (const c of e.children) yigin.push([c, der + 1]);
  }
  D.querySelectorAll('[zx-sol]').forEach(x => x !== sol && sil(x, 'zx-sol'));
  if (sol) { sil(sol, 'zx-cam'); im(sol, 'zx-sol');
    const sr = sol.getBoundingClientRect(); D.documentElement.style.setProperty('--zx-sol', sr.right + 'px'); D.documentElement.style.setProperty('--zx-solust', Math.max(0, sr.top) + 'px');
    for (const e of sol.querySelectorAll('div,a,button')) {
      if (e.hasAttribute('zx-satir')) { secili(e, cs => alfa(cs) > .12 || /gradient/.test(cs.backgroundImage)); continue; }
      const r = e.getBoundingClientRect(); if (r.height < 17 || r.height > 44 || r.width < sr.width * .55 || !e.textContent.trim() || e.querySelector('input,[zx-satir]') || e.closest('[zx-satir]')) continue;
      if (!e.querySelector('img') || getComputedStyle(e).cursor !== 'pointer') continue;
      im(e, 'zx-satir');
    } } else D.documentElement.style.setProperty('--zx-sol', '0px');
  // ust menu: tepedeki buyuk harfli, tiklanan yazilar
  const navlar = [...D.querySelectorAll('[zx-nav]')].filter(e => e.offsetWidth);
  for (const e of navlar.length > 3 ? navlar : D.querySelectorAll('div,a')) {
    if (e.hasAttribute('zx-nav')) { const v = yaz(aktif.p.vurgu, 1).replace(/,/g, ', '); secili(e, cs => cs.color === v || [...e.querySelectorAll('div,span')].some(x => getComputedStyle(x).color === v)); continue; }
    if (e.children.length > 2 || !e.textContent.trim() || e.closest('[zx-nav]') || e.querySelector('[zx-nav]')) continue; const r = e.getBoundingClientRect(); if (r.top > 75 || r.height < 14 || r.height > 34 || !r.width || r.width > 420 || e.closest('[role=button],button')) continue;
    const cs = getComputedStyle(e); if (cs.textTransform === 'uppercase' && cs.cursor === 'pointer' && parseFloat(cs.fontSize) >= 16) { im(e, 'zx-nav'); }
  }
  let hero = false; const afisler = [];
  for (const g of D.images) { const r = g.getBoundingClientRect(); if (!r.width) continue; const s = g.currentSrc || g.src;
    if (r.width > w * .4 && r.height > 80 && /hero|header/.test(s)) { hero = true; afisler.push([g, r]); let k = g; while (k && k.parentElement && k.parentElement.getBoundingClientRect().height <= r.height + 4) { const pc = getComputedStyle(k.parentElement); if (pc.transformStyle === 'preserve-3d' || (k !== g && getComputedStyle(k).transform !== 'none')) break; k = k.parentElement; } const kr = k && k.getBoundingClientRect(); if (kr && kr.height < 440 && kr.width >= r.width - 4 && !k.matches('img') && !g.closest('[zx-afis]')) im(k, 'zx-afis'); }
    const o = r.width / r.height; if (r.width > 70 && o > .62 && o < .71) { let k = g; while (k.parentElement && Math.abs(k.parentElement.getBoundingClientRect().width - r.width) < 6 && Math.abs(k.parentElement.getBoundingClientRect().height - r.height) < 6) k = k.parentElement; if (!g.closest('[zx-kapak]')) im(k, 'zx-kapak'); } }
  const ust = Math.min(...afisler.map(x => x[1].top)); for (const [g, r] of afisler) if (r.top > ust + 150) im(g, 'zx-gizle'); else sil(g, 'zx-gizle');   // afisin asagi yansiyan kopyasi
  const oy = aktif.p.oyna.join(', ');
  for (const e of D.querySelectorAll('[role=button],button')) { if (e.closest('[zx-oyna]') || e.id === 'zx-dugme' || e.id === 'zx-var') continue; const r = e.getBoundingClientRect(); if (r.width < 80 || r.width > 420 || r.height < 24 || r.height > 76) continue; const cs = getComputedStyle(e); if ((cs.backgroundImage + cs.backgroundColor).includes(oy)) im(e, 'zx-oyna'); }
  if (hero !== oyunSayfasi) { oyunSayfasi = hero; arka(); uykuAyar(); } onayBak(); bagBak(); oyuncuBak();
}
function arka() { if (!ark) return; const [a, b] = ark.children, s = aktif; parcacik(); a.style.backgroundImage = `url(${s.ana})`; a.style.backgroundPosition = s.konum || 'center'; b.style.backgroundImage = `url(${s.oyun || s.ana})`; b.style.backgroundPosition = s.oyunKonum || 'center'; a.classList.toggle('on', !oyunSayfasi); b.classList.toggle('on', oyunSayfasi); if (aktif.oyunUst && aktif.oyunv && !sakin()) b.style.backgroundImage = 'none'; const og = oyunSayfasi && aktif.oyunGolge; ['ust', 'orta', 'alt', 'nokta'].forEach((k, i) => og ? ark.style.setProperty('--zx-' + k, og[i]) : ark.style.removeProperty('--zx-' + k)); canliAyar(); }
const isik = c => { const f = c.map(v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * f[0] + .7152 * f[1] + .0722 * f[2]; };
const fark = (a, b) => { const x = isik(a), y = isik(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
const oku = t => { const n = (t.match(/[\d.]+/g) || []).map(Number); return n.length < 3 ? [[0, 0, 0], 0] : [n.slice(0, 3), n.length > 3 ? n[3] : 1]; };
let gordum = new WeakMap();
function zemini(e, onbellek) {                          // yazinin altindaki gercek renk; resim varsa null
  if (!e || e === D.documentElement) return kar(aktif.p.zemin, aktif.p.vurgu, buyuk ? .22 : 0);
  if (onbellek.has(e)) return onbellek.get(e);
  const cs = getComputedStyle(e); let r = zemini(e.parentElement, onbellek);
  if (e.hasAttribute('zx-sol') || e.hasAttribute('zx-afis')) r = aktif.p.zemin;
  else { const [c, a] = oku(cs.backgroundColor); if (r && a) r = kar(r, c, a); else if (a > .9) r = c;
    const g = cs.backgroundImage; if (g !== 'none') { if (g.includes('url(')) r = null; else if (r) { const l = g.match(/rgba?\([^)]*\)/g); if (l) { const t = l.map(oku), ort = t.reduce((q, [k, al]) => q.map((v, i) => v + kar(r, k, al)[i] / t.length), [0, 0, 0]); r = ort; } } } }
  onbellek.set(e, r); return r;
}
function okut() { const no = okut.no = (okut.no || 0) + 1; dilimle(okuma(), 5, () => no !== okut.no || kapali); }
function* okuma() {
  if (kapali || !aktif || D.hidden) return; const h = W.innerHeight, on = new Map(); let say = 0; const isler = [];
  const gez = D.createTreeWalker(D.body, NodeFilter.SHOW_ELEMENT, { acceptNode: e => /^zx-/.test(e.id) || /^(IMG|VIDEO|SCRIPT|STYLE)$/i.test(e.tagName) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
  for (let e = gez.nextNode(); e && say < 1200; e = gez.nextNode()) {
    const cizim = /^(path|circle|rect|polygon)$/i.test(e.tagName); let yazi = false;
    if (!cizim) for (const c of e.childNodes) if (c.nodeType === 3 && c.data.trim()) { yazi = true; break; }
    if (!yazi && !cizim && e.tagName !== 'INPUT') continue;
    const imza = aktif.ad + (e.getAttribute('class') || '') + (e.parentElement ? e.parentElement.getAttribute('class') : ''); if (gordum.get(e) === imza) continue;
    const r = e.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > h) continue;
    if (e.closest('[zx-satir][zx-secili],[zx-nav],[zx-oyna]') || e.parentElement.matches(':hover')) continue;
    if (++say % 25 === 0) yield; sil(e, 'zx-koyu'); sil(e, 'zx-acik'); isler.push([e, imza, cizim]);
  }
  const sonuc = [], ben = aktif; let sayi = 0;
  for (const [e, imza, cizim] of isler) {
    if (++sayi % 12 === 0) { yield; if (aktif !== ben) return; } if (!e.isConnected) continue;
    gordum.set(e, imza); const z = zemini(cizim ? e.closest('svg').parentElement : e, on); if (!z) continue;
    const cs = getComputedStyle(e), t = cizim ? cs.fill : cs.color; if (cizim && !/^rgb/.test(t)) continue; let [c, a] = oku(t); if (!a) continue;
    let op = 1; for (let k = e, i = 0; k && i < 6; k = k.parentElement, i++) op *= +getComputedStyle(k).opacity; if (op < .05) continue;
    const pasif = e.closest('[disabled],[aria-disabled=true],[class*=isabled]'), esik = cizim ? 2 : pasif ? 2.4 : 4.5;
    if (fark(kar(z, c, a * op), z) < esik) sonuc.push([e, fark([10, 10, 14], z) > fark(aktif.p.yazi, z) ? 'zx-koyu' : 'zx-acik']);
  }
  for (const [e, a] of sonuc) e.setAttribute(a, '');
}
let okuBekle = 0; const okuPlanla = () => { if (!okuBekle) okuBekle = setTimeout(() => { okuBekle = 0; (W.requestIdleCallback || (f => f()))(okut, { timeout: 400 }); }, 160); };
let bekle = 0; const planla = () => { if (!bekle) bekle = setTimeout(() => { bekle = 0; const y = gerek(), son = () => { if (kapali) return; if (y) boya(); tara(); okuPlanla(); }; if (y && anaMi && stilSay !== D.styleSheets.length) dizinHazirla().then(son); else son(); }, 120); };
const goz = new MutationObserver(planla);

// ---- disari acilan kapilar
const uyu = () => { D.documentElement.setAttribute('zx-uyu', ''); uykuAyar(); }, uyan = () => { D.documentElement.removeAttribute('zx-uyu'); uykuAyar(); setTimeout(() => kapali || tarihYaz(), 500); };
const buyukMu = () => W.innerWidth >= 700 && W.innerHeight >= 420, bekleyen = {};
const koy = (s, t, x) => { if (t.startsWith('ses_')) (s.ses ||= {})[t.slice(4)] = x; else s[t] = x; if (t === 'sol' && !s.sol_1) s.sol_0 = x; if (t === 'sol_1') delete s.sol_0; };
W.__zx = {
  parca(k, b64) { const b = atob(b64), n = b.length, u = new Uint8Array(n); for (let i = 0; i < n; i++) u[i] = b.charCodeAt(i); let l = depo.gelen.get(k); if (!l) depo.gelen.set(k, l = []); l.push(u); return 1; },
  async bitir(k, mime, tampon) { const l = depo.gelen.get(k) || []; depo.gelen.delete(k); const b = new Blob(l, { type: mime }); depo.v.set(k, tampon ? await b.arrayBuffer() : URL.createObjectURL(b)); return 1; },
  depoda: () => [...depo.v.keys()], depoTemizle(l) { depo.temizle(l); return 1; }, dizinle: () => dizinHazirla().then(() => 1),
  bagla(l) {                                            // [tema, tur, anahtar]: depodaki parcayi yerine takar, sonradan gelen de calisir
    let kendi = false, fal = false; for (const [ad, t, k] of l) { const x = depo.v.get(k); if (x === undefined) continue; if (ad === 'ortak') { if (t.startsWith('rkfont_') || t === 'zxfont') { if (!depo.yazi.has(k)) { depo.yazi.add(k); const f = new FontFace(t === 'zxfont' ? t : 'zx' + t, x, t === 'zxfont' ? { style: 'italic', weight: '100 900' } : {}); f.load().then(() => D.fonts.add(f)).catch(() => {}); } } else { ortak[t] = x; fal = true; } } else if (setler[ad]) { koy(setler[ad], t, x); if (aktif && aktif.ad === ad) { kendi = true; if (t === 'solv') W.__zx.bagla.sol = true; } } else (bekleyen[ad] ||= []).push([t, x]); }
    if (fal && falDugme) falDugme.style.display = arkaVar() ? '' : 'none'; if (kendi && buyuk && !kapali) { clearTimeout(W.__zx.bagla.z); W.__zx.bagla.z = setTimeout(() => { if (kapali) return; if (W.__zx.bagla.sol) { W.__zx.bagla.sol = false; solKur(); } canliAyar(); sesleriHazirla(); filmleriHazirla(); }, 250); } return 1; },
  laflar(o) { const l = ortak.laflar ||= {}; for (const k in o) l[k] = o[k] && typeof o[k] === 'object' ? { ...(l[k] || {}), ...o[k] } : o[k]; return 1; },
  sonlar(o) { for (const v in o) sonKostum[v] ||= o[v]; return 1; },
  async ekle(ad, bilgi, v) {
    const s = { ad, ...bilgi, v: v || varyasyon }; for (const [t, x] of bekleyen[ad] || []) koy(s, t, x); delete bekleyen[ad];
    if (s.renk) { s.p = {}; for (const k in s.renk) s.p[k] = hex(s.renk[k]); }
    else { const i = new Image(); i.src = s.ana; await i.decode(); s.p = resimdenRenk(i); }
    s.kara = depo.kare.get(s.ana) || .45; if (!depo.kare.has(s.ana) && s.ana && buyukMu() && !D.hidden) { const i = new Image(); i.src = s.ana; try { await Promise.race([i.decode(), new Promise((_, r) => setTimeout(r, 1200))]); const k = D.createElement('canvas'); k.width = 32; k.height = 18; const x = k.getContext('2d'); x.drawImage(i, 0, 0, 32, 18); const q = x.getImageData(0, 0, 32, 18).data; let t = 0; for (let j = 0; j < q.length; j += 4) t += parlak([q[j], q[j + 1], q[j + 2]]); s.kara = Math.max(.3, Math.min(.68, .22 + t / 576 / 255 * .62)); depo.kare.set(s.ana, s.kara); } catch (e) {} }
    setler[ad] = s; const l = siralar[s.v] ||= []; if (!l.includes(ad)) l.push(ad); if (s.v === varyasyon) sira = l; return JSON.stringify(s.p);
  },
  varyasyon(v, liste) { varyasyon = v || 'persona'; varyasyonlar = Array.isArray(liste) ? liste : []; return 1; },
  sesler(o) { for (const [k] of SESLER) if (Number.isFinite(o[k])) duzeyAyar(k, o[k]); return 1; },
  basla(ad, ana, sesli) { anaMi = ana; sesAcik = false; setTimeout(() => { sesAcik = sesli !== 0; if (sesDugme) sesDugme.textContent = sesAcik ? cv('Ses ayarı', 'Sound') : cv('Ses kapalı', 'Sound off'); }, 0);
    buyuk = buyukMu(); siniflariTopla(); if (buyuk) sahne(); D.documentElement.setAttribute(buyuk ? 'zx' : 'zx-ufak', '');
    D.adoptedStyleSheets = [...D.adoptedStyleSheets, boyali, ...(buyuk ? [bicim] : []), bicim2];
    giy(setler[ad] ? ad : sira[0]);
    goz.observe(D.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'src'] });
    if (buyuk) {
      zamanlar.push(setInterval(tara, 2500)); zamanlar.push(setInterval(saat, 100)); zamanlar.push(setInterval(tarihYaz, 20000));
      kur('click', e => { if (!e.target.closest) return; const o = e.target.closest('[zx-oyna]');
        if (o) { patlat(e.clientX, e.clientY, 16); const g = D.querySelector('[zx-satir][zx-secili]'); kesit((g && g.textContent.trim()) || o.textContent.trim()); return; }
        if (e.target.closest('[zx-nav],[zx-satir],[zx-kapak]')) { cal('tik', .32); patlat(e.clientX, e.clientY, 8); supur(); if (e.target.closest('[zx-satir],[zx-kapak]')) { oyuncuSil(); solDegis(); if (++tepkiSay % 4 === 0) tepki(260); } } }, true);
      W.addEventListener('blur', uyu); W.addEventListener('focus', uyan); if (!D.hasFocus()) uyu();
      let kare = 0; kur('mousemove', e => { if (kare || sakin()) return; kare = requestAnimationFrame(() => { kare = 0; if (ark) ark.style.setProperty('--kay', `${((.5 - e.clientX / W.innerWidth) * 22).toFixed(1)}px,${((.5 - e.clientY / W.innerHeight) * 14).toFixed(1)}px`); }); }, { passive: true });
      kur('mouseover', e => { const m = e.target.closest && e.target.closest('[zx-nav],[zx-satir],[zx-kapak],[zx-oyna]'); if (m && !(e.relatedTarget && m.contains(e.relatedTarget)) && Date.now() - sonHover > 70) { sonHover = Date.now(); cal('hover', .16); } const k = e.target.closest && e.target.closest('[zx-kapak]'); if (!k) { dev.classList.remove('on'); return; } const g = k.matches('img') ? k : k.querySelector('img'), a = g && g.alt; if (a) { dev.textContent = a; dev.classList.add('on'); } else dev.classList.remove('on'); });
    }
    zamanlar.push(setInterval(() => { const t = Date.now(); if (t - sonTik > 9000) kacan = 0; sonTik = t; if (++kacan > 12) W.__zx.kapat(); }, 5000));
    return 'tamam ' + W.innerWidth + 'x' + W.innerHeight + ' renk:' + kuralSay;
  },
  hava(v) { havaVeri = v; tarihYaz(); },
  onay(id, v) { onayBekleyen.delete(id); const onb = depo.onay ||= {}; if (v !== 'hata') onb[id] = v; if (onayId === id) { [onayVeri, onayBilgi] = v === 'hata' ? [null, cv('Steam incelemeleri alınamadı', 'Could not load Steam reviews')] : onayYorumla(v); tarihYaz(); } },
  dil(d) { dil = d === 'tr' ? 'tr' : 'en'; return 1; },
  oyuncu(id, v) { const k = (depo.oyuncu ||= {})[id] ||= { n: null, t: 0 }; if (v === 'hata') k.t = Date.now() + 30000; else { k.n = v; k.t = Date.now() + (v == null ? 600000 : 60000); } if (!kapali && aktif && buyuk) oyuncuBak(); },
  baglar(v) { baglar = v || {}; },
  bekle() { if (kuyruk) { const k = kuyruk; kuyruk = null; return Promise.resolve(k); } return new Promise(c => { haber = c; }); },
  stil: () => D.styleSheets.length,
  kare: () => new Promise(c => { if (D.hidden || !D.hasFocus()) return c(0); let n = 0; const t = performance.now(), g = () => { n++; performance.now() - t < 1500 ? requestAnimationFrame(g) : c(Math.round(n / 1.5)); }; requestAnimationFrame(g); setTimeout(() => c(0), 4000); }),
  tumu(ad, bas) {                                       // boyali kurallarin hepsi, menuler icin: her seferinde bir avuc
    if (!setler[ad]) return '[]'; if (!dizin) kopya(() => false); const e = aktif, c = [], son = performance.now() + 6; let i = bas; aktif = setler[ad]; try { for (; i < dizin.length && performance.now() < son; i++) { const k = dizin[i]; let q = k[1] + '{'; for (const [o, v, on] of k[2]) q += o + ':' + renkle(o, v) + (on ? '!important;' : ';'); q += '}'; for (let j = k[0].length - 1; j >= 0; j--) q = k[0][j] + '{' + q + '}'; c.push([k[3] ? [...new Set(k[3])].join(' ') : '', q]); } } finally { aktif = e; } return JSON.stringify([i < dizin.length ? i : -1, c]); },
  iste(l, ad) { const k = new Set(l), e = aktif; if (setler[ad]) aktif = setler[ad]; try { return kopya(x => k.has(x)); } finally { aktif = e; } },
  giydir(css, ad) { if (kapali || !aktif || aktif.ad !== ad) return; boyali.replaceSync(css); kuralSay = boyali.cssRules.length; gordum = new WeakMap(); okuPlanla(); },
  nabiz() { kacan = 0; return aktif ? aktif.ad : ''; },
  giy: ad => { if (aktif && ad !== hedef && setler[ad]) giy(ad, buyuk && !D.hidden); },
  durum: () => JSON.stringify({ bagSure, bagVar: !!bagEl, satirKimlik: !!kimlikten(D.querySelector('[zx-satir] img')), afisKimlik: [...D.images].some(g => /hero|header/.test(g.src) && kimlikten(g)), w: W.innerWidth, h: W.innerHeight, buyuk, kural: kuralSay, sol: !!D.querySelector('[zx-sol]'), satir: D.querySelectorAll('[zx-satir]').length, nav: D.querySelectorAll('[zx-nav]').length, kapak: D.querySelectorAll('[zx-kapak]').length, oyna: D.querySelectorAll('[zx-oyna]').length, cam: D.querySelectorAll('[zx-cam]').length, oyunSayfasi, bicim: bicim.cssRules.length, hata: hatalar.length, ornek: hatalar[0] }),
  // sadece kutu olculeri ve renkler; yazi, oyun ya da arkadas adi icermez
  iskelet() { const c = []; const gez = (e, d) => { if (c.length > 2500 || d > 45) return; const r = e.getBoundingClientRect(); if (r.width && r.height && r.bottom > 0 && r.top < W.innerHeight && !(e.id || '').startsWith('zx-')) { const s = getComputedStyle(e); c.push([d, e.tagName, String(e.className.baseVal ?? e.className).slice(0, 90), Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height), s.backgroundColor, s.backgroundImage.startsWith('url') ? 'resim' : s.backgroundImage.slice(0, 90), s.color, s.cursor, s.position, [...e.attributes].map(a => a.name).filter(a => a.startsWith('zx')).join(' ')]); } for (const k of e.children) gez(k, d + 1); }; gez(D.body, 0); return JSON.stringify(c); },
  kapat(kalsin) {
    if (kapali) return; kapali = true; goz.disconnect(); W.removeEventListener('blur', uyu); W.removeEventListener('focus', uyan); uyan(); zamanlar.forEach(clearInterval); clearTimeout(bekle); dinler.forEach(([t, f, o]) => D.removeEventListener(t, f, o));
    dizin = null; oyuncuSil();
    D.adoptedStyleSheets = D.adoptedStyleSheets.filter(s => s !== bicim && s !== bicim2 && s !== boyali);
    [ark, dev, gecis, alt, tarih, ozel, bagEl, D.getElementById('zx-takvim')].forEach(e => e && e.remove()); D.querySelectorAll('.zx-kiy,#zx-kesit,#zx-kar,.zx-film,#zx-fal,#zx-ru,#zx-sespanel,#zx-flas').forEach(e => e.remove());
    for (const a of ['zx-cam', 'zx-sol', 'zx-nav', 'zx-satir', 'zx-secili', 'zx-kapak', 'zx-oyna', 'zx-yer', 'zx-gizle', 'zx-afis', 'zx-koyu', 'zx-acik', 'zx-f']) D.querySelectorAll(`[${a}]`).forEach(e => e.removeAttribute(a));
    const k = D.documentElement; k.removeAttribute('zx'); k.removeAttribute('zx-ufak'); k.style.removeProperty('--zx-sol'); k.style.removeProperty('--zx-solust');
    for (const v of hazirFilm.values()) { v.removeAttribute('src'); v.load(); } hazirFilm.clear(); if (sesci) sesci.close();
    if (!kalsin && W.__zxDepo) depo.sil(); delete W.__zx; return 'temizlendi';
  }
};
let hedef = null;
function olc(ad) {                                       // gecis kasiyor mu: kayit dosyasina saniye saniye kare sayisi ve en uzun duraklar
  if (!anaMi || D.hidden || !D.hasFocus() || olc.acik) return; olc.acik = true; const b = performance.now(), say = [0, 0, 0, 0, 0, 0], dur = [], agir = []; let t = b, g; try { g = new PerformanceObserver(l => l.getEntries().forEach(e => agir.push([Math.round(e.startTime - b), Math.round(e.duration)]))); g.observe({ entryTypes: ['longtask'] }); } catch (e) {}
  const k = n => { const a = n - t; t = n; const s = Math.floor((n - b) / 1000); if (s < 6 && !kapali) { if (s >= 0) say[s]++; if (a > 45) dur.push([Math.round(n - b - a), Math.round(a)]); requestAnimationFrame(k); } else { olc.acik = false; if (g) g.disconnect(); if (!kapali) haberVer({ olcum: { ad, say, dur: dur.sort((x, y) => y[1] - x[1]).slice(0, 8), agir: agir.sort((x, y) => y[1] - x[1]).slice(0, 6), video: D.querySelectorAll('video').length } }); } }; requestAnimationFrame(k); }
function giy(ad, efekt) {
  hedef = ad; const yv = setler[ad].v; if (yv && yv !== varyasyon) { varyasyon = yv; sira = siralar[yv]; varYaz(); const f = D.getElementById('zx-fal'); if (f) f.remove(); } sonKostum[varyasyon] = ad;
  const f = efekt && setler[ad].kostum, onceki = aktif, uygula = () => { if (hedef !== ad || kapali) return; aktif = setler[ad]; boya(); bicim2.replaceSync(okunur()); gordum = new WeakMap(); okuPlanla(); if (buyuk) { bicim.replaceSync(css()); solKur(); dugme.textContent = aktif.etiket || ad; arka(); D.querySelectorAll('[zx-nav]').forEach(e => sinif.delete(e)); tara(); } tarihYaz(); sesleriHazirla(); clearTimeout(filmleriHazirla.z); filmleriHazirla.z = setTimeout(filmleriHazirla, 2600); };
  if (efekt) olc(ad); canliAyar.sakin = performance.now() + (f && !sakin() ? 1500 : 500);
  if (efekt && setler[ad].ses) { const e = aktif; aktif = setler[ad]; sustur('oyna'); cal('kostum', .45); aktif = e; }
  if (f && !sakin()) { film(f, setler[ad].kostumFilm || {}, 'kostum', uygula); takvim(); } else { if (efekt) supur(); setTimeout(uygula, efekt ? 200 : 0); }
  if (!aktif) aktif = setler[ad];
}
return 'yuklendi';
})()
