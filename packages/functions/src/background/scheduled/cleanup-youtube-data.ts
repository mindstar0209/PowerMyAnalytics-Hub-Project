import {GoogleYouTubeConnector} from '../../connectors/google/google.youtube.connector';
import * as functions from 'firebase-functions';
import {sql} from '../../services';

export async function cleanupYouTubeData() {
  const connector = new GoogleYouTubeConnector();

  // https://developers.google.com/youtube/terms/developer-policies#e.-handling-youtube-data-and-content (Refreshing, Storing, and Displaying API Data)
  for (const report of ['channel', 'videos', 'insights']) {
    const table = connector.type + '_' + report;

    const query = `DELETE FROM ${table} WHERE dataFreshness < DATE_SUB(CURDATE(),INTERVAL 30 DAY)`;
    const res = await sql.query(query);

    console.log(table, res);
  }
}

export const cronCleanupYouTubeData = functions.pubsub.schedule('0 0 * * *').onRun(cleanupYouTubeData);
