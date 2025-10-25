const { SlashCommandBuilder, MessageFlags } = require("discord.js");
const {
  joinVoiceChannel,
  createAudioPlayer,
  createAudioResource,
  AudioPlayerStatus,
  entersState,
  VoiceConnectionStatus,
} = require("@discordjs/voice");

const { spawn } = require("child_process");
const path = require("path");
const fs = require("fs");

module.exports = {
  cooldown: 5,
  data: new SlashCommandBuilder()
    .setName("speak")
    .setDescription("Bot vào voice channel và đọc text")
    .addStringOption((option) =>
      option
        .setName("text")
        .setDescription("Text muốn bot đọc")
        .setRequired(true)
        .setMaxLength(500),
    ),

  async execute(interaction) {
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const text = interaction.options.getString("text");

    try {
      const voiceChannelId = process.env.voice_id;

      if (!voiceChannelId) {
        return await interaction.editReply({
          content: "❌ Chưa cấu hình voice room ID trong file .env!",
          flags: MessageFlags.Ephemeral,
        });
      }

      const channel = interaction.guild.channels.cache.get(voiceChannelId);

      if (!channel) {
        return await interaction.editReply({
          content: "❌ Không tìm thấy voice channel từ ID trong env!",
          flags: MessageFlags.Ephemeral,
        });
      }

      if (channel.type !== 2) {
        return await interaction.editReply({
          content: "❌ Channel trong env không phải voice channel!",
          flags: MessageFlags.Ephemeral,
        });
      }

      console.log(`🔊 Bot đang thử kết nối đến voice channel: ${channel.name}`);

      // Kiểm tra bot có quyền join voice channel không
      const permissions = channel.permissionsFor(interaction.client.user);
      if (!permissions.has("Connect") || !permissions.has("Speak")) {
        return await interaction.editReply({
          content:
            "❌ Bot không có quyền kết nối hoặc nói trong voice channel!",
          flags: MessageFlags.Ephemeral,
        });
      }

      const detectedLang = detectLanguageSimple(text);
      const audioFilePath = await textToSpeech(text, detectedLang);

      if (!fs.existsSync(audioFilePath)) {
        throw new Error("Không thể tạo file audio");
      }

      console.log(`✅ Đã tạo file audio: ${audioFilePath}`);

      await playAudio(interaction, channel, audioFilePath, text);
    } catch (error) {
      console.error("Lỗi speak:", error);
      await interaction.editReply({
        content: `❌ Lỗi: ${error.message}`,
        flags: MessageFlags.Ephemeral,
      });
    }
  },
};

function detectLanguageSimple(text) {
  if (
    /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(
      text,
    )
  ) {
    return "vi";
  }
  if (/[ぁ-んァ-ン一-龯]/.test(text)) {
    return "ja";
  }
  if (/[ㄱ-ㅎㅏ-ㅣ가-힣]/.test(text)) {
    return "ko";
  }
  if (/[一-龯]/.test(text)) {
    return "zh";
  }
  if (/[а-яё]/i.test(text)) {
    return "ru";
  }
  return "en";
}

