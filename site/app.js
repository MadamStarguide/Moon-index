{
const $ = i => document.getElementById(i), RAD = Math.PI / 180, SOLAR = 1361, DAY_H = 29.530589;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), mod = (x, m) => ((x % m) + m) % m, wrap = l => mod(l + 180, 360) - 180;
const C = k => String(Math.round(k - 273.15)).replace('-', '−'), show = k => `${Math.round(k)} K`;

/* ---- places: IAU/USGS Gazetteer of Planetary Nomenclature (center lat, east lon) ---- */
const PLACES = [["Mare Imbrium",34.7,-14.9,572],["Mare Serenitatis",27.3,18.4,337],["Mare Tranquillitatis",8.4,30.8,438],["Mare Crisium",16.2,59.1,278],["Oceanus Procellarum",20.7,-56.7,1296],
["Mare Nubium",-20.6,-17.3,357],["Mare Humorum",-24.5,-38.6,210],["Mare Nectaris",-15.2,34.6,170],["Mare Fecunditatis",-7.8,53.7,420],["Mare Frigoris",57.6,0,723],["Mare Orientale",-19.9,-94.7,147],
["Mare Moscoviense",27.3,148.1,138],["Tycho",-43.3,-11.2,43],["Copernicus",9.6,-20.1,48],["Aristarchus",23.7,-47.5,20],["Shackleton",-89.7,129.8,10],["Apollo crater",-36.1,-151.8,262],["Von Kármán",-44.5,176.3,93]];
/* ---- every soft landing: NASA NSSDC table of lunar artifacts (LRO positions where the craft has been imaged) ----
   name, lat, east lon, date (UTC), country, crewed, outcome note, sample {kg, FeO wt% measured in a lab, note} */
const NATION = { US: ["United States", "#4C84F0"], SU: ["Soviet Union", "#C9447E"], CN: ["China", "#C08A1A"], OT: ["India and Japan", "#17A89A"] };
const APPROX = "The craft has not been found in orbiter images, so this position is an old estimate.";
const SITES = [
 ["Luna 9",7.13,-64.37,"1966-02-03","SU",0,"First soft landing on the Moon. "+APPROX],
 ["Surveyor 1",-2.4745,-43.3398,"1966-06-02","US",0,""],
 ["Luna 13",18.87,-62.05,"1966-12-24","SU",0,APPROX],
 ["Surveyor 3",-3.0162,-23.418,"1967-04-20","US",0,"Apollo 12 landed close by in 1969."],
 ["Surveyor 5",1.4551,23.1943,"1967-09-11","US",0,""],["Surveyor 6",.4742,-1.4275,"1967-11-10","US",0,""],["Surveyor 7",-40.9812,-11.5127,"1968-01-10","US",0,""],
 ["Apollo 11",.67416,23.47314,"1969-07-20","US",1,"First people on the Moon.",{m:"21.6 kg",fe:15.8,n:"Dark mare basalt and soil."}],
 ["Apollo 12",-3.0128,-23.4219,"1969-11-19","US",1,"",{m:"34.3 kg",fe:16.5,n:"Mare basalt, plus glass in the soil linked to Copernicus crater."}],
 ["Luna 16",-.5137,56.3638,"1970-09-20","SU",0,"First robotic sample return.",{m:"101 g",fe:16.7,n:"Aluminum-rich mare basalt."}],
 ["Luna 17",38.23764,-35.00163,"1970-11-17","SU",0,"Carried the Lunokhod 1 rover."],
 ["Apollo 14",-3.64589,-17.47194,"1971-02-05","US",1,"",{m:"42.3 kg",fe:10.5,n:"Mostly breccias, rocks welded together by impacts, from the Fra Mauro Formation."}],
 ["Apollo 15",26.13239,3.6333,"1971-07-30","US",1,"",{m:"77.3 kg",fe:15.0,range:"11.5 to 20.4 across the stations",n:"Mare basalt, green volcanic glass and older crustal rock."}],
 ["Luna 20",3.7863,56.6242,"1972-02-21","SU",0,"",{m:"about 50 g",fe:7.5,n:"Highlands rock, rich in pale feldspar."}],
 ["Apollo 16",-8.9734,15.5011,"1972-04-21","US",1,"",{m:"95.7 kg",fe:5.5,n:"Highlands breccias and anorthosite, a pale crustal rock."}],
 ["Apollo 17",20.1911,30.7723,"1972-12-11","US",1,"Most recent people on the Moon.",{m:"110.5 kg",fe:16.6,range:"8.5 to 17.8 across the stations",n:"Mare basalt, orange volcanic glass and older crustal rock."}],
 ["Luna 21",25.9994,30.4076,"1973-01-15","SU",0,"Carried the Lunokhod 2 rover."],
 ["Luna 23",12.6667,62.1511,"1974-11-06","SU",0,"Damaged on landing. No sample came back."],
 ["Luna 24",12.7142,62.2129,"1976-08-18","SU",0,"",{m:"170 g",fe:19.5,n:"Mare basalt very low in titanium."}],
 ["Chang'e 3",44.1214,-19.5117,"2013-12-14","CN",0,"Carried the Yutu rover."],
 ["Chang'e 4",-45.4561,177.5885,"2019-01-03","CN",0,"First landing on the far side. Carried the Yutu-2 rover."],
 ["Chang'e 5",43.0576,-51.9161,"2020-12-01","CN",0,"",{m:"1,731 g",fe:22.5,n:"Mare basalt about 2.0 billion years old.",src:["Li et al. 2022","https://pmc.ncbi.nlm.nih.gov/articles/PMC8974359/"]}],
 ["Chandrayaan-3",-69.3741,32.32,"2023-08-23","OT",0,"India. Carried the Pragyan rover."],
 ["SLIM",-13.316,25.251,"2024-01-19","OT",0,"Japan. Landed tipped onto its nose."],
 ["Odysseus (IM-1)",-80.13,1.44,"2024-02-22","US",0,"Intuitive Machines. Broke a leg and came to rest tilted."],
 ["Chang'e 6",-41.6385,-153.9852,"2024-06-01","CN",0,"First samples from the far side.",{m:"1,935 g",fe:17.2,n:"Low-titanium basalt about 2.8 billion years old, mixed with older crustal material.",src:["Li et al. 2024","https://pmc.ncbi.nlm.nih.gov/articles/PMC11495410/"]}],
 ["Blue Ghost 1",18.562,61.81,"2025-03-02","US",0,"Firefly Aerospace."],
 ["Athena (IM-2)",-84.7906,29.1957,"2025-03-06","US",0,"Intuitive Machines. Tipped onto its side, which ended the mission early."]
].map(([n, lat, lon, date, by, crew, note, smp]) => ({ n, lat, lon, date, by, crew, note, smp, approx: note.includes(APPROX) }));
const LAB = ["Gillis et al. 2004", "https://epsc.wustl.edu/~rlk/papers/gillis_et_al_2004_gca.pdf"], day = d => new Date(d + "T12:00:00Z").toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" });
/* ---- simulants: published bulk chemistry, wt% ---- */
const SIMS = [
 {n:"LHS-1", kind:"highlands simulant", feo:3.20, ti:.63, al:26.29, src:"Exolith Lab data sheet, Dec 2023"},
 {n:"NU-LHT", kind:"highlands simulant", feo:5.08, ti:.115, al:21.55, src:"Schrader et al. 2008, via NASA ARES"},
 {n:"JSC-1A", kind:"low-titanium mare simulant", feo:10.4, ti:1.59, al:15.02, src:"McKay et al. 1994, via NASA ARES; all iron counted as FeO"},
 {n:"LMS-1", kind:"mare simulant", feo:8.79, ti:2.70, al:12.40, src:"Exolith Lab data sheet, Dec 2023"}];
