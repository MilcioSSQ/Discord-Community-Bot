import { EmbedBuilder } from 'discord.js'
import db from '../db.js'

export default {
  name: 'guildMemberAdd',
  once: false,
  async execute(member) {
    const cfg = db.prepare('SELECT * FROM config WHERE guild_id = ?').get(member.guild.id)
    if (!cfg) return

    // auto role
    if (cfg.auto_role) {
      const role = member.guild.roles.cache.get(cfg.auto_role)
      if (role) await member.roles.add(role).catch(() => null)
    }

    // welcome message
    if (cfg.welcome_channel) {
      const ch = member.guild.channels.cache.get(cfg.welcome_channel)
      if (!ch) return
      await ch.send({
        embeds: [
          new EmbedBuilder()
            .setColor(0x3b82f6)
            .setTitle('Welcome!')
            .setDescription(`Hey ${member}, welcome to **${member.guild.name}**! 🎉\nYou are member **#${member.guild.memberCount}**.`)
            .setThumbnail(member.user.displayAvatarURL())
            .setTimestamp(),
        ],
      })
    }
  },
}
