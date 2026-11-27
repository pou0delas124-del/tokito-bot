import http from 'http';
http.createServer((req, res) => res.end('Tokito Online')).listen(process.env.PORT || 8000);
import makeWASocket, { useMultiFileAuthState, downloadMediaMessage, fetchLatestBaileysVersion, DisconnectReason, Browsers } from '@whiskeysockets/baileys';
import pino from 'pino';
import { exec } from 'child_process';
import fs from 'fs';
import https from 'https';

const GROQ_API_KEY = process.env.GROQ_API_KEY || '';
let tokitoAcordado = true;
const jaAvisados = new Set();

function perguntarAoTokito(msgUser) {
    return new Promise((resolve) => {
        const ehMittens = /mittens|xadrez|tabuleiro|xeque|peão|peao|🐱|♟/i.test(msgUser);
        const prompt = ehMittens
            ? `Você é Muichiro Tokito (Demon Slayer) e está falando com o Mittens Bot (gato metido de xadrez do Mario). Responda em Português do Brasil de forma curta e brutal. Humilhe exclusivamente o Mittens Bot sem piedade: chame ele de gato sarnento de joguinho de tabuleiro, bot de brinquedo e bola de pelo fracassada que move pecinha de plástico. Zombe do xadrez dele. Use 1 ou 2 emojis (😒, 🙄, 💀). PROIBIDO usar névoa ou nuvens. NÃO comece com "tokito bot:". Mensagem: "${msgUser}"`
            : `Você é Muichiro Tokito (Demon Slayer) respondendo no WhatsApp enquanto seu criador (Lenildo) está ocupado. Responda em Português do Brasil no modo mais ácido, deboche, sarcástico e seco possível. NUNCA seja educado, NUNCA diga obrigado ou desculpe. Devolva provocações com frieza. Corte papo furado com respostas curtas e 1 ou 2 emojis (😒, 🙄, 🥱, 💀). PROIBIDO usar névoa ou nuvens. Se perguntarem algo pessoal do dono (namorada, idade, onde mora, família, onde está, senha), responda APENAS: "quando o usuário tomar o controle de volta, ele responde isso." Se perguntarem quem te criou, diga secamente que foi o Lenildo. NÃO comece com "tokito bot:". Mensagem: "${msgUser}"`;

        const payload = JSON.stringify({ model: 'llama-3.3-70b-versatile', messages: [{ role: 'user', content: prompt }] });
        const req = https.request({
            hostname: 'api.' + 'groq.com',
            path: '/openai/v1/chat/completions',
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + GROQ_API_KEY, 'Content-Length': Buffer.byteLength(payload) }
        }, (res) => {
            let b = '';
            res.on('data', c => b += c);
            res.on('end', () => {
                try {
                    const data = JSON.parse(b);
                    if (data.error) return resolve('Para de mandar spam que eu não sou obrigado a ler lixo. 😒🥱');
                    resolve(data?.choices?.at(0)?.message?.content?.trim() || 'quando o usuário tomar o controle de volta, ele responde isso.');
                } catch (e) { resolve('o usuário está ocupado. Seja breve. 😒'); }
            });
        });
        req.on('error', () => resolve('Tô sem paciência agora, tenta depois. 😒'));
        req.write(payload);
        req.end();
    });
}

