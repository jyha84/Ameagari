import {build} from 'esbuild'
import fs from 'node:fs'
fs.mkdirSync('dist',{recursive:true})
fs.cpSync('assets','dist/assets',{recursive:true})
fs.copyFileSync('index.html','dist/index.html')
fs.copyFileSync('vendor/LICENSE','dist/THREE-LICENSE.txt')
await build({entryPoints:['main.js'],bundle:true,format:'iife',minify:true,outfile:'dist/walk.js'})
fs.copyFileSync('dist/walk.js','walk.js')
if(process.argv.includes('--offline')){
 const images=Object.fromEntries(fs.readdirSync('assets').filter(x=>x.endsWith('.jpg')).map(x=>['assets/'+x,'data:image/jpeg;base64,'+fs.readFileSync('assets/'+x).toString('base64')]))
 for(const name of ['rain','lane'])images['assets/'+name+'.mp3']='data:audio/mpeg;base64,'+fs.readFileSync('assets/'+name+'.mp3').toString('base64')
 images['assets/ripples.mp4']='data:video/mp4;base64,'+fs.readFileSync('assets/ripples.mp4').toString('base64')
 const script=fs.readFileSync('dist/walk.js','utf8').replaceAll('</script','<\\/script')
 const out=fs.readFileSync('index.html','utf8').replace(/<script src="walk\.js(?:\?[^"]*)?"><\/script>/,()=>'<script>window.inline='+JSON.stringify(images)+';'+script+'</script>')
 fs.writeFileSync('Ameagari.html',out+'<!--'+fs.readFileSync('vendor/LICENSE','utf8')+'-->')
}

// The Seoul walk reuses the main site's asphalt, sky and audio.
fs.mkdirSync('dist/euljiro',{recursive:true})
await build({entryPoints:['euljiro/main.js'],bundle:true,format:'iife',minify:true,outfile:'euljiro/walk.js'})
for(const file of ['walk.js','index.html','preview.jpg']){
 if(fs.existsSync('euljiro/'+file))fs.copyFileSync('euljiro/'+file,'dist/euljiro/'+file)
}

// Fuji Mart ships with the renderer inline and separate fallback photos.
fs.mkdirSync('dist/fuji-mart',{recursive:true})
for(const name of ['index.html','preview.jpg','views']){
  fs.cpSync('fuji-mart/'+name,'dist/fuji-mart/'+name,{recursive:true})
}
