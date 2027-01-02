const fs=require('node:fs'),path=require('node:path')
process.chdir(path.join(__dirname,'..'))
const esbuild=require('esbuild')
const three=path.resolve(__dirname,'../vendor/three/three.module.js')
const read=f=>fs.readFileSync(f,'utf8')
const out='dist',assets=path.join(out,'assets')
fs.mkdirSync(assets,{recursive:true})
const bankData=read('web/bank-data.js')
const bank=JSON.parse(bankData.slice(bankData.indexOf('{'),bankData.lastIndexOf('}')+1))
const paths={}
for(const [key,url] of Object.entries(bank)){
 if(typeof url!=='string'||!url.startsWith('data:audio/mpeg;base64,'))throw new Error('Invalid bank audio: '+key)
 const name=key+'.mp3'
 fs.writeFileSync(path.join(assets,name),Buffer.from(url.slice(url.indexOf(',')+1),'base64'))
 paths[key]='assets/'+name
}
const data=JSON.parse(read('web/album.js').split('\n')[0].split('=')[1])
for(let i=0;i<data.length;i++)for(const [j,field] of ['rest','fight'].entries()){
 const pair=data[i],title=pair[field+'Title'].replaceAll(' ','-').replace(/[^A-Za-z0-9._-]/g,'_'),file=`Soundtrack/${String(2*i+j+1).padStart(2,'0')}-${title}.mp3`
 if(!fs.existsSync(file))throw new Error('Missing audio: '+file)
 const name=`track-${String(2*i+j+1).padStart(2,'0')}.mp3`
 fs.copyFileSync(file,path.join(assets,name))
 pair[field]='assets/'+name
}
async function build(){
const result=await esbuild.build({
 entryPoints:['web/main.js'],bundle:true,write:false,minify:true,target:'es2022',format:'iife',legalComments:'inline',alias:{three},
 define:{__PI_ALBUM__:JSON.stringify(data)},
 metafile:true,
 plugins:[{name:'public-audio',setup(build){
  build.onLoad({filter:/web[\\/]voices\.js$/},()=>({contents:'export const voices = globalThis.__siroccoVoices;',loader:'js'}))
  build.onLoad({filter:/web[\\/]bank\.js$/},()=>({contents:'export const bank = '+JSON.stringify(paths),loader:'js'}))
 }}]
})
fs.copyFileSync('web/voice-data.js',path.join(assets,'crews-1.1.2.js'))
const code=result.outputFiles[0].text
fs.writeFileSync(path.join(assets,'game-1.1.2.js'),code)
fs.copyFileSync('web/style.css',path.join(assets,'game-1.1.2.css'))
fs.copyFileSync('THREE-LICENSE.txt',path.join(out,'THREE-LICENSE.txt'))
let html=read('web/shell.html')
 .replace('<style>/*STYLE*/</style>','<link rel="stylesheet" href="assets/game-1.1.2.css">')
 .replace('<script>/*CODE*/</script>','<script defer src="assets/crews-1.1.2.js"></script><script src="assets/game-1.1.2.js" defer></script>')
// Only the hosted edition links to the companion game. Keep the offline release reproducible.
if(process.argv.includes('--pages')){
 html=html.replace('</head>',()=>'<style>'+read('web/games.css')+'</style></head>')
          .replace('</body>',()=>read('web/games.html')+'</body>')
}
fs.writeFileSync(path.join(out,'index.html'),html)
const fx=Object.fromEntries(Object.entries(paths).filter(([key])=>key!=='score'&&key!=='siege'))
const music={score:paths.score,siege:paths.siege}
for(let i=0;i<data.length;i++)for(const field of ['rest','fight'])music['track-'+String(2*i+['rest','fight'].indexOf(field)+1).padStart(2,'0')]=data[i][field]
const voiceData=read('web/voice-data.js')
const voice=JSON.parse(voiceData.slice(voiceData.indexOf('{'),voiceData.lastIndexOf('}')+1))
const check={fx,music}
if(Object.keys(fx).length!==16||Object.keys(music).length!==12||Object.keys(voice).length!==144)throw new Error('Invalid diagnostic counts')
if(!music['track-01']||!voice.entank0)throw new Error('Missing diagnostic entries')

await esbuild.build({
 entryPoints:['web/control.js'],bundle:true,write:false,minify:true,target:'es2022',format:'iife',
 define:{__PI_CHECK__:JSON.stringify(check)}
}).then(result=>fs.writeFileSync(path.join(assets,'control.js'),result.outputFiles[0].text))
fs.copyFileSync('web/kontrola.html',path.join(out,'kontrola.html'))
console.log('SIROCCO 1.1.2',Buffer.byteLength(html),'bytes')
}
build().catch(error=>{console.error(error);process.exitCode=1})
