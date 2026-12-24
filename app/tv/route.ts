import { NextRequest } from "next/server";
import { AUTH_COOKIE, isAuthorized } from "@/lib/auth";
import { BRIDGE_HEADER, hasBridgeSecret } from "@/lib/bridge";
import { tv } from "@/lib/tv/connection";
import { listMacros } from "@/lib/tv/automation";
import { getHome, THEMES } from "@/lib/tv/home";
import { listMedia } from "@/lib/tv/media";

// Tela inicial personalizada que abre no navegador da TV.
// O navegador do webOS 3.5 é antigo: HTML gerado aqui, CSS sem variáveis/grid e JS em ES5 puro.

type Tile = { kind: "app" | "input" | "macro"; id: string; label: string; icon?: string; bg?: string };

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export async function GET(req: NextRequest) {
  const home = getHome();
  const key = req.nextUrl.searchParams.get("k");
  const preview = req.nextUrl.searchParams.get("preview") === "1";
  const viaCookie = isAuthorized(req.cookies.get(AUTH_COOKIE)?.value) || hasBridgeSecret(req.headers.get(BRIDGE_HEADER));
  if (key !== home.key && !(preview && viaCookie)) return new Response("Não autorizado", { status: 401 });

  const t = THEMES[home.theme] ?? THEMES.grafite;
  const icon = (u?: string) => (!u ? undefined : preview ? `/api/tv/icon?u=${encodeURIComponent(u)}` : u);

  let apps: Tile[] = [];
  let inputs: Tile[] = [];
  try {
    const lp = await tv.request<{ launchPoints?: Array<{ id: string; title: string; icon?: string; largeIcon?: string; bgColor?: string; systemApp?: boolean }> }>(
      "ssap://com.webos.applicationManager/listLaunchPoints", {}, 5000,
    );
    const all = lp.launchPoints ?? [];
    const pick = home.favorites.length
      ? home.favorites.map((id) => all.find((a) => a.id === id)).filter((a): a is (typeof all)[number] => Boolean(a))
      : all.filter((a) => !a.systemApp).slice(0, 12);
    apps = pick.map((a) => ({ kind: "app", id: a.id, label: a.title, icon: icon(a.largeIcon || a.icon), bg: a.bgColor }));
    if (home.showInputs) {
      const r = await tv.request<{ devices?: Array<{ id: string; label: string; connected: boolean }> }>("ssap://tv/getExternalInputList", {}, 5000);
      inputs = [{ kind: "app", id: "com.webos.app.livetv", label: "TV ao vivo" } as Tile].concat(
        (r.devices ?? []).filter((d) => d.connected).map((d) => ({ kind: "input" as const, id: d.id, label: d.label })),
      );
    }
  } catch {
    // TV ocupada ou fora: a página abre mesmo assim, só sem as listas
  }
  const macros: Tile[] = home.showMacros ? listMacros().map((m) => ({ kind: "macro", id: m.id, label: m.name })) : [];

  const wall = home.wallpaper && listMedia().some((m) => m.id === home.wallpaper && m.mime.startsWith("image/")) ? `/api/media/${home.wallpaper}` : null;

  const tileHtml = (x: Tile, big: boolean) =>
    `<a href="#" class="tile${big ? " big" : ""}" data-kind="${x.kind}" data-id="${esc(x.id)}" data-label="${esc(x.label)}">` +
    (big
      ? `<span class="art" style="background:${esc(x.bg || t.panel)}">${x.icon ? `<img src="${esc(x.icon)}" alt="">` : `<b>${esc(x.label.slice(0, 1))}</b>`}</span><span class="name">${esc(x.label)}</span>`
      : `<span class="pill">${esc(x.label)}</span>`) +
    `</a>`;

  const row = (title: string, items: Tile[], big: boolean) =>
    items.length ? `<section class="row"><h2>${esc(title)}</h2><div class="strip" data-row>${items.map((i) => tileHtml(i, big)).join("")}</div></section>` : "";

  const html = `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(home.title || "Início")}</title>
<style>
*{box-sizing:border-box;margin:0;padding:0}
html,body{height:100%;overflow:hidden}
body{background:${t.bg};color:${t.fg};font-family:"LG Smart UI","Helvetica Neue",Arial,sans-serif;font-size:1.25vw;-webkit-font-smoothing:antialiased}
.wall{position:fixed;left:0;top:0;right:0;bottom:0;background-size:cover;background-position:center;${wall ? `background-image:url(${wall});` : ""}}
.shade{position:fixed;left:0;top:0;right:0;bottom:0;background:${wall ? `linear-gradient(90deg,${t.bg} 0%,rgba(0,0,0,.55) 55%,rgba(0,0,0,.25) 100%)` : "transparent"}}
.page{position:relative;height:100%;padding:4.5vh 5vw 4vh;display:-webkit-box;display:-webkit-flex;display:flex;-webkit-flex-direction:column;flex-direction:column}
header{display:-webkit-flex;display:flex;-webkit-align-items:flex-end;align-items:flex-end;-webkit-justify-content:space-between;justify-content:space-between;margin-bottom:4vh;-webkit-transition:all .6s;transition:all .6s}
.clock{font-size:6.4vw;font-weight:300;letter-spacing:-.15vw;line-height:1}
.date{font-size:1.5vw;color:${t.muted};margin-top:.8vh;text-transform:capitalize}
.hello{text-align:right}
.hello h1{font-size:2.2vw;font-weight:600}
.hello p{font-size:1.25vw;color:${t.muted};margin-top:.6vh;max-width:36vw}
.rows{-webkit-flex:1;flex:1;-webkit-transition:opacity .6s;transition:opacity .6s}
.row{margin-bottom:3.4vh}
.row h2{font-size:1.1vw;font-weight:600;color:${t.muted};text-transform:uppercase;letter-spacing:.12vw;margin-bottom:1.4vh}
.strip{display:-webkit-flex;display:flex;-webkit-flex-wrap:nowrap;flex-wrap:nowrap}
.tile{display:block;color:inherit;text-decoration:none;outline:none;margin-right:1.2vw;-webkit-transition:-webkit-transform .15s;transition:transform .15s}
.tile.big{width:12.2vw}
.art{display:block;height:6.9vw;border-radius:.6vw;overflow:hidden;border:.2vw solid transparent;text-align:center;line-height:6.9vw}
.art img{width:100%;height:100%;object-fit:contain}
.art b{font-size:2.6vw;color:${t.fg}}
.name{display:block;margin-top:.9vh;font-size:1.05vw;color:${t.muted};white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pill{display:inline-block;padding:1.3vh 1.6vw;border-radius:5vw;background:${t.panel};border:.2vw solid transparent;font-size:1.15vw;white-space:nowrap}
.tile.focus{-webkit-transform:scale(1.07);transform:scale(1.07)}
.tile.focus .art,.tile.focus .pill{border-color:${t.accent}}
.tile.focus .name{color:${t.fg}}
.tile.focus .pill{background:${t.accent};color:${t.accentFg}}
footer{font-size:.95vw;color:${t.muted};opacity:.8}
.toast{position:fixed;left:50%;bottom:6vh;-webkit-transform:translateX(-50%);transform:translateX(-50%);background:${t.panel};color:${t.fg};padding:1.4vh 2vw;border-radius:.6vw;font-size:1.2vw;opacity:0;-webkit-transition:opacity .3s;transition:opacity .3s;border-left:.35vw solid ${t.accent}}
.toast.show{opacity:1}
body.ambient .rows,body.ambient footer{opacity:0}
body.ambient header{position:absolute;left:0;right:0;top:34vh;margin:0;padding:0 5vw}
body.ambient .clock{font-size:12vw}
</style></head>
<body>
<div class="wall"></div><div class="shade"></div>
<div class="page">
  <header>
    <div><div class="clock" id="clock">--:--</div><div class="date" id="date"></div></div>
    <div class="hello"><h1 id="hello">${esc(home.title)}</h1>${home.note ? `<p>${esc(home.note)}</p>` : ""}</div>
  </header>
  <div class="rows">
    ${row("Apps", apps, true)}
    ${row("Entradas", inputs, false)}
    ${row("Automações", macros, false)}
    ${!apps.length && !inputs.length && !macros.length ? `<p style="color:${t.muted}">Não consegui ler a lista de apps da TV agora. Recarregue em alguns segundos.</p>` : ""}
  </div>
  <footer>Setas para navegar · OK para abrir · botão Home volta para a tela da LG</footer>
</div>
<div class="toast" id="toast"></div>
<script>
(function(){
  var KEY=${JSON.stringify(home.key)}, VERSION=${home.version}, AMBIENT=${home.ambientMinutes}, PREVIEW=${preview ? "true" : "false"};
  var DIAS=["domingo","segunda-feira","terça-feira","quarta-feira","quinta-feira","sexta-feira","sábado"];
  var MESES=["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
  function pad(n){return n<10?"0"+n:""+n}
  function tick(){
    var d=new Date();
    document.getElementById("clock").innerHTML=pad(d.getHours())+":"+pad(d.getMinutes());
    document.getElementById("date").innerHTML=DIAS[d.getDay()]+", "+d.getDate()+" de "+MESES[d.getMonth()];
  }
  tick(); setInterval(tick,5000);

  var rows=[], r=0, c=0, i, els=document.querySelectorAll("[data-row]");
  for(i=0;i<els.length;i++){rows.push(els[i].querySelectorAll(".tile"))}
  function focus(nr,nc){
    if(!rows.length)return;
    nr=Math.max(0,Math.min(rows.length-1,nr));
    nc=Math.max(0,Math.min(rows[nr].length-1,nc));
    var old=rows[r]&&rows[r][c]; if(old)old.className=old.className.replace(" focus","");
    r=nr;c=nc; var el=rows[r][c]; el.className+=" focus";
    var strip=el.parentNode, left=el.offsetLeft-strip.offsetLeft;
    if(left+el.offsetWidth>strip.scrollLeft+strip.offsetWidth)strip.scrollLeft=left+el.offsetWidth-strip.offsetWidth;
    if(left<strip.scrollLeft)strip.scrollLeft=left;
  }
  focus(0,0);

  var toastT;
  function toast(msg){var t=document.getElementById("toast");t.innerHTML=msg;t.className="toast show";clearTimeout(toastT);toastT=setTimeout(function(){t.className="toast"},2500)}
  function act(el){
    if(PREVIEW){toast("Prévia: "+el.getAttribute("data-label"));return}
    toast("Abrindo "+el.getAttribute("data-label")+"...");
    var x=new XMLHttpRequest();
    x.open("POST","/api/tvhome/action?k="+KEY,true);
    x.setRequestHeader("Content-Type","application/json");
    x.onload=function(){if(x.status>=300){try{toast(JSON.parse(x.responseText).error)}catch(e){toast("Não deu certo")}}};
    x.onerror=function(){toast("Sem conexão com o servidor")};
    x.send(JSON.stringify({kind:el.getAttribute("data-kind"),id:el.getAttribute("data-id")}));
  }

  var idle=0, ambient=false;
  function wake(){idle=0;if(ambient){ambient=false;document.body.className="";return true}return false}
  if(AMBIENT>0)setInterval(function(){idle+=10;if(!ambient&&idle>=AMBIENT*60){ambient=true;document.body.className="ambient"}},10000);

  document.addEventListener("keydown",function(e){
    if(wake()){e.preventDefault();return}
    var k=e.keyCode;
    if(k===37){focus(r,c-1)}else if(k===39){focus(r,c+1)}
    else if(k===38){focus(r-1,c)}else if(k===40){focus(r+1,c)}
    else if(k===13){if(rows[r]&&rows[r][c])act(rows[r][c])}
    else return;
    e.preventDefault();
  });
  document.addEventListener("mousemove",function(){wake()});
  for(i=0;i<rows.length;i++){(function(ri){
    for(var j=0;j<rows[ri].length;j++){(function(cj){
      var el=rows[ri][cj];
      el.addEventListener("mouseover",function(){focus(ri,cj)});
      el.addEventListener("click",function(e){e.preventDefault();act(el)});
    })(j)}
  })(i)}

  // recarrega quando as configurações mudarem no painel
  if(!PREVIEW)setInterval(function(){
    var x=new XMLHttpRequest();x.open("GET","/api/tvhome/version?k="+KEY,true);
    x.onload=function(){try{if(JSON.parse(x.responseText).version!==VERSION)location.reload()}catch(e){}};
    x.send();
  },15000);
})();
</script>
</body></html>`;
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}
