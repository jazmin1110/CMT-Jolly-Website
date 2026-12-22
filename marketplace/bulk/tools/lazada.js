// Lazada drafts: set the specs, swap the product + colour photos, Save Draft, reload and check. Run from the Manage Products page.
const lab=x=>(x.querySelector('.next-formily-item-label-content')?.textContent||'').replace(/^\*/,'').replace(/KEY$/,'').trim();
const fi=(D,n)=>[...D.querySelectorAll('.catProp .next-formily-item')].find(x=>lab(x)===n);
const val=(D,n)=>{const it=fi(D,n);if(!it)return'';const s=it.querySelector('.next-select');return /auto-complete/.test(s.className)?it.querySelector('input').value:(it.querySelector('.next-select-values em')||{textContent:''}).textContent.trim()};
const prev=(D,n)=>((fi(D,n)?.innerText||'').match(/Previous:\s*(.+?)\s*(Apply|$)/s)||[])[1];   // value really saved when Lazada's AI shows its own suggestion
const pick=async(F,n,v)=>{const D=F.contentDocument,X=F.contentWindow;if(val(D,n).toLowerCase()===v.toLowerCase())return;const it=fi(D,n),s=it.querySelector('.next-select'),i=it.querySelector('input');i.focus();
  if(/auto-complete/.test(s.className)){Object.getOwnPropertyDescriptor(X.HTMLInputElement.prototype,'value').set.call(i,v);i.dispatchEvent(new X.Event('input',{bubbles:true}));i.dispatchEvent(new X.Event('change',{bubbles:true}))}else s.querySelector('.next-select-inner').click();
  let o;await until(()=>o=[...D.querySelectorAll('.next-menu-item')].filter(x=>x.offsetParent).find(x=>x.textContent.trim().toLowerCase()===v.toLowerCase()),4000);if(o)o.click();await W(400)};
const inputs=D=>[...D.querySelectorAll('input')].map(i=>i.value);
const stk=D=>{const v=inputs(D);const s=v.map((x,i)=>/^F009/.test(x)?v[i-1]:null).filter(x=>x!==null);return s.length+'/'+s.filter(x=>x==='10').length};
const title=D=>inputs(D).find(v=>/^Jolly/.test(v));
const want=t=>({'Clothing Material':'100% Cotton','Fit Type':/Hotpot/.test(t)?'Oversized':'Regular','Pattern':/Somebody To Love/.test(t)?'Heart':/Flamingo/.test(t)?'Flamingo':/Penguin|Koi|Hotpot|Tokyo|Beergetarian|Smoke|Break/.test(t)?'Graphic':'slogan','Details':'None','Neckline':'Round Neck','Sleeves Type':'Regular','Style':'Casual'});
const ready=async f=>{const ok=await until(()=>{const D=f.contentDocument;return title(D)&&fi(D,'Style')&&+stk(D).split('/')[0]>0},45000);if(ok)await W(6000);return ok};
const hook=X=>{if(X.__h)return;X.__h=1;const oc=X.HTMLInputElement.prototype.click;X.HTMLInputElement.prototype.click=function(){if(this.type==='file'){if(X.QF){const d=new X.DataTransfer();d.items.add(X.QF);X.QF=null;this.files=d.files;this.dispatchEvent(new X.Event('change',{bubbles:true}))}return}return oc.call(this)}};
const vrows=D=>[...D.querySelectorAll('.gc-image-upload')].map(u=>{let p=u;for(let i=0;i<5;i++){p=p.parentElement;if(!p)break;const x=p.querySelector('input:not([type=file])');if(x)return[x.value,u]}return['',u]}).filter(x=>/ (Classic|Oversized)$/.test(x[0]));
const vn=u=>u.querySelectorAll('.custom-sale-prop-image-item').length;
window.LOG={};window.FIN=false;
const photos=async(f,fo,R)=>{const D=f.contentDocument,X=f.contentWindow;hook(X);
  const g=()=>D.querySelector('.gc-image-upload'),n=()=>g().querySelectorAll('.gc-image-item').length,files=[];for(const m of mains(fo))files.push(await gf(fo,m,X));
  // Lazada allows 8 photos: keep one old photo, add the new ones, then remove the old one
  const rm=async()=>{const c=n();g().querySelector('.image-item-actions').querySelectorAll('button')[1].click();if(!await until(()=>n()===c-1,5000))throw 'del main';await W(250)};
  while(n()>1)await rm();const old=n();for(let j=0;j<files.length;j++){X.QF=files[j];g().querySelector('.pb-upload-card').click();if(!await until(()=>n()===old+j+1,25000))throw 'main '+j;await until(()=>!g().querySelector('.next-loading,.uploading'),8000);await W(900)}
  if(old)await rm();
  let ok=0;for(const[l]of vrows(D)){const u=()=>vrows(D).find(x=>x[0]===l)[1];const file=await gf(fo,colfile(l),X),o=vn(u());X.QF=file;[...u().querySelectorAll('button')].find(b=>b.textContent.trim()==='Upload').click();
    if(!await until(()=>vn(u())===o+1,25000))throw 'var '+l;await W(900);
    for(let k=0;k<o;k++){const im=u().querySelector('.custom-sale-prop-image-item');D.querySelectorAll('.next-overlay-wrapper .image-actions').forEach(a=>a.closest('.next-overlay-wrapper').setAttribute('data-old','1'));
      for(const e of[im,im.firstElementChild])for(const t of['mouseover','mousemove'])e.dispatchEvent(new X.MouseEvent(t,{bubbles:true,view:X}));
      let b;await until(()=>b=D.querySelector('.next-overlay-wrapper:not([data-old]) .image-actions .next-icon-ashbin'),4000);if(!b)throw 'nobin '+l;b.closest('button').click();
      if(!await until(()=>vn(u())===o-k,5000))throw 'delvar '+l;im.dispatchEvent(new X.MouseEvent('mouseout',{bubbles:true,view:X}));await W(500)}ok++}
  R.push('main '+n()+' vars '+ok)};