const PD = "Public domain (NASA PDS)", SRC = [
 ["Photo","LROC Wide Angle Camera color mosaic, in the CGI Moon Kit. Credit: NASA's Scientific Visualization Studio; NASA/GSFC/Arizona State University","https://svs.gsfc.nasa.gov/4720","4,096 px wide, about 2.7 km per pixel. Tuned for looks, not for measurement","NASA media: generally no US copyright; credit NASA, imply no endorsement"],
 ["Height, slope","LRO Lunar Orbiter Laser Altimeter (LOLA) gridded map LDEM_16, version 3.1. D. E. Smith and the LOLA team, NASA/GSFC and MIT","https://imbrium.mit.edu/DATA/LOLA_GDR/CYLINDRICAL/IMG/","About 1.9 km source grid. Zero is a sphere of 1,737.4 km radius",PD],
 ["Temperature","LRO Diviner Global Cumulative Product, bolometric temperature. Williams et al. 2017, Icarus 283, 300–325","https://doi.org/10.1016/j.icarus.2016.08.012","Half-degree cells, quarter-hour local time averaged to one hour, July 2009 to April 2015",PD],
 ["Iron map","Lunar Prospector gamma-ray spectrometer, half-degree FeO. Lawrence et al. 2002","https://pds-geosciences.wustl.edu/missions/lunarp/reduced_special.html","Half-degree cells, no uncertainty given. The archive says this is a special product, not peer reviewed as an archive","Free to download from NASA PDS; cite the authors"],
 ["Iron, titanium, aluminum","Lunar Prospector gamma-ray and neutron abundances, version 1. Prettyman et al. 2006","https://pds-geosciences.wustl.edu/missions/lunarp/grs_elem_abundance.html","The instrument sees areas about 150 km across. One-sigma uncertainty given",PD],
 ["Simulants","Exolith Lab data sheets; NASA ARES simulant pages","https://ares.jsc.nasa.gov/projects/simulants/","Bulk chemistry only","Facts cited to their publisher"],
 ["Moon landings","NASA NSSDC, Location of Objects on the Moon","https://nssdc.gsfc.nasa.gov/planetary/lunar/lunar_artifact_impacts.html","28 soft landings through December 2026. Most positions come from LRO images. Crashes are left out","NASA: generally no US copyright; credit NASA"],
 ["Returned samples","Soil iron: Gillis et al. 2004 (Apollo, Luna); Li et al. 2022 and 2024 (Chang'e 5 and 6). Rock types: Lunar Sample Compendium; Basilevsky. Masses: National Academies 2019","https://epsc.wustl.edu/~rlk/papers/gillis_et_al_2004_gca.pdf","Lab measurements of soil brought back to Earth. Ages: Nature 2021 and 2024","Facts cited to their authors"],
 ["Place names","IAU / USGS Gazetteer of Planetary Nomenclature","https://planetarynames.wr.usgs.gov/","Center points of 18 large features","Public domain (USGS)"]];
for (const [a, b, u, d, t] of SRC) { const r = $("src").tBodies[0].insertRow(); r.insertCell().textContent = a; const l = document.createElement("a"); l.href = u; l.textContent = b; r.insertCell().append(l); r.insertCell().textContent = d; r.insertCell().textContent = t; }

