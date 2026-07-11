import { readdirSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))

export async function loadCommands(client) {
  const base = join(__dirname, '../commands')
  const folders = readdirSync(base)

  for (const folder of folders) {
    const files = readdirSync(join(base, folder)).filter(f => f.endsWith('.js'))
    for (const file of files) {
      const cmd = await import(join(base, folder, file))
      if (cmd.default?.data && cmd.default?.execute) {
        client.commands.set(cmd.default.data.name, cmd.default)
        console.log(`[cmd] /${cmd.default.data.name}`)
      }
    }
  }
}

export async function loadEvents(client) {
  const base = join(__dirname, '../events')
  const files = readdirSync(base).filter(f => f.endsWith('.js'))

  for (const file of files) {
    const event = await import(join(base, file))
    const { name, once, execute } = event.default
    once
      ? client.once(name, (...args) => execute(...args))
      : client.on(name, (...args) => execute(...args))
    console.log(`[event] ${name}`)
  }
}
