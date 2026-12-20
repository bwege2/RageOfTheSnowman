// Tiny stand-in for the public PeerJS broker, only for tests on this computer: node tools/broker.mjs [port]
// Speaks just enough of the protocol (OPEN, LEAVE, EXPIRE, relaying of OFFER / ANSWER / CANDIDATE, heartbeats).
import { createHash, randomUUID } from 'node:crypto';
import { createServer } from 'node:http';

const port = Number(process.argv[2] ?? 9000), peers = new Map();
const server = createServer((q, r) => { r.writeHead(200, { 'access-control-allow-origin': '*', 'content-type': 'text/plain' }); r.end(q.url.includes('/id') ? randomUUID() : 'ok'); });
const frame = (o) => { const b = Buffer.from(JSON.stringify(o)), n = b.length, h = n < 126 ? Buffer.from([0x81, n]) : n < 65536 ? Buffer.from([0x81, 126, n >> 8, n & 255]) : null; if (!h) throw new Error('too long'); return Buffer.concat([h, b]); };
server.on('upgrade', (q, s) => {
  const id = new URL(q.url, 'http://x').searchParams.get('id');
  s.write(['HTTP/1.1 101 Switching Protocols', 'Upgrade: websocket', 'Connection: Upgrade', `Sec-WebSocket-Accept: ${createHash('sha1').update(`${q.headers['sec-websocket-key']}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`).digest('base64')}`, '', ''].join('\r\n'));
  const send = (o) => { if (!s.destroyed) s.write(frame(o)); };
  if (peers.has(id)) { send({ type: 'ID-TAKEN', payload: { msg: `ID "${id}" is taken` } }); s.end(); return; }
  peers.set(id, send); console.log('+', id); send({ type: 'OPEN' });
  let buf = Buffer.alloc(0);
  s.on('data', (d) => {
    buf = Buffer.concat([buf, d]);
    for (;;) {
      if (buf.length < 2) return;
      let n = buf[1] & 127, at = 2; if (n === 126) { if (buf.length < 4) return; n = buf.readUInt16BE(2); at = 4; } else if (n === 127) { if (buf.length < 10) return; n = Number(buf.readBigUInt64BE(2)); at = 10; }
      if (buf.length < at + 4 + n) return;
      const op = buf[0] & 15, mask = buf.subarray(at, at + 4), body = Buffer.from(buf.subarray(at + 4, at + 4 + n)); for (let i = 0; i < n; i++) body[i] ^= mask[i & 3]; buf = buf.subarray(at + 4 + n);
      if (op === 8) { s.end(); return; } if (op !== 1) continue;
      const m = JSON.parse(body.toString()); if (m.type === 'HEARTBEAT') continue;
      const to = peers.get(m.dst); console.log(id.slice(0, 14), m.type, '→', String(m.dst).slice(0, 14), to ? '' : '(nobody)');
      if (to) to({ ...m, src: id }); else if (m.type === 'OFFER') setTimeout(() => send({ type: 'EXPIRE', src: m.dst, dst: id }), 300);
    }
  });
  const bye = () => { if (peers.get(id) === send) { peers.delete(id); console.log('-', id); } }; s.on('close', bye); s.on('error', bye);
});
server.listen(port, '127.0.0.1', () => console.log(`broker on ${port}`));
