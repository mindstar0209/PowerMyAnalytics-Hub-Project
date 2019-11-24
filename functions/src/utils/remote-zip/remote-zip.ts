import * as fs from 'fs';
import fetch from 'node-fetch';
import * as uuid from 'uuid/v4';
import * as yauzl from 'yauzl-promise';
import * as zlib from 'zlib';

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

    if (this.fileType === 'gz') {
      return this.loadGunzip();
    }


    const zipFile = await yauzl.open(this.path, {lazyEntries: true});
    await zipFile.readEntry();

    const openReadStream = await zipFile.openReadStream.bind(zipFile);

    return await new Promise((resolve, reject) => {
      zipFile.on('entry', async (entry: any) => {
        console.log('Found entry:', entry.fileName);
        const stream = await openReadStream(entry);
        let content = '';

        stream.on('data', (buffer: Buffer) => content += buffer.toString());
        stream.on('end', () => resolve(content));
        stream.on('error', (e: Error) => reject(e));
      });
    });
  }
}
