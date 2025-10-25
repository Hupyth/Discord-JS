const { SlashCommandBuilder } = require("discord.js");

module.exports = {
  cooldown: 1,
  data: new SlashCommandBuilder()
    .setName("ping")
    .setDescription("Replies with Pong!"),
  async execute(interaction) {
    const startTime = Date.now();
    await interaction.reply("🏓 Pinging...");
    const endTime = Date.now();
    const botPing = endTime - startTime;
    const apiPing = interaction.client.ws.ping;
    await interaction.editReply(
      `Pong! 🏓\n` +
        `🤖 Bot Latency: **${botPing}ms**.\n` +
        `📡 API Latency: **${apiPing}ms**.`,
    );
  },
};
