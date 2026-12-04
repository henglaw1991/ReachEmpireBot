'use strict';
// Runs once in Vercel's build checkout, never modifies the Git repository.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = process.cwd();
const names = ['reb-client-core-phase1f','reb-desktop-header-auth-v62','reb-global-home-header-v35','reb-global-mobile-footer-d20f57','reb-client-access-enforcement-v1'];
const skip = new Set(['node_modules','vendor','backups','backup','dist']);
const hashes = new Map(names.map(n=>[n+'.js',crypto.createHash('sha256').update(fs.readFileSync(path.join(root,'assets/js',n+'.js'))).digest('hex').slice(0,16)]));
const pattern = /(<script\b(?:[^>"']|"[^"]*"|'[^']*')*?\s+src\s*=\s*)(["'])([^"']+)\2/gi;
let pages=0, refs=0, changed=0, missing=[];
function walk(dir){
 for(const entry of fs.readdirSync(dir,{withFileTypes:true})){
  if(entry.name.startsWith('.') || skip.has(entry.name.toLowerCase()) || entry.isSymbolicLink()) continue;
  const p=path.join(dir,entry.name);
  if(entry.isDirectory()){walk(p);continue;}
  if(!entry.isFile() || !/\.html?$/i.test(entry.name))continue;
  pages++; let count=0;
  const old=fs.readFileSync(p,'utf8');
  // Leave HTML comments and inline script bodies untouched.
  const next=old.replace(/<!--[\s\S]*?-->|<script\b(?:[^>"']|"[^"]*"|'[^']*')*>[\s\S]*?<\/script\s*>/gi,block=>{
   if(block.startsWith('<!--'))return block;
   const end=block.match(/^<script\b(?:[^>"']|"[^"]*"|'[^']*')*>/i)[0].length;
   return block.slice(0,end).replace(pattern,(all,prefix,quote,url)=>{
    const m=url.match(/^((?:\/|(?:\.\.?\/)*)assets\/js\/([^/?#]+))(?:\?([^#]*))?(#.*)?$/i);
    if(!m||!hashes.has(m[2]))return all;
    const query=new URLSearchParams((m[3]||'').replace(/&amp;/g,'&'));
    query.set('v','reb-'+hashes.get(m[2]));
    count++;refs++;
    return prefix+quote+m[1]+'?'+query.toString().replace(/&/g,'&amp;')+(m[4]||'')+quote;
   })+block.slice(end);
  });
  if(next!==old){fs.writeFileSync(p,next,'utf8');changed++;}
  if(!count)missing.push(path.relative(root,p));
 }
}
if(!fs.existsSync(path.join(root,'index.html')))throw Error('Expected static website root with index.html');
walk(root);
if(!refs)throw Error('No shared session script references found; check project root.');
console.log(`REB session assets: ${refs} references, ${changed}/${pages} HTML files updated.`);
if(missing.length)console.log('Pages without matching shared scripts (not modified): '+missing.join(', '));
