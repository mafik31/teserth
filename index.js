const { Client, GatewayIntentBits, Collection, REST, Routes, AttachmentBuilder } = require('discord.js');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
    ]
});

client.commands = new Collection();

// Komutları yükle
const commandsPath = path.join(__dirname, 'commands');
const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

for (const file of commandFiles) {
    const filePath = path.join(commandsPath, file);
    const command = require(filePath);
    client.commands.set(command.data.name, command);
}

// Slash komutlarını kaydet
const commands = [];
for (const file of commandFiles) {
    const command = require(`./commands/${file}`);
    commands.push(command.data.toJSON());
}

const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

(async () => {
    try {
        console.log('🔄 Slash komutları yükleniyor...');
        await rest.put(
            Routes.applicationCommands(process.env.CLIENT_ID),
            { body: commands },
        );
        console.log('✅ Slash komutları yüklendi!');
    } catch (error) {
        console.error(error);
    }
})();

// Bot hazır olduğunda
client.once('ready', () => {
    console.log(`✅ Bot hazır! ${client.user.tag} olarak giriş yapıldı`);
    client.user.setActivity('!deobfuscate | /deobfuscate', { type: 'WATCHING' });
});

// Slash komut dinleyicisi
client.on('interactionCreate', async interaction => {
    if (!interaction.isChatInputCommand()) return;

    const command = client.commands.get(interaction.commandName);
    if (!command) return;

    try {
        await command.execute(interaction);
    } catch (error) {
        console.error(error);
        await interaction.reply({ 
            content: '❌ Komut çalıştırılırken hata oluştu!', 
            ephemeral: true 
        });
    }
});

// Prefix komut dinleyicisi (opsiyonel)
client.on('messageCreate', async message => {
    if (message.author.bot) return;
    if (!message.content.startsWith('!')) return;

    const args = message.content.slice(1).trim().split(/ +/);
    const commandName = args.shift().toLowerCase();

    if (commandName === 'deobfuscate' || commandName === 'deob') {
        const command = client.commands.get('deobfuscate');
        if (command && command.executePrefix) {
            try {
                await command.executePrefix(message, args);
            } catch (error) {
                console.error(error);
                await message.reply('❌ Komut çalıştırılırken hata oluştu!');
            }
        }
    }
});

client.login(process.env.DISCORD_TOKEN);