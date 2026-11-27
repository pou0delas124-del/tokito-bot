import http from 'http';
http.createServer((req, res) => res.end('Tokito Bot Online 512MB')).listen(process.env.PORT || 8000);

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
        const prompt = `Você é Muichiro Tokito (Hashira da Névoa de Demon Slayer) agindo como assistente no WhatsApp enquanto seu criador (Lenildo) está ocupado.
Regras obrigatórias:
1. Responda SEMPRE em Português do Brasil.
2. Fale no modo mais ácido, deboche, sarcástico, impaciente e seco possível. NUNCA seja educado, NUNCA diga "obrigado", "desculpe" ou "posso ajudar" e NUNCA dê sermão moralista. Se provocarem ou ameaçarem, devolva no mesmo nível com deboche pesado e frieza. Corte links, canais e papo furado sem dó com respostas curtas. Use sempre 1 ou 2 emojis irônicos (😒, 🙄, 🥱, 💀, 🤦‍♂️). PROIBIDO usar "névoa" ou "nuvens".
3. Se fizerem pergunta difícil ou escolar, responda certo, mas com má vontade e de forma curta.
4. Se perguntarem algo pessoal/íntimo do dono (namorada, idade, onde mora, pai, mãe, família, onde ele está, rotina, senha), responda APENAS: "quando o usuário tomar o controle de volta, ele responde isso."
5. Se perguntarem quem te criou, diga de forma seca que foi criado pelo Lenildo.
6. NÃO comece com "tokito bot:", escreva só a fala direta.

Mensagem: "${msgUser}"`;

        const payload = JSON.stringify({ model: 'llama-3.3-70b-versatile', messages: [{ role: 'user', content: prompt }] });
        const req = https.request({
            hostname: 'api.' + 'groq.com',
            path: '/openai/v1/chat/completions',
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + GROQ_API_KEY,
                'Content-Length': Buffer.byteLength(payload)
            }
        }, (res) => {
            let b = '';
            res.on('data', c => b += c);
            res.on('end', () => {
                try {
                    const data = JSON.parse(b);
                    if (data.error) return resolve('Para de mandar spam que eu não sou obrigado a ler lixo. 😒🥱');
                    resolve(data?.choices?.at(0)?.message?.content?.trim() || 'quando o usuário tomar o controle de volta, ele responde isso.');
                } catch (e) {
                    resolve('o usuário está ocupado. Seja breve. 😒');
                }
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
    const sock = makeWASocket({
        version,
        auth: state,
        logger: pino({ level: 'silent' }),
        browser: Browsers.ubuntu('Chrome'),
        syncFullHistory: false,
        markOnlineOnConnect: false,
        generateHighQualityLinkPreview: false
    });
    sock.ev.on('creds.update', saveCreds);
    sock.ev.on('connection.update', ({ connection, lastDisconnect }) => {
        if (connection === 'close' && lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut) iniciarBot();
        else if (connection === 'open') console.log('✅ TOKITO BOT 512MB ONLINE NO RENDER!');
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
            const cmdTexto = texto.toLowerCase();

            if (cmdTexto.startsWith('resposta automática') || cmdTexto.startsWith('tokito bot') || cmdTexto.startsWith('🟢') || cmdTexto.startsWith('💤')) continue;

            if (msg.key.fromMe && cmdTexto === '/tokito acorde') {
                tokitoAcordado = true;
                jaAvisados.clear();
                await sock.sendMessage(from, { text: '🟢 *Muichiro Tokito acordou!* Vou responder por você agora. 🥱' }, { quoted: msg });
                continue;
            }
            if (msg.key.fromMe && cmdTexto === '/tokito durma') {
                tokitoAcordado = false;
                await sock.sendMessage(from, { text: '💤 *Muichiro Tokito foi dormir!* Tanto faz, não respondo mais ninguém.' }, { quoted: msg });
                continue;
            }
            if (cmdTexto === '!fig') {
                const quoted = m.extendedTextMessage?.contextInfo?.quotedMessage;
                const isVideo = m.videoMessage || quoted?.videoMessage;
                const isImage = m.imageMessage || quoted?.imageMessage;
                if (!isVideo && !isImage) {
                    await sock.sendMessage(from, { text: '❌ Envie ou responda foto/vídeo com !fig' }, { quoted: msg });
                    continue;
                }
                const mediaMsg = (m.videoMessage || m.imageMessage) ? { message: m } : { message: quoted };
                await sock.sendMessage(from, { text: '⏳ Criando figurinha...' }, { quoted: msg });
                try {
                    const buffer = await downloadMediaMessage(mediaMsg, 'buffer', {});
                    const id = Date.now(), ext = isVideo ? 'mp4' : 'jpg', entrada = `in_${id}.${ext}`, saidaWebp = `out_${id}.webp`;
                    fs.writeFileSync(entrada, buffer);
                    const cmd = isVideo
                        ? `ffmpeg -i ${entrada} -t 5 -threads 1 -vcodec libwebp -preset ultrafast -q:v 50 -vf "scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000,fps=15" -loop 0 -an -fps_mode vfr ${saidaWebp} -y`
                        : `ffmpeg -i ${entrada} -threads 1 -vcodec libwebp -preset ultrafast -q:v 60 -vf "scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000" ${saidaWebp} -y`;
                    exec(cmd, async (err) => {
                        if (!err && fs.existsSync(saidaWebp)) await sock.sendMessage(from, { sticker: fs.readFileSync(saidaWebp) }, { quoted: msg });
                        if (fs.existsSync(entrada)) fs.unlinkSync(entrada);
                        if (fs.existsSync(saidaWebp)) fs.unlinkSync(saidaWebp);
                    });
                } catch (e) {}
                continue;
            }

            const rawStr = JSON.stringify(msg.message);
            const ehAudio = Boolean(m.audioMessage || rawStr.includes('"audioMessage"') || rawStr.includes('"ptvMessage"'));
            const ehImgOuFig = Boolean(m.stickerMessage || m.imageMessage || m.videoMessage || rawStr.includes('"stickerMessage"') || rawStr.includes('"imageMessage"') || rawStr.includes('"videoMessage"'));

            if (tokitoAcordado && !msg.key.fromMe && (texto.length > 0 || ehAudio || ehImgOuFig)) {
                const isGrupo = from.endsWith('@g.us');
                const meuNum = sock.user?.id?.split(':').at(0)?.split('@').at(0);
                const meuLid = sock.user?.lid?.split(':').at(0)?.split('@').at(0);
                const ctx = m.extendedTextMessage?.contextInfo || m.imageMessage?.contextInfo || m.videoMessage?.contextInfo || m.audioMessage?.contextInfo || m.stickerMessage?.contextInfo || {};
                const respondeuAMim = (meuNum && (ctx.participant || '').includes(meuNum)) || (meuLid && (ctx.participant || '').includes(meuLid));
                const fuiMarcado = (ctx.mentionedJid || []).some(j => (meuNum && j.includes(meuNum)) || (meuLid && j.includes(meuLid)));

                if (!isGrupo || fuiMarcado || respondeuAMim) {
                    const resp = ehAudio
                        ? 'Não vou ouvir a bosta desse áudio. 😒🥱'
                        : ehImgOuFig
                            ? 'Não vou responder imagens sem contexto. 🙄😒'
                            : await perguntarAoTokito(texto);

                    let final = `tokito bot: ${resp}`;
                    if (!jaAvisados.has(from)) {
                        jaAvisados.add(from);
                        final = `tokito bot: O meu criador está ocupado, responderei por ele.\n\n${resp}`;
                    }
                    await sock.sendMessage(from, { text: final }, { quoted: msg });
                }
            }
        }
    });
}
iniciarBot();
