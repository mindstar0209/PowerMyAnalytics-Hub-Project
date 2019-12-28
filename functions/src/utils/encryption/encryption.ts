import * as NodeRSA from 'node-rsa';
import {EncryptionKey} from '../../config/encryption';
import {ServerError} from '../errors/errors';

const rsa = new NodeRSA(EncryptionKey);

export function encrypt(src: string) {
  return rsa.encryptPrivate(src, 'base64');
}

export function decrypt(key: string) {
  try {
    return rsa.decryptPublic(key).toString();
  } catch (e) {
    throw new ServerError('Decryption failed')
  }
}
