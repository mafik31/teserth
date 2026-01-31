const { SlashCommandBuilder, EmbedBuilder, AttachmentBuilder } = require('discord.js');
const Deobfuscator = require('../deobfuscator/core');
const https = require('https');
const http = require('http');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('deobfuscate')
        .setDescription('Deobfuscate Luau code')
        .addAttachmentOption(option =>
            option.setName('file').setDescription('Obfuscated .lua file').setRequired(false))
        .addStringOption(option =>
            option.setName('url').setDescription('Pastebin/GitHub raw URL').setRequired(false))
        .addStringOption(option =>
            option.setName('code').setDescription('Direct code').setRequired(false)),

    async execute(interaction) {
        await interaction.deferReply();

        try {
            let code = null;
            const file = interaction.options.getAttachment('file');
            const url = interaction.options.getString('url');
            const directCode = interaction.options.getString('code');

            if (file) {
                if (!file.name.endsWith('.lua') && !file.name.endsWith('.txt')) {
                    return await interaction.editReply('❌ Only .lua or .txt files!');
                }
                if (file.size > 2097152) { // 2MB limit
                    return await interaction.editReply('❌ File must be < 2MB!');
                }
                code = await downloadFile(file.url);
            } else if (url) {
                code = await downloadFile(url);
            } else if (directCode) {
                code = directCode;
            } else {
                return await interaction.editReply('❌ Provide a file, URL, or code!');
            }

            if (!code || code.trim().length === 0) {
                return await interaction.editReply('❌ Empty code!');
            }

            const startTime = Date.now();
            const deobfuscator = new Deobfuscator();
            const result = deobfuscator.process(code);
            const processTime = Date.now() - startTime;

            const embedColor = result.error ? '#ff0000' : '#00ff00';
            const title = result.error ? '⚠️ Partial Deobfuscation' : '✅ Deobfuscation Complete';

            const embed = new EmbedBuilder()
                .setColor(embedColor)
                .setTitle(title)
                .addFields(
                    { name: '🔍 Detected', value: result.detectedObfuscators.join(', '), inline: true },
                    { name: '⏱️ Time', value: `${processTime}ms`, inline: true },
                    { name: '📊 Lines', value: `${code.split('\n').length} → ${result.code.split('\n').length}`, inline: true }
                );

            // Add deobfuscation report
            if (result.report) {
                embed.addFields({
                    name: '📋 Deobfuscation Report',
                    value: 
                        `String Decoding: ${result.report.stringDecoding}\n` +
                        `Control Flow: ${result.report.controlFlow}\n` +
                        `Junk Removal: ${result.report.junkRemoval}\n` +
                        `Constants: ${result.report.constants}`,
                    inline: false
                });
            }

            if (result.error) {
                embed.addFields({
                    name: '⚠️ Error',
                    value: result.error,
                    inline: false
                });
            }

            const attachment = new AttachmentBuilder(
                Buffer.from(result.code, 'utf-8'),
                { name: 'deobfuscated.lua' }
            );

            await interaction.editReply({
                embeds: [embed],
                files: [attachment]
            });

        } catch (error) {
            console.error(error);
            await interaction.editReply(`❌ Error: ${error.message}`);
        }
    }
};

function downloadFile(url) {
    return new Promise((resolve, reject) => {
        const protocol = url.startsWith('https') ? https : http;
        const timeout = setTimeout(() => reject(new Error('Download timeout')), 10000);
        
        protocol.get(url, (res) => {
            clearTimeout(timeout);
            if (res.statusCode !== 200) {
                return reject(new Error(`HTTP ${res.statusCode}`));
            }
            let data = '';
            res.setEncoding('utf8');
            res.on('data', chunk => data += chunk);
            res.on('end', () => resolve(data));
        }).on('error', (err) => {
            clearTimeout(timeout);
            reject(err);
        });
    });
}