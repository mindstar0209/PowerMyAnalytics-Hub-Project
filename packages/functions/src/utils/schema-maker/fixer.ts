// import {db} from '../../services/database';
// import {question} from 'readline-sync';
//
// const connector = 'bing';
// const query = `
// SELECT a.TABLE_NAME as t1, GROUP_CONCAT(b.TABLE_NAME) as t2, a.COLUMN_NAME as c, a.DATA_TYPE as s1, b.DATA_TYPE as s2, b.COLUMN_COMMENT as cc FROM INFORMATION_SCHEMA.COLUMNS a
// LEFT JOIN INFORMATION_SCHEMA.COLUMNS b ON a.COLUMN_NAME = b.COLUMN_NAME AND a.DATA_TYPE IN ('text', 'varchar') AND b.DATA_TYPE NOT IN ('text', 'varchar')
// WHERE a.TABLE_NAME LIKE '${connector}_%' and b.TABLE_NAME LIKE '${connector}_%'
// GROUP BY t1, c, s1, s2, cc
// ORDER BY t1
// `;
//
// async function main() {
//   const rows = await db.query(query);
//   console.log(rows.length, 'rows');
//   const tables = {};
//
//   rows.forEach(r => {
//     console.log('\n\n');
//     console.log('Problematic table:', r.t1);
//     console.log('Defending tables:', r.t2);
//     console.log('Column:', r.c);
//     console.log('Problematic type:', r.s1);
//     console.log('Defending type', r.s2);
//     console.log('Defending comment', r.cc); // TODO
//     console.log('-----------------');
//     let ans;
//     while (!['', 'y', 'n'].includes(ans)) {
//       ans = question('Update type? [(y)/n]');
//     }
//     if (ans === 'y' || ans === '') {
//       console.log('YES');
//       if (!(r.t1 in tables)) {
//         tables[r.t1] = [];
//       }
//       tables[r.t1].push('CHANGE  `' + r.c + '`  `' + r.c + '` ' + r.s2 + ' NULL DEFAULT NULL');
//     }
//   });
//
//   const task: Promise<any> = Promise.resolve();
//   Object.keys(tables).forEach(table => {
//     console.log('\n\n');
//     console.log('ALTER TABLE  `' + table + '` \n' + tables[table].join(',\n'))
//   });
//
//
//   return await task;
// }
//
// main()
//   .then(() => process.exit(0))
//   .catch((e) => {
//     console.error(e);
//     process.exit(1)
//   });
