import {
  SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder,
  ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelType, OverwriteType,
} from 'discord.js'
import db from '../../db.js'
import { ok, err } from '../../utils/embeds.js'

const ticket = {
  data: new SlashCommandBuilder()
    .setName('ticket')
    .setDescription('Ticket system')
    .addSubcommand(s => s.setName('panel').setDescription('Send ticket panel').setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild))
    .addSubcommand(s => s.setName('close').setDescription('Close this ticket'))
    .addSubcommand(s => s.setName('add').setDescription('Add user to ticket').addUserOption(o => o.setName('user').setDescription('User').setRequired(true)))
    .addSubcommand(s => s.setName('remove').setDescription('Remove user from ticket').addUserOption(o => o.setName('user').setDescription('User').setRequired(true))),

  async execute(i) {
    const sub = i.options.getSubcommand()

    if (sub === 'panel') {
      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId('ticket:create')
          .setLabel('📩 Open Ticket')
          .setStyle(ButtonStyle.Primary)
      )
      await i.channel.send({
        embeds: [
          new EmbedBuilder()
            .setColor(0x3b82f6)
            .setTitle('Support')
            .setDescription('Click the button below to open a support ticket.'),
        ],
        components: [row],
      })
      await i.reply(ok('Panel sent.'))
    }

    if (sub === 'close') {
      const t = db.prepare('SELECT * FROM tickets WHERE channel_id = ? AND status = ?')
                  .get(i.channel.id, 'open')
      if (!t) return i.reply(err('This is not an open ticket.'))

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('ticket:confirm_close').setLabel('Confirm close').setStyle(ButtonStyle.Danger),
        new ButtonBuilder().setCustomId('ticket:cancel_close').setLabel('Cancel').setStyle(ButtonStyle.Secondary),
      )
      await i.reply({
        embeds: [new EmbedBuilder().setColor(0xef4444).setDescription('Are you sure you want to close this ticket?')],
        components: [row],
      })
    }

    if (sub === 'add' || sub === 'remove') {
      const user   = i.options.getUser('user')
      const allow  = sub === 'add'
      await i.channel.permissionOverwrites[allow ? 'create' : 'delete'](user, allow ? { ViewChannel: true, SendMessages: true } : {})
      await i.reply(ok(`${allow ? 'Added' : 'Removed'} ${user} ${allow ? 'to' : 'from'} this ticket.`))
    }
  },

  async handleButton(i, [action]) {
    if (action === 'create') {
      const open = db.prepare('SELECT id FROM tickets WHERE guild_id = ? AND user_id = ? AND status = ?')
                     .get(i.guild.id, i.user.id, 'open')
      if (open) return i.reply(err('You already have an open ticket.'))

      const cfg = db.prepare('SELECT ticket_category FROM config WHERE guild_id = ?').get(i.guild.id)
      const ch  = await i.guild.channels.create({
        name: `ticket-${i.user.username}`,
        type: ChannelType.GuildText,
        parent: cfg?.ticket_category ?? null,
        permissionOverwrites: [
          { id: i.guild.id,   deny: [PermissionFlagsBits.ViewChannel] },
          { id: i.user.id,    allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] },
        ],
      })

      db.prepare('INSERT INTO tickets (guild_id, channel_id, user_id) VALUES (?, ?, ?)')
        .run(i.guild.id, ch.id, i.user.id)

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('ticket:close').setLabel('Close ticket').setStyle(ButtonStyle.Danger)
      )
      await ch.send({
        content: `${i.user}`,
        embeds: [new EmbedBuilder().setColor(0x3b82f6).setTitle('Ticket opened').setDescription('Support will be with you shortly. Use the button to close.')],
        components: [row],
      })
      await i.reply({ content: `Ticket created: ${ch}`, ephemeral: true })
    }

    if (action === 'confirm_close') {
      db.prepare('UPDATE tickets SET status = ? WHERE channel_id = ?').run('closed', i.channel.id)
      await i.reply(ok('Closing ticket in 5 seconds…'))
      setTimeout(() => i.channel.delete().catch(() => null), 5000)
    }

    if (action === 'cancel_close') {
      await i.update({ content: 'Cancelled.', embeds: [], components: [] })
    }
  },
}

export { ticket }
