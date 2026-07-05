<p align="center">
  <img src="https://img.shields.io/badge/CodexDelta-Discord%20Bot-5865F2?style=for-the-badge&logo=discord&logoColor=white" alt="CodexDelta" />
</p>

<h1 align="center">CodexDelta</h1>

<p align="center">
  <strong>The Ultimate All-in-One Discord Bot -- 171 Commands, Open Source, Built to Revive Servers</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/commands-171-brightgreen?style=flat-square" alt="171 Commands" />
  <img src="https://img.shields.io/badge/language-TypeScript-3178C6?style=flat-square&logo=typescript" alt="TypeScript" />
  <img src="https://img.shields.io/badge/framework-discord.js%20v14-5865F2?style=flat-square&logo=discord" alt="discord.js v14" />
  <img src="https://img.shields.io/badge/database-SQLite%20+%20Prisma-2D3748?style=flat-square&logo=prisma" alt="Prisma" />
  <img src="https://img.shields.io/badge/i18n-English%20%2B%20Espa%C3%B1ol-orange?style=flat-square" alt="i18n" />
  <img src="https://img.shields.io/badge/license-MIT-green?style=flat-square" alt="MIT License" />
</p>

<p align="center">
  <a href="#-quick-start-windows">Windows</a> &bull;
  <a href="#-deployment-linux--vps">Linux/VPS</a> &bull;
  <a href="#-deployment-pterodactyl-panel">Pterodactyl</a> &bull;
  <a href="#-command-categories">Commands</a> &bull;
  <a href="#-language-system">Language</a> &bull;
  <a href="#-prisma--database-guide">Prisma Guide</a>
</p>

---

## What is CodexDelta?

CodexDelta is a **free, open-source, all-in-one Discord bot** designed to replace multiple bots with a single, elegant solution. With **171 slash commands** across **13 categories**, it covers everything a Discord server needs: moderation, economy, leveling, tickets, auto-moderation, giveaways, and much more.

Built with **TypeScript** for type safety, **Prisma ORM** for reliable data management, and a **dual-language system** (English + Espanol) that respects special characters like n, acentos, and proper grammar.

**Created by [SrCodexStudio](https://github.com/SrCodexStudio)**

---

## Features at a Glance

| Feature | Description |
|---------|-------------|
| **171 Slash Commands** | Organized across 13 categories |
| **Dual Language (EN/ES)** | Full i18n with Discord-native localizations |
| **Permission System** | 3-layer: Discord native + role hierarchy + category-based |
| **Anti-Crash System** | Graceful shutdown, error handlers, shard recovery |
| **Auto-Moderation** | Anti-spam, anti-link, anti-raid, word filter, and more |
| **Full Economy** | Wallet, bank, shop, gambling, fishing, hunting, mining |
| **XP & Leveling** | Rank cards, role rewards, configurable XP rates |
| **Ticket System** | Multi-panel, transcripts, claim system, staff tools |
| **Welcome & Goodbye** | Embeds, DMs, auto-roles, boost messages |
| **Mod Logging** | Full audit trail with case management |
| **Giveaways** | Button-based entries, pause, reroll |
| **Suggestions** | Upvote/downvote, approval workflow |
| **Role Management** | Reaction roles, button roles, dropdown menus, temp roles |
| **Elegant Embeds** | Consistent design with buttons, select menus, pagination |

---

## Prerequisites

- **Node.js v20.0.0** or higher ([Download](https://nodejs.org/))
- **npm** (comes with Node.js)
- A **Discord Bot Application** ([Discord Developer Portal](https://discord.com/developers/applications))

### Creating Your Discord Bot Application

1. Go to [Discord Developer Portal](https://discord.com/developers/applications)
2. Click **"New Application"** and give it a name
3. Go to **Bot** tab and click **"Add Bot"**
4. Copy the **Token** (you'll need this for `.env`)
5. Enable these **Privileged Gateway Intents:**
   - **Presence Intent**
   - **Server Members Intent**
   - **Message Content Intent**
6. Go to **OAuth2 > URL Generator**
   - Scopes: `bot` + `applications.commands`
   - Permissions: `Administrator` (recommended)
7. Copy the generated URL and invite the bot to your server

---

## Quick Start (Windows)

```powershell
# 1. Clone the repository
git clone https://github.com/SrCodexStudio/CodexDelta.git
cd CodexDelta

# 2. Install dependencies
npm install

# 3. Configure environment
copy .env.example .env
# Open .env with notepad and fill in your values

# 4. Generate Prisma client + create database
npx prisma generate
npx prisma db push

# 5. Deploy slash commands to Discord
npm run deploy

# 6. Start the bot
npm run dev          # Development mode (auto-reload on file changes)

# -- OR for production: --
npm run build        # Compile TypeScript to dist/
npm start            # Run compiled JavaScript
```

### Windows Notes

- Use **PowerShell** or **Command Prompt** (both work)
- The database file is created automatically at `prisma/data/codexdelta.db`
- If you get permission errors, run your terminal as Administrator
- `npm run dev` uses `tsx` which runs TypeScript directly (no build step needed)

---

## Deployment: Linux / VPS

```bash
# 1. Install Node.js 20+ (Ubuntu/Debian)
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs

# Verify installation
node --version   # Should show v20.x.x or higher
npm --version

# 2. Clone and setup
git clone https://github.com/SrCodexStudio/CodexDelta.git
cd CodexDelta
npm install

# 3. Configure environment
cp .env.example .env
nano .env
# Fill in: BOT_TOKEN, CLIENT_ID, BOT_OWNER_ID
# Save with Ctrl+X, Y, Enter

# 4. Database setup
npx prisma generate
npx prisma db push

# 5. Deploy slash commands
npm run deploy

# 6. Build for production
npm run build

# 7. Start with PM2 (recommended for VPS)
sudo npm install -g pm2
pm2 start dist/index.js --name codexdelta
pm2 save
pm2 startup    # Auto-start on server reboot
```

### Linux Notes

- **Do NOT run as root.** Create a dedicated user: `sudo adduser botuser`
- The SQLite database is stored at `prisma/data/codexdelta.db` -- make sure the bot user has write permissions to this directory
- Use **PM2** for production: it auto-restarts the bot on crash and persists through reboots
- If `npm install` fails with permission errors: `sudo chown -R $(whoami) ~/.npm`

### PM2 Commands Reference

```bash
pm2 start dist/index.js --name codexdelta   # Start
pm2 stop codexdelta                          # Stop
pm2 restart codexdelta                       # Restart
pm2 logs codexdelta                          # View logs
pm2 logs codexdelta --lines 100              # Last 100 lines
pm2 monit                                    # Real-time monitor
pm2 delete codexdelta                        # Remove from PM2
```

---

## Deployment: Pterodactyl Panel

Pterodactyl uses Docker containers, which requires specific configuration for Prisma and SQLite.

### Step 1: Create the Server

1. In Pterodactyl Admin Panel, create a new server
2. Use the **Node.js** egg (Generic or ghcr.io/parkervcp/yolks:nodejs_20)
3. Set startup command to:
   ```
   npm start
   ```
4. Allocate at least **512 MB RAM** (1 GB recommended)
5. Allocate enough **disk space** (500 MB minimum for bot + database)

### Step 2: Upload Files

1. Go to **File Manager** in the Pterodactyl server panel
2. Upload the entire CodexDelta project (or use git clone via the console)
3. Make sure these files/folders are present:
   ```
   /home/container/
   |-- package.json
   |-- tsconfig.json
   |-- prisma/
   |   +-- schema.prisma
   |-- src/
   |   +-- (all source files)
   |-- .env
   +-- .env.example
   ```

### Step 3: Configure Environment

Create the `.env` file in the root directory with:

```env
BOT_TOKEN=your_bot_token_here
CLIENT_ID=your_client_id_here
BOT_OWNER_ID=your_discord_user_id_here
DEFAULT_LANGUAGE=en
DATABASE_URL=file:./prisma/data/codexdelta.db
```

> **IMPORTANT for Pterodactyl:** The `DATABASE_URL` path must be **relative** and use **forward slashes**. The path above works correctly inside the container.

### Step 4: Install and Build

Use the **Console** tab in Pterodactyl:

```bash
# Install dependencies
npm install

# Generate Prisma client for Linux
npx prisma generate

# Create the database directory and push schema
mkdir -p prisma/data
npx prisma db push

# Build TypeScript
npm run build

# Deploy slash commands (one time)
npm run deploy
```

### Step 5: Configure Startup

Set the **Startup Command** to:

```
npm start
```

Or if you want to handle the full flow:

```
npm install && npx prisma generate && npx prisma db push && npm run build && npm start
```

### Pterodactyl Troubleshooting

| Problem | Solution |
|---------|----------|
| `prisma: command not found` | Run `npm install` first. Prisma is in devDependencies. |
| `Error: EACCES permission denied` on database | Make sure `prisma/data/` directory exists and is writable: `mkdir -p prisma/data && chmod 755 prisma/data` |
| `Could not find Prisma engine` | Run `npx prisma generate` again. The engine binary might not match the container's architecture. |
| Bot starts but no commands appear | Run `npm run deploy` from the console. Commands must be registered with Discord's API once. |
| `SQLITE_CANTOPEN` | The `DATABASE_URL` path is wrong. Use `file:./prisma/data/codexdelta.db` (relative path). |
| Out of memory during build | Increase container RAM to 1 GB, or build locally and upload the `dist/` folder. |
| Node.js version too old | Make sure your Pterodactyl egg uses Node.js 20+. Check with `node --version`. |

---

## Prisma & Database Guide

CodexDelta uses **Prisma ORM** with **SQLite**. This section explains everything about the database setup.

### How It Works

```
prisma/schema.prisma     <-- Database schema definition (25+ models)
prisma/data/codexdelta.db <-- SQLite database file (auto-created)
node_modules/.prisma/     <-- Generated Prisma client (auto-generated)
```

### Essential Commands

| Command | What it Does | When to Run |
|---------|-------------|-------------|
| `npx prisma generate` | Generates the TypeScript client from `schema.prisma` | After cloning, after changing `schema.prisma` |
| `npx prisma db push` | Creates/updates the database tables to match the schema | After cloning, after changing `schema.prisma` |
| `npx prisma studio` | Opens a visual database browser at `localhost:5555` | When you want to inspect/edit data manually |
| `npx prisma migrate dev` | Creates a migration file (for tracked changes) | Optional: for production version control |

### What to Touch / What NOT to Touch

```
SAFE TO EDIT:
  prisma/schema.prisma     -- Add models, fields, relations
  .env                     -- Change DATABASE_URL path
  src/**/*.ts              -- Your code that uses the database

DO NOT TOUCH:
  node_modules/.prisma/    -- Auto-generated. Run 'npx prisma generate' instead.
  prisma/data/*.db         -- The actual database file. Don't move/rename while bot is running.
  prisma/data/*.db-journal -- SQLite write-ahead log. Never delete manually.
```

### DATABASE_URL Format

The `DATABASE_URL` in `.env` tells Prisma where to store the SQLite database:

```env
# Relative path (RECOMMENDED -- works on both Windows and Linux)
DATABASE_URL=file:./prisma/data/codexdelta.db

# Absolute path on Windows (also works)
DATABASE_URL=file:C:/Users/YourName/CodexDelta/prisma/data/codexdelta.db

# Absolute path on Linux (also works)
DATABASE_URL=file:/home/user/CodexDelta/prisma/data/codexdelta.db
```

> **Use relative paths** (`file:./...`) whenever possible. They work on both Windows and Linux without changes.

> **Always use forward slashes** (`/`) even on Windows. Prisma handles the conversion.

### After Changing the Schema

If you modify `prisma/schema.prisma` (add a model, add a field, etc.):

```bash
# 1. Regenerate the Prisma client (updates TypeScript types)
npx prisma generate

# 2. Push changes to the database (creates/alters tables)
npx prisma db push

# 3. Rebuild the bot
npm run build

# 4. Restart the bot
```

### Backing Up the Database

The entire database is a single file. To back it up:

```bash
# Linux
cp prisma/data/codexdelta.db prisma/data/codexdelta.db.backup

# Windows
copy prisma\data\codexdelta.db prisma\data\codexdelta.db.backup
```

> **Stop the bot before copying** to avoid copying a partially-written file.

### Resetting the Database

If you want to start fresh (deletes ALL data):

```bash
# Delete the database file
rm prisma/data/codexdelta.db          # Linux
del prisma\data\codexdelta.db         # Windows

# Recreate it
npx prisma db push
```

### Common Prisma Errors

| Error | Cause | Fix |
|-------|-------|-----|
| `P1001: Can't reach database` | Wrong `DATABASE_URL` path | Check the path in `.env`. Make sure the directory exists. |
| `P1003: Database does not exist` | Database file not created yet | Run `npx prisma db push` to create it. |
| `P2002: Unique constraint failed` | Duplicate data (e.g., same user in same guild) | This is expected behavior -- the code handles it with `upsert`. |
| `SQLITE_BUSY: database is locked` | Two processes accessing the same database | Make sure only ONE instance of the bot is running. |
| `prisma generate` takes too long | First run downloads the Prisma engine binary | Normal on first install. Wait for it to complete (~30-60s). |
| `Error: @prisma/client not generated` | `prisma generate` wasn't run | Run `npx prisma generate` before starting the bot. |
| `Schema engine error` on Linux | Missing system libraries | Run: `sudo apt-get install -y openssl libssl-dev` |

### Platform-Specific Notes

#### Windows

- Prisma works out of the box on Windows 10/11
- No extra dependencies needed
- Database path can use `/` or `\` (Prisma normalizes it)

#### Linux (Ubuntu/Debian)

- You may need OpenSSL: `sudo apt-get install -y openssl`
- Make sure the `prisma/data/` directory is writable by the user running the bot
- Set correct permissions: `chmod 755 prisma/data/`

#### Pterodactyl / Docker

- Prisma auto-detects the platform and downloads the correct engine binary
- If you get engine errors, add this to `prisma/schema.prisma`:
  ```prisma
  generator client {
    provider      = "prisma-client-js"
    binaryTargets = ["native", "linux-musl-openssl-3.0.x"]
  }
  ```
  Then run `npx prisma generate` again
- The `linux-musl-openssl-3.0.x` target covers most Alpine-based Docker images (common in Pterodactyl)
- If your container uses Debian/Ubuntu, use `"linux-arm64-openssl-3.0.x"` or `"debian-openssl-3.0.x"` instead

---

## Environment Variables

| Variable | Description | Required | Default |
|----------|-------------|----------|---------|
| `BOT_TOKEN` | Your Discord bot token from Developer Portal | **Yes** | -- |
| `CLIENT_ID` | Your bot's application/client ID | **Yes** | -- |
| `GUILD_ID` | Development guild ID (commands update instantly) | No | -- (deploys globally) |
| `BOT_OWNER_ID` | Your Discord user ID (for owner-only commands) | **Yes** | -- |
| `DEFAULT_LANGUAGE` | Default language for new servers: `en` or `es` | No | `en` |
| `DATABASE_URL` | SQLite database file path | No | `file:./data/codexdelta.db` |

### How to Find Your IDs

- **Bot Token:** Developer Portal > Your App > Bot > Token > Copy
- **Client ID:** Developer Portal > Your App > General Information > Application ID
- **Guild ID:** Discord > Right-click your server name > Copy Server ID (enable Developer Mode in Discord settings first)
- **User ID:** Discord > Right-click your username > Copy User ID

---

## Command Categories

### Moderation (21 commands)

Full moderation suite with case logging, DM notifications, and role hierarchy checks.

| Command | Description | Permission |
|---------|-------------|------------|
| `/ban` | Ban a user | Ban Members |
| `/unban` | Unban a user by ID | Ban Members |
| `/kick` | Kick a user | Kick Members |
| `/mute` | Timeout a user with duration | Moderate Members |
| `/unmute` | Remove timeout | Moderate Members |
| `/timeout` | Timeout a user | Moderate Members |
| `/untimeout` | Remove timeout | Moderate Members |
| `/warn` | Warn a user (tracked in DB) | Moderate Members |
| `/warnings` | View user warnings | Moderate Members |
| `/clear-warns` | Clear user warnings | Moderate Members |
| `/purge` | Bulk delete messages (1-100) | Manage Messages |
| `/slowmode` | Set channel slowmode | Manage Channels |
| `/lock` | Lock a channel | Manage Channels |
| `/unlock` | Unlock a channel | Manage Channels |
| `/nick` | Change user nickname | Manage Nicknames |
| `/role` | Add/remove role | Manage Roles |
| `/softban` | Ban + unban to delete messages | Ban Members |
| `/massban` | Ban multiple users at once | Administrator |
| `/move` | Move user to voice channel | Move Members |
| `/deafen` | Server deafen/undeafen | Deafen Members |
| `/disconnect` | Disconnect from voice | Move Members |

### Auto-Moderation (10 commands)

| Command | Description | Permission |
|---------|-------------|------------|
| `/antispam` | Configure anti-spam (threshold, interval, action) | Manage Guild |
| `/antilink` | Block external links | Manage Guild |
| `/antiinvite` | Block Discord invite links | Manage Guild |
| `/anticaps` | Limit excessive CAPS usage | Manage Guild |
| `/wordfilter` | Add/remove/list filtered words | Manage Guild |
| `/antimentionspam` | Limit mass mentions | Manage Guild |
| `/antiraid` | Detect and prevent raids | Administrator |
| `/antiflood` | Prevent message flooding | Manage Guild |
| `/automod-config` | View all automod settings | Manage Guild |
| `/automod-whitelist` | Manage exempt channels/roles | Manage Guild |

### Economy (20 commands)

| Command | Description | Permission |
|---------|-------------|------------|
| `/balance` | Check wallet/bank balance | Public |
| `/daily` | Claim daily reward (24h cooldown) | Public |
| `/weekly` | Claim weekly reward (7d cooldown) | Public |
| `/work` | Work for coins (15 random jobs) | Public |
| `/crime` | Commit crime (risk/reward) | Public |
| `/rob` | Rob another user's wallet | Public |
| `/deposit` `/withdraw` `/transfer` | Move coins between wallet/bank/users | Public |
| `/shop` `/buy` `/sell` `/inventory` | Shop system with auto role assignment | Public |
| `/leaderboard` | Top 10 wealthiest users | Public |
| `/slots` `/coinflip` | Gambling (bet your coins) | Public |
| `/fish` `/hunt` `/mine` | Activities with random rewards | Public |
| `/eco-admin` | Admin: give/take/set/reset | Administrator |

### Leveling & XP (15 commands)

| Command | Description | Permission |
|---------|-------------|------------|
| `/rank` | View rank card with progress bar | Public |
| `/xp-leaderboard` | XP leaderboard (paginated) | Public |
| `/rewards` | View level role rewards | Public |
| `/rank-card` | Customize rank card color | Public |
| `/set-level` `/set-xp` | Set user level/XP | Administrator |
| `/xp-config` | Configure XP per message, cooldown, multiplier | Manage Guild |
| `/xp-reset` | Reset XP (user or all) | Administrator |
| `/xp-role-rewards` | Add/remove level role rewards | Manage Guild |
| `/xp-channel-config` `/xp-ignore` | Ignore channels/roles from XP | Manage Guild |
| `/xp-multiplier` | Set XP multiplier (0.1x-10x) | Manage Guild |
| `/xp-import` `/xp-export` | Import/export XP data (JSON) | Administrator |

### Tickets (10 commands)

| Command | Description | Permission |
|---------|-------------|------------|
| `/ticket-setup` | Configure ticket system | Manage Guild |
| `/ticket-panel` | Send ticket creation panel with button | Manage Guild |
| `/ticket-close` | Close current ticket | Public (in ticket) |
| `/ticket-add` `/ticket-remove` | Add/remove user from ticket | Staff |
| `/ticket-claim` | Claim a ticket | Staff |
| `/ticket-rename` | Rename ticket channel | Staff |
| `/ticket-transcript` | Generate .txt transcript | Staff |
| `/ticket-category` | Manage ticket categories | Manage Guild |
| `/ticket-stats` | View ticket statistics | Manage Guild |

### Welcome & Goodbye (10 commands)

| Command | Description | Permission |
|---------|-------------|------------|
| `/welcome-config` `/welcome-test` | Configure and preview welcome messages | Manage Guild |
| `/welcome-embed` | Configure embed style/image | Manage Guild |
| `/goodbye-config` `/goodbye-test` | Configure and preview goodbye messages | Manage Guild |
| `/autorole` | Manage auto-roles on join | Manage Roles |
| `/join-dm` | Configure welcome DMs | Manage Guild |
| `/member-count` | Set member count channel | Manage Channels |
| `/captcha` | Captcha verification (coming soon) | Manage Guild |
| `/boost-message` | Configure boost messages | Manage Guild |

**Placeholders:** `{user}`, `{username}`, `{tag}`, `{server}`, `{count}`

### Logging (10 commands)

| Command | Description | Permission |
|---------|-------------|------------|
| `/setlog` | Set log channel by type | Manage Guild |
| `/log-config` `/log-channels` | View log configuration | Manage Guild |
| `/log-events` `/log-ignore` | Enable/disable events, ignore channels | Manage Guild |
| `/log-export` | Export cases as JSON | Administrator |
| `/modlog` `/audit` | View mod cases for user / recent actions | Moderate Members |
| `/case-view` `/case-reason` | View or update a specific case | Moderate Members |

**Log types:** `moderation`, `messages`, `members`, `server`, `voice`

### Fun (20 commands)

| Command | Description |
|---------|-------------|
| `/8ball` `/flip` `/roll` | Classic random games |
| `/rps` | Rock Paper Scissors (buttons) |
| `/ship` | Ship compatibility between two users (%) |
| `/mock` `/reverse` `/ascii` | Text manipulation |
| `/joke` `/fact` `/quote` `/meme` | Random content |
| `/hug` `/slap` | Social interactions |
| `/trivia` `/would-you-rather` `/truth-or-dare` | Quiz and party games (buttons) |
| `/guess-number` | Number guessing game (1-100) |
| `/tictactoe` | Tic Tac Toe (3x3 button grid) |
| `/connect4` | Connect 4 (7-column buttons) |

### Utility (20 commands)

| Command | Description |
|---------|-------------|
| `/help` | Interactive command browser (select menu) |
| `/ping` `/uptime` `/botinfo` | Bot information and diagnostics |
| `/userinfo` `/serverinfo` | User and server details |
| `/avatar` `/banner` | User avatar/banner in full size |
| `/roleinfo` `/channelinfo` `/emoji-info` | Detailed info cards |
| `/poll` | Create polls with up to 5 options |
| `/remind` | Set, list, and delete reminders |
| `/afk` | Set AFK status (auto-notification on mention) |
| `/snipe` | View last deleted message in channel |
| `/color` | Display hex color info (RGB/HSL) |
| `/calculate` | Safe math calculator (no eval) |
| `/embed-builder` | Create custom embeds |
| `/timer` `/first-message` | Countdown timer, find first message |

### Giveaways (5 commands)

| Command | Description | Permission |
|---------|-------------|------------|
| `/gstart` | Start giveaway (prize, duration, winners) | Manage Guild |
| `/gend` | End giveaway early | Manage Guild |
| `/greroll` | Reroll winners | Manage Guild |
| `/glist` | List active giveaways | Manage Guild |
| `/gpause` | Pause/resume giveaway | Manage Guild |

### Suggestions (5 commands)

| Command | Description | Permission |
|---------|-------------|------------|
| `/suggest` | Submit a suggestion | Public |
| `/suggest-approve` `/suggest-deny` | Approve/deny with reason | Manage Guild |
| `/suggest-config` | Configure channels and staff role | Manage Guild |
| `/suggest-stats` | View statistics | Manage Guild |

### Role Management (10 commands)

| Command | Description | Permission |
|---------|-------------|------------|
| `/reaction-role` `/button-role` `/dropdown-role` | Self-assignable role messages | Manage Roles |
| `/auto-role` | Manage join auto-roles | Manage Roles |
| `/role-all` `/role-humans` `/role-bots` | Mass role assignment | Administrator |
| `/temp-role` | Assign temporary role with duration | Manage Roles |
| `/role-persist` `/sticky-roles` | Roles that persist through leave/rejoin | Manage Roles |

### Server Configuration (15 commands)

| Command | Description | Permission |
|---------|-------------|------------|
| `/setup` | Interactive setup wizard | Administrator |
| `/language` | Set bot language (`en`/`es`) | Manage Guild |
| `/modules` | Enable/disable bot modules | Manage Guild |
| `/permissions` | Role-based command category access | Administrator |
| `/dashboard` | Server config overview | Manage Guild |
| `/backup` `/restore` `/reset` | Export/import/reset server config | Administrator |
| `/starboard` | Configure starboard | Manage Guild |
| `/counting` `/bump-reminder` | Fun channel features | Manage Guild |
| `/announcements` | Send announcements to a channel | Manage Guild |
| `/custom-response` | Auto-responses (trigger/reply) | Manage Guild |
| `/invite` `/support` | Bot invite link and support info | Public |

---

## Language System

CodexDelta features a **dual-layer internationalization system:**

### Layer 1: Bot Responses (Server-level)

Each server sets its language with `/language en` or `/language es`. This controls **all bot responses**: embeds, error messages, success messages, and system notifications.

- **562 translation keys** per language, covering every single command
- Stored per-guild in the database (each server has its own language setting)
- Proper Spanish: **n** (ano != ano), **acentos** (a, e, i, o, u), **u**
- Automatic fallback to English if a translation key is missing

**Example:**
```
/language es
Bot: Idioma establecido a **es**.

/ban @user spamming
Bot: **User** ha sido baneado.
     Razon: spamming
```

### Layer 2: Slash Command Descriptions (User-level)

Discord's native localization shows command descriptions in the **user's Discord client language** automatically:

- **170 commands** with `es-ES` and `es-419` (Latin America) localizations
- User with Discord in Spanish sees: `/ban` -- *"Banear a un usuario del servidor"*
- User with Discord in English sees: `/ban` -- *"Ban a user from the server"*
- Fully automatic -- no configuration needed

### How Both Layers Work Together

```
User types /ban
      |
      v
Discord shows description in USER's language (automatic)
      |
      v
Command executes
      |
      v
Bot checks SERVER's language setting in database
      |
      v
Bot responds in SERVER's configured language
```

This means a Spanish-speaking user on an English server sees Spanish command descriptions but English bot responses. Each layer is independent.

### Adding a New Language

1. Create `src/locales/xx.json` copying the structure from `en.json`
2. Add command descriptions to `src/locales/commands-xx.json`
3. Add the language code to `SUPPORTED_LANGUAGES` in `src/core/i18n.ts`
4. Run `npm run deploy` to update Discord localizations

---

## Permission System

CodexDelta uses a **3-layer permission system:**

1. **Discord Native:** Each command uses `setDefaultMemberPermissions()`. Discord hides the command if the user lacks the permission.

2. **Role Hierarchy:** The bot checks `canModerate(executor, target)` before any moderation action. It verifies the executor's highest role is above the target's, prevents targeting the server owner, and prevents targeting the bot itself.

3. **Category Permissions:** Admins can restrict entire command categories to specific roles with `/permissions grant @role category`.

```
User runs /ban @target
      |
      v
Discord: Has BanMembers?     --NO--> Command not visible
      |
      YES
      v
Bot: Category allowed?       --NO--> "Your role doesn't have access"
      |
      YES
      v
Bot: canModerate(user, target)? --NO--> "Cannot moderate this user"
      |
      YES
      v
Bot: Target is bot itself?   --NO--> Execute ban
      |
      YES
      v
"You cannot use this command on the bot"
```

---

## Architecture

```
CodexDelta/
|-- prisma/
|   |-- schema.prisma          # 25+ database models
|   +-- data/                   # SQLite database (auto-created)
|-- src/
|   |-- index.ts                # Entry point + anti-crash handlers
|   |-- config.ts               # Environment configuration (fail-fast)
|   |-- deploy.ts               # Command registration + i18n localizations
|   |-- core/                   # Core systems
|   |   |-- client.ts           # Extended Discord client
|   |   |-- handler.ts          # Auto-loader (walks directories)
|   |   |-- i18n.ts             # Internationalization engine
|   |   |-- embed.ts            # 10 embed builder helpers
|   |   |-- permissions.ts      # 3-layer permission checks
|   |   |-- cooldown.ts         # Per-user per-command with sweep cleanup
|   |   |-- logger.ts           # Colored console logger
|   |   +-- database.ts         # Prisma client + ensureGuild/ensureMember
|   |-- commands/               # 171 slash commands (13 categories)
|   |-- events/                 # 12 event handlers
|   |-- modules/                # Business logic (automod engine, XP calculator)
|   |-- utils/                  # Pagination, confirmation dialogs, time parsing
|   +-- locales/                # en.json, es.json, commands-es.json
|-- .env.example
|-- package.json
+-- tsconfig.json
```

---

## Anti-Crash System

CodexDelta is designed to stay online even when errors occur:

| Protection | What it Does |
|------------|-------------|
| `process.on('unhandledRejection')` | Catches async errors, logs them, bot stays online |
| `process.on('uncaughtException')` | Catches sync errors, cleans up, exits safely |
| `process.on('SIGTERM'/'SIGINT')` | Graceful shutdown: disconnects DB, destroys client |
| `client.on('error')` | Catches Discord WebSocket/API errors |
| `client.on('warn')` | Logs rate limit and deprecation warnings |
| `client.on('shardError')` | Handles shard-level connection errors |
| `client.on('shardDisconnect')` | Logs shard disconnections |
| `client.on('shardReconnecting')` | Logs shard reconnection attempts |
| Try/catch in command handler | Every command execution is wrapped in error handling |
| Try/catch in button handler | All button interactions have global error catching |

---

## Available npm Scripts

| Script | Command | Description |
|--------|---------|-------------|
| `npm run dev` | `tsx watch src/index.ts` | Development with auto-reload |
| `npm run build` | `tsc` | Compile TypeScript to `dist/` |
| `npm start` | `node dist/index.js` | Run compiled production build |
| `npm run deploy` | `tsx src/deploy.ts` | Register slash commands with Discord |
| `npm run db:generate` | `prisma generate` | Generate Prisma client |
| `npm run db:push` | `prisma db push` | Push schema changes to database |
| `npm run db:studio` | `prisma studio` | Open visual database editor |

---

## Tech Stack

| Technology | Purpose |
|------------|---------|
| **TypeScript 5.x** | Type-safe code with strict mode |
| **Node.js 20+** | Runtime environment |
| **discord.js v14** | Discord API wrapper |
| **Prisma ORM** | Type-safe database access |
| **SQLite** | Lightweight, zero-config, single-file database |
| **tsx** | TypeScript execution for development |

---

## Contributing

1. **Fork** the repository
2. **Create** a feature branch: `git checkout -b feature/my-feature`
3. **Follow** existing code patterns (see any command file for reference)
4. **Test** your changes: `npx tsc --noEmit`
5. **Submit** a pull request

### Adding a New Command

1. Create a file in `src/commands/{category}/your-command.ts`
2. Export a default `SlashCommand` with `data`, `category`, `cooldown`, and `execute`
3. Add translation keys to `src/locales/en.json` and `src/locales/es.json`
4. Add the Spanish command description to `src/locales/commands-es.json`
5. Run `npm run deploy` to register with Discord

### Code Style

- All code in **English** (variables, functions, classes)
- User-facing text through **i18n** (`tGuild()` function)
- Commands always call `deferReply()` before async operations
- Use embed builders from `src/core/embed.ts` for consistent design
- Permission checks **before** any destructive action

---

## License

This project is licensed under the **MIT License** -- see the [LICENSE](LICENSE) file for details.

---

<p align="center">
  <strong>CodexDelta</strong> -- Built with passion by <strong>SrCodexStudio</strong>
  <br/>
  <a href="https://github.com/SrCodexStudio/CodexDelta">GitHub</a> &bull;
  <a href="https://discord.js.org/">discord.js</a> &bull;
  <a href="https://www.prisma.io/">Prisma</a>
</p>
