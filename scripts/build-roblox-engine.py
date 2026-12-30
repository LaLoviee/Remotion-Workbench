#!/usr/bin/env python3
"""Mengubah engine skill roblox-hd menjadi satu modul ES untuk browser.
Pakai: python3 scripts/build-roblox-engine.py <folder-skill-roblox-hd>
Hasil: src/roblox/engine.js, public/fonts/oswald-roblox-hd.woff2, public/fonts/OFL-Oswald.txt,
src/roblox/data/*.json, src/roblox/contoh/*.json"""
import sys,re,base64,pathlib,shutil
skill=pathlib.Path(sys.argv[1]);root=pathlib.Path(__file__).resolve().parent.parent
html=(skill/'scripts/style3d.html').read_text();scenes='\n'.join((skill/'scripts'/f).read_text() for f in ('style3d_scenes.js','desa.js'))
font=re.search(r'base64,([A-Za-z0-9+/=]+)\)',html).group(1)
(root/'public/fonts/oswald-roblox-hd.woff2').write_bytes(base64.b64decode(font))
shutil.copy(skill/'assets/OFL-Oswald.txt',root/'public/fonts/OFL-Oswald.txt')
core=html.split('<script>',1)[1].split('</script>',1)[0]
js=core+'\n'+scenes.replace("'use strict';",'',1)
js=js.replace("return document.getElementById('out').toDataURL('image/jpeg',.97)}","return OUT}").replace("return document.getElementById('out').toDataURL('image/jpeg',.93)};","return OUT};")
js=js.replace("document.getElementById('out')","OUT").replace('window.','G.')
# mutu bisa diturunkan untuk preview: ukuran gambar (scale) dan bayangan (shadow)
for lama,baru in (("const SZ=4096,","const "),("/4096.)","/${SZ}.)"),
  ("out=OUT.getContext('2d');","out=OUT.getContext('2d');OUT.width=Math.round(W*SKALA_);OUT.height=Math.round(H*SKALA_);out.scale(SKALA_,SKALA_);"),
  ("{if(LOWP)return lbox(","{if(LOWP||options.hemat)return lbox("),
  ("tc.drawImage(cv,0,0)","tc.drawImage(cv,0,0,W,H)")):
    assert js.count(lama)==1,(lama,js.count(lama));js=js.replace(lama,baru)
assert 'toDataURL' not in js and "getElementById" not in js
data=root/'src/roblox/data';data.mkdir(parents=True,exist_ok=True)
for f in ('peta.json','peta_kota.json','karakter.json'):shutil.copy(skill/'assets'/f,data/f)
contoh=root/'src/roblox/contoh';shutil.rmtree(contoh,ignore_errors=True);shutil.copytree(skill/'assets/contoh',contoh)
(root/'src/roblox/engine.js').write_text(
"// DIBUAT OTOMATIS oleh scripts/build-roblox-engine.py dari skill roblox-hd. Jangan diedit manual.\n"
"// Gratis; dilarang dijual, disewakan, atau dimasukkan ke paket berbayar (lisensi skill roblox-hd).\n"
"/* eslint-disable */\n"
"export function createRobloxEngine(OUT,options={}){\nconst G={SS:options.supersample||1},SZ=options.shadow||4096,SKALA_=options.scale||1;\n"+js+
"\nreturn {setup:G.setup,render:G.render,gl};\n}\n")