/* ---- lossless grid reader: a canvas can alter pixel values, so read PNG samples directly ---- */
async function grid(url) {
  const res = await fetch(url); if (!res.ok) throw Error(url + " " + res.status);
  const buf = await res.arrayBuffer(), v = new DataView(buf); let p = 8, w, h, bytes; const parts = [];
  while (p < buf.byteLength) { const n = v.getUint32(p), t = String.fromCharCode(...new Uint8Array(buf, p + 4, 4));
    if (t === "IHDR") { w = v.getUint32(p + 8); h = v.getUint32(p + 12); bytes = v.getUint8(p + 16) / 8; if (v.getUint8(p + 17)) throw Error("expected gray " + url); }
    if (t === "IDAT") parts.push(new Uint8Array(buf, p + 8, n)); p += n + 12; }
  const raw = new Uint8Array(await new Response(new Blob(parts).stream().pipeThrough(new DecompressionStream("deflate"))).arrayBuffer());
  const row = w * bytes, out = bytes === 2 ? new Uint16Array(w * h) : new Uint8Array(w * h); let prev = new Uint8Array(row), cur = new Uint8Array(row);
  for (let y = 0, q = 0; y < h; y++) { const f = raw[q++];
    for (let x = 0; x < row; x++) { const a = x >= bytes ? cur[x - bytes] : 0, b = prev[x]; let e = 0;
      if (f === 1) e = a; else if (f === 2) e = b; else if (f === 3) e = (a + b) >> 1;
      else if (f === 4) { const c = x >= bytes ? prev[x - bytes] : 0, pa = Math.abs(b - c), pb = Math.abs(a - c), pc = Math.abs(a + b - 2 * c); e = pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      cur[x] = raw[q++] + e; }
    if (bytes === 2) for (let x = 0; x < w; x++) out[y * w + x] = cur[2 * x] << 8 | cur[2 * x + 1]; else out.set(cur, y * w);
    [prev, cur] = [cur, prev]; }
  return { w, h, d: out };
}
const cell = (g, lat, lon, rows = g.h) => Math.min(rows - 1, Math.floor((90 - lat) / 180 * rows)) * g.w + Math.min(g.w - 1, Math.floor((lon + 180) / 360 * g.w));
const at = (g, lat, lon) => g.d[cell(g, lat, lon)];

/* ---- state ---- */
const G = {}, S = { lat: .67416, lon: 23.47314, site: null, hover: null, sub: 23.47, layer: null, cam: { lat: 8, lon: 12, d: 3.4 }, on: { photo: true, sun: false, relief: true, names: true, sites: true }, lim: { lo: 100, hi: 400 } };
try { const l = JSON.parse(localStorage.moonLim || "0"); if (l && isFinite(l.lo) && isFinite(l.hi)) S.lim = l; } catch {}
const hourAt = lon => mod(12 + (lon - S.sub) / 15, 24);
function tempAt(lat, lon, h) { const g = G.temp; if (!g) return null; const i = cell(g, lat, lon, 360), a = Math.floor(h) % 24, f = h - Math.floor(h), n = 360 * 720; const x = g.d[a * n + i], y = g.d[(a + 1) % 24 * n + i]; return x && y ? (x * (1 - f) + y * f) / 10 : null; }

/* ---- globe ---- */
const vert = `varying vec2 vu;varying vec3 vp;void main(){vu=uv;vp=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const frag = `precision highp float;varying vec2 vu;varying vec3 vp;uniform sampler2D tC,tR,tD;uniform float photo,relief,data,sunOn;uniform vec3 sun,eye;
void main(){vec3 n=normalize(vp);vec3 e=normalize(vec3(-n.z,0.,n.x)*-1.);if(abs(n.y)>.9999)e=vec3(0.,0.,-1.);vec3 no=cross(n,e);no*=sign(no.y+1e-6);
vec2 g=(texture2D(tR,vu).rg*255.-128.)/254.*relief;vec3 m=normalize(n-1.6*(g.x*e+g.y*no));
vec3 c=mix(vec3(.42),texture2D(tC,vu).rgb,photo);
vec3 up=vec3(0.,1.,0.);vec3 f=normalize(eye);vec3 r=normalize(cross(up,f)+vec3(1e-5));vec3 L=normalize(f*1.3-r*.8+cross(f,r)*.7);
float head=max(dot(m,L),0.);float sh=mix(1.15*head+.12,1.25*max(dot(m,sun),0.)*smoothstep(-.06,.05,dot(n,sun))+.05,sunOn*(1.-data));
vec4 d=texture2D(tD,vu);vec3 o=c*sh;if(data>.5){float k=.62+.5*head;vec3 q=d.rgb*k;float s=dot(n,sun);if(sunOn>.5)q=mix(vec3(1.),q,smoothstep(0.,.008,abs(s)));o=mix(c*.3*sh,q,d.a);}
gl_FragColor=vec4(o,1.);}`;
let R, scene, cam, mat, dataTex, queued = false;
const vec = (lat, lon) => new THREE.Vector3(Math.cos(lat * RAD) * Math.cos(lon * RAD), Math.sin(lat * RAD), -Math.cos(lat * RAD) * Math.sin(lon * RAD));
const W = 720, H = 360, px = new Uint8Array(W * H * 4);
function initGL() {
  R = new THREE.WebGLRenderer({ canvas: $("gl"), antialias: true, alpha: true }); R.outputColorSpace = THREE.LinearSRGBColorSpace; R.setPixelRatio(Math.min(devicePixelRatio, 2));
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(38, 1, .01, 50);
  dataTex = new THREE.DataTexture(px, W, H); dataTex.wrapS = THREE.RepeatWrapping; dataTex.magFilter = dataTex.minFilter = THREE.LinearFilter;
  const flat = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); flat.needsUpdate = true;
  mat = new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms: { tC: { value: flat }, tR: { value: flat }, tD: { value: dataTex }, photo: { value: 1 }, relief: { value: 1 }, data: { value: 0 }, sunOn: { value: 0 }, sun: { value: new THREE.Vector3(1, 0, 0) }, eye: { value: new THREE.Vector3() } } });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(1, 192, 96), mat));
}
const tex = u => new Promise((ok, no) => new THREE.TextureLoader().load(u, t => { t.wrapS = THREE.RepeatWrapping; t.anisotropy = R.capabilities.getMaxAnisotropy(); ok(t); }, undefined, () => no(Error(u))));
const labels = PLACES.map(p => { const s = document.createElement("span"); s.textContent = p[0]; $("names").append(s); return [s, p, THREE_vec(p[1], p[2])]; });
function THREE_vec(a, b) { return window.THREE ? vec(a, b) : null; }
for (const s of SITES) { s.v = THREE_vec(s.lat, s.lon); s.el = document.createElement("i"); s.el.className = "mk" + (s.crew ? " crew" : "") + (s.approx ? " approx" : ""); s.el.style.setProperty("--c", NATION[s.by][1]); s.lb = document.createElement("span"); s.lb.className = "ml"; s.lb.textContent = s.n; $("names").append(s.el, s.lb); }
S.site = SITES.find(s => s.n === "Apollo 11");
const byPick = [...SITES].sort((a, b) => b.crew - a.crew);
function siteAt(x, y) { if (!S.on.sites) return null; let best = null, d = 13; for (const s of byPick) if (s.xy) { const e = Math.hypot(s.xy[0] - x, s.xy[1] - y); if (e < d - .5) { d = e; best = s; } } return best; }
function draw() { if (!queued) { queued = true; requestAnimationFrame(render); } }
function project(v, w, h) { if (v.dot(cam.position) < 1.02) return null; const q = v.clone().project(cam); return [(q.x + 1) / 2 * w, (1 - q.y) / 2 * h]; }
function render() {
  queued = false; if (!R) return; const c = $("gl"), w = c.clientWidth, h = c.clientHeight;
  if (render.w !== w || render.h !== h) { R.setSize(w, h, false); render.w = w; render.h = h; cam.aspect = w / h; }
  const wide = innerWidth > 960; cam.fov = w < h ? 38 * Math.min(1.5, h / w) : 38; wide ? cam.setViewOffset(w, h, -118, 0, w, h) : cam.clearViewOffset(); cam.updateProjectionMatrix();
  cam.position.copy(vec(S.cam.lat, S.cam.lon)).multiplyScalar(S.cam.d); cam.lookAt(0, 0, 0); cam.updateMatrixWorld();
  const u = mat.uniforms; u.eye.value.copy(cam.position); u.sun.value.copy(vec(0, S.sub)); u.photo.value = +S.on.photo; u.relief.value = +S.on.relief; u.sunOn.value = +S.on.sun; u.data.value = S.layer ? 1 : 0;
  R.render(scene, cam);
  const boxes = [], hit = (x, y, hw) => boxes.some(b => Math.abs(b[0] - x) < b[2] + hw && Math.abs(b[1] - y) < 16), first = s => (s === S.site) * 4 + (s === S.hover) * 2 + s.crew;
  for (const s of SITES) { s.xy = S.on.sites ? project(s.v, w, h) : null; if (s.xy && wide && s.xy[0] < 236 && s.xy[1] < $("panel").offsetTop + $("panel").offsetHeight) s.xy = null; s.el.hidden = !s.xy; if (s.xy) { s.el.style.transform = `translate(${s.xy[0]}px,${s.xy[1]}px)`; boxes.push([s.xy[0], s.xy[1], 6]); } }
  for (const s of [...SITES].sort((a, b) => first(b) - first(a))) { s.lb.hidden = true; if (!s.xy) continue; const hw = s.n.length * 3.3 + 5, side = [1, -1].find(k => { const x = s.xy[0] + k * (hw + 11); return x - hw > 0 && x + hw < w && !hit(x, s.xy[1], hw); }) ?? (first(s) > 1 ? 1 : 0); if (!side) continue; const x = s.xy[0] + side * (hw + 11); boxes.push([x, s.xy[1], hw]); s.lb.hidden = false; s.lb.style.transform = `translate(${x}px,${s.xy[1]}px) translate(-50%,-50%)`; }
  for (const [el, p, v] of labels) { const q = S.on.names && p[3] * 3.4 / S.cam.d > (wide ? 130 : 260) && project(v, w, h); let ok = !!q;
    if (ok) { const hw = p[0].length * 3.2 + 4; if (wide && q[0] - hw < 236 || q[0] - hw < 0 || q[0] + hw > w) ok = false; if (hit(q[0], q[1], hw)) ok = false; if (ok) boxes.push([q[0], q[1], hw]); }
    el.hidden = !ok; if (ok) el.style.transform = `translate(${q[0]}px,${q[1]}px) translate(-50%,-50%)`; }
  const q = project(vec(S.lat, S.lon), w, h); $("pin").hidden = !q; if (q) $("pin").style.transform = `translate(${q[0]}px,${q[1]}px)`;
}

/* ---- data colors ---- */
const LAY = {
  height: { stops: [[-9000,"#0B2E66"],[-4500,"#3F7FD0"],[0,"#C9CED4"],[5000,"#D08A4A"],[10800,"#6B2F0E"]], ticks: ["−9 km","0","+10.8 km"], note: "Height above or below a 1,737.4 km sphere. Laser altimeter." },
  temp: { stops: [[20,"#120A12"],[90,"#4A1B1E"],[180,"#96382A"],[270,"#DB6B3C"],[340,"#F7A673"],[400,"#FFF0DC"]], ticks: ["20 K","210 K","400 K"], note: "Average temperature at the time on the slider. Unfilled cells have no data." },
  iron: { stops: [[0,"#0C2B2C"],[6,"#1C5F5C"],[12,"#2FA094"],[18,"#86D9C6"],[24,"#EAFBF4"]], ticks: ["0","12","24 wt%"], note: "Iron, given as FeO by weight, in the top few tens of cm." } };
for (const l of Object.values(LAY)) { const a = l.stops[0][0], b = l.stops.at(-1)[0], hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)); l.a = a; l.b = b; l.lut = new Uint8Array(256 * 3);
  for (let i = 0; i < 256; i++) { const x = a + (b - a) * i / 255; let k = 1; while (k < l.stops.length - 1 && x > l.stops[k][0]) k++; const [x0, c0] = l.stops[k - 1], [x1, c1] = l.stops[k], f = (x - x0) / (x1 - x0), p = hex(c0), q = hex(c1); for (let j = 0; j < 3; j++) l.lut[i * 3 + j] = p[j] + (q[j] - p[j]) * f; } }
function paint() {
  const l = LAY[S.layer]; if (!l || !dataTex) return;
  if (S.layer === "temp" && !G.temp || S.layer === "iron" && !G.feo || S.layer === "height" && !G.height) return;
  const T = G.temp?.d, n = W * H;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, o = ((H - 1 - y) * W + x) * 4; let v = null;
    if (S.layer === "temp") { const h = hourAt(-179.75 + x / 2), a = Math.floor(h) % 24, f = h - Math.floor(h), p = T[a * n + i], q = T[(a + 1) % 24 * n + i]; if (p && q) v = (p * (1 - f) + q * f) / 10; }
    else if (S.layer === "iron") v = G.feo.d[i] / 100; else v = G.height.d[(y * 4 + 2) * 2880 + x * 4 + 2] - 10000;
    if (v === null) { px[o + 3] = 0; continue; } const k = clamp(Math.round((v - l.a) / (l.b - l.a) * 255), 0, 255) * 3; px[o] = l.lut[k]; px[o + 1] = l.lut[k + 1]; px[o + 2] = l.lut[k + 2]; px[o + 3] = 255; }
  dataTex.needsUpdate = true;
}
function setLayer(k) { S.layer = S.layer === k ? null : k; document.querySelectorAll("[data-layer]").forEach(b => b.setAttribute("aria-pressed", b.dataset.layer === S.layer)); const l = LAY[S.layer]; $("key").hidden = !l;
  if (l) { const c = $("bar").getContext("2d"); for (let i = 0; i < 180; i++) { const k = Math.round(i / 179 * 255) * 3; c.fillStyle = `rgb(${l.lut[k]},${l.lut[k + 1]},${l.lut[k + 2]})`; c.fillRect(i, 0, 1, 8); } $("ticks").replaceChildren(...l.ticks.map(t => Object.assign(document.createElement("span"), { textContent: t }))); $("keynote").textContent = l.note; paint(); } draw(); }

/* ---- spot answer ---- */
const coord = (a, p, n) => `${Math.abs(a).toFixed(2)}° ${a >= 0 ? p : n}`;
function near(lat, lon) { const v = [lat, lon].map(x => x * RAD); let best = null; for (const p of PLACES) { const a = Math.acos(clamp(Math.sin(v[0]) * Math.sin(p[1] * RAD) + Math.cos(v[0]) * Math.cos(p[1] * RAD) * Math.cos(v[1] - p[2] * RAD), -1, 1)) * 1737.4; if (a < p[3] * .9 && (!best || p[3] < best[3])) best = p; } return best; }
function lpAt(lat, lon) { return G.lp?.find(r => lat >= r[0] && lat <= r[1] && lon >= r[2] && lon <= r[3]); }
function spot() {
  const { lat, lon } = S, hS = hourAt(lon), z = at(G.height, lat, lon) - 10000, sl = at(G.slope, lat, lon) / 4, tn = at(G.tmin, lat, lon) / 10, tx = at(G.tmax, lat, lon) / 10;
  const curve = Array.from({ length: 24 }, (_, h) => { const x = G.temp.d[h * W * H + cell(G.temp, lat, lon, 360)]; return x ? x / 10 : null; });
  let ramp = 0, gaps = 0; for (let i = 0; i < 24; i++) { const a = curve[i], b = curve[(i + 1) % 24]; if (a === null) gaps++; if (a !== null && b !== null && Math.abs(b - a) > Math.abs(ramp)) ramp = b - a; }
  const noon = SOLAR * Math.cos(lat * RAD), hd = at(G.feo, lat, lon) / 100, lp = lpAt(lat, lon);
  return { lat, lon, z, sl, tn, tx, curve, ramp: ramp / DAY_H, gaps, noon, hd, lp, mat: material(hd, lp) };
}
function material(hd, lp) {
  if (!lp) return null; const [, , , , fe, feS, ti, tiS, al, alS] = lp;
  // Our own cut-offs: published highlands soils sit near 4-6 wt% FeO and mare soils near 13-22 wt%.
  const type = x => x < 8 ? 'highlands' : x < 13 ? 'mixed' : 'mare', split = type(fe) !== type(hd);
  const kind = fe < 8 ? "Highlands-type soil, rich in pale feldspar" : fe < 13 ? "Mixed highlands and mare soil" : `Mare-type soil from dark basalt, ${ti >= 5 ? "high" : "low to medium"} titanium`;
  const edge = Math.min(Math.abs(fe - 8), Math.abs(fe - 13)), gap = Math.abs(fe - hd);
  const sure = split ? "Low" : edge > 2 * feS && gap < 2 ? "High" : edge > feS && gap < 4 ? "Medium" : "Low";
  const why = sure === "High" ? "Two iron maps from the same instrument agree, and the value is well clear of our cut-offs." : `${gap >= 2 ? `Two iron maps from the same instrument differ by ${gap.toFixed(1)} wt%. ` : ""}${split ? `The finer map points to ${type(hd)} soil instead. ` : ""}${edge <= 2 * feS ? "The value is close to one of our cut-offs." : ""}`;
  const ranked = SIMS.map(s => ({ ...s, dist: Math.hypot((s.feo - fe) / 5, (s.ti - ti) / 2.5, (s.al - al) / 6) })).sort((a, b) => a.dist - b.dist);
  return { fe, feS, ti, tiS, al, alS, kind, sure, why, sim: ranked[0], next: ranked[1] };
}
function verdict(p) {
  const { lo, hi } = S.lim; if (!(p.tn && p.tx)) return "Not enough temperature data here to check a chamber."; if (!(lo < hi)) return "Enter a coldest limit below the hottest limit.";
  const t = p.curve.filter(x => x !== null), ok = t.filter(x => x >= lo && x <= hi).length, out = [];
  if (lo > p.tn) out.push(`${Math.round(lo - p.tn)} K too warm for the night`); if (hi < p.tx) out.push(`${Math.round(p.tx - hi)} K short of the hottest part of the day`);
  return out.length ? `This chamber is ${out.join(" and ")}. It covers ${ok} of the ${t.length} Moon hours with data.` : "This chamber covers the full temperature range at this spot.";
}
function chart(p) {
  const w = $("body").clientWidth - 28 || 340, h = 120, l = 30, b = 18, X = t => l + t / 24 * (w - l - 4), Y = k => 6 + (1 - k / 400) * (h - b - 6), v = [...p.curve, p.curve[0]];
  let d = "", pen = false; v.forEach((k, i) => { if (k === null) pen = false; else { d += `${pen ? "L" : "M"}${X(i).toFixed(1)} ${Y(k).toFixed(1)}`; pen = true; } });
  return `<svg id="tc" viewBox="0 0 ${w} ${h}" role="img" aria-label="Surface temperature over one Moon day"><rect x="${X(6)}" y="6" width="${X(18) - X(6)}" height="${h - b - 6}" fill="rgba(79,209,255,.07)"/>${[0, 200, 400].map(k => `<line x1="${l}" x2="${w - 4}" y1="${Y(k)}" y2="${Y(k)}" stroke="rgba(110,190,230,.16)"/><text x="${l - 5}" y="${Y(k) + 3}" text-anchor="end">${k}</text>`).join("")}<path d="${d}" fill="none" stroke="#FF8A57" stroke-width="2" stroke-linejoin="round"/><line id="tl" y1="6" y2="${h - b}" stroke="#4FD1FF"/><circle id="td" r="4.5" fill="#FF8A57" stroke="#07111B" stroke-width="2"/>${[[0, "0h"], [6, "6h"], [12, "12h"], [18, "18h"], [24, "24h"]].map(([t, s]) => `<text x="${X(t)}" y="${h - 4}" text-anchor="${t === 24 ? "end" : t ? "middle" : "start"}">${s}</text>`).join("")}</svg>`;
}
const km = s => Math.acos(clamp(vec(S.lat, S.lon).dot(vec(s.lat, s.lon)), -1, 1)) * 1737.4;
function landing(p) {
  const s = S.site, others = SITES.filter(x => x !== s && km(x) < 60).sort((a, b) => km(a) - km(b)), go = others.length ? `<p>${s ? "Also nearby" : "Landings nearby"}: ${others.map(x => { const d = km(x); return `<button class="lnk" data-site="${SITES.indexOf(x)}">${x.n}</button> (${d < 1 ? "under 1" : Math.round(d)} km)`; }).join(", ")}</p>` : "";
  if (!s) return go && `<div class="blk"><h3>Moon landings</h3>${go}</div>`;
  const m = s.smp, src = m?.src || LAB, off = m && p.lp ? m.fe - p.lp[4] : 0;
  return `<div class="blk"><h3>${s.crew ? "Crewed landing" : "Robotic landing"} <span class="tag ${s.approx ? 'e">estimated position' : 'm">measured'}</span></h3><p><b>${day(s.date)}, ${NATION[s.by][0] === "India and Japan" ? s.note.split(".")[0] : NATION[s.by][0]}.</b> ${s.by === "OT" ? s.note.split(". ").slice(1).join(". ") : s.note}</p>${m ? `<dl><div><dt>Brought back</dt><dd>${m.m}. ${m.n}</dd></div><div><dt>Iron in the soil, lab</dt><dd><b>${m.fe.toFixed(1)} wt% FeO</b>${m.range ? ` at the lander; ${m.range}` : ""}. <a href="${src[1]}">${src[0]}</a></dd></div>${p.lp ? `<div><dt>Iron from orbit</dt><dd>${p.lp[4].toFixed(1)} ± ${p.lp[5].toFixed(1)} wt%${Math.abs(off) > 2 * p.lp[5] ? ", which does not match the lab value within its uncertainty. The orbital value averages about 150 km of ground" : ""}</dd></div>` : ""}</dl>` : ""}${go}</div>`;
}
let P;
function panel() {
  if (!G.ready) return; P = spot(); const p = P, m = p.mat, n = near(S.lat, S.lon), f = x => x.toFixed(1), has = p.tn && p.tx;
  $("where").textContent = S.site ? S.site.n : n ? n[0] : S.lon > -90 && S.lon < 90 ? "Near side" : "Far side"; $("iLat").value = S.lat.toFixed(2); $("iLon").value = S.lon.toFixed(2);
  const T = { m: '<span class="tag m">measured</span>', o: '<span class="tag o">modeled</span>', e: '<span class="tag e">estimated</span>' };
  $("pickSite").value = S.site ? SITES.indexOf(S.site) : "";
  $("body").innerHTML = `${landing(p)}
<div class="blk"><h3>Ground ${T.m}</h3><div class="nums"><div><b>${p.z < 0 ? "−" : "+"}${Math.abs(p.z).toLocaleString("en-US")} m</b>height</div><div><b>${f(p.sl)}°</b>slope across 4 km</div><div><b style="font-size:17px">${coord(S.lat, "N", "S")}<br>${coord(S.lon, "E", "W")}</b></div></div></div>
<div class="blk"><h3>Temperature ${T.m}</h3><div class="nums"><div><b>${has ? show(p.tx) : "–"}</b>${has ? C(p.tx) + " °C, hottest" : "no data"}</div><div><b>${has ? show(p.tn) : "–"}</b>${has ? C(p.tn) + " °C, coldest" : "no data"}</div><div><b id="tnow"></b><span id="tnowc"></span></div></div>
<div class="chart">${chart(p)}</div>${p.gaps ? `<p>${p.gaps} of 24 hourly averages are missing here, so the true extremes may be wider.</p>` : ""}</div>
<div class="blk"><h3>Sunlight ${T.o}</h3><div class="nums"><div><b id="sun"></b>W/m² on level ground now</div><div><b id="elev"></b>Sun height now</div><div><b>${Math.round(p.noon)}</b>W/m² at noon</div></div></div>
<div class="blk"><h3>Surface material ${T.e}</h3>${m ? `<p><b>${m.kind}.</b></p><p>Confidence: <b>${m.sure}.</b> ${m.why}</p><dl><div><dt>Iron (FeO) ${T.m}</dt><dd>${f(m.fe)} ± ${f(m.feS)} wt%; finer map: ${f(p.hd)}</dd></div><div><dt>Titanium (TiO₂) ${T.m}</dt><dd>${f(m.ti)} ± ${f(m.tiS)} wt%</dd></div></dl>` : "<p>No composition data here.</p>"}</div>
<div class="blk"><h3>Recreate it in a chamber</h3><dl>
<div><dt>Temperature range ${T.m}</dt><dd>${has ? `${Math.floor(p.tn)} to ${Math.ceil(p.tx)} K (${C(p.tn)} to ${C(p.tx)} °C)` : "No data"}</dd></div>
<div><dt>Fastest change ${T.m}</dt><dd>${p.gaps > 12 ? "Too little data" : `At least ${Math.abs(p.ramp).toFixed(1)} K per Earth hour, ${p.ramp < 0 ? "cooling" : "warming"}, averaged over 30 hours`}</dd></div>
<div><dt>Lamp on the sample ${T.o}</dt><dd>0 to ${Math.round(p.noon)} W/m², solar spectrum with no air (AM0)</dd></div>
<div><dt>Light and dark ${T.o}</dt><dd>${Math.abs(S.lat) > 85 ? "Set by terrain and season this close to the pole" : "About 14.8 Earth days each"}</dd></div>
${m ? `<div><dt>Closest simulant ${T.e}</dt><dd><b>${m.sim.n}</b>, a ${m.sim.kind}. Next: ${m.next.n}.</dd></div>
<div><dt>Simulant mismatch</dt><dd>FeO ${f(m.sim.feo)} against ${f(m.fe)} here; TiO₂ ${f(m.sim.ti)} against ${f(m.ti)}; Al₂O₃ ${f(m.sim.al)} against ${f(m.al)} wt%</dd></div>` : ""}</dl>
${m ? `<p>Matched on chemistry only, among four common simulants. Grain size, glass and strength are not compared. Simulant data: ${m.sim.src}.</p>` : ""}
<div class="lim"><label>Your chamber, coldest (K)<input id="cLo" type="number" min="3" max="1000" value="${S.lim.lo}"></label><label>Your chamber, hottest (K)<input id="cHi" type="number" min="3" max="1000" value="${S.lim.hi}"></label></div><div class="verdict" id="ver" role="status">${verdict(p)}</div></div>
<div class="blk"><h3>NASA and Chinese data</h3><p>Not compared yet. This version holds NASA data only. Chang'e-1 and 2 microwave temperatures come next.</p></div>`;
  $("body").querySelectorAll("[data-site]").forEach(b => b.onclick = () => goSite(SITES[b.dataset.site]));
  for (const [i, k] of [["cLo", "lo"], ["cHi", "hi"]]) $(i).oninput = e => { S.lim[k] = e.target.value === "" ? NaN : +e.target.value; $("ver").textContent = verdict(P); try { localStorage.moonLim = JSON.stringify(S.lim); } catch {} };
  now();
}
function now() {
  const h = hourAt(S.lon), mm = Math.round(h * 60) % 1440; $("clock").textContent = `${String(Math.floor(mm / 60)).padStart(2, "0")}:${String(mm % 60).padStart(2, "0")}`; $("hour").value = h;
  if (!P) return; const k = tempAt(S.lat, S.lon, h), s = Math.cos(S.lat * RAD) * Math.cos((h - 12) * 15 * RAD);
  $("tnow").textContent = k === null ? "–" : show(k); $("tnowc").textContent = k === null ? "no data at this hour" : `${C(k)} °C, now`; $("sun").textContent = Math.round(SOLAR * Math.max(0, s)); $("elev").textContent = s <= 0 ? "Night" : `${Math.round(Math.asin(s) / RAD)}°`;
  const v = $("tc").viewBox.baseVal, x = 30 + h / 24 * (v.width - 34); $("tl").setAttribute("x1", x); $("tl").setAttribute("x2", x); $("td").setAttribute("visibility", k === null ? "hidden" : "visible"); if (k !== null) { $("td").setAttribute("cx", x); $("td").setAttribute("cy", 6 + (1 - k / 400) * 96); }
}
function goSite(s, fly = true) { if (!S.on.sites) toggle("tSites", "sites"); select(s.lat, s.lon, fly, s); }
function select(lat, lon, fly, site = null) { S.site = site; S.lat = clamp(lat, -90, 90); S.lon = wrap(lon); if (fly) look(S.lat, S.lon); $("side").querySelector(".sbody").scrollTop = 0; panel(); draw(); }
function setHour(h) { S.sub = wrap(S.lon - (h - 12) * 15); if (S.layer === "temp") paint(); now(); draw(); }
const still = matchMedia("(prefers-reduced-motion:reduce)"); let anim = 0;
function look(lat, lon) { cancelAnimationFrame(anim); const a = { ...S.cam }, dl = wrap(lon - a.lon), t0 = performance.now(); lat = clamp(lat, -89, 89); if (still.matches) { S.cam.lat = lat; S.cam.lon = lon; return draw(); }
  const go = t => { const f = clamp((t - t0) / 700, 0, 1), e = f * f * (3 - 2 * f); S.cam.lat = a.lat + (lat - a.lat) * e; S.cam.lon = wrap(a.lon + dl * e); render(); if (f < 1) anim = requestAnimationFrame(go); }; anim = requestAnimationFrame(go); }

