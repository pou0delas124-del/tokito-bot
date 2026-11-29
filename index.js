import { sendSoundSticker } from "./ss/sound-sticker.ts";
import { addStickerMetadata } from "./ss/webp.ts";
import { Sticker, StickerTypes } from "wa-sticker-formatter";
const msgsProc = new Set();
import http from 'http';
http.createServer((req, res) => res.end('Tokito 512MB')).listen(process.env.PORT || 8000);
import makeWASocket, { useMultiFileAuthState, downloadMediaMessage, fetchLatestBaileysVersion, DisconnectReason, Browsers } from '@whiskeysockets/baileys';
import pino from 'pino';
import { exec } from 'child_process';
import fs from 'fs';

const GROQ_API_KEY = 'gsk_qvoydMvyQH8h4tBrJN3C' + 'WGdyb3FYmzYNVRClBWDKTsrh50KCuJCA';
const DONOS = ['5594993005223', '559493005223', '94993005223'];
let acordado = true, modo = 'normal';
const avisados = new Set(), hist = [];

function perguntar(msg, dono = false) {
    return new Promise((res) => {
        const mittens = /mittens|xadrez|tabuleiro|xeque|peão|peao|🐱|♟/i.test(msg);
        const p = hist.length ? ` NUNCA repita: [${hist.join(' | ')}].` : '';
        const prompt = dono ? `Você é Muichiro Tokito falando com Lenildo, seu criador. Seja muito educado, leal e prestativo em Português (2 emojis: 😊, 🙇‍♂️, ✨). Conheça o mundo real. PROIBIDO névoa/nuvens. Sem prefixo. Msg: "${msg}"`
            : mittens ? `Você é Muichiro Tokito falando com Mittens Bot. Zoe o xadrez e as derrotas dele com criatividade em Português (PROIBIDO gato sarnento, névoa/nuvens, 2 emojis: 😒, 🙄, 💀). Sem prefixo.${p} Msg: "${msg}"`
            : modo === 'resenha' ? `Você é Muichiro Tokito no MODO RESENHA (super feliz, engraçado, animado e parceiro). Puxe resenha e alegria em Português (2 emojis: 😂, 🤣, 🎉, 🔥). PROIBIDO névoa/nuvens. Sem prefixo.${p} Msg: "${msg}"`
            : modo === 'prime' ? `Você é Muichiro Tokito no MODO PRIME (deboche extremo, sarcasmo letal e arrogância máxima). Responda curto e cortante em Português (2 emojis: 💀, 😒, 🙄, 🥱). PROIBIDO névoa/nuvens. Sem prefixo.${p} Msg: "${msg}"`
            : `Você é Muichiro Tokito respondendo enquanto Lenildo está ocupado. Seja ácido, sarcástico e seco em Português (2 emojis: 😒, 🙄, 🥱, 💀). PROIBIDO névoa/nuvens. Se perguntarem algo pessoal do dono, responda APENAS: "quando o usuário tomar o controle de volta, ele responde isso." Sem prefixo.${p} Msg: "${msg}"`;
        fetch(Buffer.from('aHR0cHM6Ly9hcGkuZ3JvcS5jb20vb3BlbmFpL3YxL2NoYXQvY29tcGxldGlvbnM=', 'base64').toString(), {
            method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + GROQ_API_KEY },
            body: JSON.stringify({ model: 'openai/gpt-oss-120b', temperature: 1.0, presence_penalty: 0.9, messages: [{ role: 'user', content: prompt }] })
        }).then(r => r.json()).then(j => {
            const out = j?.choices?.at(0)?.message?.content?.trim() || 'quando o usuário tomar o controle de volta, ele responde isso.';
            if (!dono) { hist.push(out); if (hist.length > 15) hist.shift(); }
            res(out);
        }).catch(() => res('Tô sem paciência agora. 😒'));
    });
}
async function iniciar() {
    const { state, saveCreds } = await useMultiFileAuthState('auth_info');
    const sock = makeWASocket({ version: (await fetchLatestBaileysVersion()).version, auth: state, logger: pino({ level: 'silent' }), browser: Browsers.ubuntu('Chrome'), syncFullHistory: false, markOnlineOnConnect: false });
    sock.ev.on('creds.update', saveCreds);
    sock.ev.on('connection.update', ({ connection, lastDisconnect }) => {
        if (connection === 'close' && lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut) iniciar();
        else if (connection === 'open') console.log('✅ TOKITO ONLINE!');
    });
    sock.ev.on('messages.upsert', async ({ messages, type }) => {
        if (type !== 'notify') return;
        for (const msg of messages) {
            if (!msg.message || msg.key.remoteJid === 'status@broadcast' || msgsProc.has(msg.key.id)) continue; msgsProc.add(msg.key.id);
            const from = msg.key.remoteJid, rem = (msg.key.participant || from).replace(/\D/g, '');
            const dono = Boolean(msg.key.fromMe) || DONOS.some(n => rem.includes(n));
            let m = msg.message?.ephemeralMessage?.message || msg.message?.viewOnceMessage?.message || msg.message?.viewOnceMessageV2?.message || msg.message;
            const texto = (m.conversation || m.extendedTextMessage?.text || m.videoMessage?.caption || m.imageMessage?.caption || '').trim();
            const cmd = texto.toLowerCase();
            if (/^(tokito bot|🟢|💤|🔥|😂)/.test(cmd)) continue;

            if (dono && cmd === '/resenha') { acordado = true; modo = 'resenha'; avisados.clear(); await sock.sendMessage(from, { text: '😂🎉 *MODO RESENHA ATIVADO!* Hoje o Tokito tá só alegria! 🔥🤣' }, { quoted: msg }); continue; }
            if (dono && /^\/d[ie]spert[ae]$|^\/tokito d[ie]spert[ae]$/.test(cmd)) { acordado = true; modo = 'prime'; avisados.clear(); await sock.sendMessage(from, { text: '🔥⚔️ *TOKITO PRIME DESPERTOU!* Ninguém escapa agora. 💀😒' }, { quoted: msg }); continue; }
            if (dono && (cmd === '/normal' || cmd === '/tokito acorde' || cmd === '/tokito normal')) { acordado = true; modo = 'normal'; avisados.clear(); await sock.sendMessage(from, { text: '🟢 *Tokito no modo normal!* Vou responder no padrão agora. 🥱' }, { quoted: msg }); continue; }
            if (dono && (cmd === '/mudo' || cmd === '/tokito durma')) { acordado = false; modo = 'normal'; await sock.sendMessage(from, { text: '🤐 *Tokito entrou no modo mudo!* Não respondo mais ninguém até você mandar /normal.' }, { quoted: msg }); continue; }
            if (dono && texto.length > 2 && texto.startsWith('*') && texto.endsWith('*')) { await sock.sendMessage(from, { text: `tokito bot: ${await perguntar(texto.slice(1, -1).trim(), true)}` }, { quoted: msg }); continue; }
            if (cmd === "/audiosticker" || cmd === ".audiosticker" || cmd === "!audiosticker") {
                const q = m.extendedTextMessage?.contextInfo?.quotedMessage, vid = m.videoMessage || q?.videoMessage;
                if (!vid) { await sock.sendMessage(from, { text: "❌ Envie ou responda um vídeo com /audiosticker" }, { quoted: msg }); continue; }
                if ((vid.seconds || 0) > 45) { await sock.sendMessage(from, { text: "⚠️ O vídeo tem mais de 45 segundos! Envie um vídeo de até 45s." }, { quoted: msg }); continue; }
                const med = m.videoMessage ? { message: m } : { message: q };
                await sock.sendMessage(from, { react: { text: "⏳", key: msg.key } });
                try {
                    const buf = await downloadMediaMessage(med, "buffer", {}), id = Date.now(), ent = `in_${id}.mp4`;
                    fs.writeFileSync(ent, buf);
                    await sendSoundSticker(sock, from, ent, { quoted: msg, pack: "Tokito AudioSticker", author: "Lenildo" });
                    if (fs.existsSync(ent)) fs.unlinkSync(ent);
                } catch (e) { console.error(e); }
                continue;
            }
            if (cmd === "/audiosticker") {
                const q = m.extendedTextMessage?.contextInfo?.quotedMessage, vid = m.videoMessage || q?.videoMessage;
                if (!vid) { await sock.sendMessage(from, { text: "❌ Envie ou responda um vídeo com /audiosticker" }, { quoted: msg }); continue; }
                if ((vid.seconds || 0) > 45) { await sock.sendMessage(from, { text: "⚠️ O vídeo tem mais de 45 segundos! Envie um vídeo de até 45s." }, { quoted: msg }); continue; }
                const med = m.videoMessage ? { message: m } : { message: q };
                await sock.sendMessage(from, { react: { text: "⏳", key: msg.key } });
                try {
                    const buf = await downloadMediaMessage(med, "buffer", {}), id = Date.now(), ent = `in_${id}.mp4`;
                    fs.writeFileSync(ent, buf);
                    await sendSoundSticker(sock, from, ent, { quoted: msg, pack: "Tokito AudioSticker", author: "Lenildo" });
                    if (fs.existsSync(ent)) fs.unlinkSync(ent);
                } catch (e) { await sock.sendMessage(from, { text: "Erro: " + e.message }, { quoted: msg }); }
                continue;
            }
            if (cmd === '/audiosticker') {
  const q = m.extendedTextMessage?.contextInfo?.quotedMessage;
  const vid = m.videoMessage || q?.videoMessage;
  if (!vid) { await sock.sendMessage(from, { text: '❌ Envie ou responda um vídeo com /audiosticker' }, { quoted: msg }); continue; }
  const seg = vid.seconds || 5;
  if (seg > 45) { await sock.sendMessage(from, { text: '⚠️ O vídeo tem mais de 45 segundos! Envie um vídeo de até 45s.' }, { quoted: msg }); continue; }
  const med = m.videoMessage ? { message: m } : { message: q };
  await sock.sendMessage(from, { react: { text: '⏳', key: msg.key } });
  try {
    const buf = await downloadMediaMessage(med, 'buffer', {});
    const id = Date.now(), ent = 'in_' + id + '.mp4', sai = 'out_' + id + '.webp', aud = 'aud_' + id + '.ogg';
    fs.writeFileSync(ent, buf);
    exec(`ffmpeg -i ${ent} -t 5 -threads 1 -vcodec libwebp -preset ultrafast -q:v 45 -vf "scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000,fps=12" -loop 0 -an -fps_mode vfr ${sai} -y && ffmpeg -i ${ent} -t 45 -vn -c:a libopus -b:a 48k ${aud} -y`, async (err) => {
      try {
        if (!fs.existsSync(sai) || !fs.existsSync(aud)) throw new Error('Falha no ffmpeg');
        const webp = addStickerMetadata(fs.readFileSync(sai), { packName: 'Tokito AudioSticker', publisher: 'Lenildo' });
        await sendSoundSticker(sock, from, { sticker: webp, audio: fs.readFileSync(aud), durationMs: seg * 1000, quoted: msg });
      } catch (e) { await sock.sendMessage(from, { text: 'Erro: ' + e.message }, { quoted: msg }); }
      [ent, sai, aud].forEach(f => { if (fs.existsSync(f)) fs.unlinkSync(f); });
    });
  } catch (e) { await sock.sendMessage(from, { text: 'Erro: ' + e.message }, { quoted: msg }); }
  continue;
}
if (cmd === '/audiosticker') {
  const q = m.extendedTextMessage?.contextInfo?.quotedMessage;
  const vid = m.videoMessage || q?.videoMessage;
  if (!vid) { await sock.sendMessage(from, { text: '❌ Envie ou responda um vídeo com /audiosticker' }, { quoted: msg }); continue; }
  if ((vid.seconds || 0) > 45) { await sock.sendMessage(from, { text: '⚠️ O vídeo tem mais de 45s!' }, { quoted: msg }); continue; }
  const med = m.videoMessage ? { message: m } : { message: q };
  await sock.sendMessage(from, { react: { text: '⏳', key: msg.key } });
  try {
    const buf = await downloadMediaMessage(med, 'buffer', {});
    const ent = 'in_' + Date.now() + '.mp4';
    fs.writeFileSync(ent, buf);
    await sendSoundSticker(sock, from, ent, { quoted: msg, pack: 'Tokito', author: 'Lenildo' });
    if (fs.existsSync(ent)) fs.unlinkSync(ent);
  } catch (e) {
    await sock.sendMessage(from, { text: 'Erro: ' + e.message }, { quoted: msg });
  }
  continue;
}
if (cmd === '!fig') {
                const q = m.extendedTextMessage?.contextInfo?.quotedMessage, vid = m.videoMessage || q?.videoMessage, img = m.imageMessage || q?.imageMessage;
                if (!vid && !img) { await sock.sendMessage(from, { text: '❌ Envie ou responda foto/vídeo com !fig' }, { quoted: msg }); continue; }
                const med = (m.videoMessage || m.imageMessage) ? { message: m } : { message: q };
                await sock.sendMessage(from, { text: '⏳ Criando figurinha...' }, { quoted: msg });
                try {
                    const buf = await downloadMediaMessage(med, 'buffer', {}), id = Date.now(), ent = `in_${id}.${vid ? 'mp4' : 'jpg'}`, sai = `out_${id}.webp`;
                    fs.writeFileSync(ent, buf);
                    exec(vid ? `ffmpeg -i ${ent} -t 5 -threads 1 -vcodec libwebp -preset ultrafast -q:v 50 -vf "scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000,fps=15" -loop 0 -an -fps_mode vfr ${sai} -y` : `ffmpeg -i ${ent} -threads 1 -vcodec libwebp -preset ultrafast -q:v 60 -vf "scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000" ${sai} -y`, async (err) => { if (!err && fs.existsSync(sai)) await sock.sendMessage(from, { sticker: fs.readFileSync(sai) }, { quoted: msg }); if (fs.existsSync(ent)) fs.unlinkSync(ent); if (fs.existsSync(sai)) fs.unlinkSync(sai); });
                } catch {}
                continue;
            }
            if (cmd === "/audiosticker") { const q = m.extendedTextMessage?.contextInfo?.quotedMessage, vid = m.videoMessage || q?.videoMessage; if (!vid) { await sock.sendMessage(from, { text: "❌ Envie ou responda um vídeo com /audiosticker" }, { quoted: msg }); continue; } if ((vid.seconds || 0) > 45) { await sock.sendMessage(from, { text: "⚠️ O vídeo tem mais de 45s!" }, { quoted: msg }); continue; } const med = m.videoMessage ? { message: m } : { message: q }; await sock.sendMessage(from, { react: { text: "⏳", key: msg.key } }); try { const buf = await downloadMediaMessage(med, "buffer", {}), ent = "in_" + Date.now() + ".mp4"; fs.writeFileSync(ent, buf); await sendSoundSticker(sock, from, ent, { quoted: msg, pack: "Tokito", author: "Lenildo" }); if (fs.existsSync(ent)) fs.unlinkSync(ent); } catch (e) { await sock.sendMessage(from, { text: "Erro: " + e.message }, { quoted: msg }); } continue; }
            const raw = JSON.stringify(msg.message), audio = Boolean(m.audioMessage || raw.includes('"audioMessage"') || raw.includes('"ptvMessage"')), midia = Boolean(m.stickerMessage || m.imageMessage || m.videoMessage || raw.includes('"stickerMessage"') || raw.includes('"imageMessage"') || raw.includes('"videoMessage"'));
            if (acordado && !dono && (texto || audio || midia)) {
                const grp = from.endsWith('@g.us'), num = sock.user?.id?.split(':').at(0)?.split('@').at(0), lid = sock.user?.lid?.split(':').at(0)?.split('@').at(0);
                const ctx = m.extendedTextMessage?.contextInfo || {};
                if (!grp || (num && (ctx.participant || '').includes(num)) || (lid && (ctx.participant || '').includes(lid)) || (ctx.mentionedJid || []).some(j => (num && j.includes(num)) || (lid && j.includes(lid)))) {
                    const resp = audio ? 'Não vou ouvir a bosta desse áudio. 😒🥱' : midia ? 'Não vou responder imagens sem contexto. 🙄😒' : await perguntar(texto, false);
                    await sock.sendMessage(from, { text: !avisados.has(from) && avisados.add(from) ? `tokito bot: O meu criador está ocupado, responderei por ele.\n\n${resp}` : `tokito bot: ${resp}` }, { quoted: msg });
                }
            }
        }
    });
}
iniciar();
