import { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } from 'discord.js'
import db from '../../db.js'
import { ok, err } from '../../utils/embeds.js'

const modEmbed = (action, target, mod, reason, color = 0x8b5cf6) =>
  new EmbedBuilder()
    .setColor(color)
    .setTitle(`🔨 ${action}`)
    .addFields(
      { name: 'User',      value: `${target} (${target.id})`, inline: true },
      { name: 'Moderator', value: `${mod}`,                   inline: true },
      { name: 'Reason',    value: reason }
    )
    .setTimestamp()

async function logAction(guild, embed) {
  const cfg = db.prepare('SELECT log_channel FROM config WHERE guild_id = ?').get(guild.id)
  if (!cfg?.log_channel) return
  const ch = guild.channels.cache.get(cfg.log_channel)
  await ch?.send({ embeds: [embed] }).catch(() => null)
}

// ── /warn ─────────────────────────────────────────────────────────────────────
const warn = {
  data: new SlashCommandBuilder()
    .setName('warn')
    .setDescription('Warn a user')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption(o => o.setName('user').setDescription('User to warn').setRequired(true))
    .addStringOption(o => o.setName('reason').setDescription('Reason').setRequired(true)),

  async execute(i) {
    const target = i.options.getUser('user')
    const reason = i.options.getString('reason')
    db.prepare('INSERT INTO warns (guild_id, user_id, mod_id, reason) VALUES (?, ?, ?, ?)')
      .run(i.guild.id, target.id, i.user.id, reason)
    const count = db.prepare('SELECT COUNT(*) AS n FROM warns WHERE guild_id = ? AND user_id = ?')
                    .get(i.guild.id, target.id).n
    const e = modEmbed('Warned', target, i.user, reason)
    e.setFooter({ text: `Total warns: ${count}` })
    await logAction(i.guild, e)
    await i.reply({ embeds: [e] })
  },
}

// ── /warnings ─────────────────────────────────────────────────────────────────
const warnings = {
  data: new SlashCommandBuilder()
    .setName('warnings')
    .setDescription('Show warns for a user')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption(o => o.setName('user').setDescription('User').setRequired(true)),

  async execute(i) {
    const target = i.options.getUser('user')
    const rows = db.prepare('SELECT * FROM warns WHERE guild_id = ? AND user_id = ? ORDER BY created_at DESC LIMIT 10')
                   .all(i.guild.id, target.id)
    if (!rows.length) return i.reply(err('No warns found.'))
    const e = new EmbedBuilder()
      .setColor(0xf59e0b)
      .setTitle(`Warns for ${target.tag}`)
      .setDescription(rows.map((w, n) => `**${n + 1}.** ${w.reason} — <@${w.mod_id}>`).join('\n'))
    await i.reply({ embeds: [e], ephemeral: true })
  },
}

// ── /unwarn ───────────────────────────────────────────────────────────────────
const unwarn = {
  data: new SlashCommandBuilder()
    .setName('unwarn')
    .setDescription('Remove all warns from a user')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption(o => o.setName('user').setDescription('User').setRequired(true)),

  async execute(i) {
    const target = i.options.getUser('user')
    const { changes } = db.prepare('DELETE FROM warns WHERE guild_id = ? AND user_id = ?')
                           .run(i.guild.id, target.id)
    await i.reply(ok(`Removed **${changes}** warn(s) from ${target}.`))
  },
}

// ── /kick ─────────────────────────────────────────────────────────────────────
const kick = {
  data: new SlashCommandBuilder()
    .setName('kick')
    .setDescription('Kick a member')
    .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers)
    .addUserOption(o => o.setName('user').setDescription('User').setRequired(true))
    .addStringOption(o => o.setName('reason').setDescription('Reason')),

  async execute(i) {
    const member = i.options.getMember('user')
    const reason = i.options.getString('reason') ?? 'No reason provided'
    if (!member?.kickable) return i.reply(err('I cannot kick that user.'))
    await member.kick(reason)
    const e = modEmbed('Kicked', member.user, i.user, reason, 0xf97316)
    await logAction(i.guild, e)
    await i.reply({ embeds: [e] })
  },
}

// ── /ban ──────────────────────────────────────────────────────────────────────
const ban = {
  data: new SlashCommandBuilder()
    .setName('ban')
    .setDescription('Ban a user')
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
    .addUserOption(o => o.setName('user').setDescription('User').setRequired(true))
    .addStringOption(o => o.setName('reason').setDescription('Reason'))
    .addIntegerOption(o => o.setName('days').setDescription('Delete message history (days)').setMinValue(0).setMaxValue(7)),

  async execute(i) {
    const target = i.options.getUser('user')
    const reason = i.options.getString('reason') ?? 'No reason provided'
    const days   = i.options.getInteger('days') ?? 0
    await i.guild.members.ban(target, { reason, deleteMessageDays: days })
    const e = modEmbed('Banned', target, i.user, reason, 0xef4444)
    await logAction(i.guild, e)
    await i.reply({ embeds: [e] })
  },
}

// ── /timeout ──────────────────────────────────────────────────────────────────
const timeout = {
  data: new SlashCommandBuilder()
    .setName('timeout')
    .setDescription('Timeout (mute) a member')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption(o => o.setName('user').setDescription('User').setRequired(true))
    .addIntegerOption(o => o.setName('minutes').setDescription('Duration in minutes').setRequired(true).setMinValue(1).setMaxValue(40320))
    .addStringOption(o => o.setName('reason').setDescription('Reason')),

  async execute(i) {
    const member = i.options.getMember('user')
    const mins   = i.options.getInteger('minutes')
    const reason = i.options.getString('reason') ?? 'No reason provided'
    if (!member?.moderatable) return i.reply(err('Cannot timeout that user.'))
    await member.timeout(mins * 60 * 1000, reason)
    const e = modEmbed('Timed out', member.user, i.user, `${reason}\nDuration: ${mins}m`, 0xf59e0b)
    await logAction(i.guild, e)
    await i.reply({ embeds: [e] })
  },
}

// ── /purge ────────────────────────────────────────────────────────────────────
const purge = {
  data: new SlashCommandBuilder()
    .setName('purge')
    .setDescription('Bulk delete messages')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addIntegerOption(o => o.setName('amount').setDescription('Number of messages (1-100)').setRequired(true).setMinValue(1).setMaxValue(100))
    .addUserOption(o => o.setName('user').setDescription('Only delete from this user')),

  async execute(i) {
    const amount = i.options.getInteger('amount')
    const target = i.options.getUser('user')
    await i.deferReply({ ephemeral: true })
    const messages = await i.channel.messages.fetch({ limit: 100 })
    const toDelete = [...messages.values()]
      .filter(m => !target || m.author.id === target.id)
      .slice(0, amount)
    const deleted = await i.channel.bulkDelete(toDelete, true)
    await i.editReply(ok(`Deleted **${deleted.size}** message(s).`))
  },
}

export { warn, warnings, unwarn, kick, ban, timeout, purge }
