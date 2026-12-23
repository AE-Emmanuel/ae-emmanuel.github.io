const $=id=>document.getElementById(id),root=document.documentElement;
const still=matchMedia('(prefers-reduced-motion:reduce)');

// ---- background: two modes
const SITE={cross:.35,bright:.42,speed:1.4,calm:true},MATRIX={cross:.5,bright:1.6,speed:3,calm:false};
let light=null;
try{light=startLight($('light'),{...SITE,day:+(root.dataset.look==='light')})}catch(e){console.warn('background off',e)}
if(!light)root.classList.add('nogl');
else if(!still.matches)light.play();
still.addEventListener('change',()=>{if(light)still.matches?light.pause():light.play()});

// the backdrop alone: a double click or double tap returns, otherwise it returns by itself
const STAY=30000;let from=0,since=0,home,tap={t:0,x:0,y:0};
const inside=()=>document.body.classList.contains('matrix'),parts=()=>[$('page'),$('bar'),$('looks')];
function enter(){if(inside())return;from=scrollY;since=performance.now();tap.t=0;document.body.classList.add('matrix');parts().forEach(p=>p.inert=true);$('back').hidden=false;if(light)light.mode(MATRIX);hold();clearTimeout(home);home=setTimeout(leave,STAY)}
function leave(){if(!inside())return;clearTimeout(home);document.body.classList.remove('matrix');parts().forEach(p=>p.inert=false);$('back').hidden=true;
  if(light)light.mode(SITE);hold();scrollTo({top:from,behavior:'instant'});$('roll').focus({preventScroll:true})}
$('roll').onclick=enter;$('back').onclick=leave;
addEventListener('keydown',e=>{if(e.key==='Escape')leave()});
addEventListener('pointerup',e=>{const n=e.timeStamp;if(!inside()||performance.now()-since<500)return; // time of the press itself, so a slow frame doesn't break a double click
  if(n-tap.t<450&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<40)leave();else tap={t:n,x:e.clientX,y:e.clientY}});
if(!light)$('roll').hidden=true;

addEventListener('dblclick',()=>{if(performance.now()-since>=500)leave()});

// ---- the footer line fades slowly from one wording to the next
const words=[...$('roll').children];let at=0;
setInterval(()=>{if(still.matches||document.hidden||$('roll').matches(':hover,:focus-visible'))return;
  words[at].className='';at=(at+1)%words.length;words[at].className='on'},8000);

// ---- header: shows on scroll up, leaves on scroll down or when idle
let last=scrollY,rest;
const bar=on=>{$('bar').classList.toggle('away',!on);clearTimeout(rest);if(on)rest=setTimeout(()=>$('bar').classList.add('away'),2600)};
addEventListener('scroll',()=>{const y=scrollY;if(Math.abs(y-last)<6)return;bar(y<last);last=y},{passive:true});
bar(true);

// ---- links into the closed drawer open it first
const drawer=$('drawer');
document.querySelector('#bar a[href="#projects"]').addEventListener('click',()=>{drawer.open=true});
if(location.hash==='#projects')drawer.open=true;

// ---- dark and light
const looks=[...$('looks').children],mark=()=>looks.forEach(b=>b.setAttribute('aria-pressed',b.dataset.set===root.dataset.look));
looks.forEach(b=>b.onclick=()=>{root.dataset.look=b.dataset.set;mark();if(light)light.day(b.dataset.set==='light');try{localStorage.setItem('look',b.dataset.set)}catch(e){}});mark();

// ---- updates.json holds two separate lists: "carousel" (big updates, at most four with the verse) and "news" (dated)
const TIME=12000,box=$('updates'),deck=$('deck'),bars=$('bars'),news=$('news');box.style.setProperty('--time',TIME+'ms');
const el=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e};
const arrow=()=>{const n='http://www.w3.org/2000/svg',s=document.createElementNS(n,'svg'),p=document.createElementNS(n,'path');s.setAttribute('viewBox','0 0 512 512');s.setAttribute('aria-hidden','true');
  p.setAttribute('d','M233.4 406.6c12.5 12.5 32.8 12.5 45.3 0l192-192c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0L256 338.7 86.6 169.4c-12.5-12.5-32.8-12.5-45.3 0s-12.5 32.8 0 45.3l192 192z');s.append(p);return s};
