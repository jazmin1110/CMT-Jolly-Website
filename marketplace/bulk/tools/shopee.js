// Shopee Attributes Tool > Unpublished items > Media Information: swap product, promotion and colour photos. Saving is done by hand with Save All.
window.Qi=i=>document.querySelectorAll('.media-list-item')[i];
const grp=(it,re)=>[...it.querySelectorAll('.media-group')].find(x=>re.test(x.innerText.trim())),clk=e=>e.dispatchEvent(new MouseEvent('click',{bubbles:true})),loaded=m=>[...m.querySelectorAll('.shopee-image-manager__image')];
const put=(inp,f)=>{const d=new DataTransfer();d.items.add(f);inp.files=d.files;inp.dispatchEvent(new Event('change',{bubbles:true}))};
window.skuOf=i=>(Qi(i).innerText.match(/F009010[01]\d\d/)||[])[0];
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
window.PL=[];window.PF=false;
window.runShopee=async(opt={})=>{for(let i=0;i<document.querySelectorAll('.media-list-item').length;i++){const s=skuOf(i);try{const fo=fold(s.slice(8,10)),hw=/HW-1/.test(fo);Qi(i).scrollIntoView();await W(700);const a=(opt.main||hw)?await swapMain(i,fo):'';PL.push(i+' '+fo+' '+a+' '+await swapVars(i,fo,opt.all?/./:/ Oversized$/))}catch(e){PL.push(i+' ERR '+s+' '+e)}}window.PF=true};
