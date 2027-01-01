/* متجر BHB — واجهة v2 (بلا مكتبات، بلا طلبات خارجية) */
(function(){
"use strict";
var S=window.STORE||{}, $=function(s,r){return (r||document).querySelector(s)}, $$=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};
var esc=function(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})};
var fmt=function(n){return String(Math.round(Number(n)||0))};

var DEF_WIL=[[1,"أدرار"],[2,"الشلف"],[3,"الأغواط"],[4,"أم البواقي"],[5,"باتنة"],[6,"بجاية"],[7,"بسكرة"],[8,"بشار"],[9,"البليدة"],[10,"البويرة"],[11,"تمنراست"],[12,"تبسة"],[13,"تلمسان"],[14,"تيارت"],[15,"تيزي وزو"],[16,"الجزائر"],[17,"الجلفة"],[18,"جيجل"],[19,"سطيف"],[20,"سعيدة"],[21,"سكيكدة"],[22,"سيدي بلعباس"],[23,"عنابة"],[24,"قالمة"],[25,"قسنطينة"],[26,"المدية"],[27,"مستغانم"],[28,"المسيلة"],[29,"معسكر"],[30,"ورقلة"],[31,"وهران"],[32,"البيض"],[33,"إليزي"],[34,"برج بوعريريج"],[35,"بومرداس"],[36,"الطارف"],[37,"تندوف"],[38,"تيسمسيلت"],[39,"الوادي"],[40,"خنشلة"],[41,"سوق أهراس"],[42,"تيبازة"],[43,"ميلة"],[44,"عين الدفلى"],[45,"النعامة"],[46,"عين تموشنت"],[47,"غرداية"],[48,"غليزان"],[49,"تيميمون"],[50,"برج باجي مختار"],[51,"أولاد جلال"],[52,"بني عباس"],[53,"عين صالح"],[54,"عين قزام"],[55,"تقرت"],[56,"جانت"],[57,"المغير"],[58,"المنيعة"]];
var WIL=(S.wilayas&&S.wilayas.length)?S.wilayas:DEF_WIL;

/* إعدادات v2 (v2-config.js) فوق الافتراضية */
var DEF={brandPos:"center",logo:"",hidden:[],singlePage:true,landing:["head","gallery","price","offers","bullets","desc","delivery","form","more"],align:"center",qtyStepper:true,buyAnim:"shine",stickyBar:true,marqueeOn:true,marquee:["💵 الدفع عند الاستلام","🚚 التوصيل 58 ولاية"]};
var V={}, U=window.STORE_V2||{}, UI=(S.ui&&typeof S.ui==="object")?S.ui:{};
for(var k in DEF) V[k]=DEF[k];
for(var k2 in U) if(Object.prototype.hasOwnProperty.call(U,k2)) V[k2]=U[k2];
/* إعدادات data.js (تتعدّل من المنصة) فوق v2-config.js */
for(var k3 in UI) if(Object.prototype.hasOwnProperty.call(UI,k3)) V[k3]=UI[k3];

var BLOCKS=["head","gallery","price","offers","bullets","desc","delivery","form","more","trust"];

var P=null;
var st={qty:1,size:"",color:"",busy:false,img:0};
var ct={name:"",phone:"",wilaya:"",commune:"",dtype:"home"};

