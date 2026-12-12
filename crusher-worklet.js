class CelluloidCrusher extends AudioWorkletProcessor{
 constructor(){super();this.mix=0;this.bits=12;this.rate=1;this.held=[0,0];this.phase=[0,0];this.port.onmessage=e=>{const d=e.data||{};this.mix=Math.max(0,Math.min(1,Number(d.mix)||0));this.bits=Math.max(2,Math.min(24,Number(d.bits)||12));this.rate=Math.max(1,Math.round(Number(d.rate)||1));};}
 process(inputs,outputs){
  const input=inputs[0],output=outputs[0];if(!output||!output.length)return true;
  const levels=Math.pow(2,this.bits-1),mix=this.mix,rate=this.rate;
  for(let c=0;c<output.length;c++){
   const dst=output[c],src=input[c]||input[0];
   if(!src){dst.fill(0);continue;}
   if(mix<=0){dst.set(src);continue;}
   let held=this.held[c]||0,phase=this.phase[c]||0;
   for(let i=0;i<dst.length;i++){if(phase%rate===0)held=Math.round(src[i]*levels)/levels;dst[i]=src[i]*(1-mix)+held*mix;phase++;}
   this.held[c]=held;this.phase[c]=phase;
  }
  return true;
 }
}
registerProcessor('celluloid-crusher',CelluloidCrusher);