/* ---- input ---- */
function pick(x, y) { const b = $("gl").getBoundingClientRect(), r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2((x - b.left) / b.width * 2 - 1, 1 - (y - b.top) / b.height * 2), cam); const p = r.ray.intersectSphere(new THREE.Sphere(new THREE.Vector3(), 1), new THREE.Vector3()); return p && [Math.asin(clamp(p.y, -1, 1)) / RAD, Math.atan2(-p.z, p.x) / RAD]; }
const ptr = new Map(); let moved = 0, pinch = 0; const gl = $("gl"), zoom = f => { S.cam.d = clamp(1 + (S.cam.d - 1) * f, 1.25, 6); draw(); };
gl.onpointerdown = e => { cancelAnimationFrame(anim); gl.setPointerCapture(e.pointerId); if (!ptr.size) moved = 0; ptr.set(e.pointerId, [e.clientX, e.clientY]); pinch = 0; };
gl.onpointermove = e => { const o = ptr.get(e.pointerId); if (!o) { const q = R && pick(e.clientX, e.clientY); $("telem").textContent = q ? `${coord(q[0], "N", "S")}  ${coord(q[1], "E", "W")}` : ""; const b = gl.getBoundingClientRect(), s = siteAt(e.clientX - b.left, e.clientY - b.top); if (s !== S.hover) { S.hover = s; gl.style.cursor = s ? "pointer" : ""; draw(); } return; } const dx = e.clientX - o[0], dy = e.clientY - o[1]; ptr.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy);
  if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) zoom(pinch / d); pinch = d; return; } const k = (S.cam.d - 1) * 40 / gl.clientHeight; S.cam.lon = wrap(S.cam.lon - dx * k / Math.max(.25, Math.cos(S.cam.lat * RAD))); S.cam.lat = clamp(S.cam.lat + dy * k, -89, 89); draw(); };
