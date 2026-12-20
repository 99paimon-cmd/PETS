'use strict';
const $=s=>document.querySelector(s),key='pets-health-diary-v1',pad=n=>String(n).padStart(2,'0'),date=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate()),today=()=>date(new Date()),parse=d=>new Date(d+'T12:00:00'),fmt=(d,opts={day:'numeric',month:'long'})=>parse(d).toLocaleDateString('ru-RU',opts),uid=()=>crypto.randomUUID?.()||Date.now()+Math.random().toString(36),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const kinds={cat:['🐱','Кошка'],dog:['🐶','Собака'],rabbit:['🐰','Кролик'],bird:['🐦','Птица'],hamster:['🐹','Грызун'],fish:['🐠','Рыбка'],other:['🐾','Другой питомец']};
const types={vax:{singular:'Прививка',plural:'Прививки',add:'Отметить прививку',title:'Название вакцины',detail:'Клиника / врач',field:'clinic',color:'vax'},med:{singular:'Лекарство',plural:'Лекарства',add:'Добавить лекарство',title:'Название лекарства',detail:'Дозировка',field:'dose',color:'med'},vet:{singular:'Визит к ветеринару',plural:'Ветеринар',add:'Отметить визит',title:'Причина визита',detail:'Клиника / врач',field:'clinic',color:'vet'}};
const glyphs={pets:'<circle cx="6" cy="8" r="2"/><circle cx="11" cy="4.5" r="2"/><circle cx="16" cy="6.5" r="2"/><circle cx="20" cy="11" r="2"/><path d="M5 17c0-3 4-7 7-7s7 4 7 7-3 4-7 2-7 1-7-2Z"/>',vax:'<path d="m18 2 4 4m-6 2 4-4M7 17l-3 3m-2 2 2-2m4-8 4 4m-6-2 8-8 4 4-8 8H6v-4Z"/>',med:'<path d="M4.6 19.4a6 6 0 0 1 0-8.5l6.3-6.3a6 6 0 0 1 8.5 8.5l-6.3 6.3a6 6 0 0 1-8.5 0ZM8 8l8 8"/>',vet:'<rect x="3" y="6" width="18" height="15" rx="3"/><path d="M9 6V3h6v3m-3 4v7m-3-3.5h6"/>'};
const ico=n=>'<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+glyphs[n]+'</svg>';
const navs=[['pets','Питомцы'],['vax','Прививки'],['med','Лекарства'],['vet','Ветеринар']];
let state={pets:[],events:[],medicines:[],selected:null};try{let x=JSON.parse(localStorage.getItem(key));if(x&&Array.isArray(x.pets)&&Array.isArray(x.events))state=x}catch{}
state.medicines=validMedicines(state.medicines)?state.medicines:[];
let day=today(),month=day.slice(0,7),yearView=false,year=Number(month.slice(0,4)),mode=null,timer;
const openedPets={vax:null,med:null,vet:null};
const openedPeriods={vax:null,med:null,vet:null};
const page=()=>{let p=location.hash.slice(1);return p==='settings'||navs.some(n=>n[0]===p)?p:'pets'};
const current=()=>Object.hasOwn(types,page())?state.pets.find(p=>p.id===openedPets[page()]):state.pets.find(p=>p.id===state.selected)||state.pets[0];
const events=(type=page())=>state.events.filter(e=>e.petId===current()?.id&&e.type===type);
const sorted=es=>es.slice().sort((a,b)=>b.date.localeCompare(a.date)||String(b.created||'').localeCompare(String(a.created||'')));
function monthTitle(value){let name=fmt(value+'-01',{month:'long'});return name.charAt(0).toUpperCase()+name.slice(1)+' '+value.slice(0,4)}
function defaultDayForYear(y){let now=today();return String(y)===now.slice(0,4)?now:String(y).padStart(4,'0')+'-01-01'}
function setPeriod(value,type=page()){day=value;month=value.slice(0,7);year=Number(month.slice(0,4));if(Object.hasOwn(types,type))openedPeriods[type]=value}
function restorePeriod(){const p=page();if(Object.hasOwn(types,p)){openedPets[p]=state.pets[0]?.id||null;setPeriod(today(),p)}else{day=today();month=day.slice(0,7);year=Number(month.slice(0,4))}}
function ensureCalendar(){const p=page();if(!Object.hasOwn(types,p)||!state.pets.length)return;if(!current()){openedPets[p]=state.pets[0].id;setPeriod(today(),p)}else if(!openedPeriods[p])setPeriod(today(),p)}
function go(p){yearView=false;if(location.hash==='#'+p){restorePeriod();render()}else location.hash=p}
function toast(msg){$('#toast').textContent=msg;$('#toast').classList.add('show');clearTimeout(timer);timer=setTimeout(()=>$('#toast').classList.remove('show'),2800)}
function save(){try{localStorage.setItem(key,JSON.stringify(state));return true}catch{toast('Не удалось сохранить данные. Сделайте резервную копию.');return false}}
const icon=p=>(kinds[p.kind]||kinds.other)[0],kind=p=>(kinds[p.kind]||kinds.other)[1],btn=(a,t,cl='primary')=>'<button class="'+cl+'" data-action="'+a+'">'+t+'</button>',head=(t,b='')=>'<div class="pagehead"><h1>'+t+'</h1>'+b+'</div>',addpet=btn('add-pet','＋ Питомец');
function nav(){document.querySelector('.settingsbtn')?.classList.toggle('active',page()==='settings');let h=navs.map(([p,t])=>'<button class="navitem '+(p===page()?'active':'')+'" data-nav="'+p+'" '+(p===page()?'aria-current="page"':'')+'><span class="navicon">'+ico(p)+'</span>'+t+'</button>').join('');$('#nav').innerHTML=h;$('#bottom').innerHTML=h}
function numword(n,forms){let x=n%100;return n+' '+forms[x>=11&&x<=14?2:n%10===1?0:[2,3,4].includes(n%10)?1:2]}
function age(p,asOf=today()){if(p.birthday){let b=parse(p.birthday),t=parse(asOf);if(!isNaN(b)&&b<=t){let m=(t.getFullYear()-b.getFullYear())*12+t.getMonth()-b.getMonth();if(t.getDate()<Math.min(b.getDate(),new Date(t.getFullYear(),t.getMonth()+1,0).getDate()))m--;m=Math.max(0,m);let y=Math.floor(m/12),mo=m%12;if(!m)return 'меньше месяца';return [y?numword(y,['год','года','лет']):'',mo?numword(mo,['месяц','месяца','месяцев']):''].filter(Boolean).join(' ')}}if((p.ageYears!==undefined&&p.ageYears!=='')||(p.ageMonths!==undefined&&p.ageMonths!=='')){let y=Number(p.ageYears||0),m=Number(p.ageMonths||0);return [y?numword(y,['год','года','лет']):'',m?numword(m,['месяц','месяца','месяцев']):''].filter(Boolean).join(' ')||'меньше месяца'}return 'Не указан'}
function empty(){return '<div class="card largeempty"><span class="avatar">'+ico('pets')+'</span><h2>Добавьте первого питомца</h2><p class="muted">Создайте карточку, чтобы вести календарь прививок, лекарств и визитов к ветеринару.</p>'+btn('add-pet','＋ Добавить питомца')+'</div>'}
// Photos are resized locally and stored with the pet record and its JSON backup.
function validPhoto(value){return typeof value==='string'&&value.length<=280000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(value)}
const clamp=(value,min,max,fallback)=>value===undefined||value===null||value===''||!Number.isFinite(Number(value))?fallback:Math.max(min,Math.min(max,Number(value)));
function cropValues(p){return {photoX:clamp(p?.photoX,0,100,50),photoY:clamp(p?.photoY,0,100,50),photoZoom:clamp(p?.photoZoom,1,3,1)}}
function cropStyle(p){const c=cropValues(p);return 'object-position:'+c.photoX+'% '+c.photoY+'%;transform-origin:'+c.photoX+'% '+c.photoY+'%;transform:scale('+c.photoZoom+')'}
function petAvatar(p){return validPhoto(p?.photo)?'<img class="pet-avatar-photo" src="'+esc(p.photo)+'" style="'+cropStyle(p)+'" draggable="false" alt="Фото '+esc(p.name||'питомца')+'">':icon(p||{kind:'other'})}
// Crop editing keeps the original photo and only changes its framing.
let photoCrop=null;
const cropPointers=new Map();
function cropFrame(){return $('#cropFrame')}
function applyCrop(){const image=$('#cropFrame img');if(image&&photoCrop)image.style.cssText=cropStyle(photoCrop)}
function openPhotoCrop(p,owner=null){
  if(!validPhoto(p?.photo)||$('#cropModal').open)return;
  photoCrop={...cropValues(p),photo:p.photo,name:p.name,owner,petId:p.id};
  cropPointers.clear();cropFrame().innerHTML=petAvatar(photoCrop);
  $('#cropModal').showModal();cropFrame().focus({preventScroll:true});
}
function finishPhotoCrop(apply){
  if(!photoCrop)return;
  const draft=photoCrop;
  if(apply){
    const values=cropValues(draft);
    if(draft.owner){if(mode===draft.owner){Object.assign(mode,values);refreshPhoto()}}
    else{const i=state.pets.findIndex(p=>p.id===draft.petId);if(i>=0){const previous=state.pets[i];state.pets[i]={...previous,...values};if(!save()){state.pets[i]=previous;return}render();toast('Фото сохранено')}}
  }
  photoCrop=null;cropPointers.clear();$('#cropModal').close();
}
function transformCrop(oldPoint,newPoint,ratio=1){
  const frame=cropFrame(),image=frame?.querySelector('img');
  if(!photoCrop||!image?.naturalWidth||!image.naturalHeight||!Number.isFinite(ratio)||ratio<=0)return;
  const w=frame.clientWidth,h=frame.clientHeight;if(!w||!h)return;
  const c=cropValues(photoCrop),cover=Math.max(w/image.naturalWidth,h/image.naturalHeight),zoom=clamp(c.photoZoom*ratio,1,3,1),scale=zoom/c.photoZoom;
  function position(size,base,prior,from,to){
    const oldOverflow=Math.max(0,base*c.photoZoom-size),newOverflow=Math.max(0,base*zoom-size);
    if(newOverflow<0.00001)return prior;
    const oldOffset=-oldOverflow*prior/100,newOffset=to-(from-oldOffset)*scale;
    return clamp(-newOffset/newOverflow*100,0,100,50);
  }
  photoCrop.photoX=position(w,image.naturalWidth*cover,c.photoX,oldPoint.x,newPoint.x);
  photoCrop.photoY=position(h,image.naturalHeight*cover,c.photoY,oldPoint.y,newPoint.y);
  photoCrop.photoZoom=zoom;applyCrop();
}
function cropPoint(e){const r=cropFrame().getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}}
function cropGesture(){
  const points=[...cropPointers.values()];if(!points.length)return null;
  if(points.length===1)return {...points[0],distance:0};
  const [a,b]=points;return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,distance:Math.hypot(a.x-b.x,a.y-b.y)};
}
function photoFields(p){return '<div class="pet-photo-editor"><button type="button" id="petPhotoPreview" class="avatar photo-preview" data-action="crop-photo" aria-label="'+(validPhoto(p?.photo)?'Редактировать фото':'Добавить фото')+'">'+petAvatar(p)+'</button><div class="photo-controls"><label>Фото питомца</label><input id="petPhotoInput" type="file" accept="image/*" hidden><button type="button" class="secondary" data-action="pick-photo" id="pickPhotoBtn">'+(validPhoto(p?.photo)?'Заменить фото':'Добавить фото')+'</button><button type="button" class="photo-remove" data-action="remove-photo" id="removePhotoBtn" '+(!validPhoto(p?.photo)?'hidden':'')+'>Удалить фото</button><small id="photoStatus" class="muted" role="status"></small></div></div>'}
function refreshPhoto(){
  if(mode?.kind!=='pet')return;
  const preview=$('#petPhotoPreview'),pick=$('#pickPhotoBtn'),remove=$('#removePhotoBtn');
  if(!preview||!pick||!remove)return;
  preview.innerHTML=petAvatar({...mode,kind:$('#form').elements.kind?.value||'other'});
  preview.setAttribute('aria-label',validPhoto(mode.photo)?'Редактировать фото':'Добавить фото');
  preview.disabled=!!mode.photoLoading;
  pick.textContent=validPhoto(mode.photo)?'Заменить фото':'Добавить фото';
  remove.hidden=!validPhoto(mode.photo);
  let submit=$('#modalActions button[type="submit"]');if(submit)submit.disabled=!!mode.photoLoading;
}
function resizePhoto(file){
  return new Promise((resolve,reject)=>{
    if(!file||file.size>30*1024*1024||file.type==='image/svg+xml'){reject(new Error('Invalid image'));return}
    const url=URL.createObjectURL(file),img=new Image();
    img.onload=()=>{
      try{
        const canvas=document.createElement('canvas'),scale=Math.min(1,512/Math.max(img.naturalWidth,img.naturalHeight));
        canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
        const context=canvas.getContext('2d',{alpha:false});context.fillStyle='#e8dfd4';context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(img,0,0,canvas.width,canvas.height);
        let value=canvas.toDataURL('image/jpeg',.78);
        if(value.length>220000)value=canvas.toDataURL('image/jpeg',.58);
        if(!validPhoto(value))throw new Error('Photo too large');
        resolve(value);
      }catch(err){reject(err)}finally{URL.revokeObjectURL(url)}
    };
    img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('Cannot open image'))};
    img.src=url;
  });
}
async function loadPhoto(file){
  if(!file||mode?.kind!=='pet')return;
  const owner=mode,token=(owner.photoToken||0)+1;owner.photoToken=token;owner.photoLoading=true;
  $('#photoStatus').textContent='Подготовка фото…';refreshPhoto();
  try{const photo=await resizePhoto(file);if(mode!==owner||owner.photoToken!==token)return;owner.photo=photo;Object.assign(owner,cropValues({}));$('#photoStatus').textContent='Фото готово к сохранению.'}
  catch{if(mode===owner&&owner.photoToken===token)$('#photoStatus').textContent='Не удалось открыть фото. Выберите JPG или PNG размером до 30 МБ.'}
  finally{if(mode===owner&&owner.photoToken===token){owner.photoLoading=false;refreshPhoto();if(validPhoto(owner.photo)&&$('#photoStatus').textContent==='Фото готово к сохранению.')openPhotoCrop(owner,owner)}}
}
function sterilizationLabel(p){return p.sterilization==='yes'?'Проведена':p.sterilization==='no'?'Не проведена':'Не указано'}
function sterilizationFields(p){
  let status=p?.sterilization||'unknown';
  return '<label>Стерилизация<select name="sterilization">'+[['unknown','Не указано'],['yes','Проведена'],['no','Не проведена']].map(([value,label])=>'<option value="'+value+'" '+(status===value?'selected':'')+'>'+label+'</option>').join('')+'</select></label><div id="sterilizationDateField">'+field('Дата стерилизации (если известна)','sterilizationDate',p?.sterilizationDate,'type="date" max="'+today()+'"')+'</div>';
}
function updateSterilization(){
  let status=$('#form').elements.sterilization, dateField=$('#form').elements.sterilizationDate, wrap=$('#sterilizationDateField');
  if(!status||!dateField||!wrap)return;
  wrap.hidden=status.value!=='yes';
  dateField.disabled=wrap.hidden;
}
function pets(){return head('Питомцы',state.pets.length?addpet:'')+(state.pets.length?'<div class="petlist">'+state.pets.map(p=>'<article class="card petcard"><div class="profile"><button type="button" class="avatar pet-photo-button" data-pet-photo="'+esc(p.id)+'" aria-label="'+(validPhoto(p.photo)?'Редактировать фото ':'Добавить фото ')+esc(p.name)+'">'+petAvatar(p)+'</button><div class="info"><h2>'+esc(p.name)+'</h2><small>'+esc(kind(p))+(p.breed?' · '+esc(p.breed):'')+'</small></div></div><div class="petfacts"><div><span class="muted">Дата рождения</span><strong>'+(p.birthday?esc(fmt(p.birthday,{day:'numeric',month:'long',year:'numeric'})):'Не указана')+'</strong></div><div><span class="muted">Возраст</span><strong>'+esc(age(p))+'</strong></div><div><span class="muted">Стерилизация</span><strong>'+esc(sterilizationLabel(p))+'</strong></div>'+(p.sterilization==='yes'?'<div><span class="muted">Дата стерилизации</span><strong>'+(p.sterilizationDate?esc(fmt(p.sterilizationDate,{day:'numeric',month:'long',year:'numeric'})):'Не указана')+'</strong></div>':'')+'</div>'+(p.note?'<p class="muted petnote">'+esc(p.note)+'</p>':'')+'<div class="actions"><button class="secondary" data-edit-pet="'+esc(p.id)+'">Редактировать</button></div></article>').join('')+'</div>':empty())}
function petSelect(type){
  return '<div class="petnamegrid" role="group" aria-label="Выберите питомца">'+state.pets.map(p=>{
    const active=openedPets[type]===p.id;
    return '<button type="button" class="petnamecell '+(active?'active':'')+'" data-select-pet="'+esc(p.id)+'" aria-expanded="'+active+'" aria-controls="pet-calendar-panel" title="'+esc(p.name)+'">'+esc(p.name)+'</button>';
  }).join('')+'</div>';
}
function yearSelect(type){
  let pet=current(),now=Number(today().slice(0,4)),chosen=openedPeriods[type]?.slice(0,4)||'';
  let known=events(type).map(e=>Number(e.date.slice(0,4))).filter(Number.isFinite);
  if(pet?.birthday)known.push(Number(pet.birthday.slice(0,4)));
  if(chosen)known.push(Number(chosen));
  let min=Math.max(1,Math.min(now-20,...known)),max=Math.min(9999,Math.max(now+5,...known));
  let options='';
  for(let y=min;y<=max;y++){let value=String(y).padStart(4,'0');options+='<option value="'+value+'" '+(chosen===value?'selected':'')+'>'+y+'</option>'}
  return '<div class="card yearpicker"><label for="yearSelect">Год</label><select id="yearSelect" aria-label="Выберите год"><option value="" '+(!chosen?'selected':'')+' disabled>Выберите год</option>'+options+'</select></div>';
}
function monthPicker(){
  const y=month.slice(0,4);
  return '<select class="monthpicker" id="monthSelect" aria-label="Выберите месяц">'+Array.from({length:12},(_,i)=>{let value=y+'-'+pad(i+1);return '<option value="'+value+'" '+(value===month?'selected':'')+'>'+esc(monthTitle(value))+'</option>'}).join('')+'</select>';
}
function validColor(value){return typeof value==='string'&&/^#[0-9a-f]{6}$/i.test(value)}
function validMedicines(value){return Array.isArray(value)&&value.every(m=>m&&typeof m.id==='string'&&typeof m.name==='string'&&m.name.trim()&&validColor(m.color))&&new Set(value.map(m=>m.id)).size===value.length}
const medName=value=>String(value??'').trim().toLocaleLowerCase('ru-RU');
const defaultMedColor='#57454a';
const medPalette=['#9BAE80','#B9A1A3','#D9B78C','#8FABC8','#B298C6','#C98078','#73B3A9','#D2C878'];
function findMedicine(e){return state.medicines.find(m=>m.id===e?.medicineId)||(!e?.medicineId?state.medicines.find(m=>medName(m.name)===medName(e?.title)):null)}
function medicineColor(e){return findMedicine(e)?.color||(validColor(e?.medicineColor)?e.medicineColor:defaultMedColor)}
function colorInk(c){const rgb=c.slice(1).match(/../g).map(x=>parseInt(x,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]>.179?'#211b1b':'#ffffff'}
function medDayStyle(xs){const colors=[...new Set(xs.map(medicineColor))];const bg=colors.length===1?colors[0]:'linear-gradient(90deg,'+colors.map((c,i)=>c+' '+(100*i/colors.length)+'% '+(100*(i+1)/colors.length)+'%').join(',')+')';return '--day-med-bg:'+bg+';--day-med-ink:'+(colors.length===1?colorInk(colors[0]):'#211b1b')+(colors.length>1?';--day-med-label:#f5eee7':'')}
function medicineCatalog(){return '<section class="card medicine-catalog"><div class="cardhead"><h2>Список лекарств</h2><button class="secondary" data-action="add-medicine">＋ Лекарство</button></div>'+(state.medicines.length?'<div class="medicine-grid">'+state.medicines.map(m=>'<button class="medicine-cell" data-edit-medicine="'+esc(m.id)+'" title="Редактировать '+esc(m.name)+'"><i class="medicine-swatch" style="--medicine-color:'+m.color+'"></i><span>'+esc(m.name)+'</span><span class="medicine-edit" aria-hidden="true">›</span></button>').join('')+'</div>':'<p class="muted">Добавьте лекарство и выберите цвет для календаря.</p>')+'</section>'}
function calendarActions(){return '<div class="calendar-actions"><button type="button" class="calendar-toggle" data-action="today">Сегодня</button><button type="button" class="calendar-toggle '+(yearView?'active':'')+'" data-action="year-view" aria-pressed="'+yearView+'">Год</button></div>'}
function calendarYearMonth(type,ym,byDate){
  const first=parse(ym+'-01'),n=new Date(first.getFullYear(),first.getMonth()+1,0).getDate(),start=(first.getDay()+6)%7;
  const dates=Array.from({length:n},(_,i)=>ym+'-'+pad(i+1));
  const recent=dates.filter(dt=>byDate.has(dt)).at(-1);
  let name=fmt(ym+'-01',{month:'long'});name=name.charAt(0).toUpperCase()+name.slice(1);
  const weekdays=['П','В','С','Ч','П','С','В'].map(x=>'<span class="mini-weekday">'+x+'</span>').join('');
  const blanks='<span class="mini-blank" aria-hidden="true"></span>'.repeat(start);
  const cells=dates.map((dt,i)=>{const xs=byDate.get(dt)||[];return '<span class="mini-day '+(xs.length?'mini-record '+type+(type==='med'?' med-colored ':' '):'')+(dt===today()?'mini-today':'')+'" '+(xs.length?(type==='med'?'style="'+medDayStyle(xs)+'" ':'')+'title="'+esc(fmt(dt)+': '+xs.map(e=>e.title||types[type].singular).join(', '))+'"':'')+'><span>'+(i+1)+'</span></span>'}).join('');
  return '<button type="button" class="med-year-month" data-yearmonth="'+ym+'" data-month-day="'+(recent||ym+'-01')+'" aria-label="'+esc(name+(recent?', '+(type==='med'?'последний приём ':'последняя запись ')+fmt(recent):', записей нет'))+'"><strong>'+esc(name)+'</strong><div class="mini-calendar">'+weekdays+blanks+cells+'</div></button>';
}
function lastMedicineRecords(es){
  const latest=new Map();
  for(const e of sorted(es)){const m=findMedicine(e),id=m?.id||e.medicineId||'name:'+medName(e.title);if(!latest.has(id))latest.set(id,e)}
  if(!latest.size)return '<section class="card"><h2>Последний приём за год</h2><p class="muted" style="margin-top:8px">В этом году записей нет.</p></section>';
  return '<section class="card"><div class="cardhead"><h2>Последний приём за год</h2></div><div class="last-med-list">'+[...latest.values()].map(e=>'<button type="button" class="last-med-row" data-yearmonth="'+e.date.slice(0,7)+'" data-month-day="'+e.date+'"><i class="medicine-swatch" style="--medicine-color:'+medicineColor(e)+'"></i><strong>'+esc(findMedicine(e)?.name||e.title||'Лекарство')+'</strong><span>'+esc(fmt(e.date,{day:'numeric',month:'long'}))+'</span></button>').join('')+'</div></section>';
}
function calendarYear(type){
  const y=String(year).padStart(4,'0'),es=events(type).filter(e=>e.date.startsWith(y+'-')),byDate=new Map();
  for(const e of es){if(!byDate.has(e.date))byDate.set(e.date,[]);byDate.get(e.date).push(e)}
  return '<section class="card calendarcard med-year-card"><div class="cardhead"><h2>Календарь</h2>'+calendarActions()+'</div><div class="period"><button type="button" class="ghost" data-action="prev-year" aria-label="Предыдущий год">‹</button><strong>'+year+'</strong><button type="button" class="ghost" data-action="next-year" aria-label="Следующий год">›</button></div><div class="med-year-grid">'+Array.from({length:12},(_,i)=>calendarYearMonth(type,y+'-'+pad(i+1),byDate)).join('')+'</div></section>'+(type==='med'?lastMedicineRecords(es):type==='vax'?yearStats():vetYearSummary(es));
}
function vetYearSummary(es){return '<section class="card"><div class="cardhead"><h2>Визиты за год</h2><span class="summarycount">'+es.length+'</span></div>'+(es.length?sorted(es).map(e=>record(e,true)).join(''):'<div class="empty">За этот год посещений ветеринара не отмечено.</div>')+'</section>'}
function calendar(type){let t=types[type],d=parse(month+'-01'),n=new Date(d.getFullYear(),d.getMonth()+1,0).getDate(),start=(d.getDay()+6)%7,es=events(type),cells=['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map(x=>'<div class="weekday">'+x+'</div>').join('')+'<div class="day out"></div>'.repeat(start);for(let i=1;i<=n;i++){let dt=month+'-'+pad(i),xs=es.filter(e=>e.date===dt);cells+='<button class="day '+(dt===day?'selected ':'')+(dt===today()?'today ':'')+(xs.length?'has-record '+type+(type==='med'?' med-colored':''):'')+'" '+(type==='med'&&xs.length?'style="'+medDayStyle(xs)+'" ':'')+'data-day="'+dt+'" aria-label="'+esc(fmt(dt)+', записей: '+xs.length)+'" aria-pressed="'+(dt===day)+'"><span class="num">'+i+'</span>'+(xs.length?'<span class="eventmark '+t.color+'">'+ico(type)+(xs.length>1?'<span>'+xs.length+'</span>':'')+'</span>':'')+'</button>'}return '<section class="card calendarcard"><div class="cardhead"><h2>Календарь</h2>'+calendarActions()+'</div><div class="period"><button class="ghost" data-action="prev" aria-label="Предыдущий месяц">‹</button>'+monthPicker()+'<button class="ghost" data-action="next" aria-label="Следующий месяц">›</button></div><div class="calendar">'+cells+'</div><div class="legend"><span><i class="legend-'+type+'"></i>'+(type==='vax'?'День прививки':type==='med'?'Лекарство без выбранного цвета':'Посещение ветеринара')+'</span></div></section>'}
function record(e,withDate=false){let t=types[e.type];return '<button class="record recordclick" data-event="'+esc(e.id)+'"><span class="tile eventmark '+t.color+'" '+(e.type==='med'?'style="--medicine-color:'+medicineColor(e)+';--medicine-ink:'+colorInk(medicineColor(e))+'"':'')+'>'+ico(e.type)+'</span><span class="info"><strong>'+esc(e.title||t.singular)+'</strong><small>'+[withDate?fmt(e.date,{day:'numeric',month:'long',year:'numeric'}):'',e[t.field]].filter(Boolean).map(esc).join(' · ')+'</small>'+(e.note?'<p>'+esc(e.note)+'</p>':'')+'</span><span class="muted">›</span></button>'}
function dayCard(type){let t=types[type],es=sorted(events(type).filter(e=>e.date===day));return '<section class="card"><div class="dayhead"><h2>'+esc(fmt(day))+'</h2><span class="muted">'+(day===today()?'Сегодня':'')+'</span></div><div class="actions" style="margin:15px 0">'+btn('add-event','＋ '+t.add)+'</div>'+(es.length?es.map(e=>record(e)).join(''):'<div class="empty sm"><strong>Нет записей</strong>Выберите день и добавьте запись.</div>')+'</section>'}
function monthSummary(type){let es=sorted(events(type).filter(e=>e.date.startsWith(month)));return '<section class="card"><div class="cardhead"><h2>Записи за месяц</h2><span class="summarycount">'+es.length+'</span></div>'+(es.length?es.map(e=>record(e,true)).join(''):'<div class="empty sm">За этот месяц записей нет.</div>')+'</section>'}
function yearStats(){let es=events('vax').filter(e=>e.date.startsWith(String(year)+'-')),counts=Array.from({length:12},(_,i)=>es.filter(e=>e.date.startsWith(year+'-'+pad(i+1))).length),max=Math.max(1,...counts);return '<section class="card"><div class="cardhead"><h2>Статистика за '+year+' год</h2></div><div class="metrics yearlymetrics"><div class="metric hero"><span class="label">Прививок за год</span><strong>'+es.length+'</strong></div><div class="metric"><span class="label">Дней с прививками</span><strong>'+new Set(es.map(e=>e.date)).size+'</strong></div></div><div class="yeargrid">'+counts.map((n,i)=>'<button class="monthlink" data-yearmonth="'+year+'-'+pad(i+1)+'"><strong>'+esc(fmt(year+'-'+pad(i+1)+'-01',{month:'long'}))+'</strong><div class="yearbar"><span style="width:'+(100*n/max)+'%"></span></div><small>'+numword(n,['прививка','прививки','прививок'])+'</small></button>').join('')+'</div></section><section class="card"><div class="cardhead"><h2>Прививки за '+year+' год</h2></div>'+(es.length?sorted(es).map(e=>record(e,true)).join(''):'<div class="empty">За этот год прививок не отмечено.</div>')+'</section>'}
function section(type){
  let t=types[type];
  const catalog=type==='med'?medicineCatalog():'';
  if(!state.pets.length)return head(t.plural)+catalog+empty();
  let grid=petSelect(type);
  if(!current())return head(t.plural)+grid+catalog+'<div id="pet-calendar-panel" class="card empty select-prompt">Выберите питомца, чтобы открыть календарь.</div>';
  return head(t.plural)+grid+catalog+'<div id="pet-calendar-panel">'+yearSelect(type)+(openedPeriods[type]?'':'<div class="card empty select-prompt">Выберите год, чтобы открыть календарь.</div>')+(openedPeriods[type]?(yearView?calendarYear(type):'<div class="overviewgrid">'+calendar(type)+'<div class="details">'+dayCard(type)+monthSummary(type)+'</div></div>'):'')+'</div>';
}
function settings(){return head('Настройки')+'<div class="card settings"><h2>Резервная копия</h2><div class="settingrow"><div class="info"><strong>Экспорт данных</strong><small>Сохранить питомцев и записи в JSON-файл.</small></div>'+btn('export','Скачать','secondary')+'</div><div class="settingrow"><div class="info"><strong>Импорт данных</strong><small>Восстановить данные с заменой текущих.</small></div>'+btn('import','Загрузить','secondary')+'</div></div><div class="card"><h2>Хранение данных</h2><p class="muted" style="margin-top:8px">Данные сохраняются в браузере на этом устройстве. Для переноса используйте резервную копию. Чтобы добавить PETS на домашний экран, откройте меню браузера и выберите установку приложения или «На экран Домой».</p></div>'}
function render(){ensureCalendar();nav();$('#today').textContent=fmt(today(),{weekday:'long',day:'numeric',month:'long',year:'numeric'});$('#view').innerHTML=page()==='pets'?pets():page()==='settings'?settings():section(page())}
const field=(label,name,val='',opts='')=>'<label>'+label+'<input name="'+name+'" value="'+esc(val)+'" '+opts+'></label>',ta=(label,name,val='')=>'<label>'+label+'<textarea name="'+name+'" rows="3" maxlength="2000">'+esc(val)+'</textarea></label>';
function modal(title,body,act,m){mode=m;$('#modalTitle').textContent=title;$('#modalBody').innerHTML=body;$('#modalActions').innerHTML=act+'<button class="primary" type="submit">Сохранить</button>';if(!$('#modal').open)$('#modal').showModal()}
function updateAge(){let b=$('#form').elements.birthday,manual=$('#manualAge'),auto=$('#autoAge');if(!b||!manual||!auto)return;manual.hidden=!!b.value;auto.hidden=!b.value;manual.querySelectorAll('input').forEach(i=>i.disabled=!!b.value);auto.textContent=b.value?'Возраст: '+age({birthday:b.value}):''}
function editPet(p){modal(p?'Редактировать питомца':'Новый питомец',photoFields(p)+field('Имя питомца','name',p?.name,'required maxlength="60" placeholder="Например, Луна"')+field('Дата рождения (если известна)','birthday',p?.birthday,'type="date" max="'+today()+'"')+'<p class="autoage" id="autoAge" hidden></p><div id="manualAge"><label>Возраст, если дата рождения неизвестна</label><div class="agefields">'+field('Лет','ageYears',p?.ageYears,'type="number" min="0" max="200" step="1" placeholder="0"')+field('Месяцев','ageMonths',p?.ageMonths,'type="number" min="0" max="11" step="1" placeholder="0"')+'</div></div><label>Вид питомца<select name="kind">'+Object.entries(kinds).map(([v,[emoji,n]])=>'<option value="'+v+'" '+(v===(p?.kind||'cat')?'selected':'')+'>'+emoji+' '+n+'</option>').join('')+'</select></label>'+field('Порода (необязательно)','breed',p?.breed,'maxlength="100"')+sterilizationFields(p)+ta('Заметка (необязательно)','note',p?.note),p?'<button type="button" class="danger" data-delete-pet="'+esc(p.id)+'">Удалить</button>':'',{kind:'pet',id:p?.id,photo:validPhoto(p?.photo)?p.photo:'',...cropValues(p),photoLoading:false});updateAge();updateSterilization()}
function editMedicine(m){const color=m?.color||medPalette[state.medicines.length%medPalette.length];modal(m?'Редактировать лекарство':'Новое лекарство',field('Название лекарства','name',m?.name,'required maxlength="150"')+'<label>Цвет в календаре<input type="color" name="color" id="medicineColor" value="'+color+'"></label><div class="medicine-palette" role="group" aria-label="Готовые цвета">'+medPalette.map(c=>'<button type="button" class="medicine-color-option" style="--medicine-color:'+c+'" data-medicine-color="'+c+'" aria-label="Цвет '+c+'" aria-pressed="'+(c.toLowerCase()===color.toLowerCase())+'"></button>').join('')+'</div>',m?'<button type="button" class="danger" data-delete-medicine="'+esc(m.id)+'">Удалить из списка</button>':'',{kind:'medicine',id:m?.id})}
function medEventFields(e){const picked=findMedicine(e);return (state.medicines.length?'<label>Лекарство из списка<select name="medicineId" id="medicineSelect"><option value="">Ввести название вручную</option>'+state.medicines.map(m=>'<option value="'+esc(m.id)+'" '+(m.id===picked?.id?'selected':'')+'>'+esc(m.name)+'</option>').join('')+'</select></label>':'')+'<div id="manualMedicine" '+(picked?'hidden':'')+'>'+field('Название лекарства','title',e?.title,'maxlength="150" '+(picked?'disabled':'required'))+'</div>'}
function updateMedicineSelect(){const select=$('#medicineSelect'),wrap=$('#manualMedicine'),title=$('#form').elements.title;if(!select||!wrap||!title)return;wrap.hidden=!!select.value;title.disabled=!!select.value;title.required=!select.value}
function editEvent(type,e){let t=types[type];if(!current()||!t)return;modal(e?.id?'Редактировать запись':t.add,'<label>Питомец<select name="petId">'+state.pets.map(p=>'<option value="'+esc(p.id)+'" '+(p.id===(e?.petId||current()?.id)?'selected':'')+'>'+esc(p.name)+'</option>').join('')+'</select></label>'+field('Дата','date',e?.date||day,'type="date" required')+(type==='med'?medEventFields(e):field(t.title+' (необязательно)','title',e?.title,'maxlength="150"'))+field(t.detail+' (необязательно)',t.field,e?.[t.field],'maxlength="150"')+ta('Заметка','note',e?.note),e?.id?'<button type="button" class="danger" data-delete-event="'+esc(e.id)+'">Удалить</button>':'',{kind:'event',id:e?.id,type,original:e})}
function close(){$('#modal').close();mode=null}
function action(a){if(a==='crop-done'){finishPhotoCrop(true);return}if(a==='crop-cancel'){finishPhotoCrop(false);return}if(a==='crop-photo'){if(mode?.kind==='pet'&&!mode.photoLoading){if(validPhoto(mode.photo))openPhotoCrop(mode,mode);else $('#petPhotoInput').click()}return}if(a==='pick-photo'){if(mode?.kind==='pet')$('#petPhotoInput').click();return}if(a==='remove-photo'){if(mode?.kind==='pet'){mode.photoToken=(mode.photoToken||0)+1;mode.photo='';Object.assign(mode,cropValues({}));mode.photoLoading=false;$('#petPhotoInput').value='';$('#photoStatus').textContent='';refreshPhoto()}return}if(a==='add-medicine')editMedicine();else if(a==='add-pet')editPet();else if(a==='add-event')editEvent(page());else if(a==='close')close();else if(a==='today'){yearView=false;setPeriod(today());render()}else if(a==='month-view'){yearView=false;render()}else if(a==='year-view'){year=Number(month.slice(0,4));yearView=true;render()}else if(a==='prev-year'||a==='next-year'){let y=year+(a==='prev-year'?-1:1);if(y>=1&&y<=9999)setPeriod(defaultDayForYear(y));render()}else if(a==='prev'||a==='next'){let d=parse(month+'-01');d.setMonth(d.getMonth()+(a==='prev'?-1:1));setPeriod(date(d).slice(0,7)+'-01');render()}else if(a==='export'){let u=URL.createObjectURL(new Blob([JSON.stringify({version:3,...state},null,2)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download='PETS-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}else if(a==='import')$('#importfile').click()}
document.addEventListener('click',e=>{let b=e.target.closest('button');if(!b)return;let d=b.dataset;if(d.nav){go(d.nav);return}if(d.action){action(d.action);return}if(d.selectPet&&Object.hasOwn(types,page())){const type=page();if(!state.pets.some(p=>p.id===d.selectPet))return;openedPets[type]=d.selectPet;state.selected=d.selectPet;setPeriod(today(),type);save();yearView=false;render();return}if(d.editMedicine){const m=state.medicines.find(x=>x.id===d.editMedicine);if(m)editMedicine(m);return}if(d.medicineColor&&validColor(d.medicineColor)){const input=$('#medicineColor');if(input){input.value=d.medicineColor;updateColorPalette(input.value)}return}if(d.deleteMedicine){const m=state.medicines.find(x=>x.id===d.deleteMedicine);if(m&&confirm('Удалить лекарство из списка? Записи в календаре сохранятся.')){const previous=state;state={...state,medicines:state.medicines.filter(x=>x.id!==m.id),events:state.events.map(ev=>ev.type==='med'&&findMedicine(ev)?.id===m.id?{...ev,medicineId:m.id,medicineColor:m.color}:ev)};if(!save()){state=previous;return}close();toast('Лекарство удалено из списка');render()}return}if(d.petPhoto){const p=state.pets.find(x=>x.id===d.petPhoto);if(p){if(validPhoto(p.photo))openPhotoCrop(p);else{editPet(p);$('#petPhotoInput').click()}}return}if(d.editPet){editPet(state.pets.find(p=>p.id===d.editPet));return}if(d.day){setPeriod(d.day);render();return}if(d.yearmonth){setPeriod(d.monthDay||d.yearmonth+'-01');yearView=false;render();return}if(d.event){let ev=state.events.find(x=>x.id===d.event);if(ev)editEvent(ev.type,ev);return}if(d.deletePet&&confirm('Удалить питомца и все его записи?')){state.pets=state.pets.filter(p=>p.id!==d.deletePet);state.events=state.events.filter(e=>e.petId!==d.deletePet);if(state.selected===d.deletePet)state.selected=state.pets[0]?.id||null;for(const type of Object.keys(openedPets)){if(openedPets[type]===d.deletePet){openedPets[type]=null;openedPeriods[type]=null}}close();if(save())toast('Питомец удалён');render()}if(d.deleteEvent&&confirm('Удалить эту запись?')){state.events=state.events.filter(e=>e.id!==d.deleteEvent);close();if(save())toast('Запись удалена');render()}});
$('#form').addEventListener('submit',e=>{e.preventDefault();if(!mode)return;let data=Object.fromEntries(new FormData(e.target));for(let k in data)data[k]=String(data[k]).trim();if(mode.kind==='medicine'){if(!data.name||!validColor(data.color))return;if(state.medicines.some(m=>m.id!==mode.id&&medName(m.name)===medName(data.name))){toast('Лекарство с таким названием уже есть');return}const m={id:mode.id||uid(),name:data.name,color:data.color},old=state.medicines.find(x=>x.id===m.id),previous=state;state={...state,medicines:old?state.medicines.map(x=>x.id===m.id?m:x):[...state.medicines,m],events:state.events.map(ev=>ev.type==='med'&&(ev.medicineId===m.id||(!ev.medicineId&&[medName(m.name),medName(old?.name)].includes(medName(ev.title))&&medName(ev.title)))?{...ev,title:m.name,medicineId:m.id,medicineColor:m.color}:ev)};if(!save()){state=previous;return}close();toast('Лекарство сохранено');render();return}if(mode.kind==='pet'){if(!data.name||mode.photoLoading)return;if(data.sterilization!=='yes')data.sterilizationDate='';let p={...data,photo:validPhoto(mode.photo)?mode.photo:'',...cropValues(mode),id:mode.id||uid()},i=state.pets.findIndex(x=>x.id===p.id),previousPets=state.pets.slice(),previousSelected=state.selected;if(i<0){state.pets.push(p);state.selected=p.id}else state.pets[i]=p;if(!save()){state.pets=previousPets;state.selected=previousSelected;return}close();toast('Карточка сохранена');render() }else{if(mode.type==='med'){const m=state.medicines.find(x=>x.id===data.medicineId)||state.medicines.find(x=>medName(x.name)===medName(data.title));if(m){data.title=m.name;data.medicineId=m.id;data.medicineColor=m.color}else if(mode.original&&medName(mode.original.title)===medName(data.title)){data.medicineId=mode.original.medicineId||'';data.medicineColor=medicineColor(mode.original)}else{delete data.medicineId;delete data.medicineColor}}let ev={...data,id:mode.id||uid(),type:mode.type,created:new Date().toISOString()},i=state.events.findIndex(x=>x.id===ev.id);if(!state.pets.some(p=>p.id===ev.petId)||!ev.date||ev.type==='med'&&!ev.title)return;if(i<0)state.events.push(ev);else state.events[i]=ev;state.selected=ev.petId;openedPets[ev.type]=ev.petId;setPeriod(ev.date,ev.type);close();if(save())toast('Запись сохранена');render()}});
function updateColorPalette(color){document.querySelectorAll('.medicine-color-option').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.medicineColor.toLowerCase()===color.toLowerCase())))}
document.addEventListener('change',e=>{if(e.target.id==='medicineSelect'){updateMedicineSelect();return}if(e.target.id==='medicineColor'){updateColorPalette(e.target.value);return}if(e.target.id==='petPhotoInput'){const file=e.target.files?.[0];e.target.value='';if(file)loadPhoto(file);return}if(e.target.name==='kind'){refreshPhoto()}if(e.target.id==='yearSelect'&&current()&&/^\d{4}$/.test(e.target.value)){setPeriod(defaultDayForYear(e.target.value));render();return}if(e.target.id==='monthSelect'&&current()&&/^\d{4}-\d{2}$/.test(e.target.value)){setPeriod(e.target.value+'-01');render();return}if(e.target.name==='birthday')updateAge();if(e.target.name==='sterilization')updateSterilization()});
document.addEventListener('input',e=>{if(e.target.name==='birthday')updateAge()});
document.addEventListener('pointerdown',e=>{
  if(!photoCrop||!e.target.closest?.('#cropFrame')||e.button!==0||cropPointers.size>=2)return;
  e.preventDefault();const frame=cropFrame();frame.focus({preventScroll:true});frame.setPointerCapture?.(e.pointerId);
  cropPointers.set(e.pointerId,cropPoint(e));
});
document.addEventListener('pointermove',e=>{
  if(!photoCrop||!cropPointers.has(e.pointerId))return;
  e.preventDefault();const before=cropGesture();cropPointers.set(e.pointerId,cropPoint(e));const after=cropGesture();
  transformCrop(before,after,before.distance>0&&after.distance>0?after.distance/before.distance:1);
},{passive:false});
function stopCropPointer(e){cropPointers.delete(e.pointerId)}
document.addEventListener('pointerup',stopCropPointer);document.addEventListener('pointercancel',stopCropPointer);document.addEventListener('lostpointercapture',stopCropPointer);
document.addEventListener('wheel',e=>{
  if(!photoCrop||!e.target.closest?.('#cropFrame'))return;e.preventDefault();
  const point=cropPoint(e),delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?240:1);
  transformCrop(point,point,Math.exp(-delta*.0025));
},{passive:false});
document.addEventListener('keydown',e=>{
  if(!photoCrop||e.target.id!=='cropFrame')return;
  const frame=cropFrame(),point={x:frame.clientWidth/2,y:frame.clientHeight/2};
  const delta={ArrowLeft:[-8,0],ArrowRight:[8,0],ArrowUp:[0,-8],ArrowDown:[0,8]}[e.key];
  if(delta){e.preventDefault();transformCrop(point,{x:point.x+delta[0],y:point.y+delta[1]})}
  else if(['+','=','-','_'].includes(e.key)){e.preventDefault();transformCrop(point,point,['+','='].includes(e.key)?1.12:1/1.12)}
});
$('#cropModal').addEventListener('cancel',e=>{e.preventDefault();finishPhotoCrop(false)});
$('#cropModal').addEventListener('close',()=>{if(!$('#cropModal').open){photoCrop=null;cropPointers.clear()}});

$('#importfile').addEventListener('change',async e=>{let file=e.target.files[0];e.target.value='';if(!file)return;try{let x=JSON.parse(await file.text()),valid=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!isNaN(parse(s))&&date(parse(s))===s;if(!Array.isArray(x.pets)||!Array.isArray(x.events)||(x.medicines!==undefined&&!validMedicines(x.medicines))||!x.pets.every(p=>p&&typeof p.id==='string'&&typeof p.name==='string'&&p.name.trim()&&(!p.kind||Object.hasOwn(kinds,p.kind))&&(!p.birthday||valid(p.birthday))&&(!p.sterilization||['unknown','yes','no'].includes(p.sterilization))&&(!p.sterilizationDate||valid(p.sterilizationDate))&&(!p.photo||validPhoto(p.photo)))||new Set(x.pets.map(p=>p.id)).size!==x.pets.length||!x.events.every(e=>e&&typeof e.id==='string'&&x.pets.some(p=>p.id===e.petId)&&Object.hasOwn(types,e.type)&&valid(e.date))||new Set(x.events.map(e=>e.id)).size!==x.events.length)throw Error('invalid');if(confirm('Заменить текущие данные резервной копией?')){state={pets:x.pets,events:x.events,medicines:x.medicines||[],selected:x.pets[0]?.id||null};for(const type of Object.keys(openedPets)){openedPets[type]=null;openedPeriods[type]=null}if(save())toast('Данные восстановлены');render()}}catch{toast('Не удалось прочитать резервную копию PETS.')}});
document.addEventListener('gesturestart',e=>e.preventDefault(),{passive:false});
window.addEventListener('hashchange',()=>{yearView=false;restorePeriod();render()});$('#modal').addEventListener('close',()=>{if(!$('#modal').open)mode=null});render();if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
