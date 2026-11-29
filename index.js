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
