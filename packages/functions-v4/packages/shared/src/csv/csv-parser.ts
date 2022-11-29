export function CSVToArray(strData: string, strDelimiter = ',') {
  // Create a regular expression to parse the CSV values.
  const objPattern = new RegExp(
    // Delimiters.
    '(\\' +
      strDelimiter +
      '|\\r?\\n|\\r|^)' +
      // Quoted fields.
      '(?:"([^"]*(?:""[^"]*)*)"|' +
      // Standard fields.
      '([^"\\' +
      strDelimiter +
      '\\r\\n]*))',
    'gi'
  );
  // Create an array to hold our data. Give the array
  // a default empty first row.
  const arrData: string[][] = [[]];
  // Create an array to hold our individual pattern
  // matching groups.
  let arrMatches: RegExpExecArray | null;
  // Keep looping over the regular expression matches
  // until we can no longer find a match.
  while (true) {
    arrMatches = objPattern.exec(strData);
    if (!arrMatches) {
      break;
    }

    // Get the delimiter that was found.
    const strMatchedDelimiter = arrMatches[1];
    // Check to see if the given delimiter has a length
    // (is not the start of string) and if it matches
    // field delimiter. If id does not, then we know
    // that this delimiter is a row delimiter.
    if (strMatchedDelimiter.length && strMatchedDelimiter !== strDelimiter) {
      // Since we have reached a new row of data,
      // add an empty row to our data array.
      arrData.push([]);
    }
    // Now that we have our delimiter out of the way,
    // let's check to see which kind of value we
    // captured (quoted or unquoted).
    let strMatchedValue;
    if (arrMatches[2]) {
      // We found a quoted value. When we capture
      // this value, unescape any double quotes.
      strMatchedValue = arrMatches[2].replace(new RegExp('""', 'g'), '"');
    } else {
      // We found a non-quoted value.
      strMatchedValue = arrMatches[3];
    }
    // Now that we have our value string, let's add
    // it to the data array.
    arrData[arrData.length - 1].push(strMatchedValue);
  }
  // Return the parsed data.
  return arrData;
}

export function CSV2JSON(csv: string) {
  const array = CSVToArray(csv);
  const objArray: any[] = [];
  for (let i = 1; i < array.length; i++) {
    objArray[i - 1] = {};
    for (let k = 0; k < array[0].length && k < array[i].length; k++) {
      const key = array[0][k];
      objArray[i - 1][key] = array[i][k];
    }
  }

  return objArray;
}
