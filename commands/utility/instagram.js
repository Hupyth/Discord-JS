const {
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags,
} = require("discord.js");
const { IgApiClient } = require("instagram-private-api");

module.exports = {
  cooldown: 10,
  data: new SlashCommandBuilder()
    .setName("instagram")
    .setDescription("Lấy thông tin Instagram từ username (REAL DATA)")
    .addStringOption((option) =>
      option
        .setName("username")
        .setDescription("Username Instagram (ví dụ: cristiano, instagram)")
        .setRequired(true),
    ),

  async execute(interaction) {
    await interaction.deferReply();

    const username = interaction.options
      .getString("username")
      .trim()
      .replace(/@/g, "");

    try {
      const instagramInfo = await getRealInstagramInfo(username);

      if (!instagramInfo) {
        return await interaction.editReply({
          content: `❌ Không tìm thấy tài khoản: **${username}**`,
          flags: MessageFlags.Ephemeral,
        });
      }

      await sendInstagramEmbed(interaction, instagramInfo, username);
    } catch (error) {
      console.error("Lỗi Instagram:", error);
      await interaction.editReply({
        content: `❌ Lỗi: ${error.message}`,
        flags: MessageFlags.Ephemeral,
      });
    }
  },
};

// Biến toàn cục để lưu client Instagram
let igClient = null;

async function initializeInstagramClient() {
  if (igClient) return igClient;

  igClient = new IgApiClient();

  // Tùy chỉnh user agent
  igClient.state.generateDevice(process.env.instagram_username);

  try {
    // Đăng nhập vào Instagram với tài khoản thật
    const username = process.env.instagram_username;
    const password = process.env.instagram_password;

    if (!username || !password) {
      throw new Error(
        "Vui lòng cài đặt instagram_username và instagram_password trong file .env",
      );
    }

    console.log("🔐 Đang đăng nhập Instagram...");
    await igClient.simulate.preLoginFlow();
    const loggedInUser = await igClient.account.login(username, password);

    console.log(`✅ Đã đăng nhập Instagram: ${loggedInUser.username}`);
    return igClient;
  } catch (error) {
    console.error("❌ Lỗi đăng nhập Instagram:", error);
    throw error;
  }
}

async function getRealInstagramInfo(username) {
  try {
    const ig = await initializeInstagramClient();

    // Tìm user ID từ username
    console.log(`🔍 Đang tìm user: ${username}`);
    const searchResults = await ig.user.searchExact(username);

    if (!searchResults) {
      throw new Error("User not found");
    }

    const userId = searchResults.pk;
    console.log(`✅ Found user ID: ${userId}`);

    // Lấy thông tin chi tiết user
    const userInfo = await ig.user.info(userId);
    console.log(`📊 Got user info for: ${userInfo.username}`);

    // Lấy thông tin feed (bài viết)
    const userFeed = ig.feed.user(userId);
    const feedItems = await userFeed.items();

    // Format dữ liệu thực tế
    return {
      username: userInfo.username,
      fullName: userInfo.full_name,
      biography: userInfo.biography,
      followers: userInfo.follower_count,
      following: userInfo.following_count,
      posts: userInfo.media_count,
      profilePic:
        userInfo.hd_profile_pic_url_info?.url || userInfo.profile_pic_url,
      isPrivate: userInfo.is_private,
      isVerified: userInfo.is_verified,
      externalUrl: userInfo.external_url,
      userId: userInfo.pk,
      // Thông tin thực tế từ feed
      lastPosts: feedItems.slice(0, 3).map((post) => ({
        likeCount: post.like_count,
        commentCount: post.comment_count,
        caption: post.caption?.text,
      })),
    };
  } catch (error) {
    console.error("Lỗi getRealInstagramInfo:", error);

    if (error.message.includes("User not found")) {
      throw new Error("Không tìm thấy user");
    } else if (error.message.includes("private")) {
      throw new Error("Tài khoản riêng tư");
    } else if (error.message.includes("checkpoint")) {
      throw new Error("Instagram yêu cầu xác minh bảo mật");
    }

    throw new Error(`Lỗi API: ${error.message}`);
  }
}

async function sendInstagramEmbed(interaction, info, originalInput) {
  const embed = new EmbedBuilder()
    .setColor(0xe1306c)
    .setTitle(`📷 ${info.fullName || info.username}`)
    .setDescription(
      `[@${info.username}](https://www.instagram.com/${info.username}/)`,
    )
    .setThumbnail(info.profilePic)
    .addFields(
      { name: "👤 Username", value: `\`${info.username}\``, inline: true },
      { name: "🆔 User ID", value: `\`${info.userId}\``, inline: true },
      {
        name: "🔒 Trạng thái",
        value: info.isPrivate ? "🔐 Riêng tư" : "🔓 Công khai",
        inline: true,
      },
      {
        name: "📊 Bài viết",
        value: `**${info.posts?.toLocaleString() || "0"}**`,
        inline: true,
      },
      {
        name: "👥 Followers",
        value: `**${info.followers?.toLocaleString() || "0"}**`,
        inline: true,
      },
      {
        name: "📈 Following",
        value: `**${info.following?.toLocaleString() || "0"}**`,
        inline: true,
      },
    )
    .setFooter({
      text: `Dữ liệu thực tế • Yêu cầu bởi ${interaction.user.tag}`,
      iconURL: interaction.user.displayAvatarURL(),
    })
    .setTimestamp();

  // Tiểu sử
  if (info.biography) {
    embed.addFields({
      name: "📝 Tiểu sử",
      value:
        info.biography.length > 1024
          ? info.biography.substring(0, 1021) + "..."
          : info.biography,
      inline: false,
    });
  }

  // Link ngoài
  if (info.externalUrl) {
    embed.addFields({
      name: "🔗 Liên kết",
      value: `[${info.externalUrl}](${info.externalUrl})`,
      inline: false,
    });
  }

  // Thông tin bài viết gần đây
  if (info.lastPosts && info.lastPosts.length > 0) {
    const avgLikes = Math.round(
      info.lastPosts.reduce((sum, post) => sum + post.likeCount, 0) /
        info.lastPosts.length,
    );
    const avgComments = Math.round(
      info.lastPosts.reduce((sum, post) => sum + post.commentCount, 0) /
        info.lastPosts.length,
    );

    embed.addFields({
      name: "📈 Tương tác trung bình",
      value: `❤️ **${avgLikes.toLocaleString()}** likes\n💬 **${avgComments.toLocaleString()}** comments`,
      inline: true,
    });
  }

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setLabel("📱 Mở Instagram")
      .setStyle(ButtonStyle.Link)
      .setURL(`https://instagram.com/${info.username}`),
    new ButtonBuilder()
      .setLabel("🔄 Làm mới")
      .setStyle(ButtonStyle.Secondary)
      .setCustomId(`refresh_instagram_${info.username}`),
  );

  await interaction.editReply({
    content: `**📊 Thông tin Instagram (DỮ LIỆU THỰC TẾ)**`,
    embeds: [embed],
    components: [row],
  });
}