/* ---------- المنتوجات ---------- */
function visible(){
  var hid=V.hidden||[];
  return (S.products||[]).filter(function(p){return p && p.active!==false && p.hidden!==true && hid.indexOf(p.id)<0});
}
function findP(id){var ps=visible();for(var i=0;i<ps.length;i++)if(ps[i].id===id)return ps[i];return ps[0]||null}
function shown(k){return !(P&&P.hide&&P.hide[k])}
function cur(){return (P&&P.currency)||"دج"}
function ctaText(){return (P&&P.cta)||"🛒 اطلب الآن"}
function findX(id){var a=(P&&P.blocks)||[];for(var i=0;i<a.length;i++)if(a[i]&&String(a[i].id)===String(id))return a[i];return null}
function layoutOf(){
  var L=(P&&Array.isArray(P.layout)&&P.layout.length)?P.layout:(V.landing||[]);
  return L.map(String).filter(function(k){
    if(BLOCKS.indexOf(k)>=0)return true;
    if(k.indexOf("x:")===0){var b=findX(k.slice(2));return !!b&&b.on!==false}
    return false;
  });
}
function blockHidden(k){
  var h=(P&&P.hide)||{};
  if(h[k]===true)return true;
  if(k==="desc"&&h.description)return true;
  if(k==="gallery"&&h.images)return true;
  return false;
}
function customHTML(b){
  if(!b)return "";
  if(b.type==="heading")return b.text?'<h2 class="sec-t">'+esc(b.text)+'</h2>':"";
  if(b.type==="text")return b.text?'<p class="desc">'+esc(b.text)+'</p>':"";
  if(b.type==="image")return b.url?'<img class="x-img" src="'+esc(b.url)+'" alt="'+esc(b.alt||(P?P.name:""))+'" loading="lazy" decoding="async">':"";
  if(b.type==="bullets")return (b.items&&b.items.length)?'<ul class="blist">'+b.items.map(function(x){return '<li>'+esc(x)+'</li>'}).join("")+'</ul>':"";
  if(b.type==="button")return b.url?'<a class="cta '+animCls()+'" href="'+esc(b.url)+'" target="_blank" rel="noopener">'+esc(b.text||"اطلب الآن")+'</a>':'<button type="button" class="cta '+animCls()+'" data-scroll="order">'+esc(b.text||"اطلب الآن")+'</button>';
  return "";
}

/* ---------- التوصيل ---------- */
function wcfg(code){var bw=(S.delivery||{}).byWilaya||{};var k=String(code);return bw[k]||bw[("0"+k).slice(-2)]||null}
function wOff(code){var w=wcfg(code);return !!(w&&(w.off===true||w.enabled===false))}
function delFor(code,type,sub){var d=S.delivery||{};if(d.freeFrom>0&&Number(sub)>=Number(d.freeFrom))return 0;var w=wcfg(code);if(w&&typeof w[type]==="number")return w[type];return Number(type==="office"?(d.office||0):(d.home||0))}
function wName(c){for(var i=0;i<WIL.length;i++)if(Number(WIL[i][0])===Number(c))return WIL[i][1];return ""}

/* ---------- العروض و الحساب ---------- */
function offerList(){
  if(!P||!shown("offers")||!(P.offers||[]).length)return [];
  return P.offers.filter(function(o){return o&&o.show!==false&&Number(o.qty)>0});
}
function firstQty(){var L=offerList();return L.length?(Number(L[0].qty)||1):1}
function offerFor(q){
  var L=offerList(), o=null;
  for(var i=0;i<L.length;i++)if(Number(L[i].qty)===Number(q)){o=L[i];break}
  if(!o){o={qty:q,price:(Number(P.price)||0)*Number(q),label:q+" قطع"}}
  return o;
}
function totals(){var o=offerFor(st.qty),sub=Number(o.price)||0,del=delFor(ct.wilaya,ct.dtype,sub);return {sub:sub,del:del,total:sub+del,label:o.label||("× "+st.qty)}}
function pad2(x){var s=String(x||"");return s.length<2?("0"+s).slice(-2):s}

function animCls(){return (V.buyAnim&&V.buyAnim!=="none")?("anim-"+V.buyAnim):""}
function alignCls(a){return a==="right"?"right":(a==="left"?"left":"center")}

