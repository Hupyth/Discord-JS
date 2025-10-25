const { SlashCommandBuilder } = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("gif")
    .setDescription("Sends a random gif!")
    .addStringOption((option) =>
      option
        .setName("category")
        .setDescription("The gif category")
        .setRequired(true)
        .addChoices(
          { name: "Funny", value: "gif_funny" },
          { name: "Meme", value: "gif_meme" },
          { name: "Movie", value: "gif_movie" },
        ),
    ),
  async execute(interaction) {
    const category = interaction.options.getString("category");
    // Xử lý gif logic ở đây
    await interaction.reply(`Gif category: ${category}`);
  },
};
