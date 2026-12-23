// Lazada drafts: set the specs, swap the product + colour photos, Save Draft, reload and check. Run from the Manage Products page.
const lab=x=>(x.querySelector('.next-formily-item-label-content')?.textContent||'').replace(/^\*/,'').replace(/KEY$/,'').trim();
const fi=(D,n)=>[...D.querySelectorAll('.catProp .next-formily-item')].find(x=>lab(x)===n);
const val=(D,n)=>{const it=fi(D,n);if(!it)return'';const s=it.querySelector('.next-select');return /auto-complete/.test(s.className)?it.querySelector('input').value:(it.querySelector('.next-select-values em')||{textContent:''}).textContent.trim()};
const prev=(D,n)=>((fi(D,n)?.innerText||'').match(/Previous:\s*(.+?)\s*(Apply|$)/s)||[])[1];   // value really saved when Lazada's AI shows its own suggestion
const pick=async(F,n,v)=>{const D=F.contentDocument,X=F.contentWindow;if(val(D,n).toLowerCase()===v.toLowerCase())return;const it=fi(D,n),s=it.querySelector('.next-select'),i=it.querySelector('input');i.focus();
  if(/auto-complete/.test(s.className)){Object.getOwnPropertyDescriptor(X.HTMLInputElement.prototype,'value').set.call(i,v);i.dispatchEvent(new X.Event('input',{bubbles:true}));i.dispatchEvent(new X.Event('change',{bubbles:true}))}else s.querySelector('.next-select-inner').click();
  // a menu that is still closing can hold an option of the same name (Fit Type and Sleeves Type both have Regular): try the newest one first
  let o=[];const find=()=>o=[...D.querySelectorAll('.next-menu-item')].filter(x=>x.offsetParent&&x.textContent.trim().toLowerCase()===v.toLowerCase()).reverse();await until(()=>find().length,12000);await W(300);find();
  for(const x of o){x.click();if(await until(()=>val(D,n).toLowerCase()===v.toLowerCase(),1200))break}await W(400)};
const inputs=D=>[...D.querySelectorAll('input')].map(i=>i.value);
const stk=D=>{const v=inputs(D);const s=v.map((x,i)=>/^F009/.test(x)?v[i-1]:null).filter(x=>x!==null);return s.length+'/'+s.filter(x=>x==='10').length};
const title=D=>inputs(D).find(v=>/^Jolly/.test(v));
const want=t=>({'Clothing Material':'100% Cotton','Fit Type':/Hotpot/.test(t)?'Oversized':'Regular','Pattern':/Somebody To Love/.test(t)?'Heart':/Flamingo/.test(t)?'Flamingo':/Penguin|Koi|Hotpot|Tokyo|Beergetarian|Smoke|Break/.test(t)?'Graphic':'slogan','Details':'None','Neckline':'Round Neck','Sleeves Type':'Regular','Style':'Casual'});
const ready=async f=>{const ok=await until(()=>{const D=f.contentDocument;return title(D)&&fi(D,'Style')&&+stk(D).split('/')[0]>0},45000);if(ok){let p='',c=0;for(let i=0;i<20&&c<4;i++){await W(1500);const q=[...f.contentDocument.querySelectorAll('.gc-image-upload')].map(vn).join()+f.contentDocument.querySelectorAll('.gc-image-item').length;c=q===p?c+1:0;p=q}}return ok};
const hook=X=>{if(X.__h)return;X.__h=1;const oc=X.HTMLInputElement.prototype.click;X.HTMLInputElement.prototype.click=function(){if(this.type==='file'){if(X.QF){const d=new X.DataTransfer();d.items.add(X.QF);X.QF=null;this.files=d.files;this.dispatchEvent(new X.Event('change',{bubbles:true}))}return}return oc.call(this)}};
const vrows=D=>[...D.querySelectorAll('.gc-image-upload')].map(u=>{let p=u;for(let i=0;i<5;i++){p=p.parentElement;if(!p)break;const x=p.querySelector('input:not([type=file])');if(x)return[x.value,u]}return['',u]}).filter(x=>/ (Classic|Oversized)$/.test(x[0]));
const vn=u=>u.querySelectorAll('.custom-sale-prop-image-item').length;
window.LOG=window.LOG||{};window.FIN=false;
// Remove a photo through its own component (the hover menu does not open in covered tabs).
const comp=el=>{const k=Object.keys(el).find(k=>/^__react(Fiber|Internal)/.test(k));let n=k&&el[k];while(n&&!(n.memoizedProps&&n.memoizedProps.onRemove))n=n.return;return n&&n.memoizedProps};
const drop=el=>{const p=comp(el);p.onRemove(p.itemIndex)};
const up=el=>/^(https?:)?\/\//.test((comp(el)||{}).src||'');   // true once Lazada has stored the photo (before that it is only a local preview)
const photos=async(f,fo,R,need)=>{const D=f.contentDocument,X=f.contentWindow;hook(X);
  const g=()=>D.querySelector('.gc-image-upload'),mi=()=>[...g().querySelectorAll('.gc-image-item')],n=()=>mi().length,files=[];for(const m of mains(fo))files.push(await gf(fo,m,X));
  // Lazada allows 8 photos: keep one old photo, add the new ones, then remove the old one
  const rm=async i=>{const c=n();drop(mi()[i<0?n()-1:i]);if(!await until(()=>n()===c-1,8000))throw 'del main';await W(300)};
  if(need.main){while(n()>1)await rm(-1);const old=n();for(let j=0;j<files.length;j++){if(!await until(()=>g().querySelector('.pb-upload-card'),10000))throw 'no card '+j;X.QF=files[j];g().querySelector('.pb-upload-card').click();if(!await until(()=>n()===old+j+1&&mi().every(up),90000))throw 'main '+j;await W(500)}
  if(old)await rm(0)}
  let ok=0;for(const[l]of vrows(D)){if(!need.vars.includes(l))continue;const u=()=>vrows(D).find(x=>x[0]===l)[1],vi=()=>[...u().querySelectorAll('.custom-sale-prop-image-item')];// The new photo is already there next to the old one: only remove the old one (Lazada refuses the same photo twice).
    let hit=-1;for(let i=0;i<vi().length;i++)if(await same(vi()[i],fo,colfile(l)))hit=i;
    if(hit>=0){for(let i=vi().length-1;i>=0;i--)if(i!==hit){const c=vn(u());drop(vi()[i]);if(!await until(()=>vn(u())===c-1,8000))throw 'delvar '+l;await W(300)}ok++;continue}
    const file=await gf(fo,colfile(l),X),o=vn(u());let b;if(!await until(()=>b=[...u().querySelectorAll('button')].find(b=>b.textContent.trim()==='Upload'),8000))throw 'no upload '+l;X.QF=file;b.click();
    if(!await until(()=>vn(u())===o+1&&vi().every(up),90000))throw 'var '+l;await W(400);
    for(let k=0;k<o;k++){drop(vi()[0]);if(!await until(()=>vn(u())===o-k,8000))throw 'delvar '+l;await W(300)}ok++}
  R.push('main '+n()+' vars '+ok)};