/* ---------- بلوكات اللاندينغ ---------- */
function headHTML(){
  var hd=(shown("headline")&&P.headline)?P.headline:P.name;
  return '<span class="eyebrow">🛒 الدفع عند الاستلام</span><h1 class="hero-t">'+esc(hd)+'</h1>'+
    ((shown("subtitle")&&P.subtitle)?'<p class="sub">'+esc(P.subtitle)+'</p>':'');
}
function galleryHTML(){
  if(!shown("images")||!(P.images||[]).length)return "";
  var imgs=P.images, i=st.img<imgs.length?st.img:0, src=imgs[i]||imgs[0];
  return '<button type="button" class="hero-img zoomable" id="mainImg" aria-label="تكبير صورة المنتج"><img src="'+esc(src)+'" alt="'+esc(P.name)+'" width="800" height="800" '+(i===0?'fetchpriority="high" ':'')+'decoding="async"></button>'+
    (imgs.length>1?'<div class="thumbs">'+imgs.map(function(im,ix){return '<button type="button" class="thumb'+(ix===i?' on':'')+'" data-img="'+ix+'" aria-label="صورة '+(ix+1)+'"><img src="'+esc(im)+'" alt="" width="60" height="60" loading="lazy" decoding="async"></button>'}).join("")+'</div>':'');
}
function priceHTML(){
  var price=Number(P.price)||0, old=Number(P.oldPrice)||0, save=(shown("oldPrice")&&old>price);
  return '<div class="prow"><b class="price">'+fmt(price)+' <small>'+esc(cur())+'</small></b>'+
    (save?'<s class="old">'+fmt(old)+'</s><span class="save">توفّر '+fmt(old-price)+' '+esc(cur())+'</span>':'')+'</div>';
}
function offersHTML(){
  var L=offerList(); if(!L.length)return "";
  return '<h2 class="sec-t">🎁 اختار العرض</h2><div class="offers" id="offers">'+L.map(function(o){
    var on=Number(o.qty)===Number(st.qty), unit=Math.round(Number(o.price)/Number(o.qty));
    return '<button type="button" class="offer'+(on?' on':'')+'" data-qty="'+o.qty+'" aria-pressed="'+(on?'true':'false')+'">'+
      (o.badge?'<span class="badge">'+esc(o.badge)+'</span>':'')+
      '<span class="o-qty">'+esc(o.label||(o.qty+" قطع"))+'</span>'+
      '<span class="o-unit">'+fmt(unit)+' '+esc(cur())+' للقطعة</span>'+
      '<span class="o-price">'+fmt(o.price)+' '+esc(cur())+'</span></button>';
  }).join("")+'</div>';
}
function bulletsHTML(){
  if(!shown("bullets")||!(P.bullets||[]).length)return "";
  return '<ul class="blist">'+P.bullets.map(function(b){return '<li>'+esc(b)+'</li>'}).join("")+'</ul>';
}
function descHTML(){
  if(!shown("description")||!P.description)return "";
  return '<p class="desc">'+esc(P.description)+'</p>';
}
function deliveryHTML(){
  var d=S.delivery||{}, home=Number(d.home||0), office=Number(d.office||0);
  return '<div class="deliv"><h2 class="sec-t">🚚 التوصيل لكل ولايات الوطن</h2><div class="dgrid">'+
    '<div class="dcell"><b>🏠 للدار</b><span>'+fmt(home)+' '+esc(cur())+'</span></div>'+
    '<div class="dcell"><b>🏢 للمكتب</b><span>'+fmt(office)+' '+esc(cur())+'</span></div>'+
    '<div class="dcell"><b>💵 الدفع</b><span>عند الاستلام</span></div></div>'+
    (d.freeFrom>0?'<p class="dnote">توصيل بلاش من '+fmt(d.freeFrom)+' '+esc(cur())+'</p>':'')+'</div>';
}
function trustHTML(){
  return '<div class="deliv"><div class="dgrid">'+
    '<div class="dcell"><b>✅ الدفع عند الاستلام</b><span>ما تخلصش قبل ما توصلك</span></div>'+
    '<div class="dcell"><b>🚚 58 ولاية</b><span>للدار ولا للمكتب</span></div>'+
    '<div class="dcell"><b>📞 تأكيد بالهاتف</b><span>نتصلو بيك قبل الإرسال</span></div></div></div>';
}
function sizeColorHTML(){
  var h="";
  if(shown("sizes")&&(P.sizes||[]).length)h+='<label class="lbl">📏 المقاس</label><div class="chips" id="sizeRow">'+P.sizes.map(function(s){return '<button type="button" class="chip'+(st.size===s?' on':'')+'" data-size="'+esc(s)+'" aria-pressed="'+(st.size===s?'true':'false')+'">'+esc(s)+'</button>'}).join("")+'</div>';
  if(shown("colors")&&(P.colors||[]).length)h+='<label class="lbl">🎨 اللون</label><div class="chips" id="colorRow">'+P.colors.map(function(c){return '<button type="button" class="chip'+(st.color===c?' on':'')+'" data-color="'+esc(c)+'" aria-pressed="'+(st.color===c?'true':'false')+'">'+esc(c)+'</button>'}).join("")+'</div>';
  return h;
}
function communesOf(code){
  var c=window.DZ_COMMUNES?window.DZ_COMMUNES[pad2(code)]:null;
  if(!c)return null;
  return typeof c==="string"?c.split("|"):c;
}
function communeHTML(){
  var list=ct.wilaya?communesOf(ct.wilaya):null;
  if(list&&list.length)return '<select id="fCommune" class="in" autocomplete="address-level3"><option value="">🏘️ البلدية</option>'+list.map(function(c){return '<option'+(ct.commune===c?' selected':'')+'>'+esc(c)+'</option>'}).join("")+'</select>';
  return '<input id="fCommune" class="in" autocomplete="address-level3" placeholder="🏘️ البلدية" value="'+esc(ct.commune)+'">';
}
function wopts(){
  return WIL.filter(function(w){return !wOff(w[0])}).map(function(w){return '<option value="'+w[0]+'"'+(String(ct.wilaya)===String(w[0])?' selected':'')+'>'+w[0]+' - '+esc(w[1])+'</option>'}).join("");
}
function formHTML(){
  return '<div class="formcard" id="order"><h2 class="sec-t">املأ معلوماتك 🚀</h2><p class="sub center">💵 الدفع عند الاستلام · 🚚 58 ولاية</p>'+
    '<label class="lbl" for="fName">الاسم</label><input id="fName" class="in" autocomplete="name" placeholder="الاسم الكامل" value="'+esc(ct.name)+'">'+
    '<label class="lbl" for="fPhone">الهاتف</label><input id="fPhone" class="in" dir="ltr" inputmode="tel" autocomplete="tel" placeholder="0555123456" value="'+esc(ct.phone)+'">'+
    '<div class="two"><div><label class="lbl" for="fWilaya">الولاية</label><select id="fWilaya" class="in"><option value="">📍 الولاية</option>'+wopts()+'</select></div><div><label class="lbl" for="fCommune">البلدية</label><span id="communeWrap">'+communeHTML()+'</span></div></div>'+
    '<label class="lbl">نوع التوصيل</label><div class="row" id="dtypeRow"><button type="button" class="chip'+(ct.dtype==="home"?' on':'')+'" data-dtype="home" aria-pressed="'+(ct.dtype==="home"?'true':'false')+'">🏠 للدار</button><button type="button" class="chip'+(ct.dtype==="office"?' on':'')+'" data-dtype="office" aria-pressed="'+(ct.dtype==="office"?'true':'false')+'">🏢 للمكتب</button></div>'+
    sizeColorHTML()+
    (V.qtyStepper?'<div class="qtyrow"><span class="lbl" style="margin:0">الكمية</span><div class="qty"><button type="button" class="qb" data-step="-1" aria-label="نقص الكمية">−</button><span class="qv" id="qval" aria-live="polite">'+st.qty+'</span><button type="button" class="qb plus" data-step="1" aria-label="زيد الكمية">+</button></div></div>':'')+
    '<div class="sum"><div class="r"><span>المنتج</span><span>'+esc(P.name)+'</span></div><div class="r"><span>الكمية</span><span id="sQty">'+st.qty+'</span></div><div class="r"><span>ثمن السلعة</span><span id="sSub"></span></div><div class="r"><span>التوصيل</span><span id="sDel"></span></div><div class="r total"><span>المجموع</span><span id="sTotal"></span></div></div>'+
    '<button type="button" class="cta '+animCls()+'" id="submitBtn">'+esc(ctaText())+'</button><p class="note">بالضغط على «اطلب الآن» تسجّل طلبك — ما تخلصش قبل ما توصلك.</p><div class="err" id="errBox" role="alert"></div></div>';
}
function moreHTML(){
  var ps=visible(); if(!ps.length)return "";
  var single=!!V.singlePage;
  return '<h2 class="sec-t">🛍️ المنتجات</h2><div class="pgrid">'+ps.map(function(p){
    var h=p.hide||{}, img=(!h.images&&p.images&&p.images[0])?p.images[0]:"", isCur=!!(P&&p.id===P.id);
    var inner='<span class="pimg">'+(img?'<img src="'+esc(img)+'" alt="'+esc(p.name)+'" width="400" height="400" loading="lazy" decoding="async">':'')+'</span>'+
      '<span class="pname">'+esc(p.name)+'</span>'+
      '<span class="ppr">'+fmt(p.price)+' '+esc(p.currency||"دج")+((!h.oldPrice&&p.oldPrice>p.price)?' <s>'+fmt(p.oldPrice)+'</s>':'')+'</span>'+
      '<span class="pbtn">'+(isCur&&single?'المعروض الآن':(single?'اطلب الآن':'شوف المنتوج'))+'</span>';
    if(single)return '<button type="button" class="pcard'+(isCur?' cur':'')+'" data-pick="'+esc(p.id)+'" aria-label="'+esc(p.name)+'">'+inner+'</button>';
    return '<a class="pcard'+(isCur?' cur':'')+'" href="?id='+encodeURIComponent(p.id)+'">'+inner+'</a>';
  }).join("")+'</div>';
}