async function textToSpeech(text, language) {
  return new Promise((resolve, reject) => {
    const filePath = path.join(
      __dirname,
      "..",
      "..",
      "temp",
      `speech_${Date.now()}.wav`,
    );
    const tempDir = path.dirname(filePath);

    if (!fs.existsSync(tempDir)) {
      fs.mkdirSync(tempDir, { recursive: true });
    }

    let command, args;

    // Escape text để tránh lỗi command injection
    const escapedText = text.replace(/"/g, '\\"').replace(/'/g, "\\'");

    if (process.platform === "win32") {
      // Windows - sửa lỗi PowerShell
      command = "powershell";
      args = [
        "-Command",
        `Add-Type -AssemblyName System.Speech; $speak = New-Object System.Speech.Synthesis.SpeechSynthesizer; $speak.SetOutputToWaveFile('${filePath}'); $speak.Speak('${escapedText}'); $speak.Dispose();`,
      ];
    } else if (process.platform === "darwin") {
      // macOS
      command = "say";
      args = ["-v", "Samantha", "-o", filePath, "--file-format=WAVE", text];
    } else {
      // Linux
      command = "espeak";
      args = ["-v", "en+f3", "-s", "150", "-w", filePath, text];
    }

    console.log(`🎤 Đang tạo TTS: ${text.substring(0, 50)}...`);

    const ttsProcess = spawn(command, args, {
      stdio: "ignore",
    });

    ttsProcess.on("close", (code) => {
      if (code === 0 && fs.existsSync(filePath)) {
        // Kiểm tra kích thước file để đảm bảo file không rỗng
        const stats = fs.statSync(filePath);
        if (stats.size > 100) {
          resolve(filePath);
        } else {
          reject(new Error("File audio tạo ra bị rỗng"));
        }
      } else {
        reject(new Error(`Lỗi tạo giọng nói, code: ${code}`));
      }
    });

    ttsProcess.on("error", (err) => {
      console.error("Lỗi spawn TTS:", err);
      reject(new Error("Không thể tạo TTS: " + err.message));
    });

    // Tăng timeout lên 15 giây
    setTimeout(() => {
      if (ttsProcess.exitCode === null) {
        ttsProcess.kill();
        reject(new Error("TTS timeout sau 15 giây"));
      }
    }, 15000);
  });
}

async function playAudio(interaction, channel, audioFilePath, text) {
  process.env.DAVE_DISABLED = "true";
  let connection;

  try {
    console.log(`🔊 Đang kết nối voice...`);

    connection = joinVoiceChannel({
      channelId: channel.id,
      guildId: channel.guild.id,
      adapterCreator: channel.guild.voiceAdapterCreator,
      selfDeaf: false, // Quan trọng: không tự deaf
      selfMute: false, // Quan trọng: không tự mute
    });

    // Đợi kết nối ready
    try {
      await entersState(connection, VoiceConnectionStatus.Ready, 10_000);
      console.log("✅ Đã kết nối voice thành công");
    } catch (error) {
      throw new Error("Không thể kết nối đến voice channel");
    }

    const player = createAudioPlayer();

    player.on(AudioPlayerStatus.Playing, () => {
      console.log(`🎵 Đang phát audio`);
    });

    player.on(AudioPlayerStatus.Idle, () => {
      console.log(`✅ Phát xong`);
      setTimeout(() => {
        if (connection) {
          connection.destroy();
        }
        // Xóa file tạm sau khi phát xong
        try {
          fs.unlinkSync(audioFilePath);
          console.log("✅ Đã xóa file tạm");
        } catch (error) {
          console.log("⚠ Không thể xóa file tạm");
        }
      }, 1000);
    });

    player.on("error", (error) => {
      console.error("Lỗi player:", error);
      if (connection) {
        connection.destroy();
      }
      try {
        fs.unlinkSync(audioFilePath);
      } catch (unlinkError) {}
    });

    connection.subscribe(player);

    // Tạo resource với proper stream type
    const resource = createAudioResource(audioFilePath, {
      inputType: "wav",
      inlineVolume: true,
    });

    // Điều chỉnh volume nếu cần
    if (resource.volume) {
      resource.volume.setVolume(1.0); // 100% volume
    }

    player.play(resource);

    await interaction.editReply({
      content: `🔊 **Đang đọc:** "${text}"\n📞 **Channel:** ${channel.name}`,
      flags: MessageFlags.Ephemeral,
    });
  } catch (error) {
    console.error("Lỗi playAudio:", error);
    if (connection) {
      connection.destroy();
    }
    try {
      fs.unlinkSync(audioFilePath);
    } catch (unlinkError) {}
    throw error;
  }
}
