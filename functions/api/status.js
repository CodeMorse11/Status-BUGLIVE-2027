const j=(x,s=200)=>new Response(JSON.stringify(x),{status:s,headers:{"content-type":"application/json","cache-control":"no-store"}});async function sb(env,path){if(!env.SUPABASE_URL||!env.SUPABASE_SERVICE_ROLE_KEY)throw Error("Supabase secrets ausentes");const key=env.SUPABASE_SERVICE_ROLE_KEY,r=await fetch(env.SUPABASE_URL.replace(/\/$/,"")+"/rest/v1/"+path,{headers:{apikey:key,authorization:"Bearer "+key}});if(!r.ok)throw Error("Supabase HTTP "+r.status);return r.json()}async function test(name,key,fn){const t=Date.now();try{return{name,key,status:await fn()?"operational":"degraded",latency_ms:Date.now()-t}}catch(e){return{name,key,status:"offline",latency_ms:Date.now()-t,error:String(e.message).slice(0,90)}}}async function configuredUsersVoiceChannelId(env){
  const apiUrl=(env.BUGLIVE_API_URL||"").replace(/\/$/,"");
  const secret=env.BOT_INTERNAL_SECRET;
  const guildId=env.DISCORD_GUILD_ID||"1572771437624819804";
  if(apiUrl&&secret&&/^\d{17,20}$/.test(guildId)){
    try{
      const response=await fetch(apiUrl+"/internal/discord/guild-settings/"+guildId,{
        headers:{"x-bot-internal-secret":secret},signal:AbortSignal.timeout(7000)
      });
      if(response.ok){
        const payload=await response.json();
        const configured=payload.settings?.dynamicVoiceChannels?.users;
        if(typeof configured==="string"&&/^\d{17,20}$/.test(configured))return configured;
      }
    }catch(error){console.error("BUG LIVE status settings:",error.message)}
  }
  const fallback=env.DISCORD_USERS_VOICE_CHANNEL_ID||env.DYNAMIC_VOICE_CHANNEL_ID||"1575257700131020904";
  return /^\d{17,20}$/.test(fallback)?fallback:null;
}
async function readOnlineUsers(env){
  const token=env.DISCORD_BOT_TOKEN;
  const channelId=await configuredUsersVoiceChannelId(env);
  if(!token||!channelId)return {online_users:null,online_users_status:"unknown",online_users_channel:null};
  try{
    const response=await fetch("https://discord.com/api/v10/channels/"+channelId,{
      headers:{authorization:"Bot "+token},signal:AbortSignal.timeout(7000)
    });
    if(!response.ok)throw Error("Discord API HTTP "+response.status);
    const channel=await response.json();
    const name=typeof channel.name==="string"?channel.name:"";
    const match=name.match(/usu[aá]rios\s+ativos\s*:?[ ]*(\d+)/i);
    if(!match)throw Error("Canal sem contador de usuários ativos");
    return {online_users:Number(match[1]),online_users_status:"confirmed",online_users_channel:name};
  }catch(error){
    console.error("BUG LIVE status presence:",error.message);
    return {online_users:null,online_users_status:"unknown",online_users_channel:null};
  }
}
export async function onRequestGet({env}){const [services,presence]=await Promise.all([Promise.all([test("BUG LIVES Website","website",async()=>{const r=await fetch(env.STATUS_WEBSITE_URL||"https://buglive.pages.dev",{signal:AbortSignal.timeout(7000)});return r.ok}),test("Discord Server API","discord",async()=>{const r=await fetch("https://discord.com/api/guilds/1572771437624819804/widget.json",{signal:AbortSignal.timeout(7000)});return r.ok}),test("Supabase Database","supabase",async()=>{await sb(env,"buglive_call_metrics?select=id&limit=1");return true}),test("Discord Gateway / Bot","bot",async()=>{const rows=await sb(env,"buglive_bot_heartbeats?select=last_seen&order=last_seen.desc&limit=1");return rows.length>0&&Date.now()-new Date(rows[0].last_seen).getTime()<120000})]),readOnlineUsers(env)]);return j({checked_at:new Date().toISOString(),services,...presence})}