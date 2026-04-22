import * as fs from 'fs';

async function main() {
  const data = await fs.promises.readFile('input.txt', 'utf-8');
}

main();