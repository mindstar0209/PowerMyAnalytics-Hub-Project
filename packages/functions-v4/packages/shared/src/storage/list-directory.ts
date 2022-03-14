import {Bucket, File} from '@google-cloud/storage';
import {flatArrayList} from '@pma/functions/src/utils/flat-array/flat-array';

export async function listDirectory(bucket: Bucket, directory: string, pageSize = 1000): Promise<File[]> {
  const query = {directory, maxResults: pageSize, autoPaginate: true, startOffset: ''};

  const files: File[][] = [];

  while (true) {
    try {
      const queriedFiles = (await bucket.getFiles(query))[0];
      files.push(queriedFiles);
      if (queriedFiles.length === pageSize) {
        query.startOffset = queriedFiles[queriedFiles.length - 1].metadata.name + 'z';
      } else {
        break;
      }
    } catch (e) {
      break;
    }
  }

  return flatArrayList(files);
}