const {
  SlashCommandBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  EmbedBuilder,
} = require("discord.js");

module.exports = {
  cooldown: 3,
  data: new SlashCommandBuilder()
    .setName("emoji")
    .setDescription("Phóng to emoji từ server bất kỳ")
    .addStringOption((option) =>
      option
        .setName("emoji")
        .setDescription("Emoji, ID, link, hoặc :emoji:")
        .setRequired(true),
    )
    .addStringOption((option) =>
      option
        .setName("server_id")
        .setDescription("ID server cụ thể (để trống để tìm toàn cầu)")
        .setRequired(false),
    ),

  async execute(interaction) {
    await interaction.deferReply();

    const emojiInput = interaction.options.getString("emoji");
    const serverId = interaction.options.getString("server_id");

    try {
      const emojiData = await parseEmoji(interaction, emojiInput, serverId);
      if (!emojiData) return;

      await sendEmojiEmbed(interaction, emojiData);
    } catch (error) {
      console.error("Lỗi khi xử lý emoji:", error);
      await interaction.editReply({
        content: "❌ Có lỗi xảy ra khi xử lý emoji!",
        flags: 64,
      });
    }
  },
};

async function parseEmoji(interaction, emojiInput, serverId) {
  // Regex patterns
  const discordEmojiRegex = /[\p{Emoji_Presentation}]/gu;
  const customEmojiRegex = /<a?:(\w+):(\d+)>/;
  const emojiNameRegex = /:(\w+):/;
  const urlEmojiRegex = /cdn\.discordapp\.com\/emojis\/(\d+)\.(png|gif)/;

  // TRƯỜNG HỢP 1: Có cung cấp server_id - tìm trong server cụ thể
  if (serverId) {
    if (!/^\d+$/.test(serverId)) {
      await interaction.editReply({
        content: "❌ Server ID phải là số!",
        flags: 64,
      });
      return null;
    }

    const guild = interaction.client.guilds.cache.get(serverId);
    if (!guild) {
      await interaction.editReply({
        content: `❌ Bot không tham gia server với ID: \`${serverId}\``,
        flags: 64,
      });
      return null;
    }

    try {
      await guild.emojis.fetch();
      const guildEmojis = guild.emojis.cache;

      // 1.1 Kiểm tra custom emoji format (<:name:id>)
      const customMatch = emojiInput.match(customEmojiRegex);
      if (customMatch) {
        const [fullMatch, name, id] = customMatch;
        const emoji = guildEmojis.get(id);
        if (emoji) {
          return createEmojiData(emoji, guild);
        }
      }

      // 1.2 Kiểm tra link emoji
      const urlMatch = emojiInput.match(urlEmojiRegex);
      if (urlMatch) {
        const [fullMatch, id, extension] = urlMatch;
        const emoji = guildEmojis.get(id);
        if (emoji) {
          return createEmojiData(emoji, guild);
        }
      }

      // 1.3 Kiểm tra format :emoji_name:
      const nameMatch = emojiInput.match(emojiNameRegex);
      if (nameMatch) {
        const [fullMatch, emojiName] = nameMatch;
        const emoji = guildEmojis.find(
          (e) => e.name.toLowerCase() === emojiName.toLowerCase(),
        );
        if (emoji) {
          return createEmojiData(emoji, guild);
        }
      }

      // 1.4 Tìm bằng ID emoji
      if (/^\d+$/.test(emojiInput)) {
        const emoji = guildEmojis.get(emojiInput);
        if (emoji) {
          return createEmojiData(emoji, guild);
        }
      }

      // 1.5 Tìm bằng tên emoji
      const emojiByName = guildEmojis.find(
        (e) => e.name.toLowerCase() === emojiInput.toLowerCase(),
      );
      if (emojiByName) {
        return createEmojiData(emojiByName, guild);
      }

      // 1.6 Kiểm tra Discord emoji (unicode)
      if (discordEmojiRegex.test(emojiInput.trim())) {
        const emojiChar = emojiInput.trim();
        return createDiscordEmojiData(emojiChar);
      }

      await interaction.editReply({
        content: `❌ Không tìm thấy emoji "${emojiInput}" trong server \`${guild.name}\` (\`${serverId}\`)`,
        flags: 64,
      });
      return null;
    } catch (error) {
      console.error("Lỗi khi fetch emoji từ server:", error);
      await interaction.editReply({
        content: `❌ Lỗi khi truy cập emoji từ server \`${serverId}\``,
        flags: 64,
      });
      return null;
    }
  }

  // TRƯỜNG HỢP 2: Không có server_id - tìm toàn cầu

  // 2.1 Kiểm tra custom emoji format (<:name:id>)
  const customMatch = emojiInput.match(customEmojiRegex);
  if (customMatch) {
    const [fullMatch, name, id] = customMatch;
    const animated = emojiInput.startsWith("<a:");

    // Tìm emoji trong tất cả server
    const emoji = interaction.client.emojis.cache.get(id);
    if (emoji) {
      return createEmojiData(emoji, emoji.guild);
    }

    // Nếu không tìm thấy nhưng có ID, vẫn tạo URL
    const extension = animated ? "gif" : "png";
    const url = `https://cdn.discordapp.com/emojis/${id}.${extension}?size=4096&quality=lossless`;

    return {
      name: name,
      url: url,
      type: "custom",
      id: id,
      animated: animated,
      guild: null,
    };
  }

  // 2.2 Kiểm tra link emoji
  const urlMatch = emojiInput.match(urlEmojiRegex);
  if (urlMatch) {
    const [fullMatch, id, extension] = urlMatch;
    const emoji = interaction.client.emojis.cache.get(id);
    if (emoji) {
      return createEmojiData(emoji, emoji.guild);
    }

    // Nếu không tìm thấy nhưng có ID từ URL
    const url = `https://cdn.discordapp.com/emojis/${id}.${extension}?size=4096&quality=lossless`;
    const animated = extension === "gif";

    return {
      name: `emoji_${id}`,
      url: url,
      type: "custom",
      id: id,
      animated: animated,
      guild: null,
    };
  }

  // 2.3 Kiểm tra format :emoji_name:
  const nameMatch = emojiInput.match(emojiNameRegex);
  if (nameMatch) {
    const [fullMatch, emojiName] = nameMatch;
    const emoji = interaction.client.emojis.cache.find(
      (e) => e.name.toLowerCase() === emojiName.toLowerCase(),
    );
    if (emoji) {
      return createEmojiData(emoji, emoji.guild);
    }
  }

  // 2.4 Tìm bằng ID emoji
  if (/^\d+$/.test(emojiInput)) {
    const emoji = interaction.client.emojis.cache.get(emojiInput);
    if (emoji) {
      return createEmojiData(emoji, emoji.guild);
    }
  }

  // 2.5 Tìm bằng tên emoji
  const emojiByName = interaction.client.emojis.cache.find(
    (e) => e.name.toLowerCase() === emojiInput.toLowerCase(),
  );
  if (emojiByName) {
    return createEmojiData(emojiByName, emojiByName.guild);
  }

  // 2.6 Kiểm tra Discord emoji (unicode) - EMOJI NGOÀI
  if (discordEmojiRegex.test(emojiInput.trim())) {
    const emojiChar = emojiInput.trim();
    return createDiscordEmojiData(emojiChar);
  }

  // 2.7 Tìm gần đúng
  const similarEmojis = interaction.client.emojis.cache
    .filter((e) => e.name.toLowerCase().includes(emojiInput.toLowerCase()))
    .first(5);

  if (similarEmojis.size > 0) {
    const emojiList = similarEmojis
      .map(
        (e) =>
          `${e} \`${e.name}\` - Server: \`${e.guild?.name}\` (\`${e.guild?.id}\`)`,
      )
      .join("\n");

    await interaction.editReply({
      content: `❌ Không tìm thấy emoji chính xác với "${emojiInput}". Có thể bạn muốn:\n${emojiList}\n\n💡 **Sử dụng server_id để tìm chính xác:**\n\`/emoji emoji:${emojiInput} server_id:123456789\``,
      flags: 64,
    });
    return null;
  }

  await interaction.editReply({
    content: `❌ Không tìm thấy emoji "${emojiInput}"!\n\n💡 **Cách sử dụng:**\n• Emoji Discord: \`😄\`\n• Custom emoji: \`<:name:id>\`\n• Link emoji: \`https://cdn.discordapp.com/emojis/123.png\`\n• Tên emoji: \`pepe\`\n• ID emoji: \`123456789\`\n• Tìm trong server: \`/emoji emoji:pepe server_id:123456789\``,
    flags: 64,
  });
  return null;
}

function createEmojiData(emoji, guild) {
  return {
    name: emoji.name,
    url: emoji.url + "?size=4096&quality=lossless",
    type: "custom",
    id: emoji.id,
    animated: emoji.animated,
    guild: guild,
  };
}

function createDiscordEmojiData(emojiChar) {
  const codePoint = emojiChar.codePointAt(0).toString(16);
  const url = `https://twemoji.maxcdn.com/v/latest/72x72/${codePoint}.png`;

  return {
    name: emojiChar,
    url: url,
    type: "discord",
  };
}

async function sendEmojiEmbed(interaction, emojiData) {
  const { name, url, type, id, animated, guild } = emojiData;

  const embed = new EmbedBuilder()
    .setColor(type === "custom" ? 0x5865f2 : 0x00ff00)
    .setTitle(
      `🔍 ${type === "custom" ? "Custom Emoji" : "Discord Emoji"}: ${name}`,
    )
    .setImage(url)
    .setFooter({
      text: `Yêu cầu bởi ${interaction.user.tag}`,
      iconURL: interaction.user.displayAvatarURL(),
    })
    .setTimestamp();

  if (type === "custom") {
    embed.addFields(
      { name: "📝 Tên", value: `\`${name}\``, inline: true },
      { name: "🆔 Emoji ID", value: `\`${id}\``, inline: true },
      { name: "🎬 Động", value: animated ? "✅ Có" : "❌ Không", inline: true },
    );

    if (guild) {
      embed.addFields(
        { name: "🏠 Server", value: guild.name, inline: true },
        { name: "🆔 Server ID", value: `\`${guild.id}\``, inline: true },
      );
    }

    // Thêm định dạng để sử dụng
    const emojiFormat = animated ? `<a:${name}:${id}>` : `<:${name}:${id}>`;
    embed.addFields({
      name: "📋 Định dạng",
      value: `\`${emojiFormat}\``,
      inline: false,
    });
  }

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setLabel("📥 Tải xuống")
      .setStyle(ButtonStyle.Link)
      .setURL(url),
  );

  await interaction.editReply({
    content: `**${type === "custom" ? "🎨 Custom Emoji" : "😊 Discord Emoji"}:**`,
    embeds: [embed],
    components: [row],
  });
}