function blockHTML(key){
  if(String(key).indexOf("x:")===0)return customHTML(findX(String(key).slice(2)));
  switch(key){
    case "head":return headHTML();
    case "gallery":return galleryHTML();
    case "price":return priceHTML();
    case "offers":return offersHTML();
    case "bullets":return bulletsHTML();
    case "desc":return descHTML();
    case "delivery":return deliveryHTML();
    case "form":return formHTML();
    case "more":return moreHTML();
    case "trust":return trustHTML();
  }
  return "";
}

/* ---------- الرسم ---------- */
function paint(){
  if(!P)return;
  var t=totals(), c=cur();
  var qv=$("#qval"); if(qv)qv.textContent=st.qty;
  var sq=$("#sQty"); if(sq)sq.textContent=st.qty;
  var ss=$("#sSub"); if(ss)ss.textContent=fmt(t.sub)+" "+c;
  var sd=$("#sDel"); if(sd)sd.textContent=t.del?fmt(t.del)+" "+c:"بلاش 🎉";
  var stt=$("#sTotal"); if(stt)stt.textContent=fmt(t.total)+" "+c;
  var sp=$("#stickyP"); if(sp)sp.textContent=fmt(t.total)+" "+c;
  $$(".offer").forEach(function(b){var on=Number(b.getAttribute("data-qty"))===Number(st.qty);b.classList.toggle("on",on);b.setAttribute("aria-pressed",on?"true":"false")});
  $$("#dtypeRow .chip").forEach(function(b){var on=b.getAttribute("data-dtype")===ct.dtype;b.classList.toggle("on",on);b.setAttribute("aria-pressed",on?"true":"false")});
}

