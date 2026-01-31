const { SlashCommandBuilder, EmbedBuilder, AttachmentBuilder } = require('discord.js');
const { beautifyCode } = require('../deobfuscator/utils');
const { downloadFile } = require('./analyze');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('beautify')
        .setDescription('Sadece kodu güzelleştir (deobfuscate etmeden)')
        .addAttachmentOption(option =>
            option.setName('file')
                .setDescription('Güzelleştirilecek dosya')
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

            if (file) {
                code = await downloadFile(file.url);
            } else if (url) {
                code = await downloadFile(url);
            } else if (directCode) {
                code = directCode;
            } else {
                return await interaction.editReply('❌ Dosya, URL veya kod girin!');
            }

            // Sadece beautify
            const beautified = beautifyCode(code);

            const embed = new EmbedBuilder()
                .setColor('#9b59b6')
                .setTitle('✨ Kod Güzelleştirildi')
                .addFields(
                    { name: 'Orijinal', value: `${code.split('\n').length} satır`, inline: true },
                    { name: 'Sonuç', value: `${beautified.split('\n').length} satır`, inline: true }
                )
                .setFooter({ text: 'Sadece formatting değiştirildi' })
                .setTimestamp();

            const attachment = new AttachmentBuilder(
                Buffer.from(beautified, 'utf-8'),
                { name: 'beautified.lua' }
            );

            await interaction.editReply({
                embeds: [embed],
                files: [attachment]
            });

        } catch (error) {
            await interaction.editReply(`❌ Hata: ${error.message}`);
        }
    },

    async executePrefix(message, args) {
        const loadingMsg = await message.reply('✨ Güzelleştiriliyor...');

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
                return await loadingMsg.edit('❌ Kullanım: `!beautify <dosya/URL/kod>`');
            }

            const beautified = beautifyCode(code);

            const attachment = new AttachmentBuilder(
                Buffer.from(beautified, 'utf-8'),
                { name: 'beautified.lua' }
            );

            await loadingMsg.edit({
                content: '✅ Tamamlandı!',
                files: [attachment]
            });

        } catch (error) {
            await loadingMsg.edit(`❌ Hata: ${error.message}`);
        }
    }
};