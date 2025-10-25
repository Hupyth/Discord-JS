const { SlashCommandBuilder, MessageFlags } = require("discord.js");
const axios = require("axios");
const MessageDivider = require("../../utils/divide.js");

module.exports = {
  cooldown: 3,
  data: new SlashCommandBuilder()
    .setName("chat")
    .setDescription("Chat với AI")
    .addStringOption((option) =>
      option
        .setName("prompt")
        .setDescription("Câu hỏi của bạn")
        .setRequired(true)
        .setMaxLength(4000),
    ),

  async execute(interaction) {
    await interaction.deferReply();

    let prompt = interaction.options.getString("prompt");

    try {
      const apiKey = process.env.gemini_api_key;

      if (!apiKey) {
        return await interaction.editReply({
          content: "❌ Chưa cấu hình gemini_api_key trong file .env!",
          flags: MessageFlags.Ephemeral,
        });
      }

      console.log(`🤖 AI Chat: ${prompt.substring(0, 100)}...`);

      // Dùng API đơn giản nhất
      const aiResponse = await callWorkingAI(prompt, apiKey);

      // Chia nhỏ response nếu quá dài
      const responseChunks = MessageDivider.splitMessage(aiResponse, 2000);

      await interaction.editReply(responseChunks[0]);

      for (let i = 1; i < responseChunks.length; i++) {
        await interaction.followUp(responseChunks[i]);
      }
    } catch (error) {
      console.error("Lỗi chat:", error);
      await interaction.editReply({
        content: `❌ Lỗi: ${error.message}`,
        flags: MessageFlags.Ephemeral,
      });
    }
  },
};

// API working - dùng model mới nhất
async function callWorkingAI(prompt, apiKey) {
  try {
    console.log(`🔗 Đang gọi Gemini API...`);

    const response = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        contents: [
          {
            parts: [{ text: prompt }],
          },
        ],
        generationConfig: {
          temperature: 0.7,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 2048,
        },
      },
      {
        timeout: 30000,
        headers: {
          "Content-Type": "application/json",
        },
      },
    );

    console.log(`✅ Gemini API thành công`);

    const candidate = response.data.candidates?.[0];
    const text = candidate?.content?.parts?.[0]?.text;

    return text || "❌ Không có phản hồi từ Gemini API.";
  } catch (error) {
    console.error(
      "🔴 Gemini API Error:",
      error.response?.data || error.message,
    );

    if (error.response?.data?.error) {
      const apiError = error.response.data.error;
      return `❌ Gemini API Lỗi: ${apiError.message} (Code: ${apiError.code})`;
    }

    return "❌ Không thể kết nối đến Gemini API.";
  }
}
