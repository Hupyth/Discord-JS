# 🤖 Multi-Function Discord Bot

> A **powerful and modular Discord bot** featuring **Gemini AI Chat**, **Voice TTS**, and **useful utility commands**.

[![MIT License](https://img.shields.io/badge/License-MIT-green.svg)](https://choosealicense.com/licenses/mit/)
![Stars](https://img.shields.io/github/stars/Hupyth/discord-bot-js?style=social)
![Forks](https://img.shields.io/github/forks/Hupyth/discord-bot-js?style=social)
![Last Commit](https://img.shields.io/github/last-commit/Hupyth/discord-bot-js)
![Issues](https://img.shields.io/github/issues/Hupyth/discord-bot-js)

![CI](https://img.shields.io/github/ci/Hupyth/discord-bot-js?style=social) # ***Repairing***

---

## 🚀 Key Features

### 💬 AI Chat Integration

- **Gemini AI** integration for intelligent conversations
- **OpenAI fallback** for high availability
- Auto-splitting long messages for Discord limits

### 🔊 Voice & TTS

- **Text-to-Speech** directly in voice channels
- Supports **multiple languages**
- Customizable **voice settings**

### 🛠 Utility Commands

- File management and sharing
- User and server information
- Emoji and message utilities
- Admin-level server tools

---

## ⚙️ Setup & Run Application

### **Method 1: Automatic Run (Recommended)**

```bash
# Install dependencies
npm install

# Copy environment file
cp .env.example .env
# Edit .env with your credentials

# Deploy commands
node deploy-commands.js

# Start the bot
node index.js
```

### **Method 2: Manual Configuration**

#### **Create Discord Application**

- Go to Discord Developer Portal

- Create new application

- Go to Bot section → “Add Bot” → Copy your Bot Token

#### **Configure Environment**

- Update file .env.example and change to .env

```env
bot_token=DISCORD_BOT_TOKEN
application_id=DISCORD_BOT_APPLICATION_ID
client_id=DISCORD_BOT_CLIENT_ID
public_key=DISCORD_BOT_PUBLIC_KEY
chat_id=DISCORD_CHAT_ROOM_ID
voice_id=DISCORD_VOICE_ROOM_ID
guild_id=DISCORD_SERVER_ID
instagram_username=INSTAGRAM_USERNAME
instagram_password=INSTAGRAM_PASSWORD
gemini_api_key=GEMINI_API_KEY
```

#### Invite the Bot

- Use this URL (replace with your CLIENT_ID)

```url
https://discord.com/oauth2/authorize?client_id=YOUR_CLIENT_ID&permissions=8&scope=bot%20applications.commands
```

---

## 🎯 Available Commands

### AI & Chat

/chat \<prompt> — Talk with AI using Gemini/OpenAI
→ Intelligent replies, multi-API fallback, message splitting

---

### 🔊 Voice

/speak \<input> — Read text aloud in voice channel
→ Multi-language detection, automatic join

---

### 👤 User

/user [user] — Show user info
/avatar [user] — Show or download avatar

---

### 🏠 Server

/server — Display server stats (members, creation date, etc.)

---

### 💬 Message

/echo \<input> — Repeat message

/delete [user] [amount] / [user] [all] — Bulk delete messages (specific user/all)

---

### 😄 Emoji

/emoji \<emoji> — Show emoji info, enlargement, and link

---

### ℹ️ Info

/info \<user> / \<server> — Information Details

/ping — Latency check

/help — Help list

---

### ⚙️ Admin

/reload — Reload all commands (admin only)

---

### 🌐 Social

/instagram \<username> — Get Instagram profile info

---

## 🏗️ Project Structure

```structure
discord-bot-js/
├── commands/
│ ├── utility/
│ │ ├── chat.js
│ │ ├── speak.js
│ │ ├── instagram.js
│ │ ├── echo.js
│ │ ├── delete.js
│ │ └── ...
│ ├── info/
│ │ ├── user.js
│ │ ├── server.js
│ │ ├── avatar.js
│ │ ├── ping.js
│ │ ├── help.js
│ │ └── ...
│ └── admin/
│ └── reload.js
├── utils/
│ └── divide.js
├── events/
├── temp/
├── deploy-commands.js
├── index.js
└── .env
```

---

## 🔧 Configuration

### Environment Variables

---

### Required

```env
bot_token=DISCORD_BOT_TOKEN
application_id=DISCORD_BOT_APPLICATION_ID
```

---

## Optional but Recommended

```env
client_id=DISCORD_BOT_CLIENT_ID
public_key=DISCORD_BOT_PUBLIC_KEY
chat_id=DISCORD_CHAT_ROOM_ID
voice_id=DISCORD_VOICE_ROOM_ID
guild_id=DISCORD_SERVER_ID
instagram_username=INSTAGRAM_USERNAME
instagram_password=INSTAGRAM_PASSWORD
gemini_api_key=GEMINI_API_KEY
```

---

## 🗂 Command Categories

Category Commands Description

- 🤖 AI /chat Chat with AI

- 🔊 Voice /speak Text-to-Speech

- 👤 User /user, /avatar User info

- 🏠 Server /server Server info

- 💬 Message /echo, /delete Manage messages

- 😄 Emoji /emoji Emoji details

- ℹ️ Info /info, /ping, /help Info commands

- ⚙️ Admin /reload Admin control

- 🌐 Social /instagram Instagram data

---

# 👁️ Preview

![Demo New Tab](https://raw.githubusercontent.com/Hupyth/Discord-JS/main/.github/images/screenshot.png)

---

# 🐛 Troubleshooting

## Problem Possible Cause Solution

- Bot offline Invalid token → Check **_bot_token_**

- Commands not working → Not deployed → Run `node deploy-commands.js`

- No TTS/voice output → Wrong **_voice_id_** or missing perms Verify ID and permissions

- AI not responding Invalid API key → Check **_gemini_api_key_**

---

# 🧭 Support

- Check console for error messages

- Verify all environment variables

- Ensure bot permissions are correct

- Restart after editing .env

---

# 📜 License

This project is licensed under the MIT License — see the [License](https://github.com/Hupyth/Discord-JS/blob/main/LICENSE) file for details.


---

# 🧩 Example .env.example

```env
# Discord Bot Configuration

bot_token=DISCORD_BOT_TOKEN
application_id=DISCORD_BOT_APPLICATION_ID
client_id=DISCORD_BOT_CLIENT_ID
public_key=DISCORD_BOT_PUBLIC_KEY

# Channel IDs

chat_id=DISCORD_CHAT_ROOM_ID
voice_id=DISCORD_VOICE_ROOM_ID
guild_id=DISCORD_SERVER_ID

# API Keys

gemini_api_key=GEMINI_API_KEY

# Optional Features

instagram_username=INSTAGRAM_USERNAME
instagram_password=INSTAGRAM_PASSWORD
```

---

# ✨ Created with ❤️ by Hupyth
