import { err } from '../utils/embeds.js'

export default {
  name: 'interactionCreate',
  once: false,
  async execute(interaction) {
    if (interaction.isChatInputCommand()) {
      const cmd = interaction.client.commands.get(interaction.commandName)
      if (!cmd) return

      const { cooldowns } = interaction.client
      if (!cooldowns.has(cmd.data.name)) cooldowns.set(cmd.data.name, new Map())
      const now = Date.now()
      const timestamps = cooldowns.get(cmd.data.name)
      const cd = (cmd.cooldown ?? 3) * 1000
      if (timestamps.has(interaction.user.id)) {
        const exp = timestamps.get(interaction.user.id) + cd
        if (now < exp) {
          const left = ((exp - now) / 1000).toFixed(1)
          return interaction.reply(err(`Cooldown: wait **${left}s**.`))
        }
      }
      timestamps.set(interaction.user.id, now)
      setTimeout(() => timestamps.delete(interaction.user.id), cd)

      try {
        await cmd.execute(interaction)
      } catch (e) {
        console.error(e)
        const payload = err('Something went wrong.')
        interaction.replied || interaction.deferred
          ? interaction.followUp(payload)
          : interaction.reply(payload)
      }
    }

    if (interaction.isButton()) {
      const [action, ...args] = interaction.customId.split(':')
      const handler = interaction.client.commands.get(`__btn_${action}`)
      if (handler?.handleButton) await handler.handleButton(interaction, args)
    }
  },
}
