import { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder, ChannelType } from 'discord.js'
import db from '../../db.js'
import { ok, err } from '../../utils/embeds.js'

const setup = {
  data: new SlashCommandBuilder()
    .setName('setup')
    .setDescription('Configure the bot')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand(s => s.setName('welcome')
      .setDescription('Set welcome channel')
      .addChannelOption(o => o.setName('channel').setDescription('Channel').setRequired(true).addChannelTypes(ChannelType.GuildText)))
    .addSubcommand(s => s.setName('logs')
      .setDescription('Set moderation log channel')
      .addChannelOption(o => o.setName('channel').setDescription('Channel').setRequired(true).addChannelTypes(ChannelType.GuildText)))
    .addSubcommand(s => s.setName('autorole')
      .setDescription('Set auto role on join')
      .addRoleOption(o => o.setName('role').setDescription('Role').setRequired(true)))
    .addSubcommand(s => s.setName('levels')
      .setDescription('Set level-up announcement channel')
      .addChannelOption(o => o.setName('channel').setDescription('Channel').setRequired(true).addChannelTypes(ChannelType.GuildText)))
    .addSubcommand(s => s.setName('view').setDescription('View current config')),

  async execute(i) {
    const sub = i.options.getSubcommand()

    const upsert = (field, value) => {
      db.prepare(`INSERT INTO config (guild_id, ${field}) VALUES (?, ?) ON CONFLICT(guild_id) DO UPDATE SET ${field} = ?`)
        .run(i.guild.id, value, value)
    }

    if (sub === 'welcome') {
      upsert('welcome_channel', i.options.getChannel('channel').id)
      return i.reply(ok(`Welcome channel set to ${i.options.getChannel('channel')}.`))
    }
    if (sub === 'logs') {
      upsert('log_channel', i.options.getChannel('channel').id)
      return i.reply(ok(`Log channel set to ${i.options.getChannel('channel')}.`))
    }
    if (sub === 'autorole') {
      upsert('auto_role', i.options.getRole('role').id)
      return i.reply(ok(`Auto role set to ${i.options.getRole('role')}.`))
    }
    if (sub === 'levels') {
      upsert('level_channel', i.options.getChannel('channel').id)
      return i.reply(ok(`Level-up channel set to ${i.options.getChannel('channel')}.`))
    }
    if (sub === 'view') {
      const cfg = db.prepare('SELECT * FROM config WHERE guild_id = ?').get(i.guild.id)
      if (!cfg) return i.reply(err('No config set yet. Use `/setup` to configure.'))
      await i.reply({
        embeds: [
          new EmbedBuilder().setColor(0x3b82f6).setTitle('⚙️ Server Config').addFields(
            { name: 'Welcome',   value: cfg.welcome_channel   ? `<#${cfg.welcome_channel}>`   : 'Not set', inline: true },
            { name: 'Logs',      value: cfg.log_channel       ? `<#${cfg.log_channel}>`       : 'Not set', inline: true },
            { name: 'Auto Role', value: cfg.auto_role         ? `<@&${cfg.auto_role}>`        : 'Not set', inline: true },
            { name: 'Levels',    value: cfg.level_channel     ? `<#${cfg.level_channel}>`     : 'Not set', inline: true },
          )
        ],
        ephemeral: true,
      })
    }
  },
}

const help = {
  data: new SlashCommandBuilder().setName('help').setDescription('Show all commands'),
  async execute(i) {
    await i.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0x3b82f6)
          .setTitle('Nova Bot — Commands')
          .addFields(
            { name: '🔨 Moderation', value: '`/warn` `/warnings` `/unwarn` `/kick` `/ban` `/timeout` `/purge`' },
            { name: '🎫 Tickets',    value: '`/ticket panel` `/ticket close` `/ticket add` `/ticket remove`' },
            { name: '🎉 Giveaway',   value: '`/giveaway start` `/giveaway end` `/giveaway reroll`' },
            { name: '📊 Levels',     value: '`/rank` `/leaderboard` `/setxp`' },
            { name: '🎱 Fun',        value: '`/8ball` `/coinflip` `/roll` `/avatar` `/serverinfo` `/userinfo`' },
            { name: '⚙️ Setup',      value: '`/setup welcome` `/setup logs` `/setup autorole` `/setup levels` `/setup view`' },
          ),
      ],
      ephemeral: true,
    })
  },
}

export { setup, help }
