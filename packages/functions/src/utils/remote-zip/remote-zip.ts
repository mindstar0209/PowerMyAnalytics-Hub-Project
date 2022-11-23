import * as fs from 'fs';
import fetch from 'node-fetch';
import {v4 as uuid} from 'uuid';
import * as yauzl from 'yauzl';
import * as zlib from 'zlib';
import * as promisify from 'util.promisify';
import {Readable} from 'stream';
import {ServerError} from '../errors/errors';
import {Dictionary} from '../../../../shared/interfaces/dictionary.interface';
import {wait} from '../../../../shared/utils/wait/wait';
const os = require('os');

export class RemoteUnZipper {
  path: string;

  constructor(private readonly url: string, private readonly fileType = 'zip', private readonly headers = {}) {
    const tempDirectory = os.tmpdir();
    this.path = tempDirectory + '/' + uuid() + '.' + fileType;
  }

  async readFile() {
    const file = fs.createWriteStream(this.path);
    const fileStream = await fetch(this.url, {headers: this.headers});
    return new Promise(resolve => {
      fileStream.body.pipe(file);
      fileStream.body.on('end', resolve);
    });
  }

  async load(retries = 5, download = true): Promise<string | Dictionary> {
    if (retries < 0) {
      throw new ServerError('Failed to open ZIP file, even after retries');
    }

    if (download) {
      console.log('RemoteUnZipper', 'Loading', this.url, 'To', this.path);
      await this.readFile();
      console.log('RemoteUnZipper', 'Done Downloading');
    }

    if (this.fileType === 'gz') {
      return this.loadGunzip();
    }

    // Note! Don't change to Yauzl-promise, it doesn't find entries
    let zipFile: any;

    try {
      zipFile = (await promisify(yauzl.open as any)(this.path, {lazyEntries: true})) as yauzl.ZipFile;
    } catch (e) {
      if (e.message === 'end of central directory record signature not found') {
        console.warn('Retrying opening zip file', e.message);
        return this.load(retries - 1, download);
      } else {
        throw e;
      }
    }

    const files: Dictionary<string> = {};

    const openReadStream = promisify<any, any, Readable>(zipFile.openReadStream.bind(zipFile));

    zipFile.on('entry', async (entry: yauzl.Entry) => {
      // "on" is listener
      console.log('Found entry:', entry.fileName);
      const stream = await openReadStream(entry, {});
      let content = '';

      stream.on('data', (buffer: Buffer) => (content += buffer.toString()));
      stream.on('end', () => {
        files[entry.fileName] = content;
      });
      stream.on('error', (e: any) => {
        throw e;
      });
    });

    for (let i = 0; i < zipFile.entryCount; i++) {
      // read all entries
      // Note! Don't use then, this is NOT a promise
      zipFile.readEntry();

      while (Object.keys(files).length <= i) {
        // check when end to read entry
        await wait(1);
      }
    }

    const keys = Object.keys(files);
    if (keys.length === 1) {
      return files[keys[0]];
    } else {
      return files;
    }
  }

  // NodeJS can handle gunzip without 3rd party
  private async loadGunzip(): Promise<string> {
    const gunzip = zlib.createGunzip();
    fs.createReadStream(this.path).pipe(gunzip);

    return new Promise((resolve, reject) => {
      const buffer: string[] = [];
      gunzip
        .on('data', data => buffer.push(data.toString()))
        .on('end', () => resolve(buffer.join('')))
        .on('error', e => reject(e));
    });
  }
}
