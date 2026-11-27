const $=id=>document.getElementById(id);let data={events:[],snapshots:[]};async function loadStatus(){
  const overall=$("overallStatus"),message=$("statusMessage"),rows=$("checks");
  try{
    const response=await fetch("/api/status",{cache:"no-store"});
    if(!response.ok)throw Error("HTTP "+response.status);
    const result=await response.json();
    const services=Array.isArray(result.services)?result.services:[];
    const names={website:"Site principal",discord:"Discord",bot:"Bot / Gateway",supabase:"Supabase"};
    const labels={operational:"Operacional",degraded:"Instabilidade",offline:"Indisponível",unknown:"Sem dados"};
    rows.replaceChildren();
    ["website","discord","bot","supabase"].forEach(key=>{
      const service=services.find(item=>item.key===key);
      const row=document.createElement("div");row.className="service-row";
      const name=document.createElement("span");name.textContent=names[key];
      const state=document.createElement("b");state.textContent=service?labels[service.status]||"Sem dados":"Sem dados";
      state.className=service?.status==="operational"?"ok":service?.status==="offline"?"fail":"pending-state";
      row.append(name,state);rows.append(row);
    });
    const good=services.length>0&&services.every(item=>item.status==="operational");
    const down=services.some(item=>item.status==="offline"||item.status==="degraded");
    overall.textContent=good?"OPERACIONAL":down?"ATENÇÃO":"PENDING";
    overall.className=good?"status-pill ok":down?"status-pill warning":"status-pill pending-pill";
    message.textContent="Última confirmação: "+new Date(result.checked_at).toLocaleTimeString("pt-BR");
    if(result.online_users_status==="confirmed"&&Number.isInteger(result.online_users)){
      $("online").textContent=result.online_users.toLocaleString("pt-BR");
      $("onlineSource").textContent="Contagem confirmada na call dinâmica configurada no bot.";
    }else{
      $("online").textContent="—";
      $("onlineSource").textContent="Não foi possível confirmar a call dinâmica.";
    }
  }catch(error){
    overall.textContent="PENDING";overall.className="status-pill pending-pill";
    message.textContent="Aguardando confirmação dos serviços. Nova tentativa automática em instantes.";
    $("online").textContent="—";$("onlineSource").textContent="Aguardando confirmação da call dinâmica.";
  }
}
async function load(){try{const r=await fetch("/api/metrics",{cache:"no-store"});if(!r.ok)throw Error();data=await r.json();const s=data.latest||{};$("members").textContent=s.member_count??"—";$("voiceUsers").textContent=s.active_users??"—";$("voiceRooms").textContent=(s.active_rooms??"—")+" calls ativas";$("joins").textContent=data.joins;$("leaves").textContent=data.leaves;$("peak").textContent=data.peak??"—";$("memberSource").textContent=s.member_count==null?"Aguardando bot":"Atualizado pelo bot";$("events").innerHTML=data.events.slice(0,15).map(e=>'<tr><td>'+(e.event_type==="join"?"<b style=\"color:#38c987\">Entrada</b>":"<b style=\"color:#f04444\">Saída</b>")+'</td><td>'+new Date(e.occurred_at).toLocaleString("pt-BR")+'</td></tr>').join("")||'<tr><td colspan="2">Nenhum registro.</td></tr>';$("calls").innerHTML=data.snapshots.slice(0,15).map(x=>'<tr><td>'+new Date(x.recorded_at).toLocaleString("pt-BR")+'</td><td>'+x.member_count+'</td><td>'+x.active_users+'</td><td>'+x.active_rooms+'</td></tr>').join("")||'<tr><td colspan="4">Aguardando bot.</td></tr>';$("updated").textContent="Atualizado "+new Date().toLocaleTimeString("pt-BR");draw()}catch{$("updated").textContent="Métricas aguardando configuração"}}function draw(){const c=$("chart"),ctx=c.getContext("2d"),w=c.clientWidth,h=220,dpr=devicePixelRatio||1;c.width=w*dpr;c.height=h*dpr;ctx.scale(dpr,dpr);ctx.clearRect(0,0,w,h);const days=+$("range").value,cut=Date.now()-days*86400000,ev=data.events.filter(x=>new Date(x.occurred_at)>cut),sn=data.snapshots.filter(x=>new Date(x.recorded_at)>cut);if(!ev.length&&!sn.length){$("emptyChart").style.display="block";return}$("emptyChart").style.display="none";const n=days===1?24:Math.min(days,30),b=Array.from({length:n},()=>[0,0,0]);ev.forEach(e=>{const i=Math.min(n-1,Math.floor((new Date(e.occurred_at)-cut)/(days*86400000)*n));if(i>=0)b[i][e.event_type==="join"?0:1]++});sn.forEach(s=>{const i=Math.min(n-1,Math.floor((new Date(s.recorded_at)-cut)/(days*86400000)*n));if(i>=0)b[i][2]=Math.max(b[i][2],s.active_users)});const max=Math.max(1,...b.flat());[["#f04444",0],["#aaa",1],["#38c987",2]].forEach(([color,k])=>{ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=2;b.forEach((v,i)=>{const x=18+(w-36)*i/(n-1||1),y=h-15-(h-30)*v[k]/max;i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.stroke()})}$("range").addEventListener("change",draw);$("year").textContent=new Date().getFullYear();const lines=["$ booting buglive analytics...","$ connecting to discord gateway...","$ loading community statistics...","$ system ready."];let i=0;function type(){if(i<lines.join("\n").length){$("typed").textContent=lines.join("\n").slice(0,++i);setTimeout(type,26)}}type();load();loadStatus();setInterval(load,60000);setInterval(loadStatus,30000);addEventListener("resize",draw);