const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('stats')
        .setDescription('Bot istatistiklerini göster'),

    async execute(interaction) {
        const client = interaction.client;
        
        // Uptime hesapla
        const uptime = process.uptime();
        const days = Math.floor(uptime / 86400);
        const hours = Math.floor(uptime / 3600) % 24;
        const minutes = Math.floor(uptime / 60) % 60;
        const seconds = Math.floor(uptime % 60);
        
        const uptimeString = `${days}g ${hours}s ${minutes}d ${seconds}sn`;
        
        // Memory kullanımı
        const memoryUsage = process.memoryUsage();
        const memoryMB = (memoryUsage.heapUsed / 1024 / 1024).toFixed(2);
        
        const embed = new EmbedBuilder()
            .setColor('#0099ff')
            .setTitle('📊 Bot İstatistikleri')
            .addFields(
                {
                    name: '🤖 Bot Bilgileri',
                    value: 
                        `**Sunucular:** ${client.guilds.cache.size}\n` +
                        `**Kullanıcılar:** ${client.users.cache.size}\n` +
                        `**Ping:** ${client.ws.ping}ms`,
                    inline: true
                },
                {
                    name: '⚙️ Sistem',
                    value: 
                        `**Uptime:** ${uptimeString}\n` +
                        `**RAM:** ${memoryMB} MB\n` +
                        `**Node.js:** ${process.version}`,
                    inline: true
                },
                {
                    name: '📈 Özellikler',
                    value: 
                        `**Desteklenen Formatlar:** .lua, .txt\n` +
                        `**Max Dosya:** 1MB\n` +
                        `**Obfuscator Desteği:** 5+`,
                    inline: false
                }
            )
            .setFooter({ text: `${interaction.user.tag} tarafından istendi` })
            .setTimestamp();

        await interaction.reply({ embeds: [embed] });
    },

    async executePrefix(message) {
        const client = message.client;
        const uptime = Math.floor(process.uptime() / 60);
        const memory = (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2);
        
        const embed = new EmbedBuilder()
            .setColor('#0099ff')
            .setTitle('📊 İstatistikler')
            .setDescription(
                `**Sunucular:** ${client.guilds.cache.size}\n` +
                `**Uptime:** ${uptime} dakika\n` +
                `**RAM:** ${memory} MB\n` +
                `**Ping:** ${client.ws.ping}ms`
            );
        
        await message.reply({ embeds: [embed] });
    }
};