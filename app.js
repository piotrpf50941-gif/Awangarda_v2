// Awangarda Muay Thai – offline PWA (v1)
// Dane zapisują się lokalnie (LocalStorage). Wariant A: bez logowania i bez serwera.

const KEY = "awangarda_pwa_v1";

const $ = (id) => document.getElementById(id);

const state = load() || seed();

function seed(){
  const data = {
    athletes: ["Lisu", "Krzysiek", "Rafał"],
    exercises: ["Pompki", "Brzuszki", "Przysiady", "Plank (sek)", "Kolana na czas (30s)"],
    featuredExercise: "Pompki",
    entries: [
      { id: cryptoId(), athlete:"Lisu", exercise:"Pompki", date: isoTodayMinus(21), value: 25, note:"" },
      { id: cryptoId(), athlete:"Lisu", exercise:"Pompki", date: isoTodayMinus(7), value: 33, note:"" },
      { id: cryptoId(), athlete:"Lisu", exercise:"Pompki", date: isoTodayMinus(0), value: 38, note:"" }
    ]
  };
  save(data);
  return data;
}

function load(){
  try{
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : null;
  }catch{ return null; }
}
function save(data){
  localStorage.setItem(KEY, JSON.stringify(data));
}
function cryptoId(){
  return (crypto?.randomUUID?.() || `id_${Math.random().toString(16).slice(2)}_${Date.now()}`);
}
function isoTodayMinus(days){
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0,10);
}
function todayISO(){
  return new Date().toISOString().slice(0,10);
}
function uniq(arr){ return [...new Set(arr)]; }

function render(){
  fillSelect($("featuredExercise"), state.exercises, state.featuredExercise);
  $("featuredHint").textContent = `Aktualnie wyróżnione: ${state.featuredExercise}`;

  fillSelect($("athleteSelect"), state.athletes, state.athletes[0]);
  fillSelect($("exerciseSelect"), state.exercises, state.featuredExercise);

  fillSelect($("filterAthlete"), ["Wszyscy", ...state.athletes], "Wszyscy");
  fillSelect($("filterExercise"), ["Wszystkie", ...state.exercises], state.featuredExercise);

  $("dateInput").value = todayISO();

  renderList($("athleteList"), state.athletes, (name)=>removeAthlete(name));
  renderList($("exerciseList"), state.exercises, (name)=>removeExercise(name));

  refreshProgress();
}

function fillSelect(selectEl, options, selected){
  selectEl.innerHTML = "";
  options.forEach(opt=>{
    const o = document.createElement("option");
    o.value = opt;
    o.textContent = opt;
    if(opt === selected) o.selected = true;
    selectEl.appendChild(o);
  });
}

function renderList(ul, items, onRemove){
  ul.innerHTML = "";
  items.forEach(item=>{
    const li = document.createElement("li");
    const left = document.createElement("div");
    left.textContent = item;

    const btn = document.createElement("button");
    btn.className = "btn danger";
    btn.textContent = "Usuń";
    btn.onclick = () => onRemove(item);

    li.appendChild(left);
    li.appendChild(btn);
    ul.appendChild(li);
  });
}

function addAthlete(){
  const val = $("newAthlete").value.trim();
  if(!val) return;
  if(state.athletes.includes(val)) return;
  state.athletes.push(val);
  $("newAthlete").value = "";
  save(state);
  render();
}
function addExercise(){
  const val = $("newExercise").value.trim();
  if(!val) return;
  const normalized = val[0].toUpperCase() + val.slice(1);
  if(state.exercises.includes(normalized)) return;
  state.exercises.push(normalized);
  $("newExercise").value = "";
  save(state);
  render();
}
function removeAthlete(name){
  state.athletes = state.athletes.filter(a=>a!==name);
  state.entries = state.entries.filter(e=>e.athlete!==name);
  save(state);
  render();
}
function removeExercise(name){
  state.exercises = state.exercises.filter(x=>x!==name);
  state.entries = state.entries.filter(e=>e.exercise!==name);
  if(state.featuredExercise===name){
    state.featuredExercise = state.exercises[0] || "Pompki";
  }
  save(state);
  render();
}

function setFeatured(){
  state.featuredExercise = $("featuredExercise").value;
  save(state);
  render();
}

