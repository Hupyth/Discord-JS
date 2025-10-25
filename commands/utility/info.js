const { SlashCommandBuilder } = require("discord.js");

module.exports = {
  cooldown: 3,
  data: new SlashCommandBuilder()
    .setName("info")
    .setDescription("Lấy thông tin về user hoặc server")
    .addUserOption((option) =>
      option
        .setName("user")
        .setDescription("User muốn xem thông tin")
        .setRequired(false),
    )
    .addBooleanOption((option) =>
      option
        .setName("server")
        .setDescription("Xem thông tin server thay vì user")
        .setRequired(false),
    ),
  async execute(interaction) {
    await interaction.deferReply();

    const userOption = interaction.options.getUser("user");
    const serverOption = interaction.options.getBoolean("server");

    try {
      if (serverOption) {
        // Hiển thị thông tin server
        if (!interaction.guild) {
          return await interaction.editReply({
            content: "❌ Lệnh này chỉ có thể sử dụng trong server!",
            flags: 64,
          });
        }

        const guild = interaction.guild;
        await guild.members.fetch(); // Fetch all members để có số liệu chính xác

        const embed = {
          color: 0x00ff00,
          title: `🏠 Thông tin Server - ${guild.name}`,
          thumbnail: { url: guild.iconURL({ size: 256 }) },
          fields: [
            { name: "👑 Owner", value: `<@${guild.ownerId}>`, inline: true },
            { name: "🆔 Server ID", value: guild.id, inline: true },
            {
              name: "📅 Tạo server",
              value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:R>`,
              inline: true,
            },
            {
              name: "👥 Thành viên",
              value: `**${guild.memberCount}** thành viên\n👤 ${guild.members.cache.filter((m) => !m.user.bot).size} users\n🤖 ${guild.members.cache.filter((m) => m.user.bot).size} bots`,
              inline: true,
            },
            {
              name: "📊 Channels",
              value: `💬 ${guild.channels.cache.filter((c) => c.type === 0).size} text\n🎤 ${guild.channels.cache.filter((c) => c.type === 2).size} voice\n📁 ${guild.channels.cache.filter((c) => c.type === 4).size} categories`,
              inline: true,
            },
            {
              name: "⚡ Boost",
              value: `Level ${guild.premiumTier}\n${guild.premiumSubscriptionCount} boosts`,
              inline: true,
            },
            {
              name: "🎭 Roles",
              value: `**${guild.roles.cache.size}** roles`,
              inline: true,
            },
          ],
          footer: {
            text: `Yêu cầu bởi ${interaction.user.tag}`,
            icon_url: interaction.user.displayAvatarURL(),
          },
          timestamp: new Date().toISOString(),
        };

        // Thêm emojis count nếu có
        if (guild.emojis.cache.size > 0) {
          embed.fields.push({
            name: "😄 Emojis",
            value: `**${guild.emojis.cache.size}** emojis\n${guild.emojis.cache.filter((e) => !e.animated).size} static\n${guild.emojis.cache.filter((e) => e.animated).size} animated`,
            inline: true,
          });
        }

        await interaction.editReply({ embeds: [embed] });
      } else {
        // Hiển thị thông tin user
        const user = userOption || interaction.user;
        const member = interaction.guild?.members.cache.get(user.id);

        const embed = {
          color: 0x0099ff,
          title: `👤 Thông tin User - ${user.username}`,
          thumbnail: { url: user.displayAvatarURL({ size: 256 }) },
          fields: [
            { name: "📛 Tag", value: user.tag, inline: true },
            { name: "🆔 ID", value: user.id, inline: true },
            {
              name: "🤖 Bot",
              value: user.bot ? "✅ Có" : "❌ Không",
              inline: true,
            },
            {
              name: "📅 Tạo tài khoản",
              value: `<t:${Math.floor(user.createdTimestamp / 1000)}:R>`,
              inline: true,
            },
            {
              name: "📅 Tham gia server",
              value: member?.joinedAt
                ? `<t:${Math.floor(member.joinedAt.getTime() / 1000)}:R>`
                : "Không có trong server",
              inline: true,
            },
          ],
          footer: {
            text: `Yêu cầu bởi ${interaction.user.tag}`,
            icon_url: interaction.user.displayAvatarURL(),
          },
          timestamp: new Date().toISOString(),
        };

        // Thêm roles nếu có trong server
        if (member && member.roles.cache.size > 1) {
          const roles = member.roles.cache
            .filter((role) => role.id !== interaction.guild.id)
            .sort((a, b) => b.position - a.position)
            .map((role) => role.toString())
            .slice(0, 10)
            .join(", ");

          if (roles) {
            embed.fields.push({
              name: `🎭 Roles (${member.roles.cache.size - 1})`,
              value: roles.length > 1024 ? roles.slice(0, 1020) + "..." : roles,
              inline: false,
            });
          }
        }

        // Thêm status và activities nếu có
        if (member?.presence) {
          const status =
            {
              online: "🟢 Online",
              idle: "🟡 Away",
              dnd: "🔴 Do Not Disturb",
              offline: "⚫ Offline",
            }[member.presence.status] || "⚫ Offline";

          embed.fields.push({
            name: "📱 Status",
            value: status,
            inline: true,
          });

          if (member.presence.activities.length > 0) {
            const activity = member.presence.activities[0];
            embed.fields.push({
              name: "🎮 Đang hoạt động",
              value: `${activity.type === 0 ? "Playing" : "Custom"} ${activity.name}`,
              inline: true,
            });
          }
        }

        await interaction.editReply({ embeds: [embed] });
      }
    } catch (error) {
      console.error(error);
      await interaction.editReply({
        content: "❌ Có lỗi xảy ra khi lấy thông tin!",
        flags: 64,
      });
    }
  },
};
