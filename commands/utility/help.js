const {
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  MessageFlags,
  ButtonStyle,
  StringSelectMenuBuilder,
} = require("discord.js");
const fs = require("fs");
const path = require("path");

module.exports = {
  cooldown: 3,
  data: new SlashCommandBuilder()
    .setName("help")
    .setDescription("Hiển thị danh sách lệnh hoặc thông tin chi tiết về lệnh")
    .addStringOption((option) =>
      option
        .setName("command")
        .setDescription("Tên lệnh cụ thể để xem chi tiết")
        .setRequired(false)
        .setAutocomplete(true),
    ),

  async autocomplete(interaction) {
    const focusedValue = interaction.options.getFocused();
    const commands = interaction.client.commands;

    const filtered = Array.from(commands.values())
      .filter((command) =>
        command.data.name.toLowerCase().includes(focusedValue.toLowerCase()),
      )
      .slice(0, 25);

    await interaction.respond(
      filtered.map((command) => ({
        name: `/${command.data.name}`,
        value: command.data.name,
      })),
    );
  },

  async execute(interaction) {
    const commandName = interaction.options.getString("command");
    const commands = interaction.client.commands;

    if (commandName) {
      await showCommandHelp(interaction, commandName, commands);
    } else {
      await showAllCommands(interaction, commands);
    }
  },
};

// Hàm phân loại lệnh tự động dựa trên tính năng
function categorizeCommand(command) {
  const name = command.data.name.toLowerCase();
  const description = command.data.description.toLowerCase();

  // Phân loại dựa trên tên và mô tả
  if (
    name.includes("ban") ||
    name.includes("kick") ||
    name.includes("mute") ||
    name.includes("warn") ||
    name.includes("delete") ||
    name.includes("clear")
  ) {
    return "🛡️ Moderation";
  }
  if (
    name.includes("emoji") ||
    name.includes("avatar") ||
    name.includes("user") ||
    name.includes("server") ||
    name.includes("info")
  ) {
    return "🔧 Utility";
  }
  if (
    name.includes("play") ||
    name.includes("music") ||
    name.includes("skip") ||
    name.includes("queue") ||
    name.includes("volume")
  ) {
    return "🎵 Music";
  }
  if (
    name.includes("ping") ||
    name.includes("stats") ||
    name.includes("help") ||
    name.includes("about")
  ) {
    return "ℹ️ Information";
  }
  if (
    name.includes("fun") ||
    name.includes("meme") ||
    name.includes("joke") ||
    name.includes("game")
  ) {
    return "🎮 Fun";
  }

  return "📁 General";
}

async function showAllCommands(interaction, commands) {
  // Phân loại lệnh
  const categories = {};

  for (const [name, command] of commands) {
    const category = categorizeCommand(command);

    if (!categories[category]) {
      categories[category] = [];
    }

    categories[category].push(command);
  }

  const embed = new EmbedBuilder()
    .setColor(0x0099ff)
    .setTitle("📖 Danh sách lệnh của Bot")
    .setDescription(
      `**Sử dụng:**\n• \`/help <tên lệnh>\` - Xem chi tiết lệnh\n• **Autocomplete** - Gõ để tìm lệnh nhanh\n\nTổng số lệnh: **${commands.size}**`,
    )
    .setThumbnail(interaction.client.user.displayAvatarURL())
    .setFooter({
      text: `${interaction.client.user.username} • ${interaction.client.guilds.cache.size} servers`,
      iconURL: interaction.client.user.displayAvatarURL(),
    })
    .setTimestamp();

  // Sắp xếp categories và thêm vào embed
  const sortedCategories = Object.entries(categories).sort(
    (a, b) => b[1].length - a[1].length,
  );

  for (const [category, categoryCommands] of sortedCategories) {
    const commandList = categoryCommands
      .map((cmd) => `\`${cmd.data.name}\``)
      .join(", ");

    embed.addFields({
      name: `${category} (${categoryCommands.length})`,
      value: commandList,
      inline: false,
    });
  }

  // Tạo select menu để chọn lệnh nhanh
  const commandOptions = Array.from(commands.values())
    .slice(0, 25)
    .map((cmd) => ({
      label: cmd.data.name,
      description: cmd.data.description.slice(0, 50),
      value: cmd.data.name,
    }));

  const row = new ActionRowBuilder().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId("help_select_command")
      .setPlaceholder("🎯 Chọn lệnh để xem chi tiết...")
      .addOptions(commandOptions),
  );

  const buttonRow = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setLabel("🌐 Website")
      .setStyle(ButtonStyle.Link)
      .setURL("https://discord.js.org"),
    new ButtonBuilder()
      .setLabel("📚 Support")
      .setStyle(ButtonStyle.Link)
      .setURL("https://discord.gg/discord-developers"),
    new ButtonBuilder()
      .setLabel("🔄 Refresh")
      .setStyle(ButtonStyle.Secondary)
      .setCustomId("refresh_help"),
  );

  await interaction.reply({
    embeds: [embed],
    components: commandOptions.length > 0 ? [row, buttonRow] : [buttonRow],
    flags: MessageFlags.Ephemeral,
  });
}

