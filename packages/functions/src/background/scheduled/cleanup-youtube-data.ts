import {GoogleYouTubeConnector} from '../../connectors/google/google.youtube.connector';
import * as functions from 'firebase-functions';
import {sql} from '../../services';

export async function cleanupYouTubeData() {

  const connector = new GoogleYouTubeConnector();

  for (const report of connector.reportTypes) {
    const table = connector.type + '_' + report;
    const dateField = report === 'videos' ? 'publishedAt' : 'day';

    const query = `DELETE FROM ${table} WHERE ${dateField} < DATE_SUB(CURDATE(),INTERVAL 1 YEAR)`;
    const res = await sql.query(query);

    console.log(table, res);
  }
}

export const cronCleanupYouTubeData = functions.pubsub.schedule('0 0 * * *').onRun(cleanupYouTubeData);
