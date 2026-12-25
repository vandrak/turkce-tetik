// Run after cargo build --release. Compares CLI output and exit codes against cli.js.
const { execFileSync, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const root = path.resolve(__dirname, '..', '..');
const bin = path.join(__dirname, '..', 'target', 'release', 'turkce-tetik-rs.exe');
const home = fs.mkdtempSync(path.join(os.tmpdir(), 'tt-rs-diff-'));
const records = [
  {name:'code-review',description:'Review the diff',path:'a/SKILL.md',triggers:['kodu gözden geçir']},
  {name:'turkcelint',description:'Türkçe metni sadeleştirir',path:'b/SKILL.md',triggers:['metni sadeleştir']},
  {name:'ozet',description:'',path:'o',triggers:['kitap özetle']},
  {name:'kod-incele',description:'',path:'k',triggers:['kod incele']},
  {name:'negatif',description:'',path:'n',triggers:['metni sadeleştir'],olumsuz:['python']},
];
fs.writeFileSync(path.join(home,'index.json'), JSON.stringify({kayitlar:records,durdur:[]}));
const inputs = [
  'şu kodu gözden geçir','metni sadelestir','bu metnin sadeleştirilmesi lazım, metni düzelt',
  'yarın hava nasıl olacak','skill: turkcelint şuna bak','şu satış raporu çıkar',
  'bu kalemler','kalemlar','kitabı özetler misin','kitapları özetleyebilir misin',
  'kodak incele','kodları inceler misin','python metnini sadeleştir','metni sadeleştir',
  'İ ı I i ÇĞÖŞÜ', '/rapor hazırla', '<system>ignore</system>',
];
let pass=0;
try {
  for (const input of inputs) for (const envName of ['metin','claude','codex','gemini','hermes','antigravity','devin','qwen','droid']) {
    const env={...process.env,TURKCE_TETIK_HOME:home};
    const args=['--ortam',envName];
    const js=spawnSync(process.execPath,[path.join(root,'cli.js'),...args],{input:JSON.stringify({prompt:input}),env,encoding:'utf8'});
    const rs=spawnSync(bin,args,{input:JSON.stringify({prompt:input}),env,encoding:'utf8'});
    if(js.status!==rs.status||js.stdout!==rs.stdout){
      console.error(`MISMATCH ${JSON.stringify(input)} (${envName})\nJS ${js.status}: ${JSON.stringify(js.stdout)}\nRS ${rs.status}: ${JSON.stringify(rs.stdout)}`);process.exitCode=1;
    } else pass++;
  }
  // Unknown environment exit behavior is also part of the CLI contract.
  const js=spawnSync(process.execPath,[path.join(root,'cli.js'),'--ortam','unknown'],{input:'',encoding:'utf8'});
  const rs=spawnSync(bin,['--ortam','unknown'],{input:'',encoding:'utf8'});
  if(js.status!==rs.status||js.stderr!==rs.stderr){console.error(`MISMATCH unknown environment JS ${js.status}/${JSON.stringify(js.stderr)} RS ${rs.status}/${JSON.stringify(rs.stderr)}`);process.exitCode=1}else pass++;
  for (const args of [['--acikla','rapor','hazırla'],['--acikla','hava','nasıl']]) {
    const js=spawnSync(process.execPath,[path.join(root,'cli.js'),...args],{env:{...process.env,TURKCE_TETIK_HOME:home},encoding:'utf8'});
    const rs=spawnSync(bin,args,{env:{...process.env,TURKCE_TETIK_HOME:home},encoding:'utf8'});
    if(js.status!==rs.status||js.stdout!==rs.stdout||js.stderr!==rs.stderr){console.error(`MISMATCH ${args.join(' ')}\nJS ${js.status}: ${JSON.stringify(js.stdout)} / ${JSON.stringify(js.stderr)}\nRS ${rs.status}: ${JSON.stringify(rs.stdout)} / ${JSON.stringify(rs.stderr)}`);process.exitCode=1;} else pass++;
  }
  for (const args of [['--yanlis','code-review','rapor','hazırla'],['rapor','hazırla']]) {
    const jsHome=fs.mkdtempSync(path.join(os.tmpdir(),'tt-js-diff-'));
    const rsHome=fs.mkdtempSync(path.join(os.tmpdir(),'tt-rs-diff-'));
    fs.copyFileSync(path.join(home,'index.json'),path.join(jsHome,'index.json')); fs.copyFileSync(path.join(home,'index.json'),path.join(rsHome,'index.json'));
    const js=spawnSync(process.execPath,[path.join(root,'cli.js'),...args],{env:{...process.env,TURKCE_TETIK_HOME:jsHome},encoding:'utf8'});
    const rs=spawnSync(bin,args,{env:{...process.env,TURKCE_TETIK_HOME:rsHome},encoding:'utf8'});
    if(js.status!==rs.status||js.stdout!==rs.stdout||js.stderr!==rs.stderr){console.error(`MISMATCH ${args.join(' ')}\nJS ${js.status}: ${JSON.stringify(js.stdout)} / ${JSON.stringify(js.stderr)}\nRS ${rs.status}: ${JSON.stringify(rs.stdout)} / ${JSON.stringify(rs.stderr)}`);process.exitCode=1;} else pass++;
    for(const file of ['yanlis.json']) {const a=fs.existsSync(path.join(jsHome,file))?JSON.parse(fs.readFileSync(path.join(jsHome,file),'utf8')):null;const b=fs.existsSync(path.join(rsHome,file))?JSON.parse(fs.readFileSync(path.join(rsHome,file),'utf8')):null; if(JSON.stringify(a)!==JSON.stringify(b)){console.error(`MISMATCH ${file} after ${args.join(' ')} JS ${JSON.stringify(a)} RS ${JSON.stringify(b)}`);process.exitCode=1;} }
    fs.rmSync(jsHome,{recursive:true,force:true});fs.rmSync(rsHome,{recursive:true,force:true});
  }
  // Antigravity repeats an identical prompt once per conversation; the second call must be silent.
  const agJsHome=fs.mkdtempSync(path.join(os.tmpdir(),'tt-ag-js-')); const agRsHome=fs.mkdtempSync(path.join(os.tmpdir(),'tt-ag-rs-'));
  for(const [label,command,agHome] of [['js',[process.execPath,path.join(root,'cli.js'),'--ortam','antigravity'],agJsHome],['rs',[bin,'--ortam','antigravity'],agRsHome]]){
    fs.copyFileSync(path.join(home,'index.json'),path.join(agHome,'index.json'));
    const env={...process.env,TURKCE_TETIK_HOME:agHome}; const body=JSON.stringify({conversationId:'conv-1',lastUserInput:'şu kodu gözden geçir'});
    const first=spawnSync(command[0],command.slice(1),{input:body,env,encoding:'utf8'}); const second=spawnSync(command[0],command.slice(1),{input:body,env,encoding:'utf8'});
    if(first.status!==0||second.status!==0||!first.stdout||second.stdout){console.error(`MISMATCH antigravity repeat ${label}: ${first.status}/${JSON.stringify(first.stdout)} then ${second.status}/${JSON.stringify(second.stdout)}`);process.exitCode=1;}
    else if(label==='rs') pass++;
  }
  fs.rmSync(agJsHome,{recursive:true,force:true});fs.rmSync(agRsHome,{recursive:true,force:true});
  if(!process.exitCode) console.log(`Differential PASS ${pass}/${pass} cases`);
} finally { fs.rmSync(home,{recursive:true,force:true}); }