async function showCommandHelp(interaction, commandName, commands) {
  const command = commands.get(commandName);

  if (!command) {
    return await interaction.reply({
      content: `❌ Không tìm thấy lệnh \`${commandName}\`!\n\n💡 Sử dụng \`/help\` để xem danh sách lệnh.`,
      flags: MessageFlags.Ephemeral,
    });
  }

  const embed = new EmbedBuilder()
    .setColor(0x00ff00)
    .setTitle(`📋 /${command.data.name}`)
    .setDescription(command.data.description)
    .setThumbnail(interaction.client.user.displayAvatarURL())
    .setFooter({
      text: `Category: ${categorizeCommand(command)} • Yêu cầu bởi ${interaction.user.tag}`,
      iconURL: interaction.user.displayAvatarURL(),
    })
    .setTimestamp();

  // Thông tin cơ bản
  const basicFields = [
    {
      name: "⏰ Cooldown",
      value: `**${command.cooldown || 3} giây**`,
      inline: true,
    },
    {
      name: "📁 Category",
      value: categorizeCommand(command),
      inline: true,
    },
  ];

  embed.addFields(basicFields);

  // Phân tích options
  const options = command.data.options || [];
  const subcommands = options.filter((opt) => opt.type === 1);
  const parameters = options.filter((opt) => opt.type !== 1);

  // Hiển thị subcommands (nếu có)
  if (subcommands.length > 0) {
    const subcommandText = subcommands
      .map((sub) => {
        let text = `**${sub.name}**\n${sub.description}`;

        // Thêm options của subcommand
        const subOptions = sub.options || [];
        if (subOptions.length > 0) {
          text += `\n└─ ${subOptions.map((opt) => `\`${opt.name}\``).join(", ")}`;
        }

        return text;
      })
      .join("\n\n");

    embed.addFields({
      name: `🔧 Subcommands (${subcommands.length})`,
      value: subcommandText,
      inline: false,
    });
  }

  // Hiển thị parameters (nếu có)
  if (parameters.length > 0) {
    const parameterText = parameters
      .map((opt) => {
        let text = `**${opt.name}**`;
        if (opt.description) text += ` - ${opt.description}`;
        if (opt.required) text += ` *(bắt buộc)*`;

        // Hiển thị choices nếu có
        if (opt.choices) {
          text += `\n└─ ${opt.choices.map((choice) => `\`${choice.value}\``).join(", ")}`;
        }

        return text;
      })
      .join("\n");

    embed.addFields({
      name: `⚙️ Parameters (${parameters.length})`,
      value: parameterText,
      inline: false,
    });
  }

  // Usage examples
  let usageExamples = `\`/${command.data.name}\``;

  if (parameters.length > 0) {
    const exampleParams = parameters
      .map((opt) => {
        if (opt.choices) return `${opt.name}:${opt.choices[0].value}`;
        return `${opt.name}:value`;
      })
      .join(" ");

    usageExamples += `\n\`/${command.data.name} ${exampleParams}\``;
  }

  if (subcommands.length > 0) {
    usageExamples += `\n\`/${command.data.name} ${subcommands[0].name}\``;
  }

  embed.addFields({
    name: "💡 Cách sử dụng",
    value: usageExamples,
    inline: false,
  });

  // Buttons
  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setLabel("📖 Tất cả lệnh")
      .setStyle(ButtonStyle.Primary)
      .setCustomId("help_show_all"),
    new ButtonBuilder()
      .setLabel("🔍 Tìm lệnh khác")
      .setStyle(ButtonStyle.Secondary)
      .setCustomId("help_search"),
  );

  await interaction.reply({
    embeds: [embed],
    components: [row],
    flags: MessageFlags.Ephemeral,
  });
}
