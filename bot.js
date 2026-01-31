const Discord = require('discord.js');
const fs = require('fs');
const path = require('path');
const Deobfuscator = require('./deobfuscator/core');

// ✅ .ENV DOSYASINI YÜKLEDİK!
require('dotenv').config();

const client = new Discord.Client({ 
    intents: [
        Discord.GatewayIntentBits.Guilds,
        Discord.GatewayIntentBits.GuildMessages,
        Discord.GatewayIntentBits.DirectMessages,
        Discord.GatewayIntentBits.MessageContent
    ],
    partials: [Discord.Partials.Channel]
});

const PREFIX = process.env.PREFIX || '!';
const deobfuscator = new Deobfuscator();

client.once('ready', () => {
    console.log(`✅ Bot online: ${client.user.tag}`);
    client.user.setActivity(`${PREFIX}help | Advanced Deobfuscator`, { type: 'LISTENING' });
});

// Helper function to download file
async function downloadFile(url) {
    try {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return await response.text();
    } catch (error) {
        throw new Error(`Download failed: ${error.message}`);
    }
}

client.on('messageCreate', async (message) => {
    try {
        if (message.author.bot) return;
        if (!message.content.startsWith(PREFIX)) return;

        const args = message.content.slice(PREFIX.length).trim().split(/\s+/);
        const command = args.shift().toLowerCase();

        // ==================== HELP COMMAND ====================
        if (command === 'help') {
            const helpEmbed = new Discord.EmbedBuilder()
                .setColor('#00FF00')
                .setTitle('🔧 Advanced Lua Deobfuscator Bot')
                .setDescription('**Güçlendirilmiş deobfuscation sistemi**')
                .addFields(
                    { 
                        name: '📋 Komutlar', 
                        value: 
                            `\`${PREFIX}deobfuscate\` - Kod deobfuscate et\n` +
                            `\`${PREFIX}analyze\` - Kod analizi yap\n` +
                            `\`${PREFIX}beautify\` - Kodu güzelleştir\n` +
                            `\`${PREFIX}stats\` - Bot istatistikleri\n` +
                            `\`${PREFIX}help\` - Bu menü`,
                        inline: false 
                    },
                    { 
                        name: '✅ Desteklenen Obfuscator\'lar', 
                        value: 
                            `• **WeAreDevs** (Gelişmiş)\n` +
                            `• **Moonsec V3** (Gelişmiş)\n` +
                            `• **Prometheus** (Kısmi)\n` +
                            `• **IronBrew** (Kısmi)\n` +
                            `• **PSU** (Temel)`,
                        inline: true 
                    },
                    { 
                        name: '🔥 Özellikler', 
                        value: 
                            `• Multi-layer string decoding\n` +
                            `• Control flow flattening\n` +
                            `• VM pattern extraction\n` +
                            `• Advanced pattern matching\n` +
                            `• Constant folding`,
                        inline: true 
                    },
                    { 
                        name: '💡 Kullanım', 
                        value: `\`${PREFIX}deobfuscate\` + dosya ekle\nveya\n\`${PREFIX}deobfuscate <pastebin_url>\``,
                        inline: false 
                    }
                )
                .setFooter({ text: 'Advanced Deobfuscator v3.0' })
                .setTimestamp();
            return message.reply({ embeds: [helpEmbed] });
        }

        // ==================== STATS COMMAND ====================
        if (command === 'stats' || command === 'istatistik') {
            const uptime = process.uptime();
            const days = Math.floor(uptime / 86400);
            const hours = Math.floor(uptime / 3600) % 24;
            const minutes = Math.floor(uptime / 60) % 60;
            const memory = (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2);

            const statsEmbed = new Discord.EmbedBuilder()
                .setColor('#0099FF')
                .setTitle('📊 Bot İstatistikleri')
                .addFields(
                    { 
                        name: '🤖 Bot Bilgileri', 
                        value: 
                            `**Sunucular:** ${client.guilds.cache.size}\n` +
                            `**Ping:** ${client.ws.ping}ms\n` +
                            `**Uptime:** ${days}d ${hours}h ${minutes}m`,
                        inline: true 
                    },
                    { 
                        name: '⚙️ Sistem', 
                        value: 
                            `**RAM:** ${memory} MB\n` +
                            `**Node.js:** ${process.version}\n` +
                            `**Discord.js:** v14`,
                        inline: true 
                    },
                    { 
                        name: '🎯 Deobfuscation Güçleri', 
                        value: 
                            `**String Decoding:** Multi-layer\n` +
                            `**Pattern Detection:** Advanced\n` +
                            `**VM Extraction:** Enhanced`,
                        inline: false 
                    }
                )
                .setTimestamp();
            return message.reply({ embeds: [statsEmbed] });
        }

        // ==================== ANALYZE COMMAND ====================
        if (command === 'analyze' || command === 'analiz') {
            let code = null;

            if (message.attachments.size > 0) {
                const attachment = message.attachments.first();
                if (attachment.size > 5 * 1024 * 1024) {
                    return message.reply('❌ Dosya çok büyük! Max 5MB.');
                }
                code = await downloadFile(attachment.url);
            } else if (args[0] && args[0].startsWith('http')) {
                code = await downloadFile(args[0]);
            } else {
                return message.reply(`❌ Kullanım: \`${PREFIX}analyze <dosya/url>\``);
            }

            const processingMsg = await message.reply('🔍 Analiz ediliyor...');

            const detected = deobfuscator.detectObfuscator(code);
            const lines = code.split('\n').length;
            const chars = code.length;
            const complexity = deobfuscator.analyzeComplexity(code);

            const analyzeEmbed = new Discord.EmbedBuilder()
                .setColor('#00D4FF')
                .setTitle('🔍 Kod Analizi')
                .addFields(
                    { name: '🎯 Tespit Edilen', value: detected.join(', ') || 'Bilinmiyor', inline: false },
                    { name: '📊 İstatistikler', value: `**Satır:** ${lines}\n**Boyut:** ${(chars/1024).toFixed(2)} KB`, inline: true },
                    { name: '⚡ Karmaşıklık', value: complexity.level, inline: true },
                    { name: '🔧 Özellikler', value: complexity.features.join('\n') || 'Standart kod', inline: false },
                    { name: '💡 Tavsiye', value: complexity.recommendation, inline: false }
                )
                .setTimestamp();

            await processingMsg.edit({ content: '', embeds: [analyzeEmbed] });
            return;
        }

        // ==================== BEAUTIFY COMMAND ====================
        if (command === 'beautify' || command === 'guzelestir') {
            let code = null;

            if (message.attachments.size > 0) {
                const attachment = message.attachments.first();
                code = await downloadFile(attachment.url);
            } else if (args[0] && args[0].startsWith('http')) {
                code = await downloadFile(args[0]);
            } else {
                return message.reply(`❌ Kullanım: \`${PREFIX}beautify <dosya/url>\``);
            }

            const processingMsg = await message.reply('✨ Güzelleştiriliyor...');

            const beautified = deobfuscator.beautify(code);
            const outputPath = path.join(__dirname, 'output', `beautified_${Date.now()}.lua`);
            
            if (!fs.existsSync(path.dirname(outputPath))) {
                fs.mkdirSync(path.dirname(outputPath), { recursive: true });
            }
            
            fs.writeFileSync(outputPath, beautified, 'utf8');

            const embed = new Discord.EmbedBuilder()
                .setColor('#9B59B6')
                .setTitle('✨ Kod Güzelleştirildi')
                .addFields(
                    { name: 'Orijinal', value: `${code.split('\n').length} satır`, inline: true },
                    { name: 'Sonuç', value: `${beautified.split('\n').length} satır`, inline: true }
                )
                .setTimestamp();

            await processingMsg.delete();
            await message.reply({ embeds: [embed], files: [outputPath] });
            return;
        }

        // ==================== DEOBFUSCATE COMMAND ====================
        if (command === 'deobfuscate' || command === 'deob') {
            let code = null;
            let filename = 'unknown.lua';

            // Dosya kontrolü
            if (message.attachments.size === 0 && !args[0]) {
                return message.reply(
                    `❌ Dosya ekle veya URL ver!\n\n` +
                    `**Kullanım:**\n` +
                    `• \`${PREFIX}deobfuscate\` + dosya ekle\n` +
                    `• \`${PREFIX}deobfuscate <pastebin_url>\``
                );
            }

            if (message.attachments.size > 0) {
                const attachment = message.attachments.first();
                filename = attachment.name;
                
                const validExtensions = ['.lua', '.txt'];
                const fileExt = path.extname(attachment.name).toLowerCase();

                if (!validExtensions.includes(fileExt)) {
                    return message.reply(`❌ Sadece \`.lua\` veya \`.txt\` dosyaları! Gönderilen: ${fileExt}`);
                }

                if (attachment.size > 5 * 1024 * 1024) {
                    return message.reply('❌ Dosya çok büyük! Max 5MB.');
                }

                code = await downloadFile(attachment.url);
            } else if (args[0] && args[0].startsWith('http')) {
                code = await downloadFile(args[0]);
                filename = 'url_script.lua';
            }

            if (!code || code.length === 0) {
                return message.reply('❌ Dosya boş!');
            }

            // Processing mesajı
            const processingMsg = await message.reply('⏳ Deobfuscating... (Bu birkaç saniye sürebilir)');

            console.log(`\n${'='.repeat(60)}`);
            console.log(`[BOT] Processing: ${filename} (${code.length} chars)`);
            console.log(`${'='.repeat(60)}\n`);

            const startTime = Date.now();

            try {
                // Deobfuscation işlemi
                const result = deobfuscator.process(code);
                const duration = Date.now() - startTime;

                // Sonuç dosyasını kaydet
                const outputDir = path.join(__dirname, 'output');
                if (!fs.existsSync(outputDir)) {
                    fs.mkdirSync(outputDir, { recursive: true });
                }

                const outputName = `deobfuscated_${Date.now()}.lua`;
                const outputPath = path.join(outputDir, outputName);
                fs.writeFileSync(outputPath, result.code, 'utf8');

                // Rapor
                const report = result.report;
                const hasError = result.error ? true : false;
                
                const embed = new Discord.EmbedBuilder()
                    .setColor(hasError ? '#FFA500' : '#00FF00')
                    .setTitle(hasError ? '⚠️ Kısmi Deobfuscation' : '✅ Deobfuscation Tamamlandı')
                    .addFields(
                        { name: '🎯 Tespit Edilen', value: result.detectedObfuscators.join(', '), inline: false },
                        { name: '🔐 String Decoding', value: report.stringDecoding, inline: true },
                        { name: '🔄 Control Flow', value: report.controlFlow, inline: true },
                        { name: '🧹 Junk Removal', value: report.junkRemoval, inline: true },
                        { name: '⚙️ Constants Folding', value: report.constants, inline: true },
                        { name: '🎨 Beautification', value: report.beautify, inline: true },
                        { name: '🔧 VM Extraction', value: report.vmExtraction, inline: true },
                        { name: '⏱️ Süre', value: `${duration}ms`, inline: true },
                        { name: '📊 Boyut', value: `${code.length} → ${result.code.length} chars`, inline: true },
                        { name: '📝 Satır', value: `${code.split('\n').length} → ${result.code.split('\n').length}`, inline: true }
                    )
                    .setFooter({ text: `Dosya: ${filename} | Advanced Deobfuscator v3.0` })
                    .setTimestamp();

                if (hasError) {
                    embed.addFields({ name: '⚠️ Uyarı', value: result.error, inline: false });
                }

                // Dosya gönder
                await processingMsg.delete();
                await message.reply({
                    embeds: [embed],
                    files: [outputPath]
                });

                console.log(`\n[✓] Processed successfully in ${duration}ms\n`);

            } catch (innerError) {
                console.error('[ERROR]', innerError);
                await processingMsg.edit(`❌ İşlem hatası: ${innerError.message}`);
            }
        }

    } catch (error) {
        console.error('[COMMAND ERROR]', error);
        if (message.channel) {
            message.reply(`❌ Hata: ${error.message}`).catch(() => {});
        }
    }
});

// Error handling
client.on('error', error => {
    console.error('[BOT ERROR]', error);
});

process.on('unhandledRejection', error => {
    console.error('[UNHANDLED REJECTION]', error);
});

// Bot login - .ENV dosyasından token al
const token = process.env.DISCORD_TOKEN;

if (!token || token === 'your_bot_token_here') {
    console.error('❌ DISCORD_TOKEN .env dosyasında bulunamadı!');
    console.log('\n.env dosyası oluştur ve içine ekle:');
    console.log('DISCORD_TOKEN=your_actual_token_here\n');
    process.exit(1);
}

console.log('🔄 Bot başlatılıyor...');
client.login(token).catch(err => {
    console.error('❌ Bot giriş yapamadı:', err.message);
    console.log('\n✅ Token kontrolü:');
    console.log('1. .env dosyasında DISCORD_TOKEN var mı?');
    console.log('2. Token doğru mu?');
    console.log('3. Bot Discord Developer Portal\'da oluşturuldu mu?');
    process.exit(1);
});