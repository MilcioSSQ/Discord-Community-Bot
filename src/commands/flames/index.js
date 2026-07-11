import { SlashCommandBuilder, EmbedBuilder } from 'discord.js'
import db from '../../db.js'
import { err } from '../../utils/embeds.js'

const DAY = 86400 // seconds

function todayUtc() {
  const now = new Date()
  return Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) / 1000
}

export function updateFlame(guildId, userId) {
  const today = todayUtc()
  const yesterday = today - DAY

  let row = db.prepare('SELECT * FROM flames WHERE guild_id = ? AND user_id = ?').get(guildId, userId)

  if (!row) {
    db.prepare('INSERT INTO flames (guild_id, user_id, streak, longest, last_active) VALUES (?, ?, 1, 1, ?)')
      .run(guildId, userId, today)
    return
  }

  if (row.last_active === today) return             // already counted today
  if (row.last_active === yesterday) {
    // streak continues
    const newStreak = row.streak + 1
    db.prepare('UPDATE flames SET streak = ?, longest = MAX(longest, ?), last_active = ? WHERE guild_id = ? AND user_id = ?')
      .run(newStreak, newStreak, today, guildId, userId)
  } else {
    // streak broken
    db.prepare('UPDATE flames SET streak = 1, last_active = ? WHERE guild_id = ? AND user_id = ?')
      .run(today, guildId, userId)
  }
}

// ── /flames ───────────────────────────────────────────────────────────────────
const flames = {
  data: new SlashCommandBuilder()
    .setName('flames')
    .setDescription('Check your daily activity streak 🔥')
    .addUserOption(o => o.setName('user').setDescription('User (default: you)')),

  async execute(i) {
    const user = i.options.getUser('user') ?? i.user
    const row  = db.prepare('SELECT * FROM flames WHERE guild_id = ? AND user_id = ?').get(i.guild.id, user.id)

    if (!row || row.streak === 0) return i.reply(err('No streak yet — send a message first!'))

    const today     = todayUtc()
    const yesterday = today - DAY
    const active    = row.last_active === today || row.last_active === yesterday
    const icon      = active ? '🔥' : '💀'
    const status    = active ? 'Active' : '⚠️ Send a message today or your streak resets!'

    await i.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(active ? 0xf97316 : 0x6b7280)
          .setTitle(`${icon} ${user.username}'s Streak`)
          .setThumbnail(user.displayAvatarURL())
          .addFields(
            { name: 'Current streak', value: `**${row.streak}** day${row.streak === 1 ? '' : 's'}`, inline: true },
            { name: 'Longest streak', value: `**${row.longest}** day${row.longest === 1 ? '' : 's'}`, inline: true },
            { name: 'Status',         value: status },
          ),
      ],
    })
  },
}

// ── /flameleaderboard ─────────────────────────────────────────────────────────
const flameleaderboard = {
  data: new SlashCommandBuilder()
    .setName('flameboard')
    .setDescription('Top 10 active streaks 🔥'),

  async execute(i) {
    const today     = todayUtc()
    const yesterday = today - DAY
    const rows = db.prepare(
      'SELECT * FROM flames WHERE guild_id = ? AND (last_active = ? OR last_active = ?) ORDER BY streak DESC LIMIT 10'
    ).all(i.guild.id, today, yesterday)

    if (!rows.length) return i.reply(err('No active streaks yet.'))

    const medals = ['🥇', '🥈', '🥉']
    const desc = rows.map((r, n) =>
      `${medals[n] ?? `**${n + 1}.**`} <@${r.user_id}> — 🔥 **${r.streak}** days`
    ).join('\n')

    await i.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0xf97316)
          .setTitle('🔥 Flame Leaderboard')
          .setDescription(desc)
          .setFooter({ text: 'Only active streaks shown' }),
      ],
    })
  },
}

export { flames, flameleaderboard }
