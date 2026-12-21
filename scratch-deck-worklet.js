class ScratchDeckProcessor extends AudioWorkletProcessor{
 constructor(){
  super();
  this.l=null;this.r=null;this.start=0;this.end=0;this.pos=0;this.finger=0;this.touch=false;this.auto=false;
  this.av=0;this.vel=0;this.fader=1;this.fg=1;this.lpL=0;this.lpR=0;this.pn=0;
  this.kp=1-Math.exp(-1/(sampleRate*.0035));
  this.kv=1-Math.exp(-1/(sampleRate*.12));
  this.kf=1-Math.exp(-1/(sampleRate*.002));
  this.kl=1-Math.exp(-2*Math.PI*2500/sampleRate);
  this.port.onmessage=e=>{
   const m=e.data||{};
   if(m.type==='load'){this.l=m.left;this.r=m.right||m.left;this.start=0;this.end=this.l.length;this.pos=this.finger=0;this.av=this.vel=0;this.touch=false;this.auto=false;}
   else if(m.type==='crop'){const n=this.l?this.l.length:1;this.start=Math.max(0,Math.min(n-1,Math.floor(m.start||0)));this.end=Math.max(this.start+2,Math.min(n,Math.floor(m.end||n)));this.pos=this.finger=this.start;}
   else if(m.type==='touch'){this.touch=!!m.down;if(this.touch)this.finger=this.pos;else this.av=this.vel;}
   else if(m.type==='drag'){this.finger+=m.delta||0;}
   else if(m.type==='auto'){this.auto=!!m.enabled;}
   else if(m.type==='stop'){this.auto=false;}
   else if(m.type==='fader'){this.fader=m.gain;}
   else if(m.type==='seek'){this.pos=this.finger=Math.max(this.start,Math.min(this.end-1,m.position||0));}
  };
 }
 process(inputs,outputs){
  const out=outputs[0];if(!out||!out.length)return true;
  const L=out[0],R=out[1]||out[0],a=this.l,b=this.r;
  if(!a){L.fill(0);if(R!==L)R.fill(0);return true;}
  const s=this.start,max=this.end,len=max-s;
  const w=i=>i>=max?i-len:i<s?i+len:i;
  for(let n=0;n<L.length;n++){
   const prev=this.pos;
   if(this.touch){this.pos+=(this.finger-this.pos)*this.kp;}
   else{this.av+=((this.auto?1:0)-this.av)*this.kv;this.pos+=this.av;this.finger=this.pos;}
   const dp=this.pos-prev;this.vel=dp;
   if(this.pos>=max){this.pos-=len;this.finger-=len;}else if(this.pos<s){this.pos+=len;this.finger+=len;}
   const p=this.pos,i1=Math.floor(p),f=p-i1,sp=Math.abs(dp);
   let xl,xr;
   if(sp<1.2){
    const i0=w(i1-1),i2=w(i1+1),i3=w(i1+2),A=a,B=b;
    const h=(y0,y1,y2,y3)=>y1+.5*f*(y2-y0+f*(2*y0-5*y1+4*y2-y3+f*(3*(y1-y2)+y3-y0)));
    xl=h(A[i0],A[i1],A[i2],A[i3]);xr=h(B[i0],B[i1],B[i2],B[i3]);
   }else{
    const i2=w(i1+1);xl=a[i1]+(a[i2]-a[i1])*f;xr=b[i1]+(b[i2]-b[i1])*f;
   }
   const d=1+Math.min(3,sp)*.6,nd=1/Math.tanh(d);
   xl=Math.tanh(xl*d)*nd;xr=Math.tanh(xr*d)*nd;
   this.lpL+=this.kl*(xl-this.lpL);this.lpR+=this.kl*(xr-this.lpR);
   xl+=.5*(xl-this.lpL);xr+=.5*(xr-this.lpR);
   const nz=Math.random()-.5,hp=(nz-this.pn)*.05*Math.min(1,sp*1.5);this.pn=nz;
   this.fg+=(this.fader-this.fg)*this.kf;
   const g=Math.min(1,sp*5)*this.fg*.85;
   L[n]=(xl+hp)*g;if(R!==L)R[n]=(xr+hp)*g;
  }
  return true;
 }
}
registerProcessor('scratch-deck-processor',ScratchDeckProcessor);