function saveEntry(){
  const athlete = $("athleteSelect").value;
  const exercise = $("exerciseSelect").value;
  const date = $("dateInput").value || todayISO();
  const value = Number($("valueInput").value);
  const note = $("noteInput").value.trim();

  if(!athlete || !exercise) return;
  if(!Number.isFinite(value) || value < 0) return;

  state.entries.push({ id: cryptoId(), athlete, exercise, date, value, note });
  state.entries.sort((a,b)=>a.date.localeCompare(b.date));

  $("valueInput").value = "";
  $("noteInput").value = "";

  save(state);
  refreshProgress();
}

function clearAll(){
  localStorage.removeItem(KEY);
  location.reload();
}

function refreshProgress(){
  const fa = $("filterAthlete").value;
  const fe = $("filterExercise").value;

  const filtered = state.entries.filter(e=>{
    const okA = (fa === "Wszyscy") || e.athlete === fa;
    const okE = (fe === "Wszystkie") || e.exercise === fe;
    return okA && okE;
  });

  renderStats(filtered);
  renderHistory(filtered);
  renderChart(filtered);
}

function renderStats(entries){
  const statsEl = $("stats");
  statsEl.innerHTML = "";
  if(entries.length === 0){
    statsEl.appendChild(pill("Brak danych dla filtra"));
    return;
  }
  const values = entries.map(e=>e.value);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const first = entries[0].value;
  const last = entries[entries.length-1].value;
  const delta = last - first;

  statsEl.appendChild(pill(`Wpisów: ${entries.length}`));
  statsEl.appendChild(pill(`Min: ${min}`));
  statsEl.appendChild(pill(`Max: ${max}`));
  statsEl.appendChild(pill(`Pierwszy: ${first}`));
  statsEl.appendChild(pill(`Ostatni: ${last}`));
  statsEl.appendChild(pill(`Zmiana: ${delta >= 0 ? "+" : ""}${delta}`));
}

function pill(text){
  const d = document.createElement("div");
  d.className = "pill";
  d.textContent = text;
  return d;
}

function renderHistory(entries){
  const history = $("history");
  history.innerHTML = "";
  if(entries.length === 0){
    history.innerHTML = `<div class="small">Brak wpisów.</div>`;
    return;
  }

  [...entries].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,60).forEach(e=>{
    const row = document.createElement("div");
    row.className = "entry";
    row.innerHTML = `
      <div>
        <div><strong>${escapeHtml(e.athlete)}</strong> • ${escapeHtml(e.exercise)}</div>
        <div class="small">${e.date}${e.note ? " • " + escapeHtml(e.note) : ""}</div>
      </div>
      <div style="text-align:right">
        <div style="font-weight:900; font-size:18px">${e.value}</div>
        <button class="btn danger" style="padding:6px 10px; border-radius:10px" data-del="${e.id}">Usuń</button>
      </div>
    `;
    history.appendChild(row);
  });

  history.querySelectorAll("[data-del]").forEach(btn=>{
    btn.addEventListener("click", ()=>{
      const id = btn.getAttribute("data-del");
      state.entries = state.entries.filter(x=>x.id!==id);
      save(state);
      refreshProgress();
    });
  });
}

function renderChart(entries){
  const svg = $("chart");
  svg.innerHTML = "";

  if(entries.length < 2){
    svg.innerHTML = `<text x="20" y="40" fill="rgba(226,232,240,.75)" font-size="14">
      Dodaj co najmniej 2 wpisy, żeby zobaczyć wykres.
    </text>`;
    return;
  }

  const data = [...entries].sort((a,b)=>a.date.localeCompare(b.date));

  const w = 800, h = 260;
  const pad = {l:50, r:20, t:20, b:40};

  const vals = data.map(d=>d.value);
  const minV = Math.min(...vals);
  const maxV = Math.max(...vals);

  const x = (i)=> pad.l + (i*(w-pad.l-pad.r)/(data.length-1));
  const y = (v)=> {
    const range = (maxV-minV) || 1;
    return pad.t + (h-pad.t-pad.b) * (1 - (v-minV)/range);
  };

  svg.appendChild(line(pad.l, pad.t, pad.l, h-pad.b, 2, "rgba(148,163,184,.35)"));
  svg.appendChild(line(pad.l, h-pad.b, w-pad.r, h-pad.b, 2, "rgba(148,163,184,.35)"));

  svg.appendChild(textEl(10, pad.t+5, `${maxV}`, 12, "rgba(226,232,240,.75)"));
  svg.appendChild(textEl(10, h-pad.b, `${minV}`, 12, "rgba(226,232,240,.75)"));

  let dPath = "";
  data.forEach((pt,i)=>{
    const X = x(i), Y = y(pt.value);
    dPath += (i===0?`M ${X} ${Y}`:` L ${X} ${Y}`);
  });

  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", dPath);
  path.setAttribute("fill", "none");
  path.setAttribute("stroke", "rgba(56,189,248,.95)");
  path.setAttribute("stroke-width", "3");
  path.setAttribute("stroke-linecap", "round");
  svg.appendChild(path);

  data.forEach((pt,i)=>{
    const X = x(i), Y = y(pt.value);
    svg.appendChild(circle(X, Y, 5, "rgba(34,197,94,.95)"));
    if(i===0 || i===data.length-1){
      svg.appendChild(textEl(X-24, h-14, pt.date.slice(5), 11, "rgba(226,232,240,.7)"));
    }
  });
}

