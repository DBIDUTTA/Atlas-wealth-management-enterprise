const crypto = require('crypto');
const key = () => {
  const value = process.env.BROKER_TOKEN_ENCRYPTION_KEY;
  if (!value || !/^[0-9a-f]{64}$/i.test(value)) throw Object.assign(new Error('BROKER_TOKEN_ENCRYPTION_KEY must be a 64-character hex value'), { statusCode: 503 });
  return Buffer.from(value, 'hex');
};
exports.encrypt = value => { const iv = crypto.randomBytes(12); const cipher = crypto.createCipheriv('aes-256-gcm', key(), iv); const data = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]); return `${iv.toString('hex')}.${cipher.getAuthTag().toString('hex')}.${data.toString('hex')}`; };
exports.decrypt = value => { const [iv, tag, data] = value.split('.').map(v => Buffer.from(v, 'hex')); const decipher = crypto.createDecipheriv('aes-256-gcm', key(), iv); decipher.setAuthTag(tag); return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8'); };