var io=null;
function initReveal(){
  var rv=$$(".rv");
  if(!rv.length)return;
  if(!("IntersectionObserver" in window)){rv.forEach(function(e){e.classList.add("in")});return;}
  if(io)io.disconnect();
  io=new IntersectionObserver(function(entries){entries.forEach(function(en){if(en.isIntersecting){en.target.classList.add("in");io.unobserve(en.target)}})},{rootMargin:"0px 0px -6% 0px"});
  rv.forEach(function(e){io.observe(e)});
}

function renderLanding(){
  var order=layoutOf().filter(function(b){return !blockHidden(b)});
  var land=$("#land");
  land.className="wrap al-"+alignCls(V.align);
  land.innerHTML=order.map(function(b){var h=blockHTML(b);return h?('<section class="blk blk-'+b+'" id="blk-'+b+'">'+h+'</section>'):''}).join("");
  var RVK=["desc","delivery","trust","more"];
  $$("#land .blk").forEach(function(b,idx){
    if(idx<2)return;
    for(var i=0;i<RVK.length;i++)if(b.classList.contains("blk-"+RVK[i])){b.classList.add("rv");break}
  });
  initReveal();
  paint();
}

function renderSticky(){
  var old=$(".sticky"); if(old&&old.parentNode)old.parentNode.removeChild(old);
  if(!V.stickyBar)return;
  var bar=document.createElement("div"); bar.className="sticky";
  bar.innerHTML='<div class="sticky-in"><div><b id="stickyP"></b><small>الدفع عند الاستلام</small></div><button type="button" class="cta sm '+animCls()+'" id="stickyBtn">'+esc(ctaText())+'</button></div>';
  document.body.appendChild(bar);
  paint();
}