function line(x1,y1,x2,y2,sw,stroke){
  const el = document.createElementNS("http://www.w3.org/2000/svg","line");
  el.setAttribute("x1",x1); el.setAttribute("y1",y1);
  el.setAttribute("x2",x2); el.setAttribute("y2",y2);
  el.setAttribute("stroke",stroke);
  el.setAttribute("stroke-width",sw);
  return el;
}
function circle(cx,cy,r,fill){
  const el = document.createElementNS("http://www.w3.org/2000/svg","circle");
  el.setAttribute("cx",cx); el.setAttribute("cy",cy);
  el.setAttribute("r",r);
  el.setAttribute("fill",fill);
  return el;
}
function textEl(x,y,txt,size,fill){
  const el = document.createElementNS("http://www.w3.org/2000/svg","text");
  el.setAttribute("x",x); el.setAttribute("y",y);
  el.setAttribute("font-size",size);
  el.setAttribute("fill",fill);
  el.textContent = txt;
  return el;
}
function escapeHtml(s){
  return String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
}

$("addAthlete").addEventListener("click", addAthlete);
$("addExercise").addEventListener("click", addExercise);
$("saveFeatured").addEventListener("click", setFeatured);
$("saveEntry").addEventListener("click", saveEntry);
$("clearAll").addEventListener("click", clearAll);

$("filterAthlete").addEventListener("change", refreshProgress);
$("filterExercise").addEventListener("change", refreshProgress);

// Install prompt (Android/desktop)
let deferredPrompt = null;
window.addEventListener("beforeinstallprompt", (e)=>{
  e.preventDefault();
  deferredPrompt = e;
  $("installBtn").hidden = false;
});
$("installBtn").addEventListener("click", async ()=>{
  if(!deferredPrompt) return;
  deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  deferredPrompt = null;
  $("installBtn").hidden = true;
});

// Service worker
if("serviceWorker" in navigator){
  window.addEventListener("load", ()=>{
    navigator.serviceWorker.register("sw.js");
  });
}


/* =========================
   EXPORT: XLSX (minimal) + PDF (minimal)
   - XLSX: generator .xlsx (ZIP store, inline strings)
   - PDF: simple text report (A4) without external libraries
========================= */

function getEntriesForExport(mode){
  // mode: "group" | "person"
  const fe = $("filterExercise")?.value || "Wszystkie";
  const fa = $("filterAthlete")?.value || "Wszyscy";

  return state.entries
    .filter(e => (fe === "Wszystkie" || e.exercise === fe))
    .filter(e => (mode === "group" ? true : (fa !== "Wszyscy" && e.athlete === fa)))
    .sort((a,b)=>a.date.localeCompare(b.date));
}

function downloadBlob(blob, filename){
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(()=>URL.revokeObjectURL(url), 1000);
}

// ---- Minimal ZIP writer (STORE only) ----
function crc32(buf){
  let crc = ~0;
  for (let i=0;i<buf.length;i++){
    crc ^= buf[i];
    for(let j=0;j<8;j++){
      crc = (crc>>>1) ^ (0xEDB88320 & (-(crc & 1)));
    }
  }
  return ~crc >>> 0;
}
function u32(n){ return [n&255,(n>>>8)&255,(n>>>16)&255,(n>>>24)&255]; }
function u16(n){ return [n&255,(n>>>8)&255]; }
function strToUtf8(s){ return new TextEncoder().encode(s); }