gl.onpointerup = e => { const one = ptr.size === 1; ptr.delete(e.pointerId); if (one && moved < 6 && G.ready) { const q = pick(e.clientX, e.clientY); const b = gl.getBoundingClientRect(), s = siteAt(e.clientX - b.left, e.clientY - b.top); if (s) goSite(s, false); else if (q) select(...q); } }; gl.onpointercancel = e => ptr.delete(e.pointerId);
gl.addEventListener("wheel", e => { e.preventDefault(); zoom(Math.exp(clamp(e.deltaY, -100, 100) * .0015)); }, { passive: false });
gl.onkeydown = e => { const k = { ArrowLeft: [0, -5], ArrowRight: [0, 5], ArrowUp: [5, 0], ArrowDown: [-5, 0] }[e.key]; if (k) { S.cam.lat = clamp(S.cam.lat + k[0], -89, 89); S.cam.lon = wrap(S.cam.lon + k[1]); draw(); } else if (e.key === "+" || e.key === "=") zoom(.85); else if (e.key === "-") zoom(1.18); else if (e.key === "Enter" && G.ready) select(S.cam.lat, S.cam.lon); else return; e.preventDefault(); };
document.querySelectorAll("[data-layer]").forEach(b => b.onclick = () => setLayer(b.dataset.layer)); document.querySelectorAll("[data-go]").forEach(b => b.onclick = () => look(...b.dataset.go.split(",").map(Number)));
function toggle(i, k) { S.on[k] = !S.on[k]; $(i).setAttribute("aria-pressed", S.on[k]); if (k === "sites") $("siteKey").hidden = !S.on[k]; draw(); }
for (const [i, k] of [["tSites", "sites"], ["tPhoto", "photo"], ["tSun", "sun"], ["tRelief", "relief"], ["tNames", "names"]]) $(i).onclick = () => toggle(i, k);
for (const k in NATION) { const d = document.createElement("span"), i = document.createElement("i"); i.style.background = NATION[k][1]; d.append(i, NATION[k][0]); $("nations").append(d); }
for (const [t, c] of [["Crewed", 1], ["Robotic", 0]]) { const g = document.createElement("optgroup"); g.label = t; SITES.forEach((s, i) => { if (s.crew === c) g.append(new Option(`${s.n}, ${s.date.slice(0, 4)}`, i)); }); $("pickSite").append(g); }
$("pickSite").onchange = e => { if (e.target.value !== "" && G.ready) goSite(SITES[e.target.value]); };
$("goto").onsubmit = e => { e.preventDefault(); const [a, b] = ["iLat", "iLon"].map(i => { const t = $(i).value.trim().toUpperCase().replace("−", "-"), n = parseFloat(t); return /[SW]\s*$/.test(t) ? -Math.abs(n) : n; }), bad = !(Math.abs(a) <= 90 && b >= -180 && b <= 360); $("gerr").hidden = !bad; $("gerr").textContent = "Use a latitude from −90 to 90 and a longitude from −180 to 360."; if (!bad && G.ready) select(a, b, true); };
$("hour").oninput = e => setHour(+e.target.value);
let timer = 0; $("play").onclick = () => { if (timer) { clearInterval(timer); timer = 0; } else timer = setInterval(() => setHour(mod(hourAt(S.lon) + .25, 24)), 120); $("play").textContent = timer ? "Pause" : "Play"; $("play").setAttribute("aria-pressed", !!timer); };
new ResizeObserver(() => { draw(); }).observe($("stage"));

