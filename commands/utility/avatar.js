const { SlashCommandBuilder } = require("discord.js");

module.exports = {
  cooldown: 3,
  data: new SlashCommandBuilder()
    .setName("avatar")
    .setDescription("Hiển thị avatar của người dùng hoặc server")
    .addUserOption((option) =>
      option
        .setName("user")
        .setDescription("Người dùng muốn xem avatar")
        .setRequired(false),
    )
    .addStringOption((option) =>
      option
        .setName("type")
        .setDescription("Loại avatar muốn xem")
        .setRequired(false)
        .addChoices(
          { name: "User Avatar", value: "user" },
          { name: "Server Avatar", value: "server" },
        ),
    ),
  async execute(interaction) {
    await interaction.deferReply();

    const userOption = interaction.options.getUser("user");
    const typeOption = interaction.options.getString("type") || "user";

    try {
      if (typeOption === "server") {
        // Hiển thị avatar server
        if (!interaction.guild) {
          return await interaction.editReply({
            content: "❌ Lệnh này chỉ có thể sử dụng trong server!",
            flags: 64,
          });
        }

        const serverIcon = interaction.guild.iconURL({
          size: 4096,
          dynamic: true,
          extension: "png",
        });

        if (!serverIcon) {
          return await interaction.editReply({
            content: "❌ Server này không có avatar!",
            flags: 64,
          });
        }

        const embed = {
          color: 0x0099ff,
          title: `Avatar của server ${interaction.guild.name}`,
          description: `[Tải xuống](${serverIcon})`,
          image: { url: serverIcon },
          timestamp: new Date().toISOString(),
          footer: {
            text: `Yêu cầu bởi ${interaction.user.tag}`,
            icon_url: interaction.user.displayAvatarURL(),
          },
        };

        await interaction.editReply({ embeds: [embed] });
      } else {
        // Hiển thị avatar người dùng
        const user = userOption || interaction.user;

        const avatarURL = user.displayAvatarURL({
          size: 4096,
          dynamic: true,
          extension: "png",
        });

        const embed = {
          color: 0x0099ff,
          title: `Avatar của ${user.username}`,
          description: `[Tải xuống](${avatarURL})`,
          image: { url: avatarURL },
          timestamp: new Date().toISOString(),
          footer: {
            text: `Yêu cầu bởi ${interaction.user.tag}`,
            icon_url: interaction.user.displayAvatarURL(),
          },
        };

        await interaction.editReply({ embeds: [embed] });
      }
    } catch (error) {
      console.error(error);
      await interaction.editReply({
        content: "❌ Có lỗi xảy ra khi lấy avatar!",
        flags: 64,
      });
    }
  },
};
