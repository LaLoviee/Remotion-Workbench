#!/usr/bin/env bash
# Bandingkan src/roblox/dunia.ts dengan dunia.py milik skill roblox-hd pada semua contoh naskah.
# Pakai: bash scripts/uji-dunia.sh <folder-skill-roblox-hd>
set -euo pipefail
SKILL="$1"; TMP="$(mktemp -d)"
ESB="${ESBUILD:-npx esbuild}"
echo "export {lengkapiDialog,siapkanPeta} from '$PWD/src/roblox/dunia.ts'" > "$TMP/e.ts"
$ESB "$TMP/e.ts" --bundle --format=esm --platform=node --outfile="$TMP/e.mjs" --log-level=error
PYTHONPATH="$SKILL/scripts" python3 - "$TMP" <<'P'
import sys,json,pathlib,dunia
tmp=pathlib.Path(sys.argv[1]);src=pathlib.Path(dunia.__file__).parent.parent/'assets/contoh'
kasus={f.stem:json.loads(f.read_text()) for f in sorted(src.glob('*.json'))}
for lok in dunia.PETA:                       # semua pasangan tempat, untuk menguji rute
    t=[n for n,v in dunia.muat(dunia.PETA[lok])['tempat'].items() if not v.get('dalam')]
    kasus['rute_'+lok]={'adegan':[{'durasi':3,'lokasi':lok,'tempat':a,'aktor':[{'nama':'Lia','aksi':'lari' if i%2 else 'jalan','ke':b,'x':-.7,'bagian':['awal','tengah','akhir'][i%3]}]} for i,(a,b) in enumerate((a,b) for a in t for b in t if a!=b)]}
(tmp/'in.json').write_text(json.dumps(kasus));out={}
for n,c in kasus.items():
    err=[];dunia.siapkan(c,lambda j,p,m:err.append(p));out[n]={'c':c,'err':len(err)}
(tmp/'py.json').write_text(json.dumps(out))
P
cat > "$TMP/cek.mjs" <<'J'
import fs from 'node:fs';import {lengkapiDialog,siapkanPeta} from './e.mjs';
const dir=process.argv[2],inp=JSON.parse(fs.readFileSync(dir+'/in.json')),py=JSON.parse(fs.readFileSync(dir+'/py.json'));let bad=0,n=0;
const diff=(a,b,p)=>{n++;if(typeof a==='number'&&typeof b==='number'){if(Math.abs(a-b)>2e-3){bad++;if(bad<12)console.log('BEDA',p,a,b)}return}
 if(a&&b&&typeof a==='object'&&typeof b==='object'){for(const k of new Set([...Object.keys(a),...Object.keys(b)]))diff(a[k],b[k],p+'.'+k);return}
 if(a!==b){bad++;if(bad<12)console.log('BEDA',p,a,b)}};
for(const[k,c]of Object.entries(inp)){let e=0;const t=Date.now();lengkapiDialog(c,()=>e++);siapkanPeta(c,()=>e++);diff(JSON.parse(JSON.stringify(c)),py[k].c,k);diff(e,py[k].err,k+'.jumlah_error');console.log(k,Date.now()-t+'ms','error:',e)}
console.log(n,'nilai dibandingkan,',bad,'beda');process.exit(bad?1:0);
J
node "$TMP/cek.mjs" "$TMP"; rm -rf "$TMP"
