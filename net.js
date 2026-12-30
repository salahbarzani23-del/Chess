// Host-authoritative rooms over public MQTT relays. The host's phone runs the game;
// guests send actions and receive only their own view.
(()=>{const BROKERS=['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt'];
const rid=()=>Math.random().toString(36).slice(2,10),$=id=>document.getElementById(id);
window.Net=cfg=>{const net={role:null,seat:0,seats:{},rev:0};let clients=[],room='',id='',got=new Set(),shown=-1,beat=null;
const box=$('net');box.innerHTML='<details><summary>👥 یاری ئۆنلاین</summary><input id="nname" maxlength="14" placeholder="ناوی تۆ"><button class="main" id="nhost">ژوور دروست بکە</button><div id="ncode" dir="ltr"></div><input id="ncin" maxlength="5" placeholder="کۆدی هاوڕێ" autocapitalize="characters"><button class="main" id="njoin">چوونە ژوور</button><button id="nleave" hidden>جێهێشتن</button><div id="nmsg"></div></details>';
const say=t=>$('nmsg').textContent=t,name=()=>$('nname').value.trim().slice(0,14)||'هاوڕێ';
try{$('nname').value=localStorage.getItem('pname')||''}catch(e){}
$('nname').onchange=()=>{try{localStorage.setItem('pname',$('nname').value.trim())}catch(e){}if(net.role=='host'){cfg.rename(0,name());net.push()}};
const topic=x=>'ktgames/'+cfg.game+'/'+room+'/'+x;
const post=(to,m)=>{m.id=rid();m.from=id;const s=JSON.stringify(m);for(const c of clients)if(c.connected)c.publish(topic(to),s,{qos:1})};
function open(sub,ready){if(!window.mqtt)return say('بەشی ئۆنلاین بار نەبوو. ئینتەرنێت بپشکنە.');id=rid()+rid();$('nhost').hidden=$('njoin').hidden=$('ncin').hidden=true;$('nleave').hidden=false;say('پەیوەست دەبێت…');
clients=BROKERS.map(url=>{const c=mqtt.connect(url,{clientId:'kt'+rid()+rid(),connectTimeout:8000,reconnectPeriod:3000});
c.on('connect',()=>c.subscribe(topic(sub()),{qos:1},ready));c.on('error',()=>{});
c.on('message',(t,b)=>{let m;try{m=JSON.parse(String(b))}catch(e){return}if(!m||!m.id||got.has(m.id))return;got.add(m.id);if(got.size>400)got.delete(got.values().next().value);receive(m)});return c})}
const sendState=(who)=>{const g=net.seats[who];post(who,{k:'state',rev:net.rev,seat:g.seat,s:cfg.view(g.seat)})};
net.push=()=>{if(net.role!='host')return;net.rev++;for(const k in net.seats)sendState(k)};
net.alive=seat=>Object.values(net.seats).some(g=>g.seat==seat&&Date.now()-g.seen<30000);
net.act=a=>{if(net.role=='guest')post('h',{k:'act',a})};
function receive(m){
if(net.role=='host'){let g=net.seats[m.from];
if(m.k=='join'){if(!g){const free=cfg.order.find(s=>!net.alive(s));if(free===undefined)return post(m.from,{k:'full'});
for(const k in net.seats)if(net.seats[k].seat==free)delete net.seats[k];
g=net.seats[m.from]={seat:free,seen:Date.now()};cfg.joined(free,String(m.name).slice(0,14));say('هاوڕێیەک هاتە ژوور ✓');net.push()}else{g.seen=Date.now();sendState(m.from)}}
else if(g){g.seen=Date.now();if(m.k=='act'&&m.a)cfg.act(g.seat,m.a);else if(m.k=='bye'){delete net.seats[m.from];cfg.left(g.seat)}}}
else if(m.k=='full')say('ژوورەکە پڕە');else if(m.k=='state'){say('پەیوەستیت ✓');if(m.rev!==shown){shown=m.rev;net.seat=m.seat;cfg.load(m.s,m.seat)}}}
$('nhost').onclick=()=>{const A='ABCDEFGHJKMNPQRSTUVWXYZ23456789';room='';for(let i=0;i<5;i++)room+=A[Math.random()*A.length|0];net.role='host';cfg.rename(0,name());
$('ncode').textContent=room;open(()=>'h',()=>say('کۆدەکە بۆ هاوڕێکەت بنێرە و ئەم لاپەڕەیە کراوە بهێڵەوە'))};
$('njoin').onclick=()=>{const c=$('ncin').value.trim().toUpperCase();if(!/^[A-Z0-9]{5}$/.test(c))return say('کۆدی ٥ پیتی بنووسە');room=c;net.role='guest';
const hello=()=>post('h',{k:'join',name:name()});open(()=>id,()=>{hello();clearInterval(beat);beat=setInterval(hello,4000)});
setTimeout(()=>{if(shown<0)say('ژوورەکە وەڵام ناداتەوە. کۆدەکە بپشکنە.')},12000)};
$('nleave').onclick=()=>{if(net.role=='guest')post('h',{k:'bye'});setTimeout(()=>location.reload(),300)};
return net}})();
