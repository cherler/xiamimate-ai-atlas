// Export layer for an invisible, non-secret attribution mark. Works on decoded
// sRGB samples, independent of EXIF, XMP, filenames, and network access.
import sharp from 'sharp'
import {readFile,writeFile} from 'node:fs/promises'
import {resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
export const creator='cherler（虾米伙伴）'
export const terms='个人非商业游玩与收藏免费。商业使用须事先取得 cherler（虾米伙伴）的书面授权。'
const metadata='<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:xmpRights="http://ns.adobe.com/xap/1.0/rights/" xmpRights:Marked="True"><dc:creator><rdf:Seq><rdf:li>'+creator+'</rdf:li></rdf:Seq></dc:creator><dc:rights><rdf:Alt><rdf:li xml:lang="x-default">'+terms+'</rdf:li></rdf:Alt></dc:rights></rdf:Description></rdf:RDF></x:xmpmeta>'

// Reused in the local inspector. No expected author string in the decoder.
export function codec(){
  const size=29,bits=size*8,spacing=12
  const basis=Array.from({length:8},(_,n)=>Math.SQRT2/8*Math.cos((2*n+1)*Math.PI/16))
  function crc(a){
    let v=-1
    for(let i=0;i<size-4;i++){
      v^=a[i]
      for(let j=0;j<8;j++)v=(v>>>1)^((v&1)?0xedb88320:0)
    }
    return (~v)>>>0
  }
  function packet(name){
    const bytes=new TextEncoder().encode(name)
    if(bytes.length!==size-4)throw Error('unexpected label length')
    const p=new Uint8Array(size)
    p.set(bytes)
    new DataView(p.buffer).setUint32(size-4,crc(p))
    return p
  }
  function hash(x,y){
    let z=Math.imul(x+283,0x9e3779b1)^Math.imul(y+169,0x85ebca6b)
    z=Math.imul(z^(z>>>16),0x7feb352d)
    z=Math.imul(z^(z>>>15),0x846ca68b)
    return (z^(z>>>16))>>>0
  }
  // Each textured block casts one vote for one bit. Adjacent blocks use
  // different bit indices, polarities and carrier orientations.
  function process(pixels,w,h,channels=4,message=null){
    const score=new Float64Array(bits),count=new Uint32Array(bits)
    const out=new Uint8Array(size),stride=channels*w
    let used=0,sq=0,max=0
    for(let y=0;y<=h-8;y+=8)for(let x=0;x<=w-8;x+=8){
      const tag=hash(x/8,y/8),swap=tag&1,index=(tag>>>2)%bits,mask=(tag>>>1)&1
      const u=swap?stride:channels,v=swap?channels:stride,base=y*stride+x*channels
      let carrier=0,texture=0
      for(let a=0;a<8;a++){
        let total=0,last=0
        for(let b=0,p=base+a*u;b<8;b++,p+=v){
          const l=.299*pixels[p]+.587*pixels[p+1]+.114*pixels[p+2]
          total+=l
          if(b)texture+=Math.abs(l-last)
          last=l
        }
        carrier+=total*basis[a]
      }
      if(texture<105)continue // leave flat paper and margins untouched
      used++
      if(message){
        const parity=(message[index>>>3]>>>(index&7)&1)^mask
        const goal=(2*Math.round((carrier/spacing-parity)/2)+parity)*spacing
        for(let a=0;a<8;a++){
          const shift=Math.round((goal-carrier)*basis[a])
          if(!shift)continue
          sq+=8*shift*shift
          max=Math.max(max,Math.abs(shift))
          for(let b=0,p=base+a*u;b<8;b++,p+=v){
            for(let j=0;j<3;j++)pixels[p+j]=Math.max(0,Math.min(255,pixels[p+j]+shift))
          }
        }
      }else{
        score[index]+=(mask?1:-1)*Math.cos(Math.PI*carrier/spacing)
        count[index]++
      }
    }
    if(message)return {max,rms:Math.sqrt(sq/(w*h)),used}
    let conf=0
    for(let i=0;i<bits;i++){
      if(score[i]>0)out[i>>>3]|=1<<(i&7)
      conf+=Math.abs(score[i])
    }
    const valid=used>=bits*2 && count.every(n=>n>0) && crc(out)===new DataView(out.buffer).getUint32(size-4)
    return {label:valid?new TextDecoder().decode(out.slice(0,-4)):null,used,score:used?conf/used:0}
  }
  return {read:(...args)=>process(...args),write:(p,w,h,c,s)=>process(p,w,h,c,packet(s))}
}
const signal=codec()
const raw=input=>sharp(input).toColourspace('srgb').removeAlpha().raw().toBuffer({resolveWithObject:true})
export async function detect(input){
  const {data,info}=await raw(input)
  return signal.read(data,info.width,info.height,info.channels)
}
export async function stamp(input,format='jpg'){
  const {data,info}=await raw(input)
  const {width,height,channels}=info
  const metrics=signal.write(data,width,height,channels,creator)
  const encoder=sharp(data,{raw:{width,height,channels}}).withXmp(metadata)
  if(format==='jpg')encoder.jpeg({quality:94,chromaSubsampling:'4:4:4'})
  else if(format==='png')encoder.png({compressionLevel:6})
  else if(format==='webp')encoder.webp({lossless:true})
  else throw Error('Unknown format '+format)
  const bytes=await encoder.toBuffer()
  const recovered=await detect(bytes)
  if(recovered.label!==creator)throw Error('Watermark did not survive export. '+JSON.stringify(recovered))
  return {bytes,metrics}
}
export async function exportMarked(src,dest,format='jpg'){
  const {bytes,metrics}=await stamp(src,format)
  await writeFile(dest,bytes)
  return metrics
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  for(const item of process.argv.slice(2)){
    const check=await detect(await readFile(item))
    console.log(item,check.label??'未检出有效标记')
    if(check.label!==creator)process.exitCode=1
  }
}
