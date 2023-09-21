import * as fs from 'fs';
import * as path from 'path';

export function dataFromFile(pathToFile: string) {
  // Get the stack trace
  const error = new Error();
  // Split the stack trace into lines and find the line that contains the caller function
  const callerFile = error.stack?.split('\n')[2]?.match(/\((.*):\d+:\d+\)/)?.[1] || '';
  // Join the caller path with the path to the file
  const absolutePath = path.join(path.dirname(callerFile), pathToFile);

  // If the caller line is defined, extract the path from it
  if (fs.existsSync(absolutePath)) {
    return JSON.parse(String(fs.readFileSync(absolutePath)));
  } else {
    throw new Error(`File not found: ${absolutePath}`);
  }
}
