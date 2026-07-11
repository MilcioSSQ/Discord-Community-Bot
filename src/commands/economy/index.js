import { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } from 'discord.js'
import db from '../../db.js'
import { ok, err } from '../../utils/embeds.js'

const CURRENCY = '🪙'
const DAILY_AMOUNT  = 200
const DAILY_CD      = 86400   // 24h in seconds
const WORK_CD       = 3600    // 1h in seconds
const WORK_MIN      = 50
const WORK_MAX      = 150

const WORK_RESPONSES = [
  'You fixed some bugs and earned', 'You delivered packages and earned',
  'You streamed for 2 hours and earned', 'You sold some items and earned',
  'You did some freelance work and earned', 'You won a mini-game and earned',
  'You wrote code all night and earned',
]

function getOrCreate(guildId, userId) {
  let row = db.prepare('SELECT * FROM economy WHERE guild_id = ? AND user_id = ?').get(guildId, userId)
  if (!row) {
    db.prepare('INSERT INTO economy (guild_id, user_id) VALUES (?, ?)').run(guildId, userId)
    row = { balance: 0, bank: 0, last_daily: 0, last_work: 0 }
  }
  return row
}

function fmt(n) { return `${CURRENCY} **${n.toLocaleString()}**` }
function now()  { return Math.floor(Date.now() / 1000) }
function cdStr(secs) {
  const h = Math.floor(secs / 3600)
  const m = Math.floor((secs % 3600) / 60)
  const s = secs % 60
  if (h) return `${h}h ${m}m`
  if (m) return `${m}m ${s}s`
  return `${s}s`
}

// ── /balance ──────────────────────────────────────────────────────────────────
const balance = {
  data: new SlashCommandBuilder()
    .setName('balance')
    .setDescription('Check your balance')
    .addUserOption(o => o.setName('user').setDescription('User (default: you)')),

  async execute(i) {
    const user = i.options.getUser('user') ?? i.user
    const row  = getOrCreate(i.guild.id, user.id)
    await i.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0xf59e0b)
          .setTitle(`${user.username}'s Wallet`)
          .setThumbnail(user.displayAvatarURL())
          .addFields(
            { name: '👛 Wallet', value: fmt(row.balance), inline: true },
            { name: '🏦 Bank',   value: fmt(row.bank),    inline: true },
            { name: '💰 Total',  value: fmt(row.balance + row.bank), inline: true },
          ),
      ],
    })
  },
}

// ── /daily ────────────────────────────────────────────────────────────────────
const daily = {
  data: new SlashCommandBuilder().setName('daily').setDescription(`Claim your daily ${CURRENCY} ${DAILY_AMOUNT}`),
  async execute(i) {
    const row = getOrCreate(i.guild.id, i.user.id)
    const cd  = DAILY_CD - (now() - row.last_daily)
    if (cd > 0) return i.reply(err(`Daily already claimed. Come back in **${cdStr(cd)}**.`))

    db.prepare('UPDATE economy SET balance = balance + ?, last_daily = ? WHERE guild_id = ? AND user_id = ?')
      .run(DAILY_AMOUNT, now(), i.guild.id, i.user.id)

    await i.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0x22c55e)
          .setDescription(`✅ You claimed your daily reward: ${fmt(DAILY_AMOUNT)}`),
      ],
    })
  },
}

// ── /work ─────────────────────────────────────────────────────────────────────
const work = {
  data: new SlashCommandBuilder().setName('work').setDescription('Work to earn coins (1h cooldown)'),
  async execute(i) {
    const row = getOrCreate(i.guild.id, i.user.id)
    const cd  = WORK_CD - (now() - row.last_work)
    if (cd > 0) return i.reply(err(`You're tired. Work again in **${cdStr(cd)}**.`))

    const earned = Math.floor(Math.random() * (WORK_MAX - WORK_MIN + 1)) + WORK_MIN
    const msg    = WORK_RESPONSES[Math.floor(Math.random() * WORK_RESPONSES.length)]

    db.prepare('UPDATE economy SET balance = balance + ?, last_work = ? WHERE guild_id = ? AND user_id = ?')
      .run(earned, now(), i.guild.id, i.user.id)

    await i.reply({
      embeds: [new EmbedBuilder().setColor(0x3b82f6).setDescription(`💼 ${msg} ${fmt(earned)}`)]
    })
  },
}

