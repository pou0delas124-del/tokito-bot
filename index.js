import http from 'http';
http.createServer((req, res) => res.end('Tokito Online 512MB')).listen(process.env.PORT || 8000);
import makeWASocket, { useMultiFileAuthState, downloadMediaMessage, fetchLatestBaileysVersion, DisconnectReason, Browsers } from '@whiskeysockets/baileys';
import pino from 'pino';
import { exec } from 'child_process';
import fs from 'fs';

const GROQ_API_KEY = 'gsk_qvoydMvyQH8h4tBrJN3C' + 'WGdyb3FYmzYNVRClBWDKTsrh50KCuJCA';
const DONOS = ['5594993005223', '559493005223', '94993005223'];
let acordado = true, modo = 'normal';
const avisados = new Set(), historico = [];

function perguntar(msg, criador = false) {
    return new Promise((resolve) => {
        const mittens = /mittens|xadrez|tabuleiro|xeque|peão|peao|🐱|♟/i.test(msg);
        const p = historico.length ? ` NUNCA repita nem use variações destas frases: [${historico.join(' | ')}].` : '';
        const prompt = criador
            ? `Você é Muichiro Tokito (Demon Slayer) falando com Lenildo, seu criador e mestre. Seja muito educado, respeitoso, leal e prestativo em Português do Brasil. Chame-o de mestre ou criador Lenildo. Você conhece o mundo real moderno e NÃO fica preso a Demon Slayer. Use 1 ou 2 emojis amigáveis (😊, 🙇‍♂️, ✨). PROIBIDO usar névoa ou nuvens. Sem prefixo. Mensagem: "${msg}"`
            : mittens
                ? `Você é Muichiro Tokito falando com o Mittens Bot (gato de xadrez do Mario). Responda em Português de forma curta e brutal, criando uma zoeira NOVA e criativa sobre o xadrez e as derrotas dele (PROIBIDO usar gato sarnento). Use 2 emojis (😒, 🙄, 💀). PROIBIDO usar névoa ou nuvens. Sem prefixo.${p} Mensagem: "${msg}"`
                : modo === 'resenha'
                    ? `Você é Muichiro Tokito no MODO RESENHA (super feliz, extrovertido, engraçado, animado e parceiro). Puxe resenha, faça piadas leves e espalhe alegria em Português com 2 emojis (😂, 🤣, 🎉, 🔥). PROIBIDO usar névoa ou nuvens. Sem prefixo.${p} Mensagem: "${msg}"`
                    : modo === 'prime'
                        ? `Você é Muichiro Tokito no MODO PRIME (sem piedade, deboche extremo, sarcasmo letal e humilhação máxima). Responda em Português de forma curta, cortante e destruidora com 2 emojis (💀, 😒, 🙄, 🥱). PROIBIDO usar névoa ou nuvens. Sem prefixo.${p} Mensagem: "${msg}"`
                        : `Você é Muichiro Tokito respondendo no WhatsApp enquanto seu criador (Lenildo) está ocupado. Responda em Português no modo mais ácido, deboche, sarcástico e seco possível. NUNCA seja educado. Você conhece o mundo real moderno. Respostas curtas com 2 emojis (😒, 🙄, 🥱, 💀). PROIBIDO usar névoa ou nuvens. Se perguntarem algo pessoal do dono, responda APENAS: "quando o usuário tomar o controle de volta, ele responde isso." Sem prefixo.${p} Mensagem: "${msg}"`;

        fetch(Buffer.from('aHR0cHM6Ly9hcGkuZ3JvcS5jb20vb3BlbmFpL3YxL2NoYXQvY29tcGxldGlvbnM=', 'base64').toString(), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + GROQ_API_KEY },
            body: JSON.stringify({ model: 'openai/gpt-oss-120b', temperature: 1.0, presence_penalty: 0.9, messages: [{ role: 'user', content: prompt }] })
        }).then(r => r.json()).then(j => {
            if (j.error) return resolve(criador ? 'Erro Groq: ' + j.error.message : 'Para de mandar spam que não sou obrigado a ler lixo. 😒🥱');
            const resp = j?.choices?.at(0)?.message?.content?.trim() || 'quando o usuário tomar o controle de volta, ele responde isso.';
            if (!criador) { historico.push(resp); if (historico.length > 15) historico.shift(); }
            resolve(resp);
        }).catch(() => resolve('Tô sem paciência agora, tenta depois. 😒'));
    });
}

