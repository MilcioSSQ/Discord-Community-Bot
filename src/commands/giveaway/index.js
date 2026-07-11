import {
  SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder,
  ActionRowBuilder, ButtonBuilder, ButtonStyle,
} from 'discord.js'
import db from '../../db.js'
import { ok, err } from '../../utils/embeds.js'

function parseTime(str) {
  const map = { s: 1, m: 60, h: 3600, d: 86400 }
  const match = str.match(/^(\d+)([smhd])$/)
  if (!match) return null
  return parseInt(match[1]) * map[match[2]] * 1000
}

const giveaway = {
  data: new SlashCommandBuilder()
    .setName('giveaway')
    .setDescription('Giveaway system')
    .addSubcommand(s => s
      .setName('start')
      .setDescription('Start a giveaway')
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageEvents)
      .addStringOption(o => o.setName('prize').setDescription('What to give away').setRequired(true))
      .addStringOption(o => o.setName('duration').setDescription('Duration e.g. 1h, 30m, 1d').setRequired(true))
      .addIntegerOption(o => o.setName('winners').setDescription('Number of winners').setMinValue(1).setMaxValue(20))
    )
    .addSubcommand(s => s
      .setName('end')
      .setDescription('End a giveaway early')
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageEvents)
      .addIntegerOption(o => o.setName('id').setDescription('Giveaway ID').setRequired(true))
    )
    .addSubcommand(s => s
      .setName('reroll')
      .setDescription('Reroll a giveaway')
      .setDefaultMemberPermissions(PermissionFlagsBits.ManageEvents)
      .addIntegerOption(o => o.setName('id').setDescription('Giveaway ID').setRequired(true))
    ),

  async execute(i) {
    const sub = i.options.getSubcommand()

    if (sub === 'start') {
      const prize    = i.options.getString('prize')
      const duration = parseTime(i.options.getString('duration'))
      const winners  = i.options.getInteger('winners') ?? 1
      if (!duration) return i.reply(err('Invalid duration. Use format like `1h`, `30m`, `1d`.'))

      const endsAt = Math.floor((Date.now() + duration) / 1000)
      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId('giveaway:enter').setLabel('🎉 Enter').setStyle(ButtonStyle.Success)
      )
      const msg = await i.channel.send({
        embeds: [
          new EmbedBuilder()
            .setColor(0x22c55e)
            .setTitle(`🎉 Giveaway: ${prize}`)
            .setDescription(`Click the button to enter!\n\n**Winners:** ${winners}\n**Ends:** <t:${endsAt}:R>\n**Host:** ${i.user}`)
            .setFooter({ text: `Ends at` })
            .setTimestamp(endsAt * 1000),
        ],
        components: [row],
      })

      const { lastInsertRowid } = db.prepare(
        'INSERT INTO giveaways (guild_id, channel_id, message_id, prize, winners, host_id, ends_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
      ).run(i.guild.id, i.channel.id, msg.id, prize, winners, i.user.id, endsAt)

      await i.reply(ok(`Giveaway **#${lastInsertRowid}** started!`))

      setTimeout(async () => {
        await endGiveaway(i.client, lastInsertRowid)
      }, duration)
    }

    if (sub === 'end') {
      const id = i.options.getInteger('id')
      await endGiveaway(i.client, id)
      await i.reply(ok(`Giveaway #${id} ended.`))
    }

    if (sub === 'reroll') {
      const id = i.options.getInteger('id')
      const g  = db.prepare('SELECT * FROM giveaways WHERE id = ? AND ended = 1').get(id)
      if (!g) return i.reply(err('No ended giveaway with that ID.'))
      const entries = [...(entryMap.get(g.message_id) ?? [])]
      if (!entries.length) return i.reply(err('No entries to reroll.'))
      const winner = entries[Math.floor(Math.random() * entries.length)]
      const ch = i.guild.channels.cache.get(g.channel_id)
      await ch?.send({ embeds: [new EmbedBuilder().setColor(0x22c55e).setDescription(`🎉 New winner: <@${winner}>! Congrats!`)] })
      await i.reply(ok('Rerolled.'))
    }
  },

  async handleButton(i, [action]) {
    if (action === 'enter') {
      const g = db.prepare('SELECT * FROM giveaways WHERE message_id = ? AND ended = 0').get(i.message.id)
      if (!g) return i.reply(err('This giveaway has ended.'))
      if (!entryMap.has(g.message_id)) entryMap.set(g.message_id, new Set())
      const entries = entryMap.get(g.message_id)
      if (entries.has(i.user.id)) {
        entries.delete(i.user.id)
        await i.reply({ content: '❌ Entry removed.', ephemeral: true })
      } else {
        entries.add(i.user.id)
        await i.reply({ content: '✅ You entered!', ephemeral: true })
      }
    }
  },
}

const entryMap = new Map()

async function endGiveaway(client, id) {
  const g = db.prepare('SELECT * FROM giveaways WHERE id = ? AND ended = 0').get(id)
  if (!g) return
  db.prepare('UPDATE giveaways SET ended = 1 WHERE id = ?').run(id)

  const guild = client.guilds.cache.get(g.guild_id)
  const ch    = guild?.channels.cache.get(g.channel_id)
  if (!ch) return

  const entries = [...(entryMap.get(g.message_id) ?? [])]
  const picked  = []
  const pool    = [...entries]
  for (let i = 0; i < g.winners && pool.length; i++) {
    const idx = Math.floor(Math.random() * pool.length)
    picked.push(pool.splice(idx, 1)[0])
  }

  const desc = picked.length
    ? `🎉 Winner(s): ${picked.map(id => `<@${id}>`).join(', ')}\n\nPrize: **${g.prize}**`
    : 'No valid entries — no winner.'

  await ch.send({ embeds: [new EmbedBuilder().setColor(0x22c55e).setTitle('🎉 Giveaway ended!').setDescription(desc)] })
}

export { giveaway }