// Chrome pauses animation frames in tabs that are covered or in the background, and Lazada's hover menus wait for them: use a worker timer instead.
const wake=async f=>{let last;while(f.isConnected){const X=f.contentWindow;if(X&&X.document!==last){last=X.document;let r=0;X.requestAnimationFrame=cb=>{const x=X;W(16).then(()=>cb(x.performance.now()));return++r};X.cancelAnimationFrame=()=>{}}await W(20)}};
// Compare a draft's photos with the current files (48 px thumbnails): which ones are missing, doubled or different?
const sig=async src=>{const m=await createImageBitmap(await (await fetch(src)).blob()),c=document.createElement('canvas');c.width=c.height=48;const x=c.getContext('2d');x.drawImage(m,0,0,48,48);return x.getImageData(0,0,48,48).data};
const dif=(a,b)=>{let t=0;for(let i=0;i<a.length;i++)t+=Math.abs(a[i]-b[i]);return t/a.length};
const same=async(el,fo,n)=>{const p=comp(el);if(!p||!p.src)return false;return dif(await sig(p.src),await sig(B+SHOP+'/'+fo+'/'+n))<1.2};
const audit=async(D,fo)=>{await until(()=>vrows(D).length&&vrows(D).every(x=>vn(x[1])>0),20000);await W(500);   // colour photos arrive late
  const m=[...D.querySelector('.gc-image-upload').querySelectorAll('.gc-image-item')],ms=mains(fo),vars=[];let main=m.length!==ms.length;for(let i=0;i<ms.length&&!main;i++)main=!await same(m[i],fo,ms[i]);
  for(const[l,u]of vrows(D)){const v=[...u.querySelectorAll('.custom-sale-prop-image-item')];if(v.length!==1||!await same(v[0],fo,colfile(l)))vars.push(l)}return{main,vars,n:vrows(D).length}};