function zipStore(files){
  // files: [{name, data(Uint8Array)}]
  let offset = 0;
  const parts = [];
  const central = [];

  for(const f of files){
    const nameBytes = strToUtf8(f.name);
    const data = f.data;
    const crc = crc32(data);
    const size = data.length;

    // Local file header
    const lfh = [
      ...u32(0x04034b50),
      ...u16(20),          // version
      ...u16(0),           // flags
      ...u16(0),           // compression 0 = store
      ...u16(0),...u16(0), // time/date
      ...u32(crc),
      ...u32(size),
      ...u32(size),
      ...u16(nameBytes.length),
      ...u16(0)            // extra len
    ];
    parts.push(new Uint8Array(lfh), nameBytes, data);

    // Central directory header
    const cdh = [
      ...u32(0x02014b50),
      ...u16(20),...u16(20),
      ...u16(0),
      ...u16(0),
      ...u16(0),...u16(0),
      ...u32(crc),
      ...u32(size),
      ...u32(size),
      ...u16(nameBytes.length),
      ...u16(0),...u16(0),
      ...u16(0),...u16(0),
      ...u32(0),
      ...u32(offset)
    ];
    central.push(new Uint8Array(cdh), nameBytes);

    offset += lfh.length + nameBytes.length + data.length;
  }

  const centralStart = offset;
  for(const c of central){
    parts.push(c);
    offset += c.length;
  }

  const centralSize = offset - centralStart;

  const eocd = [
    ...u32(0x06054b50),
    ...u16(0),...u16(0),
    ...u16(files.length),
    ...u16(files.length),
    ...u32(centralSize),
    ...u32(centralStart),
    ...u16(0)
  ];
  parts.push(new Uint8Array(eocd));

  return new Blob(parts, {type:"application/zip"});
}

