const fs = require('fs');
const content = fs.readFileSync('apps/web/lib/mock-data.ts', 'utf8');
const start = content.indexOf('export const medicines');
const end = content.indexOf('];', start);
console.log(content.slice(start, end + 2));
