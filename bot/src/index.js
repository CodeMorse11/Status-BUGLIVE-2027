import "dotenv/config";
import {
  ActionRowBuilder, ActivityType, ButtonBuilder, ButtonStyle, ChannelType,
  Client, EmbedBuilder, GatewayIntentBits, PermissionFlagsBits,
  SlashCommandBuilder, StringSelectMenuBuilder,
} from "discord.js";

const E = process.env;
const GUILD_ID = E.GUILD_ID || "1572771437624819804";
const CHANNEL_ID = E.STATUS_CHANNEL_ID || "1575255661259005972";
const STATUS_API = E.STATUS_API_URL || "https://status-buglive-2027.pages.dev/api/status";
const METRICS_API = E.METRICS_API_URL || "https://status-buglive-2027.pages.dev/api/metrics";
const STATUS_URL = E.STATUS_SITE_URL || "https://status-buglive-2027.pages.dev";
const MAIN_URL = E.MAIN_SITE_URL || "https://buglive.pages.dev";
const INTERVAL = Math.max(30000, Number(E.HEARTBEAT_INTERVAL_MS) || 60000);
const TIMEOUT = Math.max(3000, Number(E.REQUEST_TIMEOUT_MS) || 8000);
const MARKER = "BUGLIVE_STATUS_PANEL_V1";
const emojiIds = {
  online: E.EMOJI_ONLINE_ID, warning: E.EMOJI_WARNING_ID, offline: E.EMOJI_OFFLINE_ID,
  members: E.EMOJI_MEMBERS_ID, voice: E.EMOJI_VOICE_ID, chart: E.EMOJI_CHART_ID,
  refresh: E.EMOJI_REFRESH_ID, link: E.EMOJI_LINK_ID, select: E.EMOJI_SELECT_ID,
  website: E.EMOJI_WEBSITE_ID, discord: E.EMOJI_DISCORD_ID, database: E.EMOJI_DATABASE_ID,
};
if (!E.DISCORD_TOKEN || !E.METRICS_INGEST_TOKEN) {
  throw new Error("Configure DISCORD_TOKEN e METRICS_INGEST_TOKEN.");
}
const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers, GatewayIntentBits.GuildVoiceStates],
});
let refreshing = false;