/* ---- start ---- */
(async () => {
  try { initGL(); } catch (e) { $("load").textContent = "This browser can't show 3D graphics. Turn on WebGL or try another browser."; return; }
  { const c = $("gl"), w = c.clientWidth, h = c.clientHeight, room = (innerWidth > 960 ? Math.min(h, w - 236) : Math.min(w, h)) * .46; S.cam.d = clamp(Math.hypot(1, h / 2 / Math.tan(19 * RAD) / room), 2.5, 6); } // whole Moon in view
  let done = 0; const jobs = [["tC", "color.jpg"], ["tR", "relief.jpg"]].map(([u, f]) => tex("data/" + f).then(t => { mat.uniforms[u].value = t; draw(); }));
  for (const k of ["height", "slope", "tmin", "tmax", "feo", "temp"]) jobs.push(grid(`data/${k}.png`).then(g => { G[k] = g; }));
  jobs.push(fetch("data/lp2deg.csv").then(r => { if (!r.ok) throw Error("lp2deg"); return r.text(); }).then(t => { G.lp = t.trim().split(/\r?\n/).slice(1).map(r => r.split(",").map(Number)); }));
  jobs.forEach(j => j.then(() => { $("load").textContent = `Loading the Moon: ${++done} of ${jobs.length} files`; }, () => {}));
  try { await Promise.all(jobs); } catch (e) { $("load").textContent = `A data file didn't load (${e.message}). Reload the page to try again.`; return; }
  G.ready = true; $("load").hidden = true; panel(); paint(); draw();
})();
}
