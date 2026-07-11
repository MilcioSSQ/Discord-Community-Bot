import 'dotenv/config'
import { REST, Routes } from 'discord.js'
import { readdirSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const commands = []

const base = join(__dirname, 'commands')
for (const folder of readdirSync(base)) {
  for (const file of readdirSync(join(base, folder)).filter(f => f.endsWith('.js'))) {
    const cmd = await import(join(base, folder, file))
    if (cmd.default?.data) commands.push(cmd.default.data.toJSON())
  }
}

const rest = new REST().setToken(process.env.DISCORD_TOKEN)

try {
  console.log(`Deploying ${commands.length} commands...`)
  await rest.put(
    Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID),
    { body: commands }
  )
  console.log('Done.')
} catch (err) {
  console.error(err)
}
