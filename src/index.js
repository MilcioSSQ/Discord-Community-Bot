import 'dotenv/config'
import { Client, GatewayIntentBits, Partials, Collection } from 'discord.js'
import { loadCommands, loadEvents } from './handlers/loader.js'
import { initDb } from './db.js'

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMessageReactions,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildModeration,
  ],
  partials: [Partials.Message, Partials.Channel, Partials.Reaction],
})

client.commands = new Collection()
client.cooldowns = new Collection()

initDb()
await loadCommands(client)
await loadEvents(client)

client.login(process.env.DISCORD_TOKEN)
