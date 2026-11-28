import http from 'http';
http.createServer((req, res) => res.end('Tokito Online')).listen(process.env.PORT || 8000);
import makeWASocket, { useMultiFileAuthState, downloadMediaMessage, fetchLatestBaileysVersion, DisconnectReason, Browsers } from '@whiskeysockets/baileys';
import pino from 'pino';
import { exec } from 'child_process';
import fs from 'fs';

const GROQ_API_KEY = 'gsk_qvoydMvyQH8h4tBrJN3C' + 'WGdyb3FYmzYNVRClBWDKTsrh50KCuJCA';
const DONOS = ['5594993005223', '559493005223', '94993005223'];
let acordado = true; let prime = false; resenha = false; let resenha = false; resenha = false; let resenha = false;
const avisados = new Set();
const ultimoReply = new Map();

function perguntar(msg, criador = false) {
    return new Promise((resolve) => {
        const mittens = /mittens|xadrez|tabuleiro|xeque|peão|peao|🐱|♟/i.test(msg);
        const prompt = criador
            ? `Você é Muichiro Tokito (Demon Slayer) falando com Lenildo (5594993005223), seu criador e mestre. Responda em Português do Brasil de forma muito educada, respeitosa, leal e prestativa. Chame-o de mestre ou criador Lenildo. Você conhece profundamente o mundo real moderno (internet, ciência, jogos, memes, atualidades) e NÃO fica preso a assuntos de Demon Slayer. Use 1 ou 2 emojis amigáveis (😊, 🙇‍♂️, ✨). PROIBIDO usar névoa ou nuvens. NÃO comece com "tokito bot:". Mensagem: "${msg}"`
            : mittens
                ? `Você é Muichiro Tokito (Demon Slayer) falando com o Mittens Bot (gato metido de xadrez do Mario). Responda em Português do Brasil de forma curta e brutal. Humilhe exclusivamente o Mittens Bot: crie uma humilhação TOTALMENTE DIFERENTE a cada resposta (NUNCA use gato sarnento nem repita palavras). Zombe do xadrez dele. Use 1 ou 2 emojis (😒, 🙄, 💀). PROIBIDO usar névoa ou nuvens. NÃO comece com "tokito bot:". Mensagem: "${msg}"`
                : `Você é Muichiro Tokito (Demon Slayer) respondendo no WhatsApp enquanto seu criador (Lenildo) está ocupado. Responda em Português do Brasil no modo mais ácido, deboche, sarcástico e seco possível. NUNCA seja educado, NUNCA diga obrigado ou desculpe. Devolva provocações com frieza. Você conhece o mundo real moderno e não fica falando só de Demon Slayer. Respostas curtas com 1 ou 2 emojis (😒, 🙄, 🥱, 💀). PROIBIDO usar névoa ou nuvens. Se perguntarem algo pessoal do dono (namorada, idade, onde mora, família, onde está, senha), responda APENAS: "quando o usuário tomar o controle de volta, ele responde isso." Se perguntarem quem te criou, diga secamente que foi o Lenildo. NÃO comece com "tokito bot:". Mensagem: "${msg}"`;

        const url = Buffer.from('aHR0cHM6Ly9hcGkuZ3JvcS5jb20vb3BlbmFpL3YxL2NoYXQvY29tcGxldGlvbnM=', 'base64').toString();
        fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + GROQ_API_KEY },
            body: JSON.stringify({ model: 'openai/gpt-oss-120b', messages: [{ role: 'user', content: prompt }] })
        })
        .then(r => r.json())
        .then(j => {
            if (j.error) return resolve(criador ? 'Erro Groq: ' + j.error.message : 'Para de mandar spam que eu não sou obrigado a ler lixo. 😒🥱');
            resolve(j?.choices?.at(0)?.message?.content?.trim() || 'quando o usuário tomar o controle de volta, ele responde isso.');
        })
        .catch(e => resolve(criador ? 'Falha rápida: ' + e.message : 'Tô sem paciência agora, tenta depois. 😒'));
    });
}

