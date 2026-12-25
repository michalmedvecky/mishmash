// Standalone preview for the Mac: works offline even after the development server exits.
import { readFileSync, writeFileSync } from 'node:fs'
const root=new URL('../',import.meta.url)
const read=path=>readFileSync(new URL(path,root),'utf8')
const embed=path=>{
  const type=path.endsWith('.webp')?'image/webp':'audio/mpeg'
  return 'data:'+type+';base64,'+readFileSync(new URL(path,root)).toString('base64')
}
const html=read('probuzeni.html')
  .replace(/<link rel="stylesheet" href="([^"]+)">/g,(_,path)=>'<style>'+read(path)+'</style>')
  .replace(/<script src="([^"]+)"><\/script>/g,(_,path)=>'<script>'+read(path)+'</script>')
  .replace(/games\/[\w./-]+\.(?:webp|mp3)/g,embed)
writeFileSync(new URL('Oria.html',root),html)
console.log('Oria.html')
