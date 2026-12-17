const fs = require('fs');

const content = fs.readFileSync('apps/web/lib/mock-data.ts', 'utf8');

function extractArray(varName) {
  const startIdx = content.indexOf(`export const ${varName}`);
  if (startIdx === -1) return null;
  const eqIdx = content.indexOf('=', startIdx);
  const openBracket = content.indexOf('[', eqIdx);
  
  // count brackets
  let depth = 0;
  let closeBracket = -1;
  for (let i = openBracket; i < content.length; i++) {
    if (content[i] === '[') depth++;
    else if (content[i] === ']') {
      depth--;
      if (depth === 0) {
        closeBracket = i;
        break;
      }
    }
  }
  const arrayStr = content.slice(openBracket, closeBracket + 1);
  return arrayStr;
}

const vars = ['patients', 'doctors', 'appointments', 'wards', 'medicines', 'invoices', 'dispensations', 'vitals', 'hospitalUsers'];
vars.forEach(v => {
  const str = extractArray(v);
  if (str) {
    try {
      // Evaluate in loose JS by stubbing getRelativeDate
      const fn = new Function('getRelativeDate', `return ${str};`);
      const res = fn((offset = 0) => {
        const d = new Date();
        d.setDate(d.getDate() + offset);
        return d.toISOString().slice(0, 10);
      });
      console.log(`${v}: ${res.length} records parsed successfully`);
      if (res.length > 0) {
        console.log(`  Sample IDs: ${res.slice(0, 3).map(x => x.id || x.name || x.email).join(', ')} ... ${res.slice(-1).map(x => x.id || x.name || x.email).join('')}`);
      }
    } catch (e) {
      console.log(`${v}: Eval failed - ${e.message}`);
    }
  }
});
