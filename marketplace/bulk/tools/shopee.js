// Shopee Attributes Tool > Unpublished items > Media Information: swap product, promotion and colour photos. Saving is done by hand with Save All.
// The list is virtual (about 8 rows exist at a time and get reused), so a row is always looked up by its SKU.
window.rows=()=>[...document.querySelectorAll('.media-list-item')];
window.Qi=s=>rows().find(x=>x.innerText.includes(s));
const grp=(it,re)=>[...it.querySelectorAll('.media-group')].find(x=>re.test(x.innerText.trim())),clk=e=>e.dispatchEvent(new MouseEvent('click',{bubbles:true})),loaded=m=>[...m.querySelectorAll('.shopee-image-manager__image')];
const put=(inp,f)=>{const d=new DataTransfer();d.items.add(f);inp.files=d.files;inp.dispatchEvent(new Event('change',{bubbles:true}))};
window.skuOf=r=>(r.innerText.match(/F009010[01]\d\d/)||[])[0];
window.swapMain=async(ix,fo)=>{const mg=()=>[...grp(Qi(ix),/^Product Images/).querySelectorAll('.shopee-image-manager')],files=[];for(const n of mains(fo))files.push(await gf(fo,n));
  for(const[k,fs]of[[0,files],[1,[files[0]]]]){for(let q=0;q<9;q++){const im=mg()[k].querySelector('.shopee-image-manager__icon--delete');if(!im)break;clk(im);await W(350)}
    for(let j=0;j<fs.length;j++){await until(()=>mg()[k].querySelector('input[type=file]'));put(mg()[k].querySelector('input[type=file]'),fs[j]);if(!await until(()=>loaded(mg()[k]).length===j+1&&/^http/.test(loaded(mg()[k])[j].src),30000))throw 'main '+k+j;await W(300)}}
  return'main '+loaded(mg()[0]).length+'/'+files.length+'+'+loaded(mg()[1]).length};
window.swapVars=async(ix,fo,re)=>{const col=()=>[...grp(Qi(ix),/^Colour/).querySelectorAll('.eds-image-manager__item')],labs=col().map(x=>x.querySelector('.explain-text').textContent.trim()),R=[];let ok=0;
  for(let c=0;c<labs.length;c++){if(!re.test(labs[c]))continue;const f=await gf(fo,colfile(labs[c])),T=()=>col()[c],o=T().querySelector('img');
    if(o){for(let a=0;a<4&&T().querySelectorAll('.tools-item').length<2;a++){for(const e of[T(),...T().querySelectorAll('*')])e.dispatchEvent(new MouseEvent('mouseenter'));T().querySelector('img').dispatchEvent(new MouseEvent('mouseover',{bubbles:true}));await W(400)}
      const b=T().querySelectorAll('.tools-item');if(b.length<2){R.push('notools '+labs[c]);continue}clk(b[1])}
    if(!await until(()=>T().querySelector('input[type=file]')&&!T().querySelector('img'),6000)){R.push('nodel '+labs[c]);continue}put(T().querySelector('input[type=file]'),f);
    if(await until(()=>/^http/.test(T().querySelector('img').src),30000))ok++;else R.push('FAIL '+labs[c]);await W(250)}
  return'vars '+ok+' tiles '+col().filter(x=>x.querySelector('img')).length+'/'+labs.length+' '+R.join(';')};
window.PL=[];window.PF=false;window.DONE={};
// opt.classicDone: folders whose main + classic photos are already right (only their oversized photos are swapped)
window.runShopee=async(opt={})=>{window.PF=false;let idle=0;rows()[0].scrollIntoView();await W(1500);
  while(idle<4){const s=rows().map(skuOf).find(x=>x&&!DONE[x]);
    if(!s){const L=rows().sort((a,b)=>a.getBoundingClientRect().top-b.getBoundingClientRect().top);L[L.length-1].scrollIntoView({block:'end'});await W(2500);idle++;continue}
    idle=0;let fo='';try{fo=fold(s.slice(8,10));const only=(opt.classicDone||[]).includes(fo)&&!/HW-1/.test(fo);Qi(s).scrollIntoView();await W(900);
      const a=only?'':await swapMain(s,fo);PL.push(fo+' '+a+' '+await swapVars(s,fo,only?/ Oversized$/:/./))}catch(e){PL.push('ERR '+s+' '+fo+' '+e)}DONE[s]=1}
  window.PF=true};
