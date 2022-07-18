import {EncryptionKey} from './encryption.config';
import * as httpErrors from 'http-errors';

const NodeRSA = require('node-rsa');
const rsa = new NodeRSA(EncryptionKey);

export function encrypt(src: string) {
  return String(rsa.encryptPrivate(src, 'hex'));
}

export function decrypt(key: string) {
  const buffer = Buffer.from(key, 'hex');
  try {
    return rsa.decryptPublic(buffer).toString() || decryptOld(key);
  } catch (e) {
    return decryptOld(key);
  }
}

function decryptOld(key: string) {
  try {
    return rsa.decryptPublic(key).toString();
  } catch (e) {
    throw new httpErrors.InternalServerError('Decryption failed');
  }
}
