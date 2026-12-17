const fs = require('fs');
const content = fs.readFileSync('apps/web/lib/mock-data.ts', 'utf8');

function printSection(name) {
  const start = content.indexOf(`export const ${name}`);
  const end = content.indexOf('];', start);
  console.log('=== ' + name + ' ===');
  console.log(content.slice(start, end + 2));
}

printSection('appointments');
printSection('invoices');
printSection('dispensations');
printSection('vitals');