// ---- XLSX parts (minimal) ----
function xmlEscape(s){
  return String(s)
    .replaceAll("&","&amp;")
    .replaceAll("<","&lt;")
    .replaceAll(">","&gt;")
    .replaceAll('"',"&quot;");
}
function colName(n){
  let s="";
  while(n>0){
    const m=(n-1)%26;
    s=String.fromCharCode(65+m)+s;
    n=Math.floor((n-1)/26);
  }
  return s;
}
function sheetXml(rows){
  let out = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
            `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">` +
            `<sheetData>`;
  for(let r=0;r<rows.length;r++){
    out += `<row r="${r+1}">`;
    for(let c=0;c<rows[r].length;c++){
      const v = rows[r][c];
      const cellRef = `${colName(c+1)}${r+1}`;
      if(typeof v === "number" && Number.isFinite(v)){
        out += `<c r="${cellRef}" t="n"><v>${v}</v></c>`;
      }else{
        out += `<c r="${cellRef}" t="inlineStr"><is><t>${xmlEscape(v ?? "")}</t></is></c>`;
      }
    }
    out += `</row>`;
  }
  out += `</sheetData></worksheet>`;
  return out;
}
function buildXlsx(rows, sheetName="Dane"){
  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
    `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>` +
    `<Default Extension="xml" ContentType="application/xml"/>` +
    `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>` +
    `<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>` +
    `</Types>`;

  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
    `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>` +
    `</Relationships>`;

  const wb = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" ` +
    `xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">` +
    `<sheets><sheet name="${xmlEscape(sheetName)}" sheetId="1" r:id="rId1"/></sheets></workbook>`;

  const wbRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>` +
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
    `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>` +
    `</Relationships>`;

  const sheet1 = sheetXml(rows);

  const files = [
    {name:"[Content_Types].xml", data:strToUtf8(contentTypes)},
    {name:"_rels/.rels", data:strToUtf8(rels)},
    {name:"xl/workbook.xml", data:strToUtf8(wb)},
    {name:"xl/_rels/workbook.xml.rels", data:strToUtf8(wbRels)},
    {name:"xl/worksheets/sheet1.xml", data:strToUtf8(sheet1)}
  ];

  return zipStore(files);
}

// ---- PDF (minimal, text only) ----
function buildPdf(lines){
  const enc = (s)=>new TextEncoder().encode(s);
  const header = "%PDF-1.4\n";

  function obj(n, content){
    return `${n} 0 obj\n${content}\nendobj\n`;
  }

  let body = "";
  body += obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
  body += obj(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  body += obj(3, "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>");
  body += obj(4, "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>");

  const fontSize = 11;
  let stream = "BT\n/F1 " + fontSize + " Tf\n";
  stream += "40 800 Td\n";
  const safeLines = lines.slice(0, 60);
  for(const ln of safeLines){
    const text = String(ln).replaceAll("\\","\\\\").replaceAll("(","\\(").replaceAll(")","\\)");
    stream += `(${text}) Tj\n0 -14 Td\n`;
  }
  stream += "ET\n";
  const streamBytes = enc(stream);
  body += obj(5, `<< /Length ${streamBytes.length} >>\nstream\n${stream}\nendstream`);

  // xref offsets
  const positions = [0];
  const re = /(\d+) 0 obj/g;
  let m;
  while((m=re.exec(body))!==null){
    positions.push(m.index);
  }
  const xrefStart = header.length + body.length;

  let xref = "xref\n0 6\n0000000000 65535 f \n";
  for(let i=1;i<=5;i++){
    const off = header.length + positions[i];
    xref += String(off).padStart(10,"0") + " 00000 n \n";
  }
  const trailer = `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`;

  const pdfStr = header + body + xref + trailer;
  return new Blob([enc(pdfStr)], {type:"application/pdf"});
}

function exportXlsx(mode){
  const entries = getEntriesForExport(mode);
  const fe = $("filterExercise")?.value || "Wszystkie";
  const fa = $("filterAthlete")?.value || "Wszyscy";

  if(mode === "person" && fa === "Wszyscy"){
    alert("Ustaw filtr zawodnika (nie 'Wszyscy'), żeby pobrać XLSX dla osoby.");
    return;
  }
  if(entries.length === 0){
    alert("Brak danych do eksportu dla wybranego filtra.");
    return;
  }

  const rows = [["Data","Zawodnik","Ćwiczenie","Wynik","Notatka"]];
  for(const e of entries){
    rows.push([e.date, e.athlete, e.exercise, Number(e.value), e.note || ""]);
  }

  const namePart = (mode==="group") ? "GRUPA" : fa.replaceAll(" ","_");
  const exPart = (fe==="Wszystkie") ? "WSZYSTKIE" : fe.replaceAll(" ","_");
  const filename = `Awangarda_${namePart}_${exPart}.xlsx`;

  const blob = buildXlsx(rows, "Awangarda");
  downloadBlob(blob, filename);
}

function exportPdf(mode){
  const entries = getEntriesForExport(mode);
  const fe = $("filterExercise")?.value || "Wszystkie";
  const fa = $("filterAthlete")?.value || "Wszyscy";

  if(mode === "person" && fa === "Wszyscy"){
    alert("Ustaw filtr zawodnika (nie 'Wszyscy'), żeby pobrać PDF dla osoby.");
    return;
  }
  if(entries.length === 0){
    alert("Brak danych do eksportu dla wybranego filtra.");
    return;
  }

  const title = (mode==="group") ? "Raport – Grupa (Awangarda)" : `Raport – ${fa}`;
  const exLine = `Ćwiczenie: ${fe}`;
  const now = new Date();
  const meta = `Wygenerowano: ${now.toISOString().slice(0,10)} ${now.toTimeString().slice(0,5)}`;

  const lines = [title, exLine, meta, "----------------------------------------"];
  for(const e of entries){
    const line = `${e.date} | ${e.athlete} | ${e.exercise} | ${e.value}` + (e.note ? ` | ${e.note}` : "");
    lines.push(line.length > 95 ? line.slice(0,92) + "…" : line);
  }

  const namePart = (mode==="group") ? "GRUPA" : fa.replaceAll(" ","_");
  const exPart = (fe==="Wszystkie") ? "WSZYSTKIE" : fe.replaceAll(" ","_");
  const filename = `Awangarda_${namePart}_${exPart}.pdf`;

  const blob = buildPdf(lines);
  downloadBlob(blob, filename);
}

window.addEventListener("load", ()=>{
  const bxg = document.getElementById("exportXlsxGroup");
  const bxp = document.getElementById("exportXlsxPerson");
  const bpg = document.getElementById("exportPdfGroup");
  const bpp = document.getElementById("exportPdfPerson");

  if(bxg) bxg.addEventListener("click", ()=>exportXlsx("group"));
  if(bxp) bxp.addEventListener("click", ()=>exportXlsx("person"));
  if(bpg) bpg.addEventListener("click", ()=>exportPdf("group"));
  if(bpp) bpp.addEventListener("click", ()=>exportPdf("person"));
});


render();
