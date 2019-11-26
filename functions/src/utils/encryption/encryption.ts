import * as NodeRSA from 'node-rsa';
import {EncryptionKey} from '../../config/encryption';

const rsa = new NodeRSA(EncryptionKey);

export function encrypt(src: string) {
  return rsa.encryptPrivate(src, 'base64');
}

export function decrypt(key: string) {
  return rsa.decryptPublic(key).toString();
}
