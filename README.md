# nova-bot

A feature-rich Discord community bot — moderation, tickets, giveaways, levels, and fun commands. Built with discord.js v14.

![Node](https://img.shields.io/badge/Node.js-18%2B-43853D?logo=node.js&logoColor=white)
![discord.js](https://img.shields.io/badge/discord.js-v14-5865F2?logo=discord&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-green)

---

## Features

**Moderation**
`/warn` `/warnings` `/unwarn` `/kick` `/ban` `/timeout` `/purge`
All mod actions are logged to a configurable log channel.

**Ticket system**
Panel with a button — users click to open a private support channel.
`/ticket panel` `/ticket close` `/ticket add` `/ticket remove`

**Giveaway system**
Time-based giveaways with button entry, multiple winners, reroll support.
`/giveaway start` `/giveaway end` `/giveaway reroll`

**Level & XP system**
XP earned per message (with 60s cooldown). Level-up announcements. Optional role rewards per level.
`/rank` `/leaderboard` `/setxp`

**Flames (Daily Streak)**
`/flames` `/flameboard`
Active every day = streak grows. Miss a day = back to 0. Leaderboard shows only active streaks.

**Economy**
`/balance` `/daily` `/work` `/pay` `/deposit` `/withdraw` `/richlist`
`/shop` `/additem` `/buy`
Earn coins through daily rewards and work. Deposit into the bank for safety. Buy roles and items from the server shop.

**Fun**
`/8ball` `/coinflip` `/roll` `/avatar` `/serverinfo` `/userinfo`

**Setup**
`/setup welcome` `/setup logs` `/setup autorole` `/setup levels` `/setup view`

---

## Setup

### 1. Clone and install

```bash
git clone https://github.com/MilcioSSQ/nova-bot
cd nova-bot
npm install
```

### 2. Configure environment

```bash
cp .env.example .env
```

Edit `.env`:

```
DISCORD_TOKEN=   # Bot token from discord.com/developers
CLIENT_ID=       # Application ID (General Information tab)
GUILD_ID=        # Your server ID (for slash command deployment)
```

### 3. Deploy slash commands

```bash
npm run deploy
```

### 4. Start

```bash
npm start
```

For development with auto-restart:

```bash
npm run dev
```

---

## Structure

```
nova-bot/
├── src/
│   ├── index.js                  # Entry point
│   ├── db.js                     # SQLite schema + init
│   ├── deploy.js                 # Slash command deployer
│   ├── utils/
│   │   └── embeds.js             # Embed helpers
│   ├── handlers/
│   │   └── loader.js             # Command + event loader
│   ├── commands/
│   │   ├── moderation/index.js   # warn, kick, ban, timeout, purge
│   │   ├── tickets/index.js      # ticket panel, open, close
│   │   ├── giveaway/index.js     # giveaway start, end, reroll
│   │   ├── level/index.js        # rank, leaderboard, setxp
│   │   ├── fun/index.js          # 8ball, coinflip, roll, avatar, …
│   │   └── utility/index.js      # setup, help
│   └── events/
│       ├── ready.js
│       ├── interactionCreate.js
│       ├── guildMemberAdd.js     # welcome + auto role
│       └── messageCreate.js      # XP system
├── data/                         # SQLite database (gitignored)
├── .env.example
├── .gitignore
└── package.json
```

---

## Required bot permissions

When inviting the bot, make sure to enable:

- `bot` scope + `applications.commands` scope
- **Permissions**: Manage Roles, Kick Members, Ban Members, Moderate Members, Manage Channels, Manage Messages, Read Messages, Send Messages, Embed Links, Read Message History

Under **Privileged Gateway Intents** in the Discord Developer Portal, enable:
- Server Members Intent
- Message Content Intent

---

## License

[MIT](LICENSE) © MilcioSSQ
