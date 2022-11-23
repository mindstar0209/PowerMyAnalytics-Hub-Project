// MySQL error logging

const server = '35.225.158.27';
const port = '3306';
const database = 'pma-meta';
const username = 'sheets';
const password = 'OtRq5gLwNwc5hDlC';
const jdbcUrl = 'jdbc:mysql://' + server + ':' + port + '/' + database;

function testRead() {
  var conn = Jdbc.getConnection(jdbcUrl, username, password);
  var stmt = conn.createStatement();
  var results = stmt.executeQuery('SELECT * FROM sheets LIMIT 10');
  var metaData = results.getMetaData();

  // Columns
  var numCols = metaData.getColumnCount();
  var arr = [];
  for (var col = 0; col < numCols; col++) {
    arr.push(metaData.getColumnName(col + 1));
  }

  // Data
  while (results.next()) {
    arr = [];
    for (var col = 0; col < numCols; col++) {
      arr.push(results.getString(col + 1));
    }
    console.log('Sheets: ' + 'SQL results:', arr);
  }

  results.close();
  stmt.close();
  conn.close();
}

function testWrite() {
  try {
    throw new Error('Some error');
  } catch (e) {
    dbLog('Some organization', 'testWrite', e.name, e.message);
  }
}

function dbLog(organizationId: string, location: string, errorName: string, errorMessage: string) {
  var conn = Jdbc.getConnection(jdbcUrl, username, password);
  var stmt = conn.prepareStatement(
    'INSERT INTO sheets (date, organizationId, location, errorName, errorMessage) values (NOW(), ?, ?, ?, ?)'
  );
  stmt.setString(1, organizationId);
  stmt.setString(2, location);
  stmt.setString(3, errorName);
  stmt.setString(4, errorMessage);
  stmt.execute();
  conn.close();
}
