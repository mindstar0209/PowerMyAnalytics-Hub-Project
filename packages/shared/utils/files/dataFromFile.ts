import * as fs from 'fs';

export function dataFromFile(pathToFile: string) {
  return JSON.parse(String(fs.readFileSync(pathToFile)));
}