let slides=[],now=0,opened=false;
// keeps moving with the news open or closed; waits only for keyboard focus, a hidden tab or the backdrop view
function hold(){box.classList.toggle('hold',document.hidden||inside()||deck.matches(':has(:focus-visible)')||bars.matches(':has(:focus-visible)'))}
function show(k){
  now=(k+slides.length)%slides.length;
  slides.forEach((s,i)=>s.classList.toggle('on',i===now));
  [...bars.children].forEach((b,i)=>{b.className=i<now?'past':i===now?'now':'';b.setAttribute('aria-current',i===now);
    if(i===now)b.firstChild.replaceWith(el('i'))})} // a new bar starts filling from empty
function fold(on){opened=on;news.classList.toggle('open',on);news.inert=!on;slides.forEach(s=>{if(s.tagName==='BUTTON')s.setAttribute('aria-expanded',on)});hold()}
function fill(big,list){
  slides=big.slice(0,4).map(u=>{
    const verse=u.kind==='verse',s=el(verse?'div':'button','slide'+(verse?' verse':''));
    const say=el('span','say',u.text);if(u.venue)say.append(el('small','',u.venue));s.append(say);if(u.source)s.append(el('span','meta',u.source));
    if(!verse){s.type='button';s.setAttribute('aria-controls','news');s.setAttribute('aria-expanded',opened);s.append(arrow());s.onclick=()=>fold(!opened)}
    return s});
  deck.replaceChildren(...slides);
  $('list').replaceChildren(...list.map(u=>{
    const li=el('li'),d=el('div'),ok=/^https:\/\//.test(u.link||''),t=el(ok?'a':'span','',u.text);if(ok)t.href=u.link;
    d.append(t);if(u.after)d.append(u.after);if(u.tag)d.append(' ',el('span','tag'+(u.done?'':' plain'),u.tag));
    li.append(el('time','',u.date||''),d);return li}));
  bars.replaceChildren(...slides.map((s,i)=>{const b=el('button');b.type='button';b.setAttribute('aria-label','Update '+(i+1)+' of '+slides.length);b.append(el('i'));b.onclick=()=>show(i);return b}));
  show(0)}
bars.addEventListener('animationend',()=>show(now+1));
for(const e of ['focusin','focusout'])box.addEventListener(e,()=>setTimeout(hold));
document.addEventListener('visibilitychange',hold);
let sx=0,sy=0;deck.addEventListener('touchstart',e=>{sx=e.touches[0].clientX;sy=e.touches[0].clientY},{passive:true});
deck.addEventListener('touchend',e=>{const dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;if(Math.abs(dx)>45&&Math.abs(dx)>2*Math.abs(dy))show(now+(dx<0?1:-1))},{passive:true});
// verse.json is written once a day by .github/workflows/verse.yml; without it the verse in updates.json shows
const load=f=>fetch(f,{cache:'no-cache'}).then(r=>r.ok?r.json():Promise.reject(r.status));
Promise.all([load('updates.json'),load('verse.json').catch(()=>null)]).then(([l,v])=>{const ok=a=>(a||[]).filter(u=>u&&u.text);
  const big=ok(l.carousel).map(u=>u.kind==='verse'&&v&&v.text?{...u,text:v.text,source:v.source}:u);if(big.length)fill(big,ok(l.news))}).catch(()=>{});

// ---- live pieces. The GitHub line stays hidden until there is public activity to show
const clock=()=>{$('clock').textContent=new Intl.DateTimeFormat('en-US',{timeZone:'America/Detroit',hour:'numeric',minute:'2-digit'}).format(new Date())};
clock();setInterval(clock,10000);
// footer: the address the page is really on, and the month its file last changed
if(/^[\w.-]+\.[a-z]{2,}$/i.test(location.hostname)&&!/claude/.test(location.hostname))$('host').textContent=location.hostname.replace(/^www\./,'');
function ago(t){const m=(Date.now()-new Date(t))/6e4,f=new Intl.RelativeTimeFormat('en',{numeric:'auto'});return m<60?f.format(-Math.round(m),'minute'):m<1440?f.format(-Math.round(m/60),'hour'):f.format(-Math.round(m/1440),'day')}
fetch('https://api.github.com/users/AE-Emmanuel/events/public?per_page=30').then(r=>r.ok?r.json():Promise.reject(r.status)).then(ev=>{
  const say={PushEvent:'Pushed to',CreateEvent:'Created',PullRequestEvent:'Pull request in',WatchEvent:'Starred',ForkEvent:'Forked',IssuesEvent:'Issue in',PublicEvent:'Opened up'};
  const e=ev.find(x=>say[x.type]);if(!e)return;
  const a=document.createElement('a');a.href='https://github.com/'+e.repo.name;a.textContent=`${say[e.type]} ${e.repo.name.split('/').pop()}`;
  $('git').replaceChildren(a,', '+ago(e.created_at));$('git').hidden=false}).catch(()=>{});
