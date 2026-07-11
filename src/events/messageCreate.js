import { EmbedBuilder } from 'discord.js'
import db from '../db.js'
import { updateFlame } from '../commands/flames/index.js'

const XP_MIN = 15, XP_MAX = 40
const xpCooldown = new Set()

function xpForLevel(lvl) {
  return 100 * lvl * lvl + 50 * lvl
}

export default {
  name: 'messageCreate',
  once: false,
  async execute(message) {
    if (message.author.bot || !message.guild) return
    const key = `${message.guild.id}:${message.author.id}`
    updateFlame(message.guild.id, message.author.id)
    if (xpCooldown.has(key)) return
    xpCooldown.add(key)
    setTimeout(() => xpCooldown.delete(key), 60_000)

    const xpGain = Math.floor(Math.random() * (XP_MAX - XP_MIN + 1)) + XP_MIN

    let row = db.prepare('SELECT * FROM levels WHERE guild_id = ? AND user_id = ?')
               .get(message.guild.id, message.author.id)

    if (!row) {
      db.prepare('INSERT INTO levels (guild_id, user_id, xp, level, messages) VALUES (?, ?, ?, 0, 1)')
        .run(message.guild.id, message.author.id, xpGain)
      row = { xp: xpGain, level: 0, messages: 1 }
    } else {
      db.prepare('UPDATE levels SET xp = xp + ?, messages = messages + 1 WHERE guild_id = ? AND user_id = ?')
        .run(xpGain, message.guild.id, message.author.id)
      row = { ...row, xp: row.xp + xpGain }
    }

    const newLevel = Math.floor(0.5 * (1 + Math.sqrt(1 + 8 * row.xp / 100)))
    if (newLevel > row.level) {
      db.prepare('UPDATE levels SET level = ? WHERE guild_id = ? AND user_id = ?')
        .run(newLevel, message.guild.id, message.author.id)

      const cfg = db.prepare('SELECT level_channel, level_roles FROM config WHERE guild_id = ?')
                    .get(message.guild.id)
      const ch = cfg?.level_channel
        ? message.guild.channels.cache.get(cfg.level_channel) ?? message.channel
        : message.channel

      await ch.send({
        embeds: [
          new EmbedBuilder()
            .setColor(0x22c55e)
            .setDescription(`🎉 ${message.author} reached **level ${newLevel}**!`)
        ],
      })

      // level role rewards
      if (cfg?.level_roles) {
        const roles = JSON.parse(cfg.level_roles)
        if (roles[newLevel]) {
          const role = message.guild.roles.cache.get(roles[newLevel])
          if (role) await message.member.roles.add(role).catch(() => null)
        }
      }
    }
  },
}