// ── /pay ──────────────────────────────────────────────────────────────────────
const pay = {
  data: new SlashCommandBuilder()
    .setName('pay')
    .setDescription('Send coins to another user')
    .addUserOption(o => o.setName('user').setDescription('Recipient').setRequired(true))
    .addIntegerOption(o => o.setName('amount').setDescription('Amount').setRequired(true).setMinValue(1)),

  async execute(i) {
    const target = i.options.getUser('user')
    const amount = i.options.getInteger('amount')
    if (target.id === i.user.id) return i.reply(err('You cannot pay yourself.'))
    if (target.bot) return i.reply(err('You cannot pay a bot.'))

    const sender = getOrCreate(i.guild.id, i.user.id)
    if (sender.balance < amount) return i.reply(err(`Insufficient funds. You have ${fmt(sender.balance)}.`))

    getOrCreate(i.guild.id, target.id)
    db.prepare('UPDATE economy SET balance = balance - ? WHERE guild_id = ? AND user_id = ?').run(amount, i.guild.id, i.user.id)
    db.prepare('UPDATE economy SET balance = balance + ? WHERE guild_id = ? AND user_id = ?').run(amount, i.guild.id, target.id)

    await i.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0x22c55e)
          .setDescription(`${CURRENCY} ${i.user} sent ${fmt(amount)} to ${target}`)
      ]
    })
  },
}

// ── /deposit / /withdraw ──────────────────────────────────────────────────────
const deposit = {
  data: new SlashCommandBuilder()
    .setName('deposit')
    .setDescription('Deposit coins into your bank')
    .addStringOption(o => o.setName('amount').setDescription('Amount or "all"').setRequired(true)),

  async execute(i) {
    const row = getOrCreate(i.guild.id, i.user.id)
    const raw = i.options.getString('amount')
    const amount = raw === 'all' ? row.balance : parseInt(raw)
    if (isNaN(amount) || amount < 1) return i.reply(err('Invalid amount.'))
    if (row.balance < amount) return i.reply(err(`You only have ${fmt(row.balance)} in your wallet.`))
    db.prepare('UPDATE economy SET balance = balance - ?, bank = bank + ? WHERE guild_id = ? AND user_id = ?')
      .run(amount, amount, i.guild.id, i.user.id)
    await i.reply(ok(`Deposited ${fmt(amount)} into your bank.`))
  },
}

const withdraw = {
  data: new SlashCommandBuilder()
    .setName('withdraw')
    .setDescription('Withdraw coins from your bank')
    .addStringOption(o => o.setName('amount').setDescription('Amount or "all"').setRequired(true)),

  async execute(i) {
    const row = getOrCreate(i.guild.id, i.user.id)
    const raw = i.options.getString('amount')
    const amount = raw === 'all' ? row.bank : parseInt(raw)
    if (isNaN(amount) || amount < 1) return i.reply(err('Invalid amount.'))
    if (row.bank < amount) return i.reply(err(`You only have ${fmt(row.bank)} in your bank.`))
    db.prepare('UPDATE economy SET balance = balance + ?, bank = bank - ? WHERE guild_id = ? AND user_id = ?')
      .run(amount, amount, i.guild.id, i.user.id)
    await i.reply(ok(`Withdrew ${fmt(amount)} from your bank.`))
  },
}