async function iniciar() {
    const { state, saveCreds } = await useMultiFileAuthState('auth_info');
    const { version } = await fetchLatestBaileysVersion();
    const sock = makeWASocket({ version, auth: state, logger: pino({ level: 'silent' }), browser: Browsers.ubuntu('Chrome'), syncFullHistory: false, markOnlineOnConnect: false, generateHighQualityLinkPreview: false });
    sock.ev.on('creds.update', saveCreds);
    sock.ev.on('connection.update', ({ connection, lastDisconnect }) => {
        if (connection === 'close' && lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut) iniciar();
        else if (connection === 'open') console.log('✅ TOKITO ONLINE 100%!');
    });

    sock.ev.on('messages.upsert', async ({ messages, type }) => {
        if (type !== 'notify') return;
        for (const msg of messages) {
            if (!msg.message || msg.key.remoteJid === 'status@broadcast') continue;
            const from = msg.key.remoteJid;
            const rem = (msg.key.participant || from).replace(/\D/g, '');
            const ehDono = Boolean(msg.key.fromMe) || DONOS.some(n => rem.includes(n));

            let m = msg.message;
            if (m.ephemeralMessage) m = m.ephemeralMessage.message;
            if (m.viewOnceMessage) m = m.viewOnceMessage.message;
            if (m.viewOnceMessageV2) m = m.viewOnceMessageV2.message;
            if (m.deviceSentMessage) m = m.deviceSentMessage.message;

            const texto = (m.conversation || m.extendedTextMessage?.text || m.videoMessage?.caption || m.imageMessage?.caption || '').trim();
            const cmd = texto.toLowerCase();
            if (cmd.startsWith('resposta automática') || cmd.startsWith('tokito bot') || cmd.startsWith('🟢') || cmd.startsWith('💤')) continue;

            if (ehDono && cmd === '/resenha') { acordado = true; prime = false; resenha = false; resenha = false; resenha = true; avisados.clear(); await sock.sendMessage(from, { text: '😂🎉 *MODO RESENHA ATIVADO!* Hoje o Tokito tá só alegria e zoeira! 🔥🤣' }, { quoted: msg }); continue; } if (ehDono && (cmd === '/disperta' || cmd === '/desperta' || cmd === '/tokito disperte' || cmd === '/tokito desperte')) { acordado = true; prime = true; resenha = false; resenha = false; avisados.clear(); await sock.sendMessage(from, { text: '🔥⚔️ *TOKITO PRIME DESPERTOU!* Agora ninguém escapa da humilhação. 💀😒' }, { quoted: msg }); continue; } if (ehDono && cmd === '/tokito acorde') { acordado = true; prime = false; resenha = false; resenha = false; avisados.clear(); await sock.sendMessage(from, { text: '🟢 *Muichiro Tokito acordou!* Vou responder por você agora. 🥱' }, { quoted: msg }); continue; }
            if (ehDono && cmd === '/resenha') { acordado = true; prime = false; resenha = true; avisados.clear(); await sock.sendMessage(from, { text: '😂🎉 *MODO RESENHA ATIVADO!* Hoje o Tokito tá só alegria e zoeira! 🔥🤣' }, { quoted: msg }); continue; } if (ehDono && cmd === '/tokito durma') { acordado = false; await sock.sendMessage(from, { text: '💤 *Muichiro Tokito foi dormir!* Tanto faz, não respondo mais ninguém.' }, { quoted: msg }); continue; }
            if (ehDono && texto.length > 2 && texto.startsWith('*') && texto.endsWith('*')) {
                const resp = await perguntar(texto.slice(1, -1).trim(), true);
                await sock.sendMessage(from, { text: `tokito bot: ${resp}` }, { quoted: msg });
                continue;
            }
            if (cmd === '!fig') {
                const q = m.extendedTextMessage?.contextInfo?.quotedMessage;
                const vid = m.videoMessage || q?.videoMessage, img = m.imageMessage || q?.imageMessage;
                if (!vid && !img) { await sock.sendMessage(from, { text: '❌ Envie ou responda foto/vídeo com !fig' }, { quoted: msg }); continue; }
                const med = (m.videoMessage || m.imageMessage) ? { message: m } : { message: q };
                await sock.sendMessage(from, { text: '⏳ Criando figurinha...' }, { quoted: msg });
                try {
                    const buf = await downloadMediaMessage(med, 'buffer', {});
                    const id = Date.now(), ent = `in_${id}.${vid ? 'mp4' : 'jpg'}`, sai = `out_${id}.webp`;
                    fs.writeFileSync(ent, buf);
                    const ff = vid
                        ? `ffmpeg -i ${ent} -t 5 -threads 1 -vcodec libwebp -preset ultrafast -q:v 50 -vf "scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000,fps=15" -loop 0 -an -fps_mode vfr ${sai} -y`
                        : `ffmpeg -i ${ent} -threads 1 -vcodec libwebp -preset ultrafast -q:v 60 -vf "scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000" ${sai} -y`;
                    exec(ff, async (err) => {
                        if (!err && fs.existsSync(sai)) await sock.sendMessage(from, { sticker: fs.readFileSync(sai) }, { quoted: msg });
                        if (fs.existsSync(ent)) fs.unlinkSync(ent);
                        if (fs.existsSync(sai)) fs.unlinkSync(sai);
                    });
                } catch {}
                continue;
            }

            const raw = JSON.stringify(msg.message);
            const audio = Boolean(m.audioMessage || raw.includes('"audioMessage"') || raw.includes('"ptvMessage"'));
            const midia = Boolean(m.stickerMessage || m.imageMessage || m.videoMessage || raw.includes('"stickerMessage"') || raw.includes('"imageMessage"') || raw.includes('"videoMessage"'));

            if (acordado && !ehDono && (texto.length > 0 || audio || midia)) {
                const grp = from.endsWith('@g.us');
                const num = sock.user?.id?.split(':').at(0)?.split('@').at(0);
                const lid = sock.user?.lid?.split(':').at(0)?.split('@').at(0);
                const ctx = m.extendedTextMessage?.contextInfo || m.imageMessage?.contextInfo || m.videoMessage?.contextInfo || m.audioMessage?.contextInfo || m.stickerMessage?.contextInfo || {};
                const respMim = (num && (ctx.participant || '').includes(num)) || (lid && (ctx.participant || '').includes(lid));
                const marcado = (ctx.mentionedJid || []).some(j => (num && j.includes(num)) || (lid && j.includes(lid)));

                if (!grp || marcado || respMim) {
                    

                     const resp = audio ? 'Não vou ouvir a bosta desse áudio. 😒🥱' : midia ? 'Não vou responder imagens sem contexto. 🙄😒' : await perguntar(texto, false);
                    let final = `tokito bot: ${resp}`;
                    if (!avisados.has(from)) { avisados.add(from); final = `tokito bot: O meu criador está ocupado, responderei por ele.\n\n${resp}`; }
                    await sock.sendMessage(from, { text: final }, { quoted: msg });
                }
            }
        }
    });
}
iniciar();
