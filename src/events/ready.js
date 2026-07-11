// events/ready.js
export default {
  name: 'ready',
  once: true,
  execute(client) {
    console.log(`[nova] Logged in as ${client.user.tag}`)
    client.user.setPresence({
      activities: [{ name: '/help | Nova Bot', type: 2 }],
      status: 'online',
    })
  },
}
