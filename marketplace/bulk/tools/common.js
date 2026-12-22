// Shared helpers for the draft-only seller-centre scripts. These never click Publish or Submit.
window.B='https://raw.githubusercontent.com/jazmin1110/cmt-jolly-website/a04fe86a3990658656a3ad88f9556c4829b0b981/marketplace/print-designs/';
window.FD='01_JP-82 02_JP-4 03_JP-5 04_HW-1 05_JP-95 06_JP-98 07_JP-33 08_JP-29 09_JP-30 10_JP-11 11_JP-12 12_JP-17 13_JP-18 14_JP-20 15_JP-21 16_JP-19 17_JP-22 18_JP-43 19_JP-89 20_JP-90 21_JP-91'.split(' ');
window.fold=s=>{const n=+s;return FD[n===0?3:n<4?n-1:n]};               // design number in the SKU (F00901 01NN) -> photo folder
try{ // timers from a worker keep running when the tab is in the background
  const w=new Worker(URL.createObjectURL(new Blob(['onmessage=e=>setTimeout(()=>postMessage(e.data[0]),e.data[1])'],{type:'text/javascript'})));
  let id=0;const p={};w.onmessage=e=>{p[e.data]();delete p[e.data]};window.TW=(ms)=>new Promise(r=>{p[++id]=r;w.postMessage([id,ms])});window.WK='worker';w.onerror=()=>{window.WK='err'};
}catch(e){window.WK='no'}
window.W=ms=>window.WK==='worker'?Promise.race([TW(ms),new Promise(r=>setTimeout(r,ms))]):new Promise(r=>setTimeout(r,ms));
window.until=async(fn,ms=20000)=>{const t=Date.now();while(Date.now()-t<ms){try{if(fn())return true}catch(e){}await W(200)}return false};
window.gf=async(fo,n,X=window)=>{for(let k=0;k<3;k++){const r=await fetch(B+SHOP+'/'+fo+'/'+n);if(r.ok)return new X.File([await r.arrayBuffer()],n,{type:'image/jpeg'});await W(1500)}throw 'photo '+fo+'/'+n};
window.colfile=l=>(/ Oversized$/.test(l)?'var_oversized_':'var_classic_')+l.replace(/ (Classic|Oversized)$/,'').toLowerCase().replace('charcoal','charcoal-gray').replace(/^yellow$/,'light-yellow').replace(/ /g,'-')+'.jpg';
window.mains=fo=>['01_main','02_options','03_closeup',...(+fo.slice(0,2)<6?['04_closeup']:[]),'05_sizes'].map(x=>x+'.jpg');