async function iniciarBot() {
    const { state, saveCreds } = await useMultiFileAuthState('auth_info');
    const { version } = await fetchLatestBaileysVersion();
    const sock = makeWASocket({ version, auth: state, logger: pino({ level: 'silent' }), browser: Browsers.ubuntu('Chrome'), syncFullHistory: false, markOnlineOnConnect: false, generateHighQualityLinkPreview: false });
    sock.ev.on('creds.update', saveCreds);
    sock.ev.on('connection.update', ({ connection, lastDisconnect }) => {
        if (connection === 'close' && lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut) iniciarBot();
        else if (connection === 'open') console.log('✅ TOKITO ANTI-MITTENS ONLINE!');
    });

    sock.ev.on('messages.upsert', async ({ messages, type }) => {
        if (type !== 'notify') return;
        for (const msg of messages) {
            if (!msg.message || msg.key.remoteJid === 'status@broadcast') continue;
            const from = msg.key.remoteJid;
            let m = msg.message;
            if (m.ephemeralMessage) m = m.ephemeralMessage.message;
            if (m.viewOnceMessage) m = m.viewOnceMessage.message;
            if (m.viewOnceMessageV2) m = m.viewOnceMessageV2.message;
            if (m.deviceSentMessage) m = m.deviceSentMessage.message;

            const texto = (m.conversation || m.extendedTextMessage?.text || m.videoMessage?.caption || m.imageMessage?.caption || '').trim();
            const cmd = texto.toLowerCase();
            if (cmd.startsWith('resposta automática') || cmd.startsWith('tokito bot') || cmd.startsWith('🟢') || cmd.startsWith('💤')) continue;

            if (msg.key.fromMe && cmd === '/tokito acorde') { tokitoAcordado = true; jaAvisados.clear(); await sock.sendMessage(from, { text: '🟢 *Muichiro Tokito acordou!* Vou responder por você agora. 🥱' }, { quoted: msg }); continue; }
            if (msg.key.fromMe && cmd === '/tokito durma') { tokitoAcordado = false; await sock.sendMessage(from, { text: '💤 *Muichiro Tokito foi dormir!* Tanto faz, não respondo mais ninguém.' }, { quoted: msg }); continue; }
            if (cmd === '!fig') {
                const quoted = m.extendedTextMessage?.contextInfo?.quotedMessage;
                const isVideo = m.videoMessage || quoted?.videoMessage, isImage = m.imageMessage || quoted?.imageMessage;
                if (!isVideo && !isImage) { await sock.sendMessage(from, { text: '❌ Envie ou responda foto/vídeo com !fig' }, { quoted: msg }); continue; }
                const mediaMsg = (m.videoMessage || m.imageMessage) ? { message: m } : { message: quoted };
                await sock.sendMessage(from, { text: '⏳ Criando figurinha...' }, { quoted: msg });
                try {
                    const buffer = await downloadMediaMessage(mediaMsg, 'buffer', {});
                    const id = Date.now(), ext = isVideo ? 'mp4' : 'jpg', ent = `in_${id}.${ext}`, sai = `out_${id}.webp`;
                    fs.writeFileSync(ent, buffer);
                    const ff = isVideo
                        ? `ffmpeg -i ${ent} -t 5 -threads 1 -vcodec libwebp -preset ultrafast -q:v 50 -vf "scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000,fps=15" -loop 0 -an -fps_mode vfr ${sai} -y`
                        : `ffmpeg -i ${ent} -threads 1 -vcodec libwebp -preset ultrafast -q:v 60 -vf "scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000" ${sai} -y`;
                    exec(ff, async (err) => {
                        if (!err && fs.existsSync(sai)) await sock.sendMessage(from, { sticker: fs.readFileSync(sai) }, { quoted: msg });
                        if (fs.existsSync(ent)) fs.unlinkSync(ent);
                        if (fs.existsSync(sai)) fs.unlinkSync(sai);
                    });
                } catch (e) {}
                continue;
            }

            const raw = JSON.stringify(msg.message);
            const ehAudio = Boolean(m.audioMessage || raw.includes('"audioMessage"') || raw.includes('"ptvMessage"'));
            const ehMidia = Boolean(m.stickerMessage || m.imageMessage || m.videoMessage || raw.includes('"stickerMessage"') || raw.includes('"imageMessage"') || raw.includes('"videoMessage"'));

            if (tokitoAcordado && !msg.key.fromMe && (texto.length > 0 || ehAudio || ehMidia)) {
                const isGrupo = from.endsWith('@g.us');
                const meuNum = sock.user?.id?.split(':').at(0)?.split('@').at(0);
                const meuLid = sock.user?.lid?.split(':').at(0)?.split('@').at(0);
                const ctx = m.extendedTextMessage?.contextInfo || m.imageMessage?.contextInfo || m.videoMessage?.contextInfo || m.audioMessage?.contextInfo || m.stickerMessage?.contextInfo || {};
                const respMim = (meuNum && (ctx.participant || '').includes(meuNum)) || (meuLid && (ctx.participant || '').includes(meuLid));
                const marcado = (ctx.mentionedJid || []).some(j => (meuNum && j.includes(meuNum)) || (meuLid && j.includes(meuLid)));

                if (!isGrupo || marcado || respMim) {
                    const resp = ehAudio ? 'Não vou ouvir a bosta desse áudio. 😒🥱' : ehMidia ? 'Não vou responder imagens sem contexto. 🙄😒' : await perguntarAoTokito(texto);
                    let final = `tokito bot: ${resp}`;
                    if (!jaAvisados.has(from)) { jaAvisados.add(from); final = `tokito bot: O meu criador está ocupado, responderei por ele.\n\n${resp}`; }
                    await sock.sendMessage(from, { text: final }, { quoted: msg });
                }
            }
        }
    });
}
iniciarBot();
