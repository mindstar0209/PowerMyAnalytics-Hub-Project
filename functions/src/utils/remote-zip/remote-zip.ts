import * as fs from 'fs';
import fetch from 'node-fetch';
import * as uuid from 'uuid/v4';
import * as yauzl from 'yauzl';
import * as zlib from 'zlib';
import * as promisify from 'util.promisify';
import {Readable} from 'stream';
import {ServerError} from '../errors/errors';

export class RemoteUnZipper {
  path: string;

  constructor(private readonly url: string, private readonly fileType = 'zip', private readonly headers = {}) {
    this.path = '/tmp/' + uuid() + '.' + fileType;
  }

  async readFile() {
    const file = fs.createWriteStream(this.path);
    const fileStream = await fetch(this.url, {headers: this.headers});
    return new Promise((resolve) => {
      fileStream.body.pipe(file);
      fileStream.body.on('end', resolve);
    });
  }

  // NodeJS can handle gunzip without 3rd party
  private async loadGunzip(): Promise<string> {
    const gunzip = zlib.createGunzip();
    fs.createReadStream(this.path).pipe(gunzip);

    return new Promise((resolve, reject) => {
      const buffer: string[] = [];
      gunzip
        .on('data', (data) => buffer.push(data.toString()))
        .on('end', () => resolve(buffer.join('')))
        .on('error', (e) => reject(e));
    })
  }

  async load(retries: number = 5): Promise<string> {
    if (retries < 0) {
      throw new ServerError('Failed to open ZIP file, even after retries');
    }

    console.log('RemoteUnZipper', 'Loading', this.url, 'To', this.path);

    await this.readFile();
    console.log('RemoteUnZipper', 'Done Downloading');

    if (this.fileType === 'gz') {
      return this.loadGunzip();
    }

    // Note! Don't change to Yauzl-promise, it doesn't find entries
    let zipFile: any;

    try {
      zipFile = await promisify(yauzl.open as any)(this.path, {lazyEntries: true}) as yauzl.ZipFile;
    } catch (e) {
      if (e.message === 'end of central directory record signature not found') {
        console.warn('Retrying opening zip file', e.message);
        return this.load(retries - 1);
      } else {
        throw e;
      }
    }

    // Note! Don't use then, this is NOT a promise
    zipFile.readEntry();


    const openReadStream = promisify<any, any, Readable>(zipFile.openReadStream.bind(zipFile));

    return await new Promise((resolve, reject) => {
      zipFile.on('entry', async (entry: yauzl.Entry) => {
        console.log('Found entry:', entry.fileName);
        const stream = await openReadStream(entry, {});
        let content = '';

        stream.on('data', (buffer: Buffer) => content += buffer.toString());
        stream.on('end', () => resolve(content));
        stream.on('error', (e: any) => reject(e));
      });
    });
  }
}
