const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('help')
        .setDescription('Bot komutları ve kullanım rehberi'),

    async execute(interaction) {
        const embed = new EmbedBuilder()
            .setColor('#00ff00')
            .setTitle('📚 Luau Deobfuscator Bot - Yardım')
            .setDescription('Luau script deobfuscation botu kullanım rehberi')
            .addFields(
                {
                    name: '🔧 Temel Komutlar',
                    value: 
                        '`/deobfuscate` - Script deobfuscate et\n' +
                        '`/analyze` - Obfuscator türünü analiz et\n' +
                        '`/beautify` - Kodu güzelleştir\n' +
                        '`/stats` - Bot istatistikleri\n' +
                        '`/help` - Bu menü',
                    inline: false
                },
                {
                    name: '📤 /deobfuscate Kullanımı',
                    value: 
                        '**3 farklı şekilde kullanabilirsiniz:**\n' +
                        '• `file:` - .lua/.txt dosyası yükle\n' +
                        '• `url:` - Pastebin/GitHub raw URL\n' +
                        '• `code:` - Direkt kod yapıştır',
                    inline: false
                },
                {
                    name: '✅ Desteklenen Obfuscator\'lar',
                    value: 
                        '• **WeAreDevs** (Kısmi)\n' +
                        '• **Moonsec V3** (Kısmi)\n' +
                        '• **Basit String Encoding** (Tam)\n' +
                        '• **Control Flow** (Kısmi)\n' +
                        '• **Variable Renaming** (Tam)',
                    inline: true
                },
                {
                    name: '⚠️ Limitler',
                    value: 
                        '• Max dosya: 1MB\n' +
                        '• VM-based obfuscation: Kısmi\n' +
                        '• Bytecode: Desteklenmiyor',
                    inline: true
                },
                {
                    name: '🔗 Örnekler',
                    value: 
                        '```\n' +
                        '/deobfuscate file:[dosya.lua]\n' +
                        '/deobfuscate url:https://pastebin.com/raw/abc\n' +
                        '/deobfuscate code:print("test")\n' +
                        '```',
                    inline: false
                },
                {
                    name: '💡 İpuçları',
                    value: 
                        '• Büyük dosyalar için URL kullanın\n' +
                        '• Karmaşık obfuscation için manuel analiz gerekir\n' +
                        '• `/analyze` ile önce türünü kontrol edin',
                    inline: false
                }
            )
            .setFooter({ text: 'Luau Deobfuscator v2.0' })
            .setTimestamp();

        await interaction.reply({ embeds: [embed], ephemeral: true });
    },

    async executePrefix(message) {
        const embed = new EmbedBuilder()
            .setColor('#00ff00')
            .setTitle('📚 Yardım Menüsü')
            .setDescription(
                '**Prefix Komutlar:**\n' +
                '`!deobfuscate <dosya/url/kod>` - Deobfuscate\n' +
                '`!analyze <dosya/url/kod>` - Analiz et\n' +
                '`!beautify <dosya/url/kod>` - Güzelleştir\n' +
                '`!stats` - İstatistikler\n' +
                '`!help` - Yardım'
            )
            .setFooter({ text: 'Slash komutlar için / yazın' });

        await message.reply({ embeds: [embed] });
    }
};