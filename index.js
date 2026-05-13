require('dotenv').config();
const fs = require('fs');

const {
  Client,
  GatewayIntentBits,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} = require('discord.js');

// =====================
// CLIENT
// =====================
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

// =====================
// OWNER
// =====================
const OWNER_ID = '766731772720840726';

// =====================
// DATABASE
// =====================
const DB_FILE = './hatebot.json';

let db = {};

if (fs.existsSync(DB_FILE)) {
  try {
    db = JSON.parse(fs.readFileSync(DB_FILE));
  } catch {
    db = {};
  }
}

function saveDB() {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

// =====================
// PLAYER SYSTEM
// =====================
function getUser(id) {

  if (!db[id]) {
    db[id] = {
      ign: 'Unknown',
      level: 1,
      xp: 0,
      coins: 500,
      wins: 0,
      losses: 0,
      weapon: 'Fists',
      inventory: [],
      lastBoss: 0,
    };
  }

  const u = db[id];

  u.level ??= 1;
  u.xp ??= 0;
  u.coins ??= 500;
  u.wins ??= 0;
  u.losses ??= 0;
  u.weapon ??= 'Fists';
  u.inventory ??= [];
  u.lastBoss ??= 0;

  return u;
}

// =====================
// XP SYSTEM
// =====================
function xpNeeded(level) {
  return level * 120;
}

function addXP(user, amount) {

  user.xp += amount;

  while (user.xp >= xpNeeded(user.level)) {
    user.xp -= xpNeeded(user.level);
    user.level++;
  }
}

// =====================
// RANKS
// =====================
function rank(level) {

  if (level >= 60) return '👑 Mythic';
  if (level >= 40) return '💎 Elite';
  if (level >= 25) return '🔷 Diamond';
  if (level >= 15) return '🥇 Gold';
  if (level >= 7) return '🥈 Silver';

  return '🥉 Bronze';
}

// =====================
// SHOP ITEMS
// =====================
const shopItems = {

  knife: {
    name: 'Knife',
    rarity: 'Common',
    price: 200,
    weapon: 'Knife',
  },

  sword: {
    name: 'Sword',
    rarity: 'Rare',
    price: 600,
    weapon: 'Sword',
  },

  katana: {
    name: 'Katana',
    rarity: 'Epic',
    price: 1500,
    weapon: 'Katana',
  },

  dragon: {
    name: 'Dragon Blade',
    rarity: 'Legendary',
    price: 3500,
    weapon: 'DragonBlade',
  },

  mythic: {
    name: 'Mythic Scythe',
    rarity: 'Mythic',
    price: 8000,
    weapon: 'MythicScythe',
  },
};

// =====================
// MENU ROWS
// =====================
function mainMenuRow1() {

  return new ActionRowBuilder().addComponents(

    new ButtonBuilder()
      .setCustomId('profile')
      .setLabel('👤 Profile')
      .setStyle(ButtonStyle.Primary),

    new ButtonBuilder()
      .setCustomId('fight_ai')
      .setLabel('⚔️ AI Fight')
      .setStyle(ButtonStyle.Danger),

    new ButtonBuilder()
      .setCustomId('pve_online')
      .setLabel('🌍 PvE Online')
      .setStyle(ButtonStyle.Success),

    new ButtonBuilder()
      .setCustomId('boss')
      .setLabel('🐉 Boss')
      .setStyle(ButtonStyle.Secondary),
  );
}

function mainMenuRow2() {

  return new ActionRowBuilder().addComponents(

    new ButtonBuilder()
      .setCustomId('inventory')
      .setLabel('🎒 Inventory')
      .setStyle(ButtonStyle.Secondary),

    new ButtonBuilder()
      .setCustomId('shop')
      .setLabel('🛒 Shop')
      .setStyle(ButtonStyle.Primary),
  );
}

// =====================
// READY
// =====================
client.once('ready', () => {
  console.log(`💀 MMO v18 ONLINE: ${client.user.tag}`);
});

// =====================
// COMMANDS
// =====================
client.on('messageCreate', async (message) => {

  if (message.author.bot) return;

  const user = getUser(message.author.id);

  // =====================
  // MENU
  // =====================
  if (message.content === '!menu') {

    return message.reply({

      embeds: [
        new EmbedBuilder()
          .setColor(0xff0040)
          .setTitle('💀 MMO v18')
          .setDescription(
            `Welcome **${user.ign}**\n\n` +
            `⚔️ Level: ${user.level}\n` +
            `💰 Coins: ${user.coins}\n` +
            `🔥 Weapon: ${user.weapon}\n` +
            `🏆 Rank: ${rank(user.level)}`
          ),
      ],

      components: [
        mainMenuRow1(),
        mainMenuRow2(),
      ],
    });
  }

  // =====================
  // SET IGN
  // =====================
  if (message.content.startsWith('!setign')) {

    const name = message.content.split(' ').slice(1).join(' ');

    if (!name) {
      return message.reply('❌ Example: !setign Shadow');
    }

    user.ign = name;

    saveDB();

    return message.reply(`✅ IGN changed to ${name}`);
  }

  // =====================
  // ECO
  // =====================
  if (message.content === '!eco') {

    return message.reply(
      `💰 ${user.ign} has ${user.coins} coins`
    );
  }

  // =====================
  // OWNER GIVEALL
  // =====================
  if (message.content.startsWith('!giveall')) {

    if (message.author.id !== OWNER_ID) {
      return message.reply('❌ Owner only command');
    }

    const args = message.content.split(' ');
    const amount = parseInt(args[1]);

    if (!amount || amount <= 0) {
      return message.reply('❌ Example: !giveall 5000');
    }

    Object.keys(db).forEach(id => {
      db[id].coins += amount;
    });

    saveDB();

    return message.channel.send(
      `🚨 The server got nuked.\n💰 Everyone received ${amount} coins!`
    );
  }
});

// =====================
// BUTTONS
// =====================
client.on('interactionCreate', async (interaction) => {

  if (!interaction.isButton()) return;

  const user = getUser(interaction.user.id);

  try {

    // =====================
    // PROFILE
    // =====================
    if (interaction.customId === 'profile') {

      return interaction.reply({

        embeds: [
          new EmbedBuilder()
            .setColor(0xff0040)
            .setTitle(`${user.ign}'s Profile`)
            .addFields(

              {
                name: '⚔️ Level',
                value: `${user.level}`,
                inline: true,
              },

              {
                name: '🏆 Rank',
                value: rank(user.level),
                inline: true,
              },

              {
                name: '💰 Coins',
                value: `${user.coins}`,
                inline: true,
              },

              {
                name: '🏆 Wins',
                value: `${user.wins}`,
                inline: true,
              },

              {
                name: '💀 Losses',
                value: `${user.losses}`,
                inline: true,
              },

              {
                name: '🔥 Weapon',
                value: `${user.weapon}`,
                inline: true,
              }
            ),
        ],
      });
    }

    // =====================
    // INVENTORY
    // =====================
    if (interaction.customId === 'inventory') {

      return interaction.reply({

        content:
          user.inventory.length > 0
            ? `🎒 Inventory:\n- ${user.inventory.join('\n- ')}`
            : '🎒 Inventory is empty',
      });
    }

    // =====================
    // AI FIGHT
    // =====================
    if (interaction.customId === 'fight_ai') {

      const win = Math.random() > 0.4;

      if (win) {

        user.wins++;
        user.coins += 150;

        addXP(user, 100);

        saveDB();

        return interaction.reply({

          content:
            `⚔️ AI Victory!\n` +
            `💰 +150 Coins\n` +
            `⭐ +100 XP`,
        });

      } else {

        user.losses++;

        addXP(user, 50);

        saveDB();

        return interaction.reply({

          content:
            `💀 AI Defeat!\n` +
            `⭐ +50 XP`,
        });
      }
    }

    // =====================
    // PVE ONLINE
    // =====================
    if (interaction.customId === 'pve_online') {

      const win = Math.random() > 0.45;

      if (win) {

        user.wins++;
        user.coins += 250;

        addXP(user, 120);

        saveDB();

        return interaction.reply({

          content:
            `🌍 PvE Online Victory!\n` +
            `💰 +250 Coins\n` +
            `⭐ +120 XP`,
        });

      } else {

        user.losses++;

        addXP(user, 60);

        saveDB();

        return interaction.reply({

          content:
            `💀 PvE Online Defeat!\n` +
            `⭐ +60 XP`,
        });
      }
    }

    // =====================
    // BOSS
    // =====================
    if (interaction.customId === 'boss') {

      const now = Date.now();

      if (now - user.lastBoss < 60000) {

        return interaction.reply({
          content: '🐉 Boss cooldown is 60 seconds',
        });
      }

      user.lastBoss = now;

      const win = Math.random() > 0.55;

      if (win) {

        user.wins++;
        user.coins += 600;

        addXP(user, 250);

        saveDB();

        return interaction.reply({

          content:
            `🐉 ${user.ign} defeated the Boss!\n` +
            `💰 +600 Coins\n` +
            `⭐ +250 XP`,
        });

      } else {

        user.losses++;

        addXP(user, 80);

        saveDB();

        return interaction.reply({

          content:
            `💀 Boss defeated ${user.ign}\n` +
            `⭐ +80 XP`,
        });
      }
    }

    // =====================
    // SHOP
    // =====================
    if (interaction.customId === 'shop') {

      const shopRow = new ActionRowBuilder().addComponents(

        new ButtonBuilder()
          .setCustomId('buy_knife')
          .setLabel('Knife')
          .setStyle(ButtonStyle.Secondary),

        new ButtonBuilder()
          .setCustomId('buy_sword')
          .setLabel('Sword')
          .setStyle(ButtonStyle.Primary),

        new ButtonBuilder()
          .setCustomId('buy_katana')
          .setLabel('Katana')
          .setStyle(ButtonStyle.Success),

        new ButtonBuilder()
          .setCustomId('buy_dragon')
          .setLabel('Dragon')
          .setStyle(ButtonStyle.Danger),

        new ButtonBuilder()
          .setCustomId('buy_mythic')
          .setLabel('Mythic')
          .setStyle(ButtonStyle.Danger),
      );

      return interaction.reply({

        content:
          `🛒 SHOP\n\n` +

          `🔪 Knife [Common] - 200\n` +
          `⚔️ Sword [Rare] - 600\n` +
          `🥷 Katana [Epic] - 1500\n` +
          `🐉 Dragon Blade [Legendary] - 3500\n` +
          `👑 Mythic Scythe [Mythic] - 8000`,

        components: [shopRow],
      });
    }

    // =====================
    // BUY SYSTEM
    // =====================
    if (interaction.customId.startsWith('buy_')) {

      const key = interaction.customId.replace('buy_', '');

      const item = shopItems[key];

      if (!item) {

        return interaction.reply({
          content: '❌ Invalid item',
        });
      }

      if (user.coins < item.price) {

        return interaction.reply({
          content: '❌ Not enough coins',
        });
      }

      user.coins -= item.price;

      user.weapon = item.weapon;

      user.inventory.push(
        `${item.name} [${item.rarity}]`
      );

      saveDB();

      return interaction.reply({

        content:
          `🛒 Purchased ${item.name}\n` +
          `💰 -${item.price} Coins`,
      });
    }

  } catch (err) {

    console.log(err);

    if (!interaction.replied) {

      return interaction.reply({
        content: '❌ Error occurred',
      });
    }
  }
});

// =====================
// LOGIN
// =====================
client.login(process.env.TOKEN);