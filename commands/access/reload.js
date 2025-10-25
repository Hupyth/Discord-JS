const { SlashCommandBuilder, MessageFlags } = require("discord.js");
const fs = require("fs");
const path = require("path");

module.exports = {
  cooldown: 2,
  data: new SlashCommandBuilder()
    .setName("reload")
    .setDescription("Reloads a command or all commands")
    .addStringOption((option) =>
      option
        .setName("command")
        .setDescription(
          "The command to reload. Leave empty to reload all commands",
        )
        .setRequired(false),
    ),

  async execute(interaction) {
    // KIỂM TRA QUYỀN
    if (interaction.user.id !== process.env.file_accessible_people_id) {
      return await interaction.reply({
        content: "❌ Just for Owners, Developers and Testers!",
        flags: MessageFlags.Ephemeral,
      });
    }

    const commandName = interaction.options.getString("command")?.toLowerCase();

    // NẾU KHÔNG CÓ COMMAND NAME -> RELOAD ALL
    if (!commandName) {
      return await this.reloadAllCommands(interaction);
    }

    // RELOAD COMMAND CỤ THỂ
    await this.reloadSingleCommand(interaction, commandName);
  },

  // HÀM RELOAD COMMAND CỤ THỂ
  async reloadSingleCommand(interaction, commandName) {
    const command = interaction.client.commands.get(commandName);

    if (!command) {
      return await interaction.reply({
        content: `❌ There is no command with name \`${commandName}\`!`,
        flags: MessageFlags.Ephemeral,
      });
    }

    // TÌM ĐÚNG ĐƯỜNG DẪN FILE
    const foldersPath = path.join(__dirname, "..");
    const commandFolders = fs.readdirSync(foldersPath);

    let commandPath = null;
    let foundFolder = null;

    for (const folder of commandFolders) {
      const commandsPath = path.join(foldersPath, folder);

      // Kiểm tra nếu là thư mục
      if (!fs.statSync(commandsPath).isDirectory()) continue;

      const commandFiles = fs
        .readdirSync(commandsPath)
        .filter((file) => file.endsWith(".js"));

      for (const file of commandFiles) {
        if (file.toLowerCase() === `${commandName}.js`) {
          commandPath = path.join(commandsPath, file);
          foundFolder = folder;
          break;
        }
      }
      if (commandPath) break;
    }

    if (!commandPath) {
      return await interaction.reply({
        content: `❌ Could not find file for command \`${commandName}\`!`,
        flags: MessageFlags.Ephemeral,
      });
    }

    // RELOAD COMMAND CỤ THỂ
    try {
      // Xóa cache
      delete require.cache[require.resolve(commandPath)];

      // Xóa command cũ
      interaction.client.commands.delete(command.data.name);

      // Load command mới
      const newCommand = require(commandPath);

      // Validate command mới
      if (!newCommand.data || !newCommand.execute) {
        throw new Error("Command is missing 'data' or 'execute' property");
      }

      if (!newCommand.data.name) {
        throw new Error("Command is missing 'data.name' property");
      }

      // Thêm command mới
      interaction.client.commands.set(newCommand.data.name, newCommand);

      await interaction.reply({
        content: `✅ Command \`${newCommand.data.name}\` was reloaded! (from \`${foundFolder}\` folder)`,
        flags: MessageFlags.Ephemeral,
      });
    } catch (error) {
      console.error(`Error reloading command ${commandName}:`, error);

      // Khôi phục command cũ nếu có lỗi
      if (command) {
        interaction.client.commands.set(command.data.name, command);
      }

      await interaction.reply({
        content: `❌ Error reloading command \`${commandName}\`:\n\`\`\`${error.message}\`\`\``,
        flags: MessageFlags.Ephemeral,
      });
    }
  },

  // HÀM RELOAD TẤT CẢ COMMANDS
  async reloadAllCommands(interaction) {
    try {
      const foldersPath = path.join(__dirname, "..");
      const commandFolders = fs.readdirSync(foldersPath);
      let reloadedCount = 0;
      let errorCount = 0;
      const errorMessages = [];

      for (const folder of commandFolders) {
        const commandsPath = path.join(foldersPath, folder);

        // Bỏ qua nếu không phải thư mục
        if (!fs.statSync(commandsPath).isDirectory()) continue;

        const commandFiles = fs
          .readdirSync(commandsPath)
          .filter((file) => file.endsWith(".js"));

        for (const file of commandFiles) {
          const commandPath = path.join(commandsPath, file);
          const commandName = path.basename(file, ".js");

          try {
            // Xóa cache
            delete require.cache[require.resolve(commandPath)];

            // Load command mới
            const newCommand = require(commandPath);

            // KIỂM TRA CÓ ĐỦ data VÀ execute KHÔNG
            if (!newCommand.data || !newCommand.execute) {
              errorMessages.push(`❌ ${commandName}: missing data or execute`);
              errorCount++;
              continue;
            }

            // KIỂM TRA CÓ data.name KHÔNG
            if (!newCommand.data.name) {
              errorMessages.push(`❌ ${commandName}: missing data.name`);
              errorCount++;
              continue;
            }

            // Cập nhật command trong collection
            interaction.client.commands.set(newCommand.data.name, newCommand);
            reloadedCount++;
          } catch (error) {
            errorMessages.push(`❌ ${commandName}: ${error.message}`);
            errorCount++;
          }
        }
      }

      let replyMessage = `✅ Reloaded all commands! (\`${reloadedCount}\` commands reloaded, \`${errorCount}\` errors)`;

      // Thêm thông tin lỗi nếu có (giới hạn độ dài)
      if (errorMessages.length > 0) {
        const errorText = errorMessages.slice(0, 5).join("\n");
        replyMessage += `\n\n**Errors:**\n${errorText}`;
        if (errorMessages.length > 5) {
          replyMessage += `\n... and ${errorMessages.length - 5} more errors`;
        }
      }

      await interaction.reply({
        content: replyMessage,
        flags: MessageFlags.Ephemeral,
      });
    } catch (error) {
      console.error("Error reloading all commands:", error);
      await interaction.reply({
        content: `❌ Error reloading all commands:\n\`\`\`${error.message}\`\`\``,
        flags: MessageFlags.Ephemeral,
      });
    }
  },
};
