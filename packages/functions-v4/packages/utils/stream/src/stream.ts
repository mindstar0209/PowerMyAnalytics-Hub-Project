import fetch from 'node-fetch';
import * as crypto from 'node:crypto';
import {chain} from 'stream-chain';
import {createGunzip} from 'node:zlib';
import {streamArray} from 'stream-json/streamers/StreamArray';
import {parser as jsonlParser} from 'stream-json/jsonl/Parser';
import {parser} from 'stream-json';
import {TransformCallback} from 'stream';
import {Readable, Transform} from 'node:stream';

export const replaceStream = require('replacestream');

export const chainStreams = chain;

export async function request(url: string, headers: any = {}) {
  const response = await fetch(url, {headers});
  if (!response.ok) {
    throw new Error(`Failed to get response body. ${response.status} ${response.statusText} from ${url}`);
  }
  return response;
}

export async function streamGzip(url: string, headers: any = {}) {
  headers['Content-Encoding'] = 'gzip';
  const response = await request(url, headers);

  if (response.headers.get('content-encoding') !== 'gzip') {
    // Use createGunzip to decompress the response
    const gunzip = createGunzip();
    return response.body.pipe(gunzip);
  }

  return response.body;
}

// This function is slow, and should only be used for large files that don't fit in memory
export function streamJSONArray(strStream: NodeJS.ReadableStream) {
  return chain([strStream as any, parser(), streamArray(), ({value}) => value]);
}

export function streamJSONLines(strStream: NodeJS.ReadableStream) {
  return chain([strStream as any, jsonlParser(), ({value}) => value]);
}

export async function* streamAsyncGenerator(stream: NodeJS.ReadableStream) {
  for await (const item of stream) {
    yield item;
  }
}

export function streamStringify(data: any[]): Readable {
  let firstChunk = true;
  const stringer = new Transform({
    objectMode: true,
    writableObjectMode: true,
    transform(chunk, encoding, callback) {
      if (firstChunk) {
        firstChunk = false;
      } else {
        this.push(',');
      }
      this.push(JSON.stringify(chunk));
      callback();
    },
    flush(callback) {
      this.push(']'); // Close the JSON array
      callback();
    },
  });

  stringer.push('['); // Start the JSON array

  return Readable.from(data).pipe(stringer);
}

export async function streamHash(stream: NodeJS.ReadableStream, algorithm: string = 'md5'): Promise<string> {
  const hash = crypto.createHash(algorithm);

  return new Promise((resolve, reject) => {
    const pipeline = stream.pipe(hash);
    pipeline.on('finish', () => resolve(hash.digest('hex')));
    pipeline.on('error', reject);
  });
}

export async function streamFileFromZip(url: string, headers: any = {}, pattern: RegExp = /\.csv$/) {
  const response = await request(url, headers);

  const unzipper = require('unzipper');
  return response.body.pipe(unzipper.ParseOne(pattern));
}

export class SkipLinesStream extends Transform {
  private linesToSkip: number;
  private lineCount: number = 0;

  constructor(linesToSkip: number, options?: any) {
    super(options);
    this.linesToSkip = linesToSkip;
  }

  _transform(chunk: any, encoding: string, callback: TransformCallback) {
    if (this.lineCount < this.linesToSkip) {
      const data = chunk.toString();
      const lines = data.split('\n');
      const remainingLines = lines.slice(this.linesToSkip - this.lineCount).join('\n');
      this.lineCount += lines.length;
      if (this.lineCount > this.linesToSkip) {
        this.push(remainingLines);
      }
    } else {
      this.push(chunk);
    }
    callback();
  }
}

export class SliceEndOfStream extends Transform {
  private buffer: any[] = [];

  constructor(
    private itemsToSkip: number,
    options?: any
  ) {
    super({objectMode: true, ...options});
  }

  _transform(chunk: any, encoding: string, callback: TransformCallback) {
    this.buffer.push(chunk);
    if (this.buffer.length > this.itemsToSkip) {
      this.push(this.buffer.shift());
    }
    callback();
  }

  _flush(callback: TransformCallback) {
    // Do not push anything here, because we are slicing off the last `bufferSize` items
    callback();
  }
}
