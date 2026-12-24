import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));

// Leave the screenshots on disk. A WebGL visitor loads only the application.
const images = {
  name:'external-gallery',
  setup(b) {
    b.onLoad({filter:/\.webp$/}, ({path:file})=>{
      fs.accessSync(file);
      return {contents:'export default '+JSON.stringify('./views/'+path.basename(file)+'?v=3'), loader:'js'};
    });
  }
};
const output=await build({
  entryPoints:['main.js'],bundle:true,minify:true,target:'es2020',format:'iife',write:false,
  legalComments:'inline',plugins:[images]
});
const code=output.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
const license=fs.readFileSync('node_modules/three/LICENSE','utf8');
fs.writeFileSync('../index.html',fs.readFileSync('shell.html','utf8').replace('<!--SCRIPT-->',()=>'<script>/*\n'+license+'\n*/\n'+code+'</script>'));
