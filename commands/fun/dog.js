const { SlashCommandBuilder } = require("discord.js");
const axios = require("axios");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("dog")
    .setDescription("Replies with a random dog image!"),
  async execute(interaction) {
    try {
      const response = await axios.get(
        "https://dog.ceo/api/breeds/image/random",
      );
      const dogImage = response.data.message;

      await interaction.reply({
        content: "🐕 Here's a random dog!",
        embeds: [
          {
            image: { url: dogImage },
          },
        ],
      });
    } catch (error) {
      console.error(error);
      await interaction.reply("❌ Could not fetch a dog image!");
    }
  },
};
