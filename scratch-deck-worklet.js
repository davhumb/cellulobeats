class ScratchDeckProcessor extends AudioWorkletProcessor {
 constructor(){
  super();
  this.left=null;this.right=null;this.start=0;this.end=0;this.position=0;this.rate=0;this.active=false;this.autoMode=false;this.framesSinceMove=0;
  this.port.onmessage=e=>{
   const m=e.data||{};
   if(m.type==='load'){
    this.left=m.left;this.right=m.right||m.left;this.start=0;this.end=Math.max(0,this.left.length-1);this.position=0;this.active=false;this.rate=0;this.autoMode=false;this.framesSinceMove=0;
   }else if(m.type==='crop'){
    this.start=Math.max(0,Math.min(this.left?.length-1||0,Math.floor(m.start||0)));
    this.end=Math.max(this.start+1,Math.min(this.left?.length||1,Math.floor(m.end||1)));
    this.position=this.start;this.rate=0;
   }else if(m.type==='move'){
    this.position=Math.max(this.start,Math.min(this.end-1,m.position||this.start));
    this.rate=Math.max(-5,Math.min(5,m.rate||0));this.active=true;this.autoMode=false;this.framesSinceMove=0;
   }else if(m.type==='auto'){
    this.rate=m.enabled?1:0;this.active=!!m.enabled;this.autoMode=!!m.enabled;this.framesSinceMove=0;
   }else if(m.type==='stop'){this.active=false;this.rate=0;this.autoMode=false;this.framesSinceMove=0;}
   else if(m.type==='seek'){this.position=Math.max(this.start,Math.min(this.end-1,m.position||this.start));}
  };
 }
 process(inputs,outputs){
  const out=outputs[0];if(!out||!out.length)return true;
  const l=out[0],r=out[1]||out[0],a=this.left,b=this.right;
  if(!a||!this.active){l.fill(0);if(r!==l)r.fill(0);return true;}
  if(!this.autoMode){this.framesSinceMove+=l.length;if(this.framesSinceMove>sampleRate*.07)this.rate=0;}
  const max=Math.max(this.start+1,this.end),len=max-this.start;
  for(let i=0;i<l.length;i++){
   let p=this.position;
   while(p>=max)p=this.start+(p-max);
   while(p<this.start)p=max-(this.start-p);
   const i0=Math.floor(p),i1=Math.min(max-1,i0+1),f=p-i0;
   l[i]=(a[i0]||0)+((a[i1]||0)-(a[i0]||0))*f;
   r[i]=(b[i0]||0)+((b[i1]||0)-(b[i0]||0))*f;
   this.position=p+this.rate;
  }
  return true;
 }
}
registerProcessor('scratch-deck-processor',ScratchDeckProcessor);