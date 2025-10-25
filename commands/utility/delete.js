const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  MessageFlags,
} = require("discord.js");

module.exports = {
  cooldown: 5,
  data: new SlashCommandBuilder()
    .setName("delete")
    .setDescription("Xóa tin nhắn trong kênh")
    .addIntegerOption((option) =>
      option
        .setName("amount")
        .setDescription("Số lượng tin nhắn muốn xóa (để trống để xóa tất cả)")
        .setRequired(false)
        .setMinValue(1)
        .setMaxValue(100),
    )
    .addUserOption((option) =>
      option
        .setName("user")
        .setDescription("Chỉ xóa tin nhắn của người dùng cụ thể")
        .setRequired(false),
    )
    .addBooleanOption((option) =>
      option
        .setName("all_user")
        .setDescription(
          "Xóa tất cả tin nhắn của user (kết hợp với user option)",
        )
        .setRequired(false),
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),

  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const amount = interaction.options.getInteger("amount");
    const userOption = interaction.options.getUser("user");
    const allUser = interaction.options.getBoolean("all_user");
    const channel = interaction.channel;

    try {
      if (userOption) {
        // Xóa tin nhắn của user cụ thể
        if (allUser) {
          await deleteAllUserMessages(interaction, userOption);
        } else {
          await deleteUserMessages(interaction, userOption, amount || 100);
        }
      } else if (amount) {
        // Xóa số lượng cụ thể
        await deleteAmount(interaction, amount);
      } else {
        // Xóa tất cả
        await deleteAll(interaction);
      }
    } catch (error) {
      console.error("Lỗi khi xóa tin nhắn:", error);
      await handleDeleteError(interaction, error);
    }
  },
};

async function deleteAmount(interaction, amount) {
  const channel = interaction.channel;
  const messages = await channel.messages.fetch({ limit: amount + 2 });

  const messagesToDelete = messages
    .filter((msg) => !msg.pinned && msg.deletable)
    .first(amount);

  if (messagesToDelete.length === 0) {
    return await interaction.editReply({
      content: "❌ Không có tin nhắn nào để xóa!",
      flags: MessageFlags.Ephemeral,
    });
  }

  await channel.bulkDelete(messagesToDelete, true);

  const reply = await interaction.editReply({
    content: `✅ Đã xóa **${messagesToDelete.length}** tin nhắn!`,
    flags: MessageFlags.Ephemeral,
  });

  // Thêm kiểm tra trước khi xóa
  setTimeout(async () => {
    try {
      if (reply.deletable) {
        await reply.delete();
      }
    } catch (error) {
      // Bỏ qua lỗi nếu không xóa được
    }
  }, 2000);
}

async function deleteAll(interaction) {
  const channel = interaction.channel;
  let deletedCount = 0;
  let fetchMore = true;

  while (fetchMore) {
    const messages = await channel.messages.fetch({ limit: 100 });
    if (messages.size === 0) {
      fetchMore = false;
      break;
    }

    const deletableMessages = messages.filter(
      (msg) => !msg.pinned && msg.deletable,
    );

    if (deletableMessages.size > 0) {
      await channel.bulkDelete(deletableMessages, true);
      deletedCount += deletableMessages.size;
    } else {
      fetchMore = false;
    }

    await new Promise((resolve) => setTimeout(resolve, 1000));
  }

  const reply = await interaction.editReply({
    content: `✅ Đã xóa **${deletedCount}** tin nhắn trong kênh!`,
    flags: MessageFlags.Ephemeral,
  });

  // Thêm kiểm tra trước khi xóa
  setTimeout(async () => {
    try {
      if (reply.deletable) {
        await reply.delete();
      }
    } catch (error) {
      // Bỏ qua lỗi nếu không xóa được
    }
  }, 2000);
}

async function deleteUserMessages(interaction, target, amount) {
  const channel = interaction.channel;
  const messages = await channel.messages.fetch({ limit: 100 });

  const userMessages = messages
    .filter(
      (msg) => msg.author.id === target.id && !msg.pinned && msg.deletable,
    )
    .first(amount);

  if (userMessages.length === 0) {
    return await interaction.editReply({
      content: `❌ Không tìm thấy tin nhắn nào của ${target.tag} để xóa!`,
      flags: MessageFlags.Ephemeral,
    });
  }

  await channel.bulkDelete(userMessages, true);

  const reply = await interaction.editReply({
    content: `✅ Đã xóa **${userMessages.length}** tin nhắn của ${target.tag}!`,
    flags: MessageFlags.Ephemeral,
  });

  // Thêm kiểm tra trước khi xóa
  setTimeout(async () => {
    try {
      if (reply.deletable) {
        await reply.delete();
      }
    } catch (error) {
      // Bỏ qua lỗi nếu không xóa được
    }
  }, 2000);
}

async function deleteAllUserMessages(interaction, target) {
  const channel = interaction.channel;
  let deletedCount = 0;
  let fetchMore = true;

  while (fetchMore) {
    const messages = await channel.messages.fetch({ limit: 100 });
    if (messages.size === 0) {
      fetchMore = false;
      break;
    }

    const userMessages = messages.filter(
      (msg) => msg.author.id === target.id && !msg.pinned && msg.deletable,
    );

    if (userMessages.size > 0) {
      await channel.bulkDelete(userMessages, true);
      deletedCount += userMessages.size;
    } else {
      fetchMore = false;
    }

    await new Promise((resolve) => setTimeout(resolve, 1000));
  }

  const reply = await interaction.editReply({
    content: `✅ Đã xóa **${deletedCount}** tin nhắn của ${target.tag} trong kênh!`,
    flags: MessageFlags.Ephemeral,
  });

  // Thêm kiểm tra trước khi xóa
  setTimeout(async () => {
    try {
      if (reply.deletable) {
        await reply.delete();
      }
    } catch (error) {
      // Bỏ qua lỗi nếu không xóa được
    }
  }, 2000);
}

async function handleDeleteError(interaction, error) {
  if (error.code === 50034) {
    await interaction.editReply({
      content: "❌ Không thể xóa tin nhắn cũ hơn 14 ngày!",
      flags: MessageFlags.Ephemeral,
    });
  } else if (error.code === 50013) {
    await interaction.editReply({
      content: "❌ Bot không có quyền để xóa tin nhắn!",
      flags: MessageFlags.Ephemeral,
    });
  } else {
    await interaction.editReply({
      content: "❌ Có lỗi xảy ra khi xóa tin nhắn!",
      flags: MessageFlags.Ephemeral,
    });
  }
}
