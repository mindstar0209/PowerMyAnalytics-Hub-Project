const fs = require('fs');

function copyAndModifyFile(source, target) {
  const data = fs.readFileSync(source, 'utf-8');
  const modifiedData = data.replace(/export\s*(?:{\s*[\w\s,]+\s*})?\s*(const|let|var|class|function)\s+/g, '$1 ');
  // const modifiedData = data.replace(/export\s+(?:const|function)/g, '$1');
  const comment = '// Do not modify this file - it has been copied from another location\n';
  const finalData = comment + modifiedData;
  fs.writeFileSync(target, finalData, 'utf-8');
  console.log(`${source} was successfully copied and modified to ${target}`);
}

// Example usage
copyAndModifyFile('../../shared/types/filter/filter.ts', './src/Filter.ts');
copyAndModifyFile('../../shared/utils/url/url.ts', './src/Url.ts');