// Chrome pauses animation frames in tabs that are covered or in the background, and Lazada's hover menus wait for them: use a worker timer instead.
const wake=async f=>{let last;while(f.isConnected){const X=f.contentWindow;if(X&&X.document!==last){last=X.document;let r=0;X.requestAnimationFrame=cb=>{const x=X;W(16).then(()=>cb(x.performance.now()));return++r};X.cancelAnimationFrame=()=>{}}await W(20)}};
window.one=async(id,doPhotos=true)=>{const f=document.createElement('iframe');f.style.cssText='width:1300px;height:900px;position:absolute;left:-5000px;top:0';f.src='/apps/product/publish?draftId='+id;document.body.append(f);wake(f);const R=[];
  try{if(!await ready(f)){LOG[id]='noload';return}let D=f.contentDocument;const t=title(D),w=want(t),sku=inputs(D).find(v=>/^F00901\d{4}/.test(v)),fo=fold(sku.slice(8,10));R.push(fo,t.slice(6,24));
    if(doPhotos)await photos(f,fo,R);
    for(let k=0;k<2;k++)for(const n in w)await pick(f,n,w[n]);
    const bad=Object.keys(w).filter(n=>val(D,n).toLowerCase()!==w[n].toLowerCase());const st=stk(D),[a,b]=st.split('/');
    if(bad.length||a!==b){LOG[id]='SKIP not saved '+R.join(' ')+' '+st+' '+bad.map(n=>n+':'+val(D,n)).join(',');return}
    D.defaultView.__old=1;[...D.querySelectorAll('button')].find(x=>x.textContent.trim()==='Save Draft').click();
    const re=await until(()=>!f.contentWindow.__old,15000);if(!re||!await ready(f)){LOG[id]='CHECK '+R.join(' ')+' reload '+re;return}
    D=f.contentDocument;const v=vrows(D);const off=Object.keys(w).filter(n=>val(D,n).toLowerCase()!==w[n].toLowerCase()&&(prev(D,n)||'').toLowerCase()!==w[n].toLowerCase());
    LOG[id]='ok '+R.join(' ')+' stock '+stk(D)+' | after: main '+D.querySelector('.gc-image-upload').querySelectorAll('.gc-image-item').length+' vars '+v.filter(x=>vn(x[1])===1).length+'/'+v.length+(off.length?' OFF '+off.map(n=>n+':'+val(D,n)).join(','):'')
  }catch(e){LOG[id]='ERR not saved '+R.join(' ')+' '+e}finally{f.remove()}};
window.run=async ids=>{for(let k=0;k<3;k++)for(const id of ids){const m=/after: main \d+ vars (\d+)\/(\d+)$/.exec(LOG[id]||'');if(!m||m[1]!==m[2])await one(id)}window.FIN=true};
