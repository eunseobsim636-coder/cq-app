"use strict";
const $=s=>document.querySelector(s),KEY="cq1";
const E=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fresh=()=>({days:DAYS.map(x=>({d:x.d,w:x.w,t:x.t,i:x.i.map(a=>({h:a[0],x:a[1],p:a[2]||"",m:""}))})),fav:{},memo:{},chk:{},mine:[],add:[]});
let S;try{S=Object.assign(fresh(),JSON.parse(localStorage.getItem(KEY)||"{}"))}catch{S=fresh()}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch{toast("저장 공간이 부족해요")}};
let off="저장하는 중이에요. 이 글이 완료로 바뀔 때까지 앱을 열어 두세요.",tab="prep",cat="food",sub="",sort="star",q="",di=0,pos=null,wx=null,pics={};
const today=new Date().toLocaleDateString("sv-SE");{const k=S.days.findIndex(x=>x.d===today);if(k>=0)di=k;if(today>=S.days[0].d)tab="plan"}
const all=()=>[...PLACES,...S.mine],P=id=>all().find(p=>p.id===id);
let tt;function toast(m){const t=$("#toast");t.textContent=m;t.className="on";clearTimeout(tt);tt=setTimeout(()=>t.className="",2200)}
// 내 사진은 이 폰의 IndexedDB에만 저장
const DB=new Promise((ok,no)=>{const r=indexedDB.open("cq",1);r.onupgradeneeded=()=>r.result.createObjectStore("pic");r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const tx=async(m,f)=>{const s=(await DB).transaction("pic",m).objectStore("pic"),r=f(s);return new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})};
async function loadPics(){try{const k=await tx("readonly",s=>s.getAllKeys()),v=await tx("readonly",s=>s.getAll());pics={};k.forEach((x,i)=>pics[x]=v[i])}catch{}}
function shrink(file){return new Promise((ok,no)=>{const u=URL.createObjectURL(file),i=new Image;i.onload=()=>{const r=Math.min(1,1100/Math.max(i.width,i.height)),c=document.createElement("canvas");c.width=i.width*r;c.height=i.height*r;c.getContext("2d").drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(u);ok(c.toDataURL("image/jpeg",.78))};i.onerror=no;i.src=u})}
const IOS=/iPhone|iPad|iPod/.test(navigator.userAgent),EU=encodeURIComponent;
const amap=p=>{if(!IOS)return amapWeb(p);const z=p.z||p.n;return "iosamap://poi?sourceApplication=cqtrip&name="+EU(p.g||/重庆/.test(z)?z:"重庆 "+z)+(p.g?`&lat1=${(p.g[0]+.04).toFixed(5)}&lon1=${(p.g[1]-.04).toFixed(5)}&lat2=${(p.g[0]-.04).toFixed(5)}&lon2=${(p.g[1]+.04).toFixed(5)}&dev=1`:"")};
const TG=IOS?"":' target="_blank" rel="noopener"';
const amapWeb=p=>"https://uri.amap.com/search?keyword="+encodeURIComponent(p.z||p.n)+"&city="+encodeURIComponent("重庆")+"&view=map&src=cqtrip&callnative=1";
const route=p=>IOS?`iosamap://path?sourceApplication=cqtrip&dlat=${p.g[0]}&dlon=${p.g[1]}&dname=${EU(p.z||p.n)}&dev=1&t=1`:`https://uri.amap.com/navigation?to=${p.g[1]},${p.g[0]},${encodeURIComponent(p.z)}&mode=bus&coordinate=wgs84&src=cqtrip&callnative=1`;
const km=(a,b)=>{const r=Math.PI/180,x=(b[1]-a[1])*r*Math.cos((a[0]+b[0])/2*r),y=(b[0]-a[0])*r;return Math.hypot(x,y)*6371};
const dist=p=>pos&&p.g?km(pos,p.g):null;
const HOTEL=PLACES[0].g;
// 직선거리로 어림: 걷기는 1.4배 길이에 시속 4km, 택시는 1.5배 길이에 시속 22km와 대기 4분
const eta=d=>d<.12?"바로 근처":d<1?`걸어서 약 ${Math.max(2,Math.round(d*21))}분`:d>45?"":(m=>`택시 약 ${Math.round(m*.8/5)*5||5}~${Math.round(m*1.3/5)*5}분`)(d*4.1+4);
// ga:1은 길이나 건물 근처의 대략 좌표라 아주 가까운 거리는 뭉뚱그려 표시
const etaP=(p,d)=>p.ga&&d<.4?"걸어서 10분 안쪽":eta(d);
const CN={food:"맛집 음식 식당",cafe:"카페 바 디저트",mas:"마사지 안마 발마사지 스파",place:"가볼 곳 관광 명소",club:"클럽 술집",mine:"내가 추가"};
const fmt=d=>d<1?Math.round(d*1000)+"m":d.toFixed(1)+"km";
const shots=p=>"https://www.bing.com/images/search?q="+encodeURIComponent((/重庆/.test(p.z)?"":"重庆 ")+p.z);
// 사진 표시: 내 사진, 그 장소의 실제 사진, 비슷한 종류의 예시 사진
const KIND=p=>pics[p.id]?["내 사진","my"]:!p.img?null:p.ex?["예시 사진","ex"]:["실제 장소","real"];
const SUB=["해장","훠궈","면","만두","고기·꼬치","생선·해산물","사천요리","중국 다른 지방","한식·일식","양식","간식·디저트","흑진주"];
const need=()=>PLACES.filter(p=>(p.c==="food"||p.c==="cafe")&&(p.ex||!p.img)&&!pics[p.id]);
const rate=p=>{const x=RATE[p.id];return x?`★${x[0].toFixed(1)}${x[1]?` (후기 ${x[1]>=250&&x[2]==="바이두"?"250+":x[1].toLocaleString()})`:""}`:""};
// 별점순: 후기 10개 미만은 별점이 튀기 쉬워 뒤로, 별점을 모르는 곳은 맨 뒤로
const byStar=(a,b)=>(revs(b)>=10)-(revs(a)>=10)||star(b)-star(a)||revs(b)-revs(a);
const star=p=>RATE[p.id]?.[0]||0,revs=p=>RATE[p.id]?.[1]||0;
function card(p){const my=pics[p.id],src=my||(p.img&&"img/"+p.img+".jpg"),d=dist(p);
return `<article class="card" id="p-${p.id}"><div class="ph">${src?`<img src="${E(src)}" alt="${E(p.n)}${p.ex&&!my?" 예시 사진":""}" loading="lazy">`:""}${KIND(p)?`<span class="tag ${KIND(p)[1]}">${KIND(p)[0]}${KIND(p)[1]==="ex"?" (이곳 아님)":""}</span>`:""}
<button class="heart" data-a="fav" data-id="${p.id}" aria-label="${S.fav[p.id]?"찜 해제":"찜하기"}" aria-pressed="${!!S.fav[p.id]}">${S.fav[p.id]?"♥":"♡"}</button></div>
<div class="pad">${p.bp?`<span class="bp">${E(p.bp)}</span>`:""}<h3>${p.r?p.r+"위 ":""}${E(p.n)}</h3><div class="zh">${E(p.z)}</div><p>${E(p.d)}</p><ul class="facts">${(p.f||[]).map(x=>`<li><b>${E(x[0])}</b>${E(x[1])}</li>`).join("")}
${p.p?`<li><b>가격</b>${E(p.p)}</li>`:p.c==="place"||p.c==="mine"?"":"<li><b>가격</b>확인 못 했어요</li>"}${RATE[p.id]?`<li><b>별점</b>${rate(p)} ${RATE[p.id][2]} 지도</li>`:""}${p.s?`<li><b>${RATE[p.id]?"다른 평점":"평점"}</b>${E(p.s)}</li>`:""}${p.ty?`<li><b>음식 종류</b>${E(p.ty)}</li><li><b>대표 메뉴</b>${p.m&&!p.mg?E(p.m):"확인 못 했어요"}</li>`:p.m?`<li><b>대표 메뉴</b>${E(p.m)}</li>`:""}${p.h?`<li><b>시간</b>${E(p.h)}</li>`:""}${d!=null?`<li><b>현 위치</b>${[etaP(p,d),p.ga&&d<.4?"":"직선 "+(p.ga?"약 ":"")+fmt(p.ga?Math.max(.1,Math.round(d*10)/10):d)].filter(Boolean).join(", ")}</li>`:""}${p.id==="hotel"?"":p.g&&eta(km(HOTEL,p.g))?`<li><b>숙소에서</b>${etaP(p,km(HOTEL,p.g))}</li>`:p.t?`<li><b>숙소에서</b>${/분/.test(p.t)&&!/편도/.test(p.t)?"택시 약 ":""}${E(p.t)}</li>`:""}${p.a?`<li><b>주소</b>${E(p.a)}</li>`:""}</ul>
${S.memo[p.id]?`<div class="memo">${E(S.memo[p.id])}</div>`:""}
<div class="bs"><a class="b p"${TG} href="${E(amap(p))}">고덕지도</a>${p.g&&!p.ga?`<a class="b"${TG} href="${E(route(p))}">여기서 길찾기</a>`:""}<button class="b" data-a="taxi" data-id="${p.id}">기사님께 보여주기</button>${p.z&&p.c!=="mine"?`<a class="b" target="_blank" rel="noopener" href="${E(shots(p))}">실제 사진 검색</a>`:""}${p.ig?`<a class="b" target="_blank" rel="noopener" href="https://www.instagram.com/p/${p.ig}/">인스타에서 사진 보기</a>`:""}${p.u?`<a class="b" target="_blank" rel="noopener" href="https://kr.trip.com/restaurant/china/chongqing/detail/${p.u}/">트립닷컴에서 사진 보기</a>`:""}<button class="b" data-a="photo" data-id="${p.id}">${my?"사진 바꾸기":"사진 넣기"}</button><button class="b" data-a="more" data-id="${p.id}">더보기</button></div></div></article>`}
// 바둑판 보기: 누르면 큰 카드가 창으로 열린다
const isGrid=()=>S.view!=="big";
const tile=p=>{const my=pics[p.id],src=my||(p.img&&"img/"+p.img+".jpg"),d=dist(p),far=d!=null?[etaP(p,d),(p.ga?"약 ":"")+fmt(p.ga?Math.max(.1,Math.round(d*10)/10):d)].filter(Boolean).join(", "):"",hd=p.g&&p.id!=="hotel"?etaP(p,km(HOTEL,p.g)):p.t&&/^\d/.test(p.t)&&!/시간/.test(p.t)?"택시 약 "+p.t:p.t||"",inn=hd&&hd!=="바로 근처"&&/분|시간/.test(hd)?"숙소에서 "+hd.replace("걸어서 약","도보").replace("걸어서","도보").replace("택시 약","택시"):hd?"숙소 "+hd.replace("바로 근처","바로 옆"):p.g||!p.a?"":"",w=p.w||rate(p)||(far?"":p.p||"");
return `<button class="tile" data-a="go" data-id="${p.id}"><span class="tp">${src?`<img src="${E(src)}" alt="" loading="lazy">`:""}${p.r?`<i>${p.r}</i>`:""}${S.fav[p.id]?'<i class="fv">♥</i>':""}${p.bp?'<u>흑진주</u>':""}${KIND(p)?`<em class="${KIND(p)[1]}">${KIND(p)[0].slice(0,2)==="실제"?"실제 장소":KIND(p)[1]==="ex"?"예시":"내 사진"}</em>`:""}</span><b>${E(p.n)}</b>${p.ty?`<span class="ty">${E(p.ty)}</span>`:""}${p.m&&!p.mg?`<span class="mn">${E(p.m)}</span>`:""}${w?`<small>${E(w)}</small>`:""}${far?`<small>${E(far)}</small>`:inn?`<small>${E(inn)}</small>`:""}</button>`};
const list=L=>`<div id="list" class="${isGrid()?"grid":""}">${L.map(isGrid()?tile:card).join("")||'<p class="sub">아직 없어요.</p>'}</div>`;
const viewBtn=()=>`<div class="seg" role="group" aria-label="보기 방식"><button data-a="view" data-k="grid" aria-pressed="${isGrid()}">바둑판</button><button data-a="view" data-k="big" aria-pressed="${!isGrid()}">크게</button></div>`;
const NORM="1월 평년 5~10도, 흐린 날이 많음";
const WC=c=>c<1?"맑음":c<4?"구름":c<50?"안개":c<68||(c>79&&c<83)?"비":c<78||c>84&&c<87?"눈":"천둥 비";
function weather(d){const i=wx?.d?.time?.indexOf(d)??-1;const fu=d==="2027-01-21"?" 선녀산은 영하라 두꺼운 패딩과 장갑.":"";
return i>=0&&wx.d.temperature_2m_max[i]!=null?`예보: ${WC(wx.d.weather_code[i])}, ${Math.round(wx.d.temperature_2m_min[i])}~${Math.round(wx.d.temperature_2m_max[i])}도, 비 올 확률 ${wx.d.precipitation_probability_max[i]??"-"}%.${fu} <span class="sub">(${E(wx.at)} 확인)</span>`:`${NORM}. 경량패딩에 겉옷.${fu} <span class="sub">실제 예보는 여행 약 2주 전부터 인터넷이 될 때 나와요.</span>`}
async function getWx(){try{wx=JSON.parse(localStorage.getItem("cqwx")||"null")}catch{}
try{const r=await fetch("https://api.open-meteo.com/v1/forecast?latitude=29.57&longitude=106.53&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FShanghai&forecast_days=16");if(!r.ok)return;wx={d:(await r.json()).daily,at:new Date().toLocaleString("ko-KR",{month:"numeric",day:"numeric",hour:"numeric",minute:"2-digit"})};localStorage.setItem("cqwx",JSON.stringify(wx));if(tab==="plan"&&!$("#dlg").open)draw()}catch{}}
const locBtn=()=>`<button class="chip ${pos?"on":""}" data-a="loc">${pos?"내 위치 새로고침":"내 위치에서 걸리는 시간 보기"}</button>`;
const words=p=>[p.n,p.ty,p.z,p.d,p.a,p.p,p.m,(p.k||[]).join(" "),CN[p.c],S.memo[p.id]].join(" ").toLowerCase();
const fly=d=>`<h2 id="fly">${E(FLY[d].t)}</h2><ol class="line steps">${FLY[d].s.map(x=>`<li><b>${E(x[0])}</b>${x[1].split("|").map(t=>`<p>${E(t)}</p>`).join("")}${(x[2]||[]).map(k=>k==="hotel"?`<button class="b" data-a="taxi" data-id="hotel">숙소 주소 보여주기</button>`:`<button class="b" data-a="phr" data-i="${k}">${E(PHR[k][0])}</button>`).join("")}</li>`).join("")}</ol><p class="sub">절차는 당일 공항 안내와 직원 말이 우선이에요. 말이 안 통하면 비상 탭의 회화를 보여주세요.</p>`;
const hero=(img,h,sub,x="",c="")=>`<header class="hero ${c}">${img?`<img src="img/${img}.jpg" alt="">`:""}<span class="cq" aria-hidden="true">重庆</span><div><h1>${h}</h1>${sub?`<p>${sub}</p>`:""}${x}</div></header>`;
const DIMG=["guanyinqiao_night","chongqing_night_panorama","wulong","club_lasers","nanbin_riverside","jiefangbei_square","chongqing_night_skyline"];
const cats=()=>`<div class="row">${[["food","맛집"],["place","가볼 곳"],["deli","배달"],["buy","사 갈 것"],["mas","마사지"],["cafe","카페·바"],["top","별점 높은 곳"],["fav","찜"],["shoot","사진 찍을 곳"],["mine","내가 추가"]].map(([k,n])=>`<button class="chip ${k===cat&&!q?"on":""}" data-a="cat" data-k="${k}">${n}</button>`).join("")}</div>`;
const buy=()=>`${hero("chongqing_night_skyline","사 갈 것","산 건 눌러서 표시하세요","","s")}${cats()}<p class="note"><b>한국에 못 가져와요:</b> 육포, 소시지, 고기 든 간식이나 라면, 생과일. 걸리면 과태료가 최대 1,000만 원이에요.</p>
${GIFTS.map(x=>`<div class="card gift"><label class="c"><input type="checkbox" data-c="살 것: ${E(x[0])}" ${S.chk["살 것: "+x[0]]?"checked":""}><span><b>${E(x[0])}</b><em class="zh">${E(x[1])}</em></span></label><div class="pad"><p>${E(x[2])}</p><ul class="facts"><li><b>사는 곳</b>${E(x[3])}</li>${x[4]?`<li><b>한국 반입</b>${E(x[4])}</li>`:""}</ul><div class="bs">${x[5]&&P(x[5])?`<button class="b" data-a="go" data-id="${x[5]}">${E(P(x[5]).n)} 보기</button>`:""}<button class="b" data-a="show" data-t="${E(x[1])}">가게에서 보여주기</button></div></div></div>`).join("")}`;
// 이름을 복사하면서 메이투안을 연다. 앱 안의 검색 화면으로 바로 가는 공식 주소는 확인되지 않았다
const mt=(z,t)=>IOS?`<a class="b" data-a="mt" data-t="${E(z)}" href="imeituan://">${t}</a>`:`<button class="b" data-a="mt" data-t="${E(z)}">${t}</button>`;
const drow=(n,z,d,img)=>`<div class="dl">${img?`<img src="img/${img}.jpg" alt="" loading="lazy">`:""}<div><b>${E(n)}</b><span class="zh">${E(z)}</span><p class="sub">${E(d)}</p></div>${mt(z,"찾기")}</div>`;
const deli=()=>{const H=P("hotel"),N=PLACES.filter(p=>p.c==="food"&&p.g&&p.z&&km(HOTEL,p.g)<1.2).sort(byStar).slice(0,12);return `${hero("guanyinqiao_night","숙소에서 배달","메이투안으로 시킬 만한 메뉴예요","","s")}${cats()}
<h2>시키는 순서</h2><ol class="line steps"><li><b>한국에서 가입하기</b><p>메이투안은 중국 배달 앱이에요. 한국 번호로 가입됐다는 글도 있고 인증 문자가 안 왔다는 글도 있어요. 안 되면 위챗에서 美团外卖를 찾거나, 알리페이에서 淘宝闪购를 찾아 시키세요.</p></li><li><b>숙소 주소 넣기</b><p>아래 주소를 붙여 넣고, 이름이 비슷한 다른 호텔이 아닌지 지도에서 확인하세요. 중국 전화번호가 필요하면 프런트에 호텔 번호를 써도 되는지 물어보세요.</p><button class="b" data-a="copy" data-t="${E(H.a)}">숙소 주소 복사</button><button class="b" data-a="copy" data-t="${E(H.z)}">숙소 이름 복사</button></li><li><b>메뉴 찾기</b><p>'찾기'를 누르면 중국어 이름이 복사되고 메이투안이 열려요. 검색창에 붙여 넣으세요.</p></li><li><b>요청 사항 적고 결제하기</b><p>주문 화면의 备注 칸에 아래 문장을 붙여 넣고, 알리페이나 위챗페이로 결제하세요.</p>${DNOTE.map(x=>`<button class="b" data-a="copy" data-t="${E(x[1])}">${E(x[0])}</button>`).join("")}</li><li><b>1층이나 프런트에서 받기</b><p>방까지 올려 주는지는 호텔마다 달라요. 체크인할 때 물어보세요.</p></li></ol>
${DELI.map(([k,L])=>`<h2>${k}</h2><div class="card">${L.map(x=>drow(...x)).join("")}</div>`).join("")}
<h2>숙소 근처 식당에서 시키기</h2><p class="sub">걸어갈 만한 거리에 있는 별점 높은 곳이에요. 배달을 하는지는 메이투안에서 확인하세요.</p><div class="card">${N.map(p=>drow(p.n,p.z,p.m&&!p.mg?p.m:p.ty,"")).join("")}</div>
<p class="sub" style="margin-top:18px">사진은 모두 예시예요. 가게마다 최소 주문 금액과 배달비가 달라요.</p>`};
const V={
plan(){const D=S.days[di],left=Math.round((new Date("2027-01-19")-new Date(today))/864e5);
return `${hero(DIMG[di]||DIMG[0],E(D.t),`1월 ${+D.d.slice(8)}일 ${D.w}요일${left>0?`, 출발까지 ${left}일`:""}`)}
<div class="row days">${S.days.map((x,i)=>`<button class="chip day ${i===di?"on":""}" data-a="day" data-i="${i}"><b>${+x.d.slice(8)}</b><small>${x.w}</small></button>`).join("")}</div>
<p class="wx">${weather(D.d)}</p><div class="line">${D.i.map((x,i)=>{const p=x.p&&P(x.p);return `<div class="it"><time>${E(x.h)}</time><div>${E(x.x)}${p?`<br><button class="lnk" data-a="go" data-id="${p.id}">${E(p.n)} 보기</button>`:""}${x.m?`<div class="memo">${E(x.m)}</div>`:""}</div><button class="e" data-a="edit" data-i="${i}" aria-label="${E(x.x)} 수정">수정</button></div>`}).join("")||'<p class="pad">비어 있어요. 아래에서 일정을 추가해 보세요.</p>'}</div>
<div class="bs"><button class="b p" data-a="edit" data-i="-1">일정 추가</button><button class="b" data-a="title">제목 바꾸기</button></div>${FLY[D.d]?fly(D.d):""}`},
find(){let L=cat==="fav"?all().filter(p=>S.fav[p.id]):cat==="mine"?S.mine:cat==="shoot"?need():cat==="food"&&sub?PLACES.filter(p=>p.k?.includes(sub)).sort((a,b)=>sub==="해장"?/^24|다음 날/.test(b.h)-/^24|다음 날/.test(a.h)||byStar(a,b):0):cat==="top"?PLACES.filter(p=>star(p)>=4.5&&revs(p)>=30).sort((a,b)=>star(b)-star(a)||revs(b)-revs(a)):PLACES.filter(p=>p.c===cat&&p.id!=="hotel");
if(q){const w=q.toLowerCase().split(/\s+/).filter(Boolean);L=all().filter(p=>w.every(k=>words(p).includes(k)));const h=p=>w.every(k=>(p.n+" "+CN[p.c]).toLowerCase().includes(k))?0:1;L.sort((a,b)=>h(a)-h(b))}
if(sort==="star"&&sub!=="해장")L=[...L].sort(byStar);if(sort==="rev")L=[...L].sort((a,b)=>revs(b)-revs(a)||star(b)-star(a));if(sort==="near")L=[...L].sort((a,b)=>(dist(a)??1e9)-(dist(b)??1e9));
if(cat==="buy"&&!q)return buy();if(cat==="deli"&&!q)return deli();return `${hero("chongqing_night_skyline","맛집과 가볼 곳",PLACES.length-1+"곳을 담았어요","","s")}<input id="q" type="search" placeholder="마사지, 만두, 훠궈, 야경으로 검색" aria-label="검색" value="${E(q)}">
${cats()}
${cat==="food"&&!q?`<div class="row">${["",...SUB].map(k=>`<button class="chip s ${k===sub?"on":""}" data-a="sub" data-k="${k}">${k||"전체"}</button>`).join("")}</div>`:""}<div class="row">${[["star","별점순"],["near","가까운 순"],["rev","후기순"],["base","추천순"]].map(([k,n])=>`<button class="chip ${k===sort?"on":""}" data-a="sort" data-k="${k}">${n}</button>`).join("")}${viewBtn()}</div>
${locBtn()}
${cat==="mine"&&!q?'<div class="bs" style="margin-bottom:14px"><button class="b p" data-a="newp">장소 추가</button></div>':""}${cat==="food"&&!sub&&!q&&sort!=="near"?`<div id="list">${SUB.map(k=>{const G=L.filter(p=>p.k?.includes(k));return G.length?`<div class="hd"><h2>${k}</h2>${G.length>6?`<button class="more" data-a="sub" data-k="${k}">${G.length}곳 모두 보기</button>`:`<span class="sub">${G.length}곳</span>`}</div><div class="${isGrid()?"grid":""}">${G.slice(0,6).map(isGrid()?tile:card).join("")}</div>`:""}).join("")}</div>`:list(L)}<p class="sub" style="margin-top:24px">걸리는 시간은 거리로 계산한 어림값이에요. 정확한 시간은 고덕지도 버튼으로 보세요. 별점과 후기 수는 2026년 12월 25일 지도 앱에서 확인한 값이에요. 후기가 10개도 안 되거나 별점을 모르는 곳은 뒤에 나와요.${cat==="mas"&&!q?" 마사지 가격은 '부터' 가격이라 받기 전에 시간과 총액을 확인하세요.":""}${cat==="food"&&sub==="흑진주"&&!q?" 충칭에는 미슐랭 가이드에 오른 식당이 없어요. 흑진주(黑珍珠)는 중국판 미슐랭으로 불리는 식당 목록이에요. 비싼 편이라 예약하고 가세요.":""}${cat==="food"&&sub==="해장"&&!q?" 영업시간은 트립닷컴 등에 적힌 시간이라, 새벽에 나가기 전에 고덕지도로 한 번 더 확인하세요.":""}${cat==="shoot"&&!q?` 아직 진짜 음식 사진이 없는 ${need().length}곳이에요. 이름 밑에 적힌 음식을 찍어서 '사진 넣기'를 누르면 목록에서 빠져요.`:""}</p>`},
club(){return `${hero("club_lasers","충칭 클럽","숙소가 있는 지우제에 가장 많아요","","s")}<p class="sub">1~11위는 트립닷컴 2026년 12월 순위이고, 순위 없는 곳은 제가 더 찾은 곳이에요. 후기가 적으니 참고만 하세요. 사진은 모두 예시라 실제 모습은 고덕지도나 트립닷컴에서 보세요.</p>
<p>여권 실물을 챙기고, 입장료와 최소 주문 금액을 들어가기 전에 물어보세요. 길에서 데려가려는 사람은 따라가지 말고, 술잔은 자리에 두고 다니지 마세요.</p><div class="bs" style="margin:0 0 14px"><a class="b" target="_blank" rel="noopener" href="https://kr.trip.com/toplist/tripbest/chongqing-best-clubs-100900005424/">트립닷컴 순위 원문</a>${viewBtn()}${locBtn()}</div>${isGrid()?'<p class="sub" style="margin-bottom:10px">바둑판의 사진은 예시이고, 누르면 자세한 내용과 고덕지도 버튼이 나와요.</p>':""}${list(PLACES.filter(p=>p.c==="club"))}`},
prep(){const g={},left=Math.round((new Date("2027-01-19")-new Date(today))/864e5),L=[...CHECK,...S.add.map(x=>["내가 추가",x])],n=L.filter(x=>S.chk[x[1]]).length;L.forEach(([a,b])=>(g[a]??=[]).push(b));
const box=x=>`<label class="c"><input type="checkbox" data-c="${E(x)}" ${S.chk[x]?"checked":""}><span>${E(x)}</span></label>`;
return `${hero("chongqing_night_panorama",left>0?`충칭까지 ${left}일`:"충칭 여행","2027년 1월 19일 화요일 ~ 25일 월요일",`<div class="prog"><div class="bar"><i style="width:${Math.round(n/L.length*100)}%"></i></div><b id="pn">${L.length}개 중 ${n}개 했어요</b></div>`)}
<div class="two"><button data-a="flyday" data-i="0"><b>갈 때 환승</b><span>인천에서 숙소에 짐 풀 때까지</span></button><button data-a="flyday" data-i="6"><b>올 때 환승</b><span>숙소에서 인천까지</span></button></div>
<h2>깔아야 할 앱</h2><p class="sub">한국에서 미리 깔고 로그인까지 해 두세요. 중국에서는 인증 문자를 받기 어려울 수 있어요.</p><div class="card">${APPS.map(x=>`<div class="app"><div><b>${E(x[0])}</b><p class="sub">${E(x[1])}</p></div><a class="b" target="_blank" rel="noopener" href="https://apps.apple.com/kr/app/id${x[2]}" aria-label="${E(x[0])} 앱스토어에서 받기">받기</a></div>`).join("")}</div>
${Object.entries(g).map(([k,v])=>`<h2>${k==="지금"?"지금 할 일":k==="짐"?"짐 싸기":k}</h2><div class="card">${v.map(box).join("")}</div>`).join("")}
<div class="bs"><button class="b p" data-a="addc">준비물 추가</button></div>
<h2>입국신고서</h2><div class="card pad"><p>중국 온라인 입국신고서는 무료예요. 입국 전에 작성하고 나온 QR을 캡처해 두세요. 못 했으면 도착해서 공항에서 써도 돼요.</p><p class="sub">여권번호, 항공편, 숙소 주소가 필요해요. 처음 내리는 지난 기준으로 적어요. 돈을 내라는 사이트는 가짜예요. 무비자는 30일 이내, 2028년 12월 31일까지로 안내돼 있어요.</p>
<div class="bs"><a class="b p" target="_blank" rel="noopener" href="https://s.nia.gov.cn/ArrivalCardFillingPC/">공식 작성 페이지</a><button class="b" data-a="taxi" data-id="hotel">숙소 중국어 주소</button></div></div>
<p style="margin-top:20px"><b>오프라인 준비:</b> ${off}</p>
<h2>백업</h2><p class="sub">수정한 내용은 이 폰에만 저장돼요. 앱을 지우면 사라지니 가끔 백업하세요. 백업 파일을 일행 폰에서 불러오면 똑같이 볼 수 있어요.</p>
<div class="bs"><button class="b" data-a="exp">백업 파일 만들기</button><button class="b" data-a="imp">불러오기</button><button class="b d" data-a="reset">일정 처음으로</button></div>
<h2>사진 출처</h2><p class="sub">무료 이용이 허락된 사진이고, 화면에 맞게 줄이거나 잘랐어요.</p><p class="sub">${CREDITS.map(c=>`<a href="${E(c[3])}" target="_blank" rel="noopener" style="color:inherit">${E(c[0])}</a>: ${E(c[1])}, ${E(c[2])}`).join("<br>")}</p><p class="sub">날씨: Open-Meteo.com</p>`},
sos(){const c=(n,t,h)=>`<a class="call" href="tel:${t}"><span>${n}<br><span class="sub">${h}</span></span><b>${t}</b></a>`;
return `${hero("","비상, 회화","번호를 누르면 전화가 걸려요","","s")}<div class="card">${c("중국 경찰","110","도난, 폭행, 위급 상황")}${c("구급차","120","다치거나 아플 때")}${c("화재","119","중국 소방")}${c("영사콜센터","+82-2-3210-0404","24시간, 한국어")}${c("주중 한국대사관 긴급","+86-186-1173-0089","24시간, 사건사고")}</div>
<h2>여권을 잃어버렸을 때</h2><p>경찰(110)에 분실 신고를 하고, 영사콜센터에 전화해 안내를 받으세요.</p>
<div class="bs"><button class="b p" data-a="taxi" data-id="hotel">숙소 주소 크게 보기</button></div>
<h2>회화</h2><p class="sub">누르면 크게 보여줄 수 있어요.</p><div class="card">${PHR.map((x,i)=>`<button class="call" style="width:100%;background:none;border-width:1px 0 0;text-align:left" data-a="phr" data-i="${i}"><span>${x[0]}<br><span class="zh">${x[1]} (${x[2]})</span></span></button>`).join("")}</div>`}};
const ICO={prep:"M9 11l3 3 8-8M20 12v7H4V5h11",plan:"M4 6h16v14H4zM4 10h16M8 3v4M16 3v4",find:"M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14M16 16l5 5",club:"M4 4h16l-8 9zM12 13v7M8 20h8",sos:"M6 3h4l2 5-3 2a12 12 0 0 0 5 5l2-3 5 2v4c0 2-2 3-3 3C10 20 4 13 3 6c0-1 1-3 3-3z"};
function draw(top){$("#v").innerHTML=V[tab]();$("#nav").innerHTML=[["prep","준비"],["plan","일정"],["find","찾기"],["club","클럽"],["sos","비상"]].map(([k,n])=>`<button class="${k===tab?"on":""}" data-a="tab" data-k="${k}"${k===tab?' aria-current="page"':""}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICO[k]}"/></svg>${n}</button>`).join("");if(top)scrollTo(0,0)}
const dlg=$("#dlg"),open=h=>{dlg.innerHTML=h;if(!dlg.open)dlg.showModal()},close=()=>dlg.close(),X='<button class="b" data-a="x">닫기</button>';
const copy=async t=>{try{await navigator.clipboard.writeText(t);toast("복사했어요")}catch{toast("복사가 안 돼요. 글자를 길게 눌러 주세요")}};
function pick(fn,acc){const i=document.createElement("input");i.type="file";i.accept=acc;i.style.display="none";document.body.append(i);i.onchange=()=>{if(i.files[0])fn(i.files[0]);i.remove()};i.click()}
const A={
tab(b){tab=b.dataset.k;draw(1)},flyday(b){tab="plan";di=+b.dataset.i;draw();$("#fly")?.scrollIntoView()},day(b){di=+b.dataset.i;draw()},cat(b){cat=b.dataset.k;sub="";q="";draw()},sub(b){sub=b.dataset.k;draw();if(b.className==="more")scrollTo(0,0)},x:close,
loc(){if(!navigator.geolocation)return toast("이 폰에서는 위치를 쓸 수 없어요");toast("위치를 찾고 있어요");navigator.geolocation.getCurrentPosition(r=>{pos=[r.coords.latitude,r.coords.longitude];draw();toast("현재 위치 기준으로 바꿨어요")},()=>toast("위치를 못 찾았어요. 설정에서 위치 권한을 켜 주세요"),{timeout:15000,enableHighAccuracy:true,maximumAge:30000})},
sort(b){sort=b.dataset.k;draw();if(sort==="near"&&!pos)A.loc()},
fav(b){const k=b.dataset.id;S.fav[k]?delete S.fav[k]:S.fav[k]=1;save();b.textContent=S.fav[k]?"♥":"♡";b.setAttribute("aria-pressed",!!S.fav[k]);b.setAttribute("aria-label",S.fav[k]?"찜 해제":"찜하기")},
view(b){S.view=b.dataset.k;save();const y=scrollY;draw();scrollTo(0,y)},
go(b){const p=P(b.dataset.id);open(card(p)+X)},
taxi(b){const p=P(b.dataset.id);open(`<p class="sub">请带我去这里，谢谢！ (여기로 가 주세요)</p><div class="big">${E(p.z||p.n)}</div><div class="big" style="font-size:25px">${E(p.a||"")}</div><div class="bs"><button class="b p" data-a="copy" data-t="${E((p.z||p.n)+" "+(p.a||""))}">복사</button>${X}</div>`)},
copy(b){copy(b.dataset.t)},
mt(b){copy(b.dataset.t)},
show(b){open(`<p class="sub">我想买这个，请问在哪里？ (이걸 사고 싶은데 어디 있나요?)</p><div class="big">${E(b.dataset.t)}</div>${X}`)},
phr(b){const x=PHR[b.dataset.i];open(`<p class="sub">${x[0]}</p><div class="big">${x[1]}</div><p>${x[2]}</p>${X}`)},
more(b){const p=P(b.dataset.id),id=p.id;open(`<h3>${E(p.n)}</h3><label class="f">메모<textarea id="mm" rows="3">${E(S.memo[id]||"")}</textarea></label><div class="bs"><button class="b p" data-a="smemo" data-id="${id}">메모 저장</button><button class="b" data-a="copy" data-t="${E((p.z||p.n)+" "+(p.a||""))}">주소 복사</button><button class="b" data-a="photo" data-id="${id}">내 사진 넣기</button>${pics[id]?`<button class="b" data-a="nophoto" data-id="${id}">내 사진 빼기</button>`:""}${p.u?`<a class="b" target="_blank" rel="noopener" href="https://kr.trip.com/restaurant/china/chongqing/detail/${p.u}/">트립닷컴</a>`:""}${IOS&&(p.z||p.n)?`<a class="b" target="_blank" rel="noopener" href="${E(amapWeb(p))}">고덕지도 웹으로 열기</a>`:""}${(p.c==="food"||p.c==="cafe")&&p.z?mt(p.z,"메이투안 배달 찾기"):""}${p.c==="mine"?`<button class="b" data-a="newp" data-id="${id}">장소 수정</button><button class="b d" data-a="delp" data-id="${id}">장소 삭제</button>`:""}</div>
<label class="f">일정에 넣기<select id="ad">${S.days.map((d,i)=>`<option value="${i}" ${i===di?"selected":""}>${+d.d.slice(8)}일 ${d.w}</option>`)}</select></label><label class="f">시간<input id="ah" type="time" value="12:00"></label><div class="bs"><button class="b" data-a="toplan" data-id="${id}">일정에 추가</button>${X}</div>`)},
smemo(b){const v=$("#mm").value.trim();v?S.memo[b.dataset.id]=v:delete S.memo[b.dataset.id];save();close();draw();toast("저장했어요")},
photo(b){const id=b.dataset.id;pick(async f=>{try{pics[id]=await shrink(f);await tx("readwrite",s=>s.put(pics[id],id));close();draw();toast("사진을 넣었어요")}catch{toast("사진을 저장하지 못했어요")}},"image/*")},
async nophoto(b){await tx("readwrite",s=>s.delete(b.dataset.id));delete pics[b.dataset.id];close();draw()},
toplan(b){const p=P(b.dataset.id),D=S.days[+$("#ad").value];D.i.push({h:$("#ah").value,x:p.n,p:p.id,m:""});D.i.sort((a,c)=>a.h.localeCompare(c.h));save();close();draw();toast("일정에 넣었어요")},
edit(b){const i=+b.dataset.i,x=S.days[di].i[i]||{h:"12:00",x:"",p:"",m:""};open(`<h3>${i<0?"일정 추가":"일정 수정"}</h3><label class="f">시간<input id="eh" type="time" value="${E(x.h)}"></label><label class="f">할 일<input id="ex" value="${E(x.x)}"></label><label class="f">장소 연결<select id="ep"><option value="">없음</option>${all().map(p=>`<option value="${p.id}" ${p.id===x.p?"selected":""}>${E(p.n)}</option>`).join("")}</select></label><label class="f">메모<textarea id="em" rows="2">${E(x.m)}</textarea></label><label class="f">날짜<select id="ed">${S.days.map((d,k)=>`<option value="${k}" ${k===di?"selected":""}>${+d.d.slice(8)}일 ${d.w}</option>`).join("")}</select></label><div class="bs"><button class="b p" data-a="sitem" data-i="${i}">저장</button>${i>=0?`<button class="b d" data-a="ditem" data-i="${i}">삭제</button>`:""}${X}</div>`)},
sitem(b){const i=+b.dataset.i,p=$("#ep").value,x=$("#ex").value.trim()||P(p)?.n;if(!x)return toast("할 일을 적어 주세요");if(i>=0)S.days[di].i.splice(i,1);di=+$("#ed").value;const L=S.days[di].i;L.push({h:$("#eh").value,x,p,m:$("#em").value.trim()});L.sort((a,c)=>a.h.localeCompare(c.h));save();close();draw();toast("저장했어요")},
ditem(b){if(!confirm("이 일정을 지울까요?"))return;S.days[di].i.splice(+b.dataset.i,1);save();close();draw()},
title(){open(`<label class="f">이날 제목<input id="dt" value="${E(S.days[di].t)}"></label><div class="bs"><button class="b p" data-a="stitle">저장</button>${X}</div>`)},
stitle(){S.days[di].t=$("#dt").value.trim()||S.days[di].t;save();close();draw()},
newp(b){const p=P(b.dataset.id)||{};open(`<h3>${p.id?"장소 수정":"장소 추가"}</h3>${[["n","이름"],["z","중국어 이름 (고덕지도 검색용)"],["a","중국어 주소"],["p","가격"],["d","설명"]].map(([k,n])=>`<label class="f">${n}<input id="n-${k}" value="${E(p[k])}"></label>`).join("")}<label class="f">인스타 글 링크<input id="n-ig" type="url" value="${p.ig?"https://www.instagram.com/p/"+E(p.ig)+"/":""}"></label><div class="bs"><button class="b p" data-a="snew" data-id="${p.id||""}">저장</button>${X}</div>`)},
snew(b){const p={c:"mine",id:b.dataset.id||"m"+Date.now()};for(const k of["n","z","a","p","d"])p[k]=$("#n-"+k).value.trim();if(!p.n)return toast("이름을 적어 주세요");const m=$("#n-ig").value.match(/\/(?:p|reel)\/([\w-]+)/);if(m)p.ig=m[1];S.mine=S.mine.filter(x=>x.id!==p.id).concat(p);save();close();tab="find";cat="mine";q="";draw()},
delp(b){if(!confirm("이 장소를 지울까요?"))return;const id=b.dataset.id;S.mine=S.mine.filter(x=>x.id!==id);S.days.forEach(d=>d.i.forEach(x=>{if(x.p===id)x.p=""}));delete S.fav[id];delete S.memo[id];save();tx("readwrite",s=>s.delete(id)).catch(()=>{});delete pics[id];close();draw()},
addc(){open(`<label class="f">준비물<input id="nc"></label><div class="bs"><button class="b p" data-a="sc">추가</button>${X}</div>`)},
sc(){const v=$("#nc").value.trim();if(v){S.add.push(v);save()}close();draw()},
async exp(){const f=new File([JSON.stringify({cq:1,S,pics})],"충칭여행-백업.json",{type:"application/json"});if(navigator.canShare?.({files:[f]})){try{await navigator.share({files:[f]});return}catch(e){if(e.name==="AbortError")return}}const a=document.createElement("a");a.href=URL.createObjectURL(f);a.download=f.name;a.click();toast("백업 파일을 만들었어요")},
imp(){pick(async f=>{try{const j=JSON.parse(await f.text());if(j.cq!==1||!Array.isArray(j.S?.days))throw 0;if(!confirm("지금 내용을 백업 파일 내용으로 바꿀까요?"))return;S=Object.assign(fresh(),j.S);save();await tx("readwrite",s=>s.clear());for(const k in j.pics||{})if(/^data:image\/jpeg;base64,/.test(j.pics[k]))await tx("readwrite",s=>s.put(j.pics[k],k));await loadPics();di=0;draw(1);toast("불러왔어요")}catch{toast("이 앱의 백업 파일이 아니에요")}},".json,application/json")},
reset(){if(!confirm("일정만 처음 상태로 돌릴까요? 찜, 메모, 사진은 남아요."))return;S.days=fresh().days;save();toast("처음 일정으로 돌렸어요")}};
document.addEventListener("click",e=>{const b=e.target.closest("[data-a]");if(b)A[b.dataset.a]?.(b);else if(e.target===dlg)close()});
document.addEventListener("change",e=>{const k=e.target.dataset?.c;if(k){e.target.checked?S.chk[k]=1:delete S.chk[k];save();if($("#pn")){const L=[...CHECK.map(x=>x[1]),...S.add],n=L.filter(x=>S.chk[x]).length;$("#pn").textContent=`${L.length}개 중 ${n}개 했어요`;$(".bar i").style.width=Math.round(n/L.length*100)+"%"}}});
const search=e=>{if(e.target.id!=="q")return;q=e.target.value;const t=document.createElement("div");t.innerHTML=V.find();$("#list").replaceWith(t.querySelector("#list"))};document.addEventListener("input",search);
dlg.addEventListener("close",()=>{dlg.innerHTML="";if(tab==="find"||tab==="club"){const y=scrollY;draw();scrollTo(0,y)}});
loadPics().then(()=>draw());getWx();
if("serviceWorker"in navigator){if(navigator.serviceWorker.controller)navigator.serviceWorker.addEventListener("controllerchange",()=>toast("새 내용을 받았어요. 앱을 껐다 켜면 보여요"));const done=()=>{off="완료. 인터넷이 없어도 열려요.";if(tab==="prep"&&!dlg.open)draw()};navigator.serviceWorker.register("sw.js").then(()=>navigator.serviceWorker.ready).then(done).catch(()=>{if(navigator.serviceWorker.controller)done();else{off="아직 안 됐어요. 인터넷이 될 때 앱을 다시 열어 주세요.";if(tab==="prep")draw()}})}navigator.storage?.persist?.();
