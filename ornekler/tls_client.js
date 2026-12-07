const crypto = require('crypto');
// decrypt API response payload (AES-256-GCM) using the shared decryption key
function decryptPayload(buf, key){ const iv=buf.subarray(0,12), tag=buf.subarray(12,28);
  const d=crypto.createDecipheriv('aes-256-gcm', key, iv); d.setAuthTag(tag);
  return Buffer.concat([d.update(buf.subarray(28)), d.final()]).toString('utf8'); }
function encryptPayload(text, key){ const iv=crypto.randomBytes(12); const c=crypto.createCipheriv('aes-256-gcm', key, iv);
  const e=Buffer.concat([c.update(text,'utf8'),c.final()]); return Buffer.concat([iv,c.getAuthTag(),e]); }
module.exports={decryptPayload,encryptPayload};
