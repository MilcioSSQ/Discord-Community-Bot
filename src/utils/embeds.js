import { EmbedBuilder } from 'discord.js'

const COLORS = {
  success: 0x22c55e,
  error:   0xef4444,
  warn:    0xf59e0b,
  info:    0x3b82f6,
  mod:     0x8b5cf6,
}

export const embed = (type, title, description, fields = []) =>
  new EmbedBuilder()
    .setColor(COLORS[type] ?? COLORS.info)
    .setTitle(title)
    .setDescription(description)
    .addFields(fields)
    .setTimestamp()

export const err  = (msg) => ({ embeds: [embed('error',   '❌ Error',   msg)], ephemeral: true })
export const ok   = (msg) => ({ embeds: [embed('success', '✅ Done',    msg)], ephemeral: true })
export const info = (msg) => ({ embeds: [embed('info',    'ℹ️ Info',    msg)], ephemeral: true })