function customEmoji(key, fallback) {
  const id = emojiIds[key];
  const byId = id ? client.emojis.cache.get(id) : null;
  if (byId) return byId.toString();
  const terms = { online: ["online", "check"], warning: ["warning", "alerta"], offline: ["offline", "error"],
    members: ["members", "users", "membros"], voice: ["voice", "call", "voz"], chart: ["chart", "stats", "grafico"],
    refresh: ["refresh", "reload", "atualizar"], link: ["link", "site"], select: ["select", "menu"],
    website: ["website", "web", "site"], discord: ["discord"], database: ["database", "db", "supabase"] };
  const found = client.emojis.cache.find(x => (terms[key] || []).some(t => x.name.toLowerCase().includes(t)));
  return found ? found.toString() : fallback;
}
function emojiObject(key, fallback) {
  const id = emojiIds[key];
  const byId = id ? client.emojis.cache.get(id) : null;
  if (byId) return { id: byId.id };
  const terms = { online: ["online", "check"], warning: ["warning", "alerta"], offline: ["offline", "error"],
    members: ["members", "users", "membros"], voice: ["voice", "call", "voz"], chart: ["chart", "stats", "grafico"],
    refresh: ["refresh", "reload", "atualizar"], link: ["link", "site"], select: ["select", "menu"],
    website: ["website", "web", "site"], discord: ["discord"], database: ["database", "db", "supabase"] };
  const found = client.emojis.cache.find(x => (terms[key] || []).some(t => x.name.toLowerCase().includes(t)));
  return found ? { id: found.id } : { name: fallback };
}
function stateEmoji(status) {
  if (status === "operational") return customEmoji("online", "🟢");
  if (status === "degraded") return customEmoji("warning", "🟡");
  return customEmoji("offline", "🔴");
}
function stateName(status) {
  return status === "operational" ? "Operacional" : status === "degraded" ? "Instável" : "Indisponível";
}
async function jsonRequest(url, options = {}) {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(TIMEOUT) });
  if (!response.ok) throw new Error("HTTP " + response.status);
  return response.json();
}
async function sendMetrics(payload) {
  await jsonRequest(METRICS_API, {
    method: "POST",
    headers: { "content-type": "application/json", authorization: "Bearer " + E.METRICS_INGEST_TOKEN },
    body: JSON.stringify({ guild_id: GUILD_ID, ...payload }),
  });
}
async function countVoice(guild) {
  const channels = await guild.channels.fetch();
  let users = 0, rooms = 0;
  for (const channel of channels.values()) {
    if (!channel || ![ChannelType.GuildVoice, ChannelType.GuildStageVoice].includes(channel.type)) continue;
    if (E.DYNAMIC_VOICE_CATEGORY_ID && channel.parentId !== E.DYNAMIC_VOICE_CATEGORY_ID) continue;
    const count = channel.members?.size || 0;
    if (count) { users += count; rooms++; }
  }
  return { users, rooms };
}
async function updateDynamicCall(guild, count) {
  if (!E.DYNAMIC_VOICE_CHANNEL_ID) return;
  try {
    const channel = await guild.channels.fetch(E.DYNAMIC_VOICE_CHANNEL_ID);
    if (!channel || channel.type !== ChannelType.GuildVoice) {
      console.error("[call-dinamica] DYNAMIC_VOICE_CHANNEL_ID não é um canal de voz.");
      return;
    }
    const desiredName = "📊 • usuários ativos " + count;
    if (channel.name !== desiredName) await channel.setName(desiredName, "Atualização automática do contador de usuários ativos");
  } catch (error) {
    console.error("[call-dinamica]", error.message);
  }
}
async function heartbeat() {
  const guild = await client.guilds.fetch(GUILD_ID);
  const stats = await countVoice(guild);
  await sendMetrics({ heartbeat: {
    member_count: guild.memberCount, active_users: stats.users, active_rooms: stats.rooms, bot_user_id: client.user.id,
  } });
  await updateDynamicCall(guild, stats.users);
  client.user.setActivity("📊 • usuários ativos " + stats.users, { type: ActivityType.Watching });
  return { guild, ...stats };
}
async function memberEvent(type) {
  try { await sendMetrics({ event: { type, occurred_at: new Date().toISOString() } }); }
  catch (error) { console.error("[evento-membro]", error.message); }
}
async function getSnapshot() {
  const [status, metrics] = await Promise.allSettled([jsonRequest(STATUS_API), jsonRequest(METRICS_API)]);
  return {
    status: status.status === "fulfilled" ? status.value : null,
    metrics: metrics.status === "fulfilled" ? metrics.value : null,
    statusError: status.status === "rejected" ? status.reason.message : null,
    metricsError: metrics.status === "rejected" ? metrics.reason.message : null,
  };
}
function buildEmbed(data) {
  const services = data.status?.services || [];
  const allOk = services.length > 0 && services.every(x => x.status === "operational");
  const hasDown = !services.length || services.some(x => x.status === "offline");
  const overall = allOk ? "operational" : hasDown ? "offline" : "degraded";
  const metrics = data.metrics || {};
  const latest = metrics.latest || {};
  const getService = (key, fallback) => {
    const service = services.find(x => x.key === key);
    return service
      ? stateEmoji(service.status) + " **" + service.name + "** — " + stateName(service.status) +
        (Number.isFinite(service.latency_ms) ? " · " + service.latency_ms + " ms" : "")
      : "⚪ **" + fallback + "** — Sem leitura";
  };
  const embed = new EmbedBuilder()
    .setColor(overall === "operational" ? 0x27ae60 : overall === "degraded" ? 0xe0a526 : 0xd94343)
    .setAuthor({ name: "BUG LIVES • Central de Status", iconURL: "https://i.postimg.cc/VvFsWyDB/bug-mark.png" })
    .setThumbnail("https://i.postimg.cc/hv041Fp0/file-00000000b604820e876c0741f944da57.png")
    .setTitle(stateEmoji(overall) + " Status geral: " + stateName(overall))
    .setDescription([
      getService("website", "Site principal"),
      getService("discord", "Discord"),
      getService("bot", "Bot / Gateway"),
      getService("supabase", "Banco de dados"),
    ].join("\n"))
    .addFields(
      { name: customEmoji("members", "👥") + " Membros", value: "**" + Number(latest.member_count || 0).toLocaleString("pt-BR") + "**", inline: true },
      { name: customEmoji("voice", "🎙️") + " Chamadas", value: "**" + Number(latest.active_users || 0) + "** usuários\n**" + Number(latest.active_rooms || 0) + "** salas", inline: true },
      { name: customEmoji("chart", "📊") + " Eventos recentes", value: "⬆️ " + Number(metrics.joins || 0) + " entradas\n⬇️ " + Number(metrics.leaves || 0) + " saídas", inline: true },
      { name: "Pico de usuários em chamadas", value: "**" + Number(metrics.peak || 0) + "**", inline: true },
      { name: "Discord online (widget)", value: "**" + Number(metrics.widget?.presence_count || 0) + "** presenças", inline: true },
      { name: "Última verificação", value: data.status?.checked_at ? "<t:" + Math.floor(new Date(data.status.checked_at).getTime() / 1000) + ":R>" : "Não disponível", inline: true },
    )
    .setFooter({ text: MARKER + " • Atualização a cada " + Math.round(INTERVAL / 1000) + "s • Dados agregados" })
    .setTimestamp();
  if (data.statusError) embed.addFields({ name: "⚠️ API de status", value: "Falha ao consultar a central de status." });
  if (data.metricsError) embed.addFields({ name: "⚠️ API de métricas", value: "Falha ao consultar métricas. Verifique a API e o banco." });
  return embed;
}
function panelComponents() {
  const menu = new StringSelectMenuBuilder()
    .setCustomId("buglive:details")
    .setPlaceholder("Selecione uma área para ver detalhes")
    .addOptions(
      { label: "Visão geral", value: "overview", description: "Resumo da operação", emoji: emojiObject("select", "📊") },
      { label: "Conexões e APIs", value: "connections", description: "Site, Discord, bot e banco", emoji: emojiObject("discord", "🔌") },
      { label: "Métricas do servidor", value: "metrics", description: "Membros, eventos e chamadas", emoji: emojiObject("chart", "📈") },
    );
  const buttons = new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId("buglive:refresh").setLabel("Atualizar").setEmoji(emojiObject("refresh", "🔄")).setStyle(ButtonStyle.Secondary),
    new ButtonBuilder().setLabel("Site Status").setEmoji(emojiObject("link", "🌐")).setStyle(ButtonStyle.Link).setURL(STATUS_URL),
    new ButtonBuilder().setLabel("Site principal").setEmoji(emojiObject("website", "🖥️")).setStyle(ButtonStyle.Link).setURL(MAIN_URL),
  );
  return [buttons, new ActionRowBuilder().addComponents(menu)];
}
async function publishPanel() {
  const channel = await client.channels.fetch(CHANNEL_ID).catch(() => null);
  if (!channel?.isTextBased() || !channel.messages) {
    console.error("[painel] Canal inválido ou sem permissão. Confira STATUS_CHANNEL_ID.");
    return;
  }
  const data = await getSnapshot();
  const payload = { embeds: [buildEmbed(data)], components: panelComponents() };
  const recent = await channel.messages.fetch({ limit: 50 }).catch(() => null);
  const existing = recent?.find(message =>
    message.author.id === client.user.id &&
    message.embeds.some(embed => embed.footer?.text?.includes(MARKER))
  );
  if (existing) await existing.edit(payload);
  else await channel.send(payload);
}
async function registerCommands(guild) {
  const commands = [
    new SlashCommandBuilder().setName("status").setDescription("Exibe o status dos serviços BUG LIVES."),
    new SlashCommandBuilder().setName("metricas").setDescription("Exibe as métricas agregadas do servidor."),
    new SlashCommandBuilder().setName("chamadas").setDescription("Exibe usuários e salas de voz ativos."),
    new SlashCommandBuilder().setName("sincronizar").setDescription("Atualiza o painel agora (administradores)."),
  ];
  await guild.commands.set(commands.map(command => command.toJSON()));
}
client.once("ready", async () => {
  console.log("[ready] Conectado como " + client.user.tag);
  const guild = await client.guilds.fetch(GUILD_ID);
  await registerCommands(guild).catch(error => console.error("[slash-commands]", error.message));
  try { await heartbeat(); } catch (error) { console.error("[heartbeat]", error.message); }
  await publishPanel().catch(error => console.error("[painel]", error.message));
  setInterval(async () => {
    if (refreshing) return;
    refreshing = true;
    try { await heartbeat(); await publishPanel(); }
    catch (error) { console.error("[atualizacao]", error.message); }
    finally { refreshing = false; }
  }, INTERVAL);
});
client.on("guildMemberAdd", member => { if (member.guild.id === GUILD_ID) void memberEvent("join"); });
client.on("guildMemberRemove", member => { if (member.guild.id === GUILD_ID) void memberEvent("leave"); });
client.on("interactionCreate", async interaction => {
  try {
    if (interaction.isButton() && interaction.customId === "buglive:refresh") {
      await interaction.deferUpdate();
      try { await heartbeat(); await publishPanel(); }
      catch (error) { console.error("[botao-atualizar]", error.message); }
      return;
    }
    if (interaction.isStringSelectMenu() && interaction.customId === "buglive:details") {
      const data = await getSnapshot();
      const metrics = data.metrics || {};
      let description;
      if (interaction.values[0] === "connections") {
        description = (data.status?.services || []).map(service =>
          stateEmoji(service.status) + " **" + service.name + "** — " + stateName(service.status) +
          (Number.isFinite(service.latency_ms) ? " (" + service.latency_ms + " ms)" : "")
        ).join("\n") || "⚠️ A API não retornou os serviços.";
        if (data.statusError) description += "\n🔴 API status: sem conexão.";
        if (data.metricsError) description += "\n🔴 API métricas: sem conexão.";
      } else if (interaction.values[0] === "metrics") {
        description = "👥 Membros: **" + Number(metrics.latest?.member_count || 0) +
          "**\n🎙️ Usuários ativos: **" + Number(metrics.latest?.active_users || 0) +
          "**\n🔊 Salas ativas: **" + Number(metrics.latest?.active_rooms || 0) +
          "**\n⬆️ Entradas recentes: **" + Number(metrics.joins || 0) +
          "**\n⬇️ Saídas recentes: **" + Number(metrics.leaves || 0) +
          "**\n📈 Pico em chamadas: **" + Number(metrics.peak || 0) + "**";
      } else {
        description = "🌐 Site principal: " + MAIN_URL + "\n📊 Site Status: " + STATUS_URL +
          "\n🔄 Atualização automática a cada " + Math.round(INTERVAL / 1000) + " segundos.";
      }
      await interaction.reply({ ephemeral: true, embeds: [
        new EmbedBuilder().setColor(0x292929).setTitle("BUG LIVES • Detalhes").setDescription(description).setTimestamp(),
      ] });
      return;
    }
    if (!interaction.isChatInputCommand()) return;
    if (interaction.commandName === "sincronizar" &&
        !interaction.memberPermissions?.has(PermissionFlagsBits.Administrator)) {
      await interaction.reply({ content: "🔒 Apenas administradores podem sincronizar o painel.", ephemeral: true });
      return;
    }
    await interaction.deferReply({ ephemeral: true });
    const stats = await heartbeat();
    await publishPanel();
    const data = await getSnapshot();
    if (interaction.commandName === "status") {
      await interaction.editReply({ embeds: [buildEmbed(data)] });
    } else if (interaction.commandName === "metricas") {
      const m = data.metrics || {};
      await interaction.editReply("👥 Membros: **" + Number(m.latest?.member_count || 0) +
        "**\n⬆️ Entradas recentes: **" + Number(m.joins || 0) +
        "**\n⬇️ Saídas recentes: **" + Number(m.leaves || 0) +
        "**\n📈 Pico em chamadas: **" + Number(m.peak || 0) + "**");
    } else if (interaction.commandName === "chamadas") {
      await interaction.editReply("📊 • usuários ativos **" + stats.users +
        "**\n🔊 Salas ativas: **" + stats.rooms + "**");
    } else {
      await interaction.editReply("✅ Painel e métricas sincronizados.");
    }
  } catch (error) {
    console.error("[interaction]", error);
    const message = "🔴 Não foi possível concluir. Confira as conexões e os logs do bot.";
    if (interaction.deferred || interaction.replied) await interaction.followUp({ content: message, ephemeral: true }).catch(() => {});
    else await interaction.reply({ content: message, ephemeral: true }).catch(() => {});
  }
});
client.on("error", error => console.error("[discord]", error));
process.on("unhandledRejection", error => console.error("[unhandled]", error));
client.login(E.DISCORD_TOKEN);