// ── /richlist ─────────────────────────────────────────────────────────────────
const richlist = {
  data: new SlashCommandBuilder().setName('richlist').setDescription('Top 10 richest members'),
  async execute(i) {
    const rows = db.prepare(
      'SELECT *, (balance + bank) AS total FROM economy WHERE guild_id = ? ORDER BY total DESC LIMIT 10'
    ).all(i.guild.id)
    if (!rows.length) return i.reply(err('No economy data yet.'))
    const medals = ['🥇','🥈','🥉']
    const desc = rows.map((r, n) => `${medals[n] ?? `**${n+1}.**`} <@${r.user_id}> — ${fmt(r.total)}`).join('\n')
    await i.reply({ embeds: [new EmbedBuilder().setColor(0xf59e0b).setTitle(`${CURRENCY} Rich List`).setDescription(desc)] })
  },
}

// ── /shop / /additem / /buy ───────────────────────────────────────────────────
const shop = {
  data: new SlashCommandBuilder().setName('shop').setDescription('Browse the server shop'),
  async execute(i) {
    const items = db.prepare('SELECT * FROM shop WHERE guild_id = ?').all(i.guild.id)
    if (!items.length) return i.reply(err('The shop is empty. An admin can add items with `/additem`.'))
    const desc = items.map(it => `**${it.id}.** ${it.name} — ${fmt(it.price)}${it.role_id ? ` • <@&${it.role_id}>` : ''}`).join('\n')
    await i.reply({ embeds: [new EmbedBuilder().setColor(0xf59e0b).setTitle('🛍️ Shop').setDescription(desc)] })
  },
}

const additem = {
  data: new SlashCommandBuilder()
    .setName('additem')
    .setDescription('Add an item to the shop (Admin)')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addStringOption(o => o.setName('name').setDescription('Item name').setRequired(true))
    .addIntegerOption(o => o.setName('price').setDescription('Price in coins').setRequired(true).setMinValue(1))
    .addRoleOption(o => o.setName('role').setDescription('Role to grant on purchase (optional)')),

  async execute(i) {
    const name  = i.options.getString('name')
    const price = i.options.getInteger('price')
    const role  = i.options.getRole('role')
    db.prepare('INSERT INTO shop (guild_id, name, price, role_id) VALUES (?, ?, ?, ?)')
      .run(i.guild.id, name, price, role?.id ?? null)
    await i.reply(ok(`Added **${name}** to the shop for ${fmt(price)}.`))
  },
}

const buy = {
  data: new SlashCommandBuilder()
    .setName('buy')
    .setDescription('Buy an item from the shop')
    .addIntegerOption(o => o.setName('id').setDescription('Item ID from /shop').setRequired(true)),

  async execute(i) {
    const item = db.prepare('SELECT * FROM shop WHERE id = ? AND guild_id = ?').get(i.options.getInteger('id'), i.guild.id)
    if (!item) return i.reply(err('Item not found. Check `/shop` for valid IDs.'))

    const eco = getOrCreate(i.guild.id, i.user.id)
    if (eco.balance < item.price) return i.reply(err(`Insufficient funds. You need ${fmt(item.price)}.`))

    db.prepare('UPDATE economy SET balance = balance - ? WHERE guild_id = ? AND user_id = ?')
      .run(item.price, i.guild.id, i.user.id)
    db.prepare('INSERT INTO inventory (guild_id, user_id, item_id) VALUES (?, ?, ?) ON CONFLICT DO UPDATE SET amount = amount + 1')
      .run(i.guild.id, i.user.id, item.id)

    if (item.role_id) {
      const role = i.guild.roles.cache.get(item.role_id)
      if (role) await i.member.roles.add(role).catch(() => null)
    }

    await i.reply({
      embeds: [
        new EmbedBuilder()
          .setColor(0x22c55e)
          .setDescription(`✅ Bought **${item.name}** for ${fmt(item.price)}!${item.role_id ? `\nRole <@&${item.role_id}> granted.` : ''}`)
      ]
    })
  },
}

export { balance, daily, work, pay, deposit, withdraw, richlist, shop, additem, buy }
