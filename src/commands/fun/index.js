import { SlashCommandBuilder, EmbedBuilder } from 'discord.js'

const EIGHT_BALL = [
  'It is certain.', 'It is decidedly so.', 'Without a doubt.',
  'Yes, definitely.', 'You may rely on it.', 'As I see it, yes.',
  'Most likely.', 'Outlook good.', 'Yes.', 'Signs point to yes.',
  'Reply hazy, try again.', 'Ask again later.', 'Better not tell you now.',
  'Cannot predict now.', 'Concentrate and ask again.',
  "Don't count on it.", 'My reply is no.', 'My sources say no.',
  'Outlook not so good.', 'Very doubtful.',
]

const eightball = {
  data: new SlashCommandBuilder()
    .setName('8ball')
    .setDescription('Ask the magic 8ball a question')
    .addStringOption(o => o.setName('question').setDescription('Your question').setRequired(true)),
  async execute(i) {
    const q   = i.options.getString('question')
    const ans = EIGHT_BALL[Math.floor(Math.random() * EIGHT_BALL.length)]
    await i.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0x3b82f6)
          .setTitle('🎱 Magic 8-Ball')
          .addFields({ name: '❓ Question', value: q }, { name: '💬 Answer', value: ans }),
      ],
    })
  },
}

const coinflip = {
  data: new SlashCommandBuilder().setName('coinflip').setDescription('Flip a coin'),
  async execute(i) {
    await i.reply({ embeds: [new EmbedBuilder().setColor(0xf59e0b).setDescription(`🪙 **${Math.random() < 0.5 ? 'Heads' : 'Tails'}!**`)] })
  },
}

const roll = {
  data: new SlashCommandBuilder()
    .setName('roll')
    .setDescription('Roll a dice')
    .addIntegerOption(o => o.setName('sides').setDescription('Number of sides (default 6)').setMinValue(2).setMaxValue(1000)),
  async execute(i) {
    const sides  = i.options.getInteger('sides') ?? 6
    const result = Math.floor(Math.random() * sides) + 1
    await i.reply({ embeds: [new EmbedBuilder().setColor(0x22c55e).setDescription(`🎲 Rolled a **d${sides}**: **${result}**`)] })
  },
}

const avatar = {
  data: new SlashCommandBuilder()
    .setName('avatar')
    .setDescription("Get a user's avatar")
    .addUserOption(o => o.setName('user').setDescription('User (default: you)')),
  async execute(i) {
    const user = i.options.getUser('user') ?? i.user
    await i.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0x3b82f6)
          .setTitle(`${user.username}'s avatar`)
          .setImage(user.displayAvatarURL({ size: 1024 })),
      ],
    })
  },
}

const serverinfo = {
  data: new SlashCommandBuilder().setName('serverinfo').setDescription('Server information'),
  async execute(i) {
    const g = i.guild
    await i.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0x8b5cf6)
          .setTitle(g.name)
          .setThumbnail(g.iconURL())
          .addFields(
            { name: 'Owner',    value: `<@${g.ownerId}>`,                     inline: true },
            { name: 'Members',  value: `${g.memberCount}`,                    inline: true },
            { name: 'Channels', value: `${g.channels.cache.size}`,            inline: true },
            { name: 'Roles',    value: `${g.roles.cache.size}`,               inline: true },
            { name: 'Created',  value: `<t:${Math.floor(g.createdTimestamp / 1000)}:R>`, inline: true },
          ),
      ],
    })
  },
}

const userinfo = {
  data: new SlashCommandBuilder()
    .setName('userinfo')
    .setDescription('User information')
    .addUserOption(o => o.setName('user').setDescription('User (default: you)')),
  async execute(i) {
    const member = i.options.getMember('user') ?? i.member
    const user   = member.user
    await i.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0x3b82f6)
          .setTitle(user.tag)
          .setThumbnail(user.displayAvatarURL())
          .addFields(
            { name: 'ID',      value: user.id,                                           inline: true },
            { name: 'Joined',  value: `<t:${Math.floor(member.joinedTimestamp / 1000)}:R>`, inline: true },
            { name: 'Account', value: `<t:${Math.floor(user.createdTimestamp / 1000)}:R>`,  inline: true },
            { name: 'Roles',   value: member.roles.cache.filter(r => r.id !== i.guild.id).map(r => r).join(', ') || 'None' },
          ),
      ],
    })
  },
}

export { eightball, coinflip, roll, avatar, serverinfo, userinfo }
