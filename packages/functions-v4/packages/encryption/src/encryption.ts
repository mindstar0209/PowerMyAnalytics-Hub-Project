import {ServerError} from '@pma-functions/shared/src/errors';
import {EncryptionKey} from './encryption.config';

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
    throw new ServerError('Decryption failed');
  }
}
