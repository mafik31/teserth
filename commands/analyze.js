const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const Deobfuscator = require('../deobfuscator/core');
const https = require('https');
const http = require('http');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('analyze')
        .setDescription('Kod analizi yap (deobfuscate etmeden)')
        .addAttachmentOption(option =>
            option.setName('file')
                .setDescription('Analiz edilecek dosya')
                .setRequired(false))
        .addStringOption(option =>
            option.setName('url')
                .setDescription('URL')
                .setRequired(false))
        .addStringOption(option =>
            option.setName('code')
                .setDescription('Direkt kod')
                .setRequired(false)),

    async execute(interaction) {
        await interaction.deferReply();

        try {
            let code = null;
            const file = interaction.options.getAttachment('file');
            const url = interaction.options.getString('url');
            const directCode = interaction.options.getString('code');

            // Kod al
            if (file) {
                code = await downloadFile(file.url);
            } else if (url) {
                code = await downloadFile(url);
            } else if (directCode) {
                code = directCode;
            } else {
                return await interaction.editReply('❌ Dosya, URL veya kod girin!');
            }

            // Analiz yap
            const deobfuscator = new Deobfuscator();
            const obfuscators = deobfuscator.detectObfuscator(code);
            
            // İstatistikler
            const lines = code.split('\n').length;
            const chars = code.length;
            const hasStrings = (code.match(/string\.char/g) || []).length;
            const hasHex = (code.match(/\\x[0-9a-fA-F]{2}/g) || []).length;
            const hasBase64 = /[A-Za-z0-9+\/]{20,}={0,2}/.test(code);
            
            // Complexity score
            let complexity = 0;
            if (hasStrings > 10) complexity += 2;
            if (hasHex > 10) complexity += 2;
            if (code.includes('getfenv')) complexity += 3;
            if (code.includes('loadstring')) complexity += 2;
            if (lines > 1000) complexity += 1;
            
            const complexityLevel = 
                complexity <= 2 ? '🟢 Düşük' :
                complexity <= 5 ? '🟡 Orta' :
                complexity <= 8 ? '🟠 Yüksek' :
                '🔴 Çok Yüksek';

            const embed = new EmbedBuilder()
                .setColor('#00d4ff')
                .setTitle('🔍 Kod Analizi Sonuçları')
                .addFields(
                    {
                        name: '🎯 Tespit Edilen Obfuscator',
                        value: obfuscators.join(', ') || 'Bilinmiyor/Temiz Kod',
                        inline: false
                    },
                    {
                        name: '📊 Kod İstatistikleri',
                        value: 
                            `**Satır:** ${lines}\n` +
                            `**Karakter:** ${chars}\n` +
                            `**Boyut:** ${(chars / 1024).toFixed(2)} KB`,
                        inline: true
                    },
                    {
                        name: '🔐 Obfuscation Özellikleri',
                        value: 
                            `**string.char:** ${hasStrings}\n` +
                            `**Hex Encoding:** ${hasHex}\n` +
                            `**Base64:** ${hasBase64 ? 'Evet' : 'Hayır'}`,
                        inline: true
                    },
                    {
                        name: '⚡ Karmaşıklık Seviyesi',
                        value: complexityLevel,
                        inline: false
                    },
                    {
                        name: '💡 Öneriler',
                        value: getRecommendations(obfuscators, complexity),
                        inline: false
                    }
                )
                .setFooter({ text: 'Deobfuscate etmek için /deobfuscate kullanın' })
                .setTimestamp();

            await interaction.editReply({ embeds: [embed] });

        } catch (error) {
            console.error(error);
            await interaction.editReply(`❌ Hata: ${error.message}`);
        }
    },

    async executePrefix(message, args) {
        const loadingMsg = await message.reply('🔍 Analiz ediliyor...');

        try {
            let code = null;

            if (message.attachments.size > 0) {
                const attachment = message.attachments.first();
                code = await downloadFile(attachment.url);
            } else if (args[0] && args[0].startsWith('http')) {
                code = await downloadFile(args[0]);
            } else if (args.length > 0) {
                code = args.join(' ');
            } else {
                return await loadingMsg.edit('❌ Kullanım: `!analyze <dosya/URL/kod>`');
            }

            const deobfuscator = new Deobfuscator();
            const obfuscators = deobfuscator.detectObfuscator(code);
            const lines = code.split('\n').length;

            const embed = new EmbedBuilder()
                .setColor('#00d4ff')
                .setTitle('🔍 Analiz Sonucu')
                .addFields(
                    { name: 'Obfuscator', value: obfuscators.join(', ') || 'Bilinmiyor' },
                    { name: 'Satır', value: String(lines), inline: true },
                    { name: 'Boyut', value: `${(code.length / 1024).toFixed(2)} KB`, inline: true }
                );

            await loadingMsg.edit({ content: '', embeds: [embed] });

        } catch (error) {
            await loadingMsg.edit(`❌ Hata: ${error.message}`);
        }
    }
};

function getRecommendations(obfuscators, complexity) {
    if (obfuscators.includes('Moonsec') || obfuscators.includes('WeAreDevs')) {
        return '⚠️ Karmaşık obfuscation tespit edildi.\n' +
               '• `/deobfuscate` ile kısmi decode mümkün\n' +
               '• Manuel analiz gerekebilir\n' +
               '• Profesyonel araçlar önerilir';
    }
    
    if (complexity <= 2) {
        return '✅ Basit kod yapısı\n' +
               '• `/deobfuscate` tam decode yapabilir\n' +
               '• Hızlı işlem süresi beklenir';
    }
    
    if (complexity <= 5) {
        return '🟡 Orta seviye obfuscation\n' +
               '• `/deobfuscate` iyi sonuç verebilir\n' +
               '• Bazı manuel düzeltme gerekebilir';
    }
    
    return '🔴 Yüksek seviye obfuscation\n' +
           '• Kısmi decode mümkün\n' +
           '• İleri seviye araçlar gerekebilir';
}

function downloadFile(url) {
    return new Promise((resolve, reject) => {
        const protocol = url.startsWith('https') ? https : http;
        protocol.get(url, (res) => {
            if (res.statusCode !== 200) {
                reject(new Error(`HTTP ${res.statusCode}`));
                return;
            }
            let data = '';
            res.setEncoding('utf8');
            res.on('data', chunk => data += chunk);
            res.on('end', () => resolve(data));
        }).on('error', reject);
    });
}

module.exports.downloadFile = downloadFile;