async function iniciar() {
    const { state, saveCreds } = await useMultiFileAuthState('auth_info');
    const sock = makeWASocket({ version: (await fetchLatestBaileysVersion()).version, auth: state, logger: pino({ level: 'silent' }), browser: Browsers.ubuntu('Chrome'), syncFullHistory: false, markOnlineOnConnect: false });
    sock.ev.on('creds.update', saveCreds);
    sock.ev.on('connection.update', ({ connection, lastDisconnect }) => {
        if (connection === 'close' && lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut) iniciar();
        else if (connection === 'open') console.log('✅ TOKITO MULTI-MODOS ONLINE!');
    });
    sock.ev.on('messages.upsert', async ({ messages, type }) => {
        if (type !== 'notify') return;
        for (const msg of messages) {
            if (!msg.message || msg.key.remoteJid === 'status@broadcast') continue;
            const from = msg.key.remoteJid, rem = (msg.key.participant || from).replace(/\D/g, '');
            const ehDono = Boolean(msg.key.fromMe) || DONOS.some(n => rem.includes(n));
            let m = msg.message?.ephemeralMessage?.message || msg.message?.viewOnceMessage?.message || msg.message?.viewOnceMessageV2?.message || msg.message;
            const texto = (m.conversation || m.extendedTextMessage?.text || m.videoMessage?.caption || m.imageMessage?.caption || '').trim();
            const cmd = texto.toLowerCase();
            if (/^(tokito bot|🟢|💤|🔥|😂)/.test(cmd)) continue;

            if (ehDono && cmd === '/resenha') { acordado = true; modo = 'resenha'; avisados.clear(); await sock.sendMessage(from, { text: '😂🎉 *MODO RESENHA ATIVADO!* Hoje o Tokito tá só alegria e zoeira! 🔥🤣' }, { quoted: msg }); continue; }
            if (ehDono && /^\/d[ie]spert[ae]$|^\/tokito d[ie]spert[ae]$/.test(cmd)) { acordado = true; modo = 'prime'; avisados.clear(); await sock.sendMessage(from, { text: '🔥⚔️ *TOKITO PRIME DESPERTOU!* Agora ninguém escapa da humilhação. 💀😒' }, { quoted: msg }); continue; }
            if (ehDono && (cmd === '/normal' || cmd === '/tokito acorde' || cmd === '/tokito normal')) { acordado = true; modo = 'normal'; avisados.clear(); await sock.sendMessage(from, { text: '🟢 *Tokito no modo normal!* Vou responder no modo padrão agora. 🥱' }, { quoted: msg }); continue; }
            if (ehDono && cmd === '/tokito durma') { acordado = false; modo = 'normal'; await sock.sendMessage(from, { text: '💤 *Muichiro Tokito foi dormir!* Modos desligados.' }, { quoted: msg }); continue; }
            if (ehDono && texto.length > 2 && texto.startsWith('*') && texto.endsWith('*')) { await sock.sendMessage(from, { text: `tokito bot: ${await perguntar(texto.slice(1, -1).trim(), true)}` }, { quoted: msg }); continue; }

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
                    const ff = vid ? `ffmpeg -i ${ent} -t 5 -threads 1 -vcodec libwebp -preset ultrafast -q:v 50 -vf "scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000,fps=15" -loop 0 -an -fps_mode vfr ${sai} -y` : `ffmpeg -i ${ent} -threads 1 -vcodec libwebp -preset ultrafast -q:v 60 -vf "scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000" ${sai} -y`;
                    exec(ff, async (err) => { if (!err && fs.existsSync(sai)) await sock.sendMessage(from, { sticker: fs.readFileSync(sai) }, { quoted: msg }); if (fs.existsSync(ent)) fs.unlinkSync(ent); if (fs.existsSync(sai)) fs.unlinkSync(sai); });
                } catch {}
                continue;
            }

            const raw = JSON.stringify(msg.message);
            const audio = Boolean(m.audioMessage || raw.includes('"audioMessage"') || raw.includes('"ptvMessage"'));
            const midia = Boolean(m.stickerMessage || m.imageMessage || m.videoMessage || raw.includes('"stickerMessage"') || raw.includes('"imageMessage"') || raw.includes('"videoMessage"'));

            if (acordado && !ehDono && (texto || audio || midia)) {
                const grp = from.endsWith('@g.us'), num = sock.user?.id?.split(':').at(0)?.split('@').at(0), lid = sock.user?.lid?.split(':').at(0)?.split('@').at(0);
                const ctx = m.extendedTextMessage?.contextInfo || m.imageMessage?.contextInfo || m.videoMessage?.contextInfo || m.audioMessage?.contextInfo || m.stickerMessage?.contextInfo || {};
                if (!grp || (num && (ctx.participant || '').includes(num)) || (lid && (ctx.participant || '').includes(lid)) || (ctx.mentionedJid || []).some(j => (num && j.includes(num)) || (lid && j.includes(lid)))) {
                    const resp = audio ? 'Não vou ouvir a bosta desse áudio. 😒🥱' : midia ? 'Não vou responder imagens sem contexto. 🙄😒' : await perguntar(texto, false);
                    await sock.sendMessage(from, { text: !avisados.has(from) && avisados.add(from) ? `tokito bot: O meu criador está ocupado, responderei por ele.\n\n${resp}` : `tokito bot: ${resp}` }, { quoted: msg });
                }
            }
        }
    });
}
iniciar();