/* ---------- تبديل المنتوج ---------- */
function setProduct(id){
  var np=findP(id); if(!np)return;
  P=np; st.qty=firstQty(); st.size=""; st.color=""; st.busy=false; st.img=0;
  document.title=(P.headline||P.name)+" — "+(S.brand||"المتجر");
  renderLanding(); renderSticky();
  try{history.replaceState(null,"","?id="+encodeURIComponent(P.id))}catch(e){}
  try{window.scrollTo({top:0,behavior:"smooth"})}catch(e){window.scrollTo(0,0)}
}
function resetOrder(){
  st.busy=false; st.qty=firstQty(); st.size=""; st.color=""; st.img=0;
  ct={name:"",phone:"",wilaya:"",commune:"",dtype:"home"};
  renderLanding(); renderSticky();
  try{window.scrollTo({top:0,behavior:"smooth"})}catch(e){}
}

/* ---------- التحقق و الإرسال ---------- */
function phoneOk(v){
  var d=String(v||"").replace(/[\s\-\.]/g,"").replace(/^\+?213/,"0").replace(/^00213/,"0");
  if(/^[567]\d{8}$/.test(d))d="0"+d;
  return /^0[567]\d{8}$/.test(d)?d:null;
}
function err(m,sel){
  var s=$("#submitBtn"); if(s){s.disabled=false;s.textContent=ctaText()}
  st.busy=false;
  var b=$("#errBox"); if(b)b.classList.remove("show");
  var el=sel?$(sel):null;
  if(el){
    var p=el.parentNode, old=p?p.querySelector(".ferr"):null;
    if(old)old.remove();
    var d=document.createElement("div"); d.className="ferr"; d.setAttribute("role","alert"); d.textContent=m;
    if(p)p.insertBefore(d,el);
    el.classList.add("bad");
    try{el.scrollIntoView({behavior:"smooth",block:"center"})}catch(e){}
    setTimeout(function(){el.classList.remove("bad")},2800);
    setTimeout(function(){if(d.parentNode)d.remove()},7000);
  }else if(b){b.textContent=m;b.classList.add("show");try{b.scrollIntoView({behavior:"smooth",block:"center"})}catch(e){}}
}
function waLink(d){
  var num=String(S.whatsapp||"").replace(/\D/g,"");
  if(!/^213\d{9}$/.test(num))return "";
  return "https://wa.me/"+num+"?text="+encodeURIComponent("سلام، بغيت نأكد طلبي "+(d.ref?("— "+d.ref):"")+(d.total?(" — "+d.total+" دج"):""));
}
function showThanks(d){
  var box=$("#order"); if(!box)return;
  var wa=waLink(d);
  box.className="formcard thanks";
  box.innerHTML='<div class="tick" aria-hidden="true">✓</div><h2 class="sec-t">شكراً! تلقّينا طلبك ✅</h2>'+
    '<p class="sub center">نتصلو بيك في أقرب وقت باش نأكدو الطلب قبل ما نبعثوه.</p>'+
    '<div class="sum"><div class="r"><span>العرض</span><span>'+esc(d.offer)+'</span></div><div class="r"><span>الكمية</span><span>'+esc(d.qty)+'</span></div><div class="r"><span>رقم الطلب</span><span dir="ltr">'+esc(d.ref)+'</span></div><div class="r total"><span>المجموع</span><span dir="ltr">'+fmt(d.total)+' دج</span></div></div>'+
    (wa?'<a class="wa" href="'+esc(wa)+'" target="_blank" rel="noopener">💬 أكّد على واتساب</a>':'')+
    '<button type="button" class="linkbtn" id="newOrderBtn">🛒 طلب جديد</button>';
  var sb=$(".sticky"); if(sb&&sb.parentNode)sb.parentNode.removeChild(sb);
  try{box.scrollIntoView({behavior:"smooth",block:"center"})}catch(e){}
}
function submit(){
  if(st.busy||!P)return;
  var e=$("#errBox"); if(e)e.classList.remove("show");
  var name=($("#fName")?$("#fName").value:"").trim();
  var phoneRaw=$("#fPhone")?$("#fPhone").value:"";
  var ph=phoneOk(phoneRaw);
  var w=$("#fWilaya")?$("#fWilaya").value:"";
  var c=$("#fCommune")?($("#fCommune").value||"").trim():"";
  ct.name=name; ct.phone=phoneRaw; ct.wilaya=w; ct.commune=c;
  if(name.length<2)return err("اكتب اسمك الكامل.","#fName");
  if(!ph)return err("رقم الهاتف ماشي صحيح (05/06/07).","#fPhone");
  if(!w)return err("اختار الولاية.","#fWilaya");
  if(!c)return err("اختار البلدية.","#fCommune");
  if(shown("sizes")&&(P.sizes||[]).length&&!st.size)return err("اختار المقاس.","#sizeRow");
  if(shown("colors")&&(P.colors||[]).length&&!st.color)return err("اختار اللون.","#colorRow");
  var t=totals(), ref="ORD-"+Date.now().toString(36).toUpperCase().slice(-6)+Math.floor(Math.random()*90+10);
  var d={ref:ref,product:P.name,name:name,phone:ph,wilaya:String(w),wilaya_name:wName(Number(w)),commune:c,offer:t.label,qty:st.qty,price:t.sub,delivery:t.del,total:t.total,delivery_type:ct.dtype,size:st.size,color:st.color,page:"product",url:location.href,ts:new Date().toISOString()};
  st.busy=true;
  var b=$("#submitBtn"); if(b){b.disabled=true;b.textContent="⏳ جاري تسجيل الطلب…"}
  try{
    if(navigator.sendBeacon){navigator.sendBeacon(S.endpoint,new Blob([JSON.stringify(d)],{type:"text/plain;charset=utf-8"}))}
    else{fetch(S.endpoint,{method:"POST",mode:"no-cors",keepalive:true,headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(d)}).catch(function(){})}
  }catch(e2){}
  done(d);
}
function done(d){
  try{sessionStorage.setItem("cod_last_order",JSON.stringify({total:d.total,qty:d.qty,offer:d.offer,ref:d.ref,product:P.name}))}catch(e){}
  if(V.singlePage||V.thanks==="inline"){showThanks(d);return}
  location.href="thanks.html?total="+encodeURIComponent(d.total)+"&qty="+encodeURIComponent(d.qty)+"&ref="+encodeURIComponent(d.ref)+"&offer="+encodeURIComponent(d.offer);
}