const good=(D,w)=>Object.keys(w).filter(n=>val(D,n).toLowerCase()!==w[n].toLowerCase()&&(prev(D,n)||'').toLowerCase()!==w[n].toLowerCase());
const state=async(D,fo,w)=>{const a=await audit(D,fo),o=good(D,w),s=stk(D),[x,y]=s.split('/');return{a,ok:!a.main&&!a.vars.length&&!o.length&&x===y,txt:'stock '+s+' main '+(a.main?'WRONG':'ok')+' vars '+(a.n-a.vars.length)+'/'+a.n+(o.length?' SPECS '+o.map(n=>n+':'+val(D,n)).join(','):'')}};
const frame=id=>{const f=document.createElement('iframe');f.style.cssText='width:1300px;height:900px;position:absolute;left:-5000px;top:0';f.src='/apps/product/publish?draftId='+id;document.body.append(f);wake(f);return f};
// Open a draft, check it, fix only what is wrong, Save Draft, then check a fresh copy.
window.one=async(id,fix=true)=>{let f=frame(id);const R=[];
  try{if(!await ready(f)){LOG[id]='noload';return}let D=f.contentDocument;const t=title(D),w=want(t),sku=inputs(D).find(v=>/^F00901\d{4}/.test(v)),fo=fold(sku.slice(8,10));R.push(fo);
    let s=await state(D,fo,w);if(s.ok||!fix){LOG[id]=(s.ok?'OK ':'BAD ')+fo+' '+s.txt;return}
    R.push('('+s.txt+')');
    // Specs first: changing one makes Lazada refresh the form, which puts the old photos back. Then the photos, checked in the form before saving.
    // Changing a spec can also cut the link between the colour photos and the size rows. So a draft with wrong colour photos gets only those
    // in this save, and its specs + product photos in the next round.
    const vo=s.a.vars.length>0;if(!vo){for(let k=0;k<4;k++)for(const n in w)await pick(f,n,w[n]);await W(6000)}
    // Lazada copies each new colour photo to its size rows slowly: saving before that is done stores the old photo, so wait 35 s after the swap.
    let a1=await audit(D,fo);if(vo)a1.main=false;for(let k=0;k<3&&(a1.main||a1.vars.length);k++){await photos(f,fo,R,a1);await W(35000);a1=await audit(D,fo);if(vo)a1.main=false}
    if(a1.main||a1.vars.length){LOG[id]='SKIP not saved '+R.join(' ')+' photos '+a1.main+' '+a1.vars.length;return}
    const bad=Object.keys(w).filter(n=>val(D,n).toLowerCase()!==w[n].toLowerCase()),[a,b]=stk(D).split('/');
    if((bad.length&&!vo)||a!==b){LOG[id]='SKIP not saved '+R.join(' ')+' '+bad.map(n=>n+':'+val(D,n)).join(',');return}
    // Save, then look at what was really sent: every new colour photo must be in it as often as the draft has rows for that colour.
    // If Lazada had not copied a photo to the size rows yet, wait and save again from the same form.
    const X=f.contentWindow;if(!X.__spy){X.__spy=1;const o=X.XMLHttpRequest.prototype.open,sd=X.XMLHttpRequest.prototype.send;
      X.XMLHttpRequest.prototype.open=function(m,u){this.__u=String(u);return o.apply(this,arguments)};
      X.XMLHttpRequest.prototype.send=function(b){if(/draft\.submit/.test(this.__u)){X.__sent=decodeURIComponent(String(b||''));this.addEventListener('load',()=>{X.__res=String(this.responseText)})}return sd.apply(this,arguments)}}
    const keys=()=>vrows(D).map(([l,u])=>comp(u.querySelector('.custom-sale-prop-image-item')).src.split('/').pop().split('.')[0].slice(0,24));
    let cnt=[],re=false;for(let k=0;k<6;k++){X.__sent=X.__res='';[...D.querySelectorAll('button')].find(x=>x.textContent.trim()==='Save Draft').click();
      re=await until(()=>X.__res,60000);cnt=keys().map(h=>X.__sent.split(h).length-1);if(re&&Math.min(...cnt)>1)break;await W(20000)}
    R.push('sent '+cnt.join());window.SENT=window.SENT||{};SENT[id]=cnt.join();
    await W(5000);f.remove();f=frame(id);
    if(!await ready(f)){LOG[id]='CHECK '+R.join(' ')+' saved '+re;return}
    s=await state(f.contentDocument,fo,w);LOG[id]=(s.ok?'OK ':'BAD ')+fo+' '+s.txt+' (fixed)'
  }catch(e){LOG[id]='ERR not saved '+R.join(' ')+' '+e}finally{f.remove()}};
window.run=async(ids,fix=true)=>{window.FIN=false;for(let k=0;k<(fix?4:1);k++)for(const id of ids)if(!/^OK/.test(LOG[id]||''))await one(id,fix);window.FIN=true};
