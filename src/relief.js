import {families} from './products.js'
// The canvas is a temporary height field. No image or lettering is mapped onto the product.
export function makeStamp(design,span,height){
  const brand=design.brand.trim()
  if(!brand)return null
  const canvas=document.createElement('canvas')
  const W=canvas.width=900, H=canvas.height=Math.ceil(height/span*W)
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  ctx.fillStyle='#fff'
  ctx.font='bold 140px '+families[design.face]
  const m=ctx.measureText(brand)
  const scale=Math.min((W-55)/Math.max(m.width,1),H*.68/(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent||140))
  ctx.translate(W/2,H/2)
  ctx.scale(scale,scale)
  ctx.fillText(brand,-m.width/2,(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2)
  const pixels=ctx.getImageData(0,0,W,H).data
  const alpha=new Float32Array(W*H), temp=new Float32Array(W*H)
  for(let i=0;i<alpha.length;i++)alpha[i]=pixels[4*i+3]/255
  const bevel=Math.max(2,Math.min(5,Math.round(.22*W/span)))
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