/* ---------- اللايتبوكس (زوم الصورة) ---------- */
var lb=null;
function initLb(){
  if(lb)return;
  lb=document.createElement("div"); lb.className="lb"; lb.id="lb"; lb.setAttribute("aria-hidden","true"); lb.innerHTML='<img alt="">';
  document.body.appendChild(lb);
  lb.addEventListener("click",closeLb);
  document.addEventListener("keydown",function(ev){if(ev.key==="Escape")closeLb()});
}
function openLb(src){
  if(!src||!lb)return;
  var im=lb.querySelector("img"); im.src=src; im.alt=P?P.name:"";
  lb.classList.add("on"); lb.setAttribute("aria-hidden","false"); document.body.classList.add("lb-open");
}
function closeLb(){
  if(!lb||!lb.classList.contains("on"))return;
  lb.classList.remove("on"); lb.setAttribute("aria-hidden","true"); document.body.classList.remove("lb-open");
}

/* ---------- الأحداث ---------- */
function bind(){
  document.addEventListener("click",function(ev){
    var t=ev.target; if(!t||!t.closest)return;
    var q=t.closest("[data-qty]");
    if(q){var nq=parseInt(q.getAttribute("data-qty"),10)||1;st.qty=Math.max(1,Math.min(20,nq));paint();return}
    var s=t.closest("[data-step]");
    if(s){st.qty=Math.max(1,Math.min(20,st.qty+(parseInt(s.getAttribute("data-step"),10)||0)));paint();return}
    var dt=t.closest("[data-dtype]");
    if(dt){ct.dtype=dt.getAttribute("data-dtype");paint();return}
    var sz=t.closest("[data-size]");
    if(sz){st.size=sz.getAttribute("data-size");$$("#sizeRow .chip").forEach(function(b){var on=b===sz;b.classList.toggle("on",on);b.setAttribute("aria-pressed",on?"true":"false")});return}
    var co=t.closest("[data-color]");
    if(co){st.color=co.getAttribute("data-color");$$("#colorRow .chip").forEach(function(b){var on=b===co;b.classList.toggle("on",on);b.setAttribute("aria-pressed",on?"true":"false")});return}
    var th=t.closest("[data-img]");
    if(th){st.img=parseInt(th.getAttribute("data-img"),10)||0;var g=$("#blk-gallery");if(g)g.innerHTML=galleryHTML();return}
    var mi=t.closest("#mainImg");
    if(mi){var im=mi.querySelector("img");openLb(im?im.getAttribute("src"):"");return}
    var pk=t.closest("[data-pick]");
    if(pk){var id=pk.getAttribute("data-pick");if(P&&id===P.id){try{window.scrollTo({top:0,behavior:"smooth"})}catch(e){window.scrollTo(0,0)}}else setProduct(id);return}
    if(t.closest("#submitBtn")){submit();return}
    if(t.closest("#newOrderBtn")){resetOrder();return}
    var sc=t.closest("[data-scroll]");
    if(sc){var sid=sc.getAttribute("data-scroll");var tgt=document.getElementById(sid)||$("#order");if(tgt){try{tgt.scrollIntoView({behavior:"smooth",block:"start"})}catch(e){tgt.scrollIntoView()}}return}
    if(t.closest("#stickyBtn")){var o=$("#order");if(o){try{o.scrollIntoView({behavior:"smooth",block:"start"})}catch(e){o.scrollIntoView()}}return}
  });
  document.addEventListener("input",function(ev){
    var t=ev.target;
    if(t.id==="fName")ct.name=t.value;
    else if(t.id==="fPhone")ct.phone=t.value;
    else if(t.id==="fCommune")ct.commune=t.value;
    if(t.classList&&t.classList.contains("bad")){
      t.classList.remove("bad");
      var p=t.parentNode, f=p?p.querySelector(".ferr"):null;
      if(f)f.remove();
    }
  });
  document.addEventListener("change",function(ev){
    var t=ev.target;
    if(t.id==="fWilaya"){ct.wilaya=t.value;ct.commune="";var w=$("#communeWrap");if(w)w.innerHTML=communeHTML();paint()}
    else if(t.id==="fCommune"){ct.commune=t.value}
  });
}

