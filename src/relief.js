import {families} from './products.js'

// Text length follows the centre line of the marking band. Font size is
// the height of the visible glyphs, including ascenders and descenders.
export const letterFields=[
  {key:'textLength',label:'Text length',min:1,step:.1},
  {key:'fontSize',label:'Font size',min:.5,step:.1}
]
let measuring
function measureInk(design){
  measuring??=document.createElement('canvas').getContext('2d')
  const font='bold 140px '+families[design.face]
  measuring.font=font
  const m=measuring.measureText(design.brand.trim())
  const width=m.actualBoundingBoxLeft+m.actualBoundingBoxRight||m.width||1
  const height=m.actualBoundingBoxAscent+m.actualBoundingBoxDescent||140
  return {font,width,height,x:(m.actualBoundingBoxLeft||0)-width/2,y:(m.actualBoundingBoxAscent||0)-height/2}
}

export function letterLayout(design,{span,height},ink=measureInk(design)){
  // Leave room for the bevel and a little extra travel beyond auto-fit.
  const max={textLength:Math.floor(span*9.4)/10,fontSize:Math.floor(height*8.8)/10}
  const scale=Math.min(.86*span/ink.width,.68*height/ink.height)
  const auto={textLength:ink.width*scale,fontSize:ink.height*scale}
  const layout={max}
  for(const {key,min} of letterFields){
    const mm=Number.isFinite(design[key])?design[key]:auto[key]
    layout[key]=Math.max(min,Math.min(max[key],Math.round(mm*10)/10))
  }
  return layout
}

// The canvas is a temporary height field. No image or lettering is mapped onto the product.
export function makeStamp(design,area){
  const brand=design.brand.trim()
  if(!brand)return null
  const {span,height}=area
  const ink=measureInk(design)
  const {textLength,fontSize}=letterLayout(design,area,ink)
  const canvas=document.createElement('canvas')
  const W=canvas.width=900, H=canvas.height=Math.ceil(height/span*W)
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  ctx.fillStyle='#fff'
  ctx.font=ink.font
  ctx.translate(W/2,H/2)
  ctx.scale(W*textLength/(span*ink.width),H*fontSize/(height*ink.height))
  ctx.fillText(brand,ink.x,ink.y)
  const pixels=ctx.getImageData(0,0,W,H).data
  const alpha=new Float32Array(W*H), temp=new Float32Array(W*H)
  for(let i=0;i<alpha.length;i++)alpha[i]=pixels[4*i+3]/255
  const edge=Math.min(.22,.035*fontSize,.045*textLength/brand.length)
  const bevel=Math.max(1,Math.min(5,Math.round(edge*W/span)))
  function blur(r){
    const n=2*r+1
    for(let j=0;j<H;j++){
      let sum=0
      for(let i=-r;i<W;i++){
        if(i+r<W)sum+=alpha[j*W+i+r]
        if(i>r)sum-=alpha[j*W+i-r-1]
        if(i>=0)temp[j*W+i]=sum/n
      }
    }
    for(let i=0;i<W;i++){
      let sum=0
      for(let j=-r;j<H;j++){
        if(j+r<H)sum+=temp[(j+r)*W+i]
        if(j>r)sum-=temp[(j-r-1)*W+i]
        if(j>=0)alpha[j*W+i]=sum/n
      }
    }
  }
  blur(bevel);blur(bevel)
  const surface=alpha.slice()
  blur(3*bevel)
  const signed=design.depth*design.relief
  return (x,y)=>{
    const u=(.5+x/span)*W,v=(.5-y/height)*H
    if(u<1||u>W-2||v<1||v>H-2)return [0,1]
    const i=Math.floor(u),j=Math.floor(v),k=i+j*W,s=u-i,t=v-j
    const a=(1-t)*(surface[k]*(1-s)+surface[k+1]*s)+t*(surface[k+W]*(1-s)+surface[k+W+1]*s)
    const shade=signed<0 ? .27*a+.5*Math.max(0,a-alpha[k]) : .59*Math.max(0,alpha[k]-a)
    return [signed*a,1-shade*Math.min(1.15,.42+design.depth*.75)]
  }
}
