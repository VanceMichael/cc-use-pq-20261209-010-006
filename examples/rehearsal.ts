import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { catalogue, notices, files, faded, packet } from './stock.js';

const folder=await mkdtemp(join(tmpdir(),'swatch-check-'));
const paths=Object.fromEntries(['stock','notices','archive','report','bad','faded','second','release','channel','ticket','forged']
  .map(label=>[label,join(folder,label)]));
const argumentsFor=[];
for (const [index,wire] of files().entries()) {
  const path=join(folder,`image-${index}`);
  await writeFile(path,wire);
  argumentsFor.push(path);
}
function call(args:string[],code=0) {
  const result=spawnSync(process.execPath,['dist/src/main.js',...args],{encoding:'utf8',timeout:6000});
  if (result.error) throw result.error;
  assert.equal(result.status,code,result.stdout+'\n'+result.stderr);
  return JSON.parse(result.stdout);
}
try {
  await writeFile(paths.stock,JSON.stringify(catalogue));
  await writeFile(paths.notices,JSON.stringify(notices));
  call(['archive',paths.stock,paths.notices,paths.archive,...argumentsFor]);
  assert.deepEqual(call(['audit',paths.archive,paths.report]).ready,['coat','scarf']);
  const before=await readFile(paths.archive);
  await writeFile(paths.bad,files()[1].subarray(0,-1));
  call(['archive',paths.stock,paths.notices,paths.archive,paths.bad],1);
  assert.deepEqual(await readFile(paths.archive),before);
  await writeFile(paths.faded,packet(faded));
  argumentsFor[1]=paths.faded;
  call(['archive',paths.stock,paths.notices,paths.second,...argumentsFor]);
  const difference=call(['compare',paths.archive,paths.second]);
  assert.deepEqual(difference.changes.map((x:{id:string})=>x.id),['coat']);
  const area=call(['area',paths.second,'coat','coat-hero','body']);
  assert.equal(area.disclosure,'present');
  assert.equal(area.area.misses,9);
  assert.equal(call(['issue',paths.second,paths.release]).count,1);
  assert.equal(call(['recheck',paths.second,paths.release]).ok,true);
  const channel={outlet:'storefront',permitsRender:true,needsDetail:true,heroLimit:1,products:['coat']};
  await writeFile(paths.channel,JSON.stringify(channel));
  const ticketed=call(['ticket',paths.archive,paths.channel,paths.ticket]);
  assert.equal(ticketed.slots,2);
  assert.equal(call(['confirm',paths.archive,paths.ticket]).ok,true);
  const ticket=JSON.parse(await readFile(paths.ticket,'utf8'));
  assert.equal(ticket.slots[0].label,'演示效果图');
  ticket.slots[0].label='实拍照片';
  await writeFile(paths.forged,JSON.stringify(ticket));
  assert.equal(call(['confirm',paths.archive,paths.forged],2).ok,false);
  console.log(JSON.stringify({confirmed:true,altered:area.product,misses:area.area.misses,undamaged:'scarf',ticketSlots:ticketed.slots}));
} finally {
  await rm(folder,{recursive:true,force:true});
}