/* ---------- التوب بار ---------- */
function initChrome(){
  var brand=S.brand||"المتجر";
  var bp=(V.brandPos==="right"||V.brandPos==="left")?V.brandPos:"center";
  var hdr=$("#hdr"); if(hdr)hdr.className="hdr pos-"+bp;
  var b=$("#brand");
  if(b){
    if(V.logo)b.innerHTML='<img class="blogo" src="'+esc(V.logo)+'" alt="" width="26" height="26"><span>'+esc(brand)+'</span>';
    else b.textContent=brand;
  }
  var on=V.marqueeOn!==false;
  var ann=document.querySelector(".announce");
  if(ann)ann.style.display=on?"":"none";
  if(on){
    var list=(V.marquee&&V.marquee.length)?V.marquee:["💵 الدفع عند الاستلام","🚚 التوصيل 58 ولاية"];
    var items=list.map(function(x){return '<span class="ann-item">'+esc(x)+'</span>'}).join("");
    var tr=$("#annTrack"); if(tr)tr.innerHTML=items+items;
  }
  var fb=$("#footBrand"); if(fb)fb.textContent=brand;
  var yr=$("#yr"); if(yr)yr.textContent=String(new Date().getFullYear());
}

/* ---------- البدء ---------- */
function init(){
  initChrome();
  initLb();
  bind();
  var ps=visible();
  if(!ps.length){
    var l=$("#land"); if(l)l.innerHTML='<p class="loading">ما كاينش منتوجات. زيد واحد فـ data.js</p>';
    return;
  }
  var id=new URLSearchParams(location.search).get("id");
  P=findP(id)||ps[0];
  st.qty=firstQty();
  document.title=(P.headline||P.name)+" — "+(S.brand||"المتجر");
  renderLanding();
  renderSticky();
}
init();
})();
