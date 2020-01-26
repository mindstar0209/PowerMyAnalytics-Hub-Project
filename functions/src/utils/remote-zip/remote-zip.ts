import * as fs from 'fs';
import fetch from 'node-fetch';
import * as uuid from 'uuid/v4';
import * as yauzl from 'yauzl';
import * as zlib from 'zlib';
import * as promisify from 'util.promisify';
import {ZipFile} from 'yauzl-promise';
import {Readable} from "stream";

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

  async load(): Promise<string> {
    console.log('RemoteUnZipper', 'Loading', this.url, 'To', this.path);

    await this.readFile();
    console.log('RemoteUnZipper', 'Done Downloading');

    if (this.fileType === 'gz') {
      return this.loadGunzip();
    }

    // Note! Don't change to Yauzl-promise, it doesn't find entries
    const zipFile = await promisify(yauzl.open as any)(this.path, {lazyEntries: true}) as ZipFile;

    // Note! Don't use then, this is NOT a promise
    //@ts-ignore
    zipFile.readEntry();


    const openReadStream = promisify<any, any, Readable>(zipFile.openReadStream.bind(zipFile));

    return await new Promise((resolve, reject) => {
      zipFile.on('entry', async (entry) => {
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
