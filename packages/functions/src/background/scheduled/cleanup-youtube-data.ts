import {GoogleYouTubeConnector} from '../../connectors/google/google.youtube.connector';
import * as functions from 'firebase-functions';
import {sql} from '../../services';

export async function cleanupYouTubeData() {

  const connector = new GoogleYouTubeConnector();

  // https://developers.google.com/youtube/terms/developer-policies#e.-handling-youtube-data-and-content (Refreshing, Storing, and Displaying API Data)
  // TODO data freshness 30 days
  // TODO do not delete for insights
  for (const report of connector.reportTypes) {
    const table = connector.type + '_' + report;
    const dateField = report === 'videos' ? 'publishedAt' : 'day';

    const query = `DELETE FROM ${table} WHERE ${dateField} < DATE_SUB(CURDATE(),INTERVAL 1 YEAR)`;
    const res = await sql.query(query);

    console.log(table, res);
  }
}

export const cronCleanupYouTubeData = functions.pubsub.schedule('0 0 * * *').onRun(cleanupYouTubeData);
