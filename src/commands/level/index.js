import { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } from 'discord.js'
import db from '../../db.js'
import { ok, err } from '../../utils/embeds.js'

const rank = {
  data: new SlashCommandBuilder()
    .setName('rank')
    .setDescription('Show your level and XP')
    .addUserOption(o => o.setName('user').setDescription('User (default: you)')),

  async execute(i) {
    const user = i.options.getUser('user') ?? i.user
    const row  = db.prepare('SELECT * FROM levels WHERE guild_id = ? AND user_id = ?').get(i.guild.id, user.id)
    if (!row) return i.reply(err('No data yet — send a message first.'))

    const nextXp = 100 * (row.level + 1) * (row.level + 1) + 50 * (row.level + 1)
    const bar    = Math.round((row.xp / nextXp) * 20)
    const progress = '█'.repeat(bar) + '░'.repeat(20 - bar)

    await i.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0x8b5cf6)
          .setTitle(`${user.username}'s Rank`)
          .setThumbnail(user.displayAvatarURL())
          .addFields(
            { name: 'Level',    value: `**${row.level}**`,                          inline: true },
            { name: 'XP',       value: `**${row.xp}** / ${nextXp}`,                 inline: true },
            { name: 'Messages', value: `**${row.messages}**`,                        inline: true },
            { name: 'Progress', value: `\`${progress}\`` }
          ),
      ],
    })
  },
}

const leaderboard = {
  data: new SlashCommandBuilder()
    .setName('leaderboard')
    .setDescription('Top 10 members by XP'),

  async execute(i) {
    const rows = db.prepare('SELECT * FROM levels WHERE guild_id = ? ORDER BY xp DESC LIMIT 10').all(i.guild.id)
    if (!rows.length) return i.reply(err('No data yet.'))
    const desc = rows.map((r, n) => `**${n + 1}.** <@${r.user_id}> — Lv.**${r.level}** · ${r.xp} XP`).join('\n')
    await i.reply({ embeds: [new EmbedBuilder().setColor(0x8b5cf6).setTitle('🏆 Leaderboard').setDescription(desc)] })
  },
}

const setxp = {
  data: new SlashCommandBuilder()
    .setName('setxp')
    .setDescription('Set XP for a user (Admin)')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addUserOption(o => o.setName('user').setDescription('User').setRequired(true))
    .addIntegerOption(o => o.setName('xp').setDescription('XP amount').setRequired(true).setMinValue(0)),

  async execute(i) {
    const user = i.options.getUser('user')
    const xp   = i.options.getInteger('xp')
    const lvl  = Math.floor(0.5 * (1 + Math.sqrt(1 + 8 * xp / 100)))
    db.prepare('INSERT INTO levels (guild_id, user_id, xp, level) VALUES (?, ?, ?, ?) ON CONFLICT(guild_id, user_id) DO UPDATE SET xp = ?, level = ?')
      .run(i.guild.id, user.id, xp, lvl, xp, lvl)
    await i.reply(ok(`Set **${user.username}** to **${xp} XP** (Level ${lvl}).`))
  },
}

export { rank, leaderboard, setxp }
