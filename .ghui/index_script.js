(function(){
"use strict";
var S=window.STORE||{}, $=function(s,r){return (r||document).querySelector(s)}, $$=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};
var esc=function(s){return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})};
var fmt=function(n){return Math.round(Number(n)||0).toLocaleString("en-US").replace(/,/g," ")};
var WIL=[[1,"أدرار"],[2,"الشلف"],[3,"الأغواط"],[4,"أم البواقي"],[5,"باتنة"],[6,"بجاية"],[7,"بسكرة"],[8,"بشار"],[9,"البليدة"],[10,"البويرة"],[11,"تمنراست"],[12,"تبسة"],[13,"تلمسان"],[14,"تيارت"],[15,"تيزي وزو"],[16,"الجزائر"],[17,"الجلفة"],[18,"جيجل"],[19,"سطيف"],[20,"سعيدة"],[21,"سكيكدة"],[22,"سيدي بلعباس"],[23,"عنابة"],[24,"قالمة"],[25,"قسنطينة"],[26,"المدية"],[27,"مستغانم"],[28,"المسيلة"],[29,"معسكر"],[30,"ورقلة"],[31,"وهران"],[32,"البيض"],[33,"إليزي"],[34,"برج بوعريريج"],[35,"بومرداس"],[36,"الطارف"],[37,"تندوف"],[38,"تيسمسيلت"],[39,"الوادي"],[40,"خنشلة"],[41,"سوق أهراس"],[42,"تيبازة"],[43,"ميلة"],[44,"عين الدفلى"],[45,"النعامة"],[46,"عين تموشنت"],[47,"غرداية"],[48,"غليزان"],[49,"تيميمون"],[50,"برج باجي مختار"],[51,"أولاد جلال"],[52,"بني عباس"],[53,"عين صالح"],[54,"عين قزام"],[55,"تقرت"],[56,"جانت"],[57,"المغير"],[58,"المنيعة"]];
var CM={};
function loadCommunes(){ try{ fetch("https://raw.githubusercontent.com/wadiemendja/algeria-communes-wilayas/main/algeria-communes-58-wilayas.json").then(function(r){return r.json()}).then(function(a){a.forEach(function(c){var k=String(c.wilaya_code).padStart(2,"0");(CM[k]=CM[k]||[]).push(c.commune_name)}); fillCommunes(); }).catch(function(){}); }catch(e){} }
function wcfg(code){var bw=(S.delivery||{}).byWilaya||{};var k=String(code);return bw[k]||bw[("0"+k).slice(-2)]||null}
function wOff(code){var w=wcfg(code);return !!(w&&(w.off===true||w.enabled===false))}
function delFor(code,type,sub){var d=S.delivery||{};if(d.freeFrom>0&&sub>=d.freeFrom)return 0;var w=wcfg(code);if(w&&typeof w[type]==="number")return w[type];return Number(type==="office"?(d.office||0):(d.home||0))}
function wName(c){for(var i=0;i<WIL.length;i++)if(WIL[i][0]===c)return WIL[i][1];return ""}

function pageType(p){var v=String((p&&p.page)||"");return (v==="landing"||v==="product"||v==="both")?v:"both"}
function inCatalog(p){return pageType(p)!=="landing"}

function listView(){
  var ps=(S.products||[]).filter(function(p){return p.active!==false&&inCatalog(p)});
  if(!ps.length){$("#app").innerHTML='<p style="padding:30px;text-align:center">ما كاينش منتوجات. زيد واحد فـ data.js</p>';return}
  $("#app").innerHTML='<h1 class="h1">'+esc(S.brand||"المتجر")+'</h1><p class="sub">اختار المنتوج و اطلب — الدفع عند الاستلام</p><div class="grid">'+
  ps.map(function(p){var h=p.hide||{},img=(h.images?[]:(p.images||[]))[0]||"";return '<article class="card pcard"><a href="?id='+encodeURIComponent(p.id)+'">'+(img?'<div class="hero-img"><img src="'+esc(img)+'" alt="'+esc(p.name)+'" loading="lazy"></div>':'')+'<h2>'+esc(p.name)+'</h2><div class="pr">'+fmt(p.price)+' '+esc(p.currency||"دج")+((!h.oldPrice&&p.oldPrice>p.price)?'<s>'+fmt(p.oldPrice)+'</s>':'')+'</div></a><a class="cta sm" style="margin-top:10px;display:block" href="?id='+encodeURIComponent(p.id)+'">🛒 اطلب الآن</a></article>'}).join("")+'</div><footer class="foot"><b>'+esc(S.brand||"")+'</b><br>© '+new Date().getFullYear()+' — الدفع عند الاستلام</footer>';
}

var st={qty:1,off:null,dtype:"home",wilaya:"",size:"",color:"",busy:false};
var P=null, MODE="product";
function findP(id){var ps=S.products||[];for(var i=0;i<ps.length;i++)if(ps[i].id===id)return ps[i];return ps[0]}
function shown(k){return !(P&&P.hide&&P.hide[k])}

/* ── ترتيب عناصر الصفحة (سطور القسم «المنتجات» ← 📄 السطور) ── */
var BLOCKS=["head","gallery","price","offers","bullets","desc","delivery","form","more","trust"];
function findBlock(id){var b=(P&&P.blocks)||[];for(var i=0;i<b.length;i++)if(b[i]&&String(b[i].id)===String(id))return b[i];return null}
function layoutShow(){
  var u=S.ui||{};
  var def=(u.landing&&u.landing.length)?u.landing.slice():["head","gallery","price","offers","bullets","desc","delivery","form","more"];
  var L=(P&&Array.isArray(P.layout)&&P.layout.length)?P.layout.slice():def;
  return L.map(String).filter(function(k){
    if(k.indexOf("x:")===0)return !!findBlock(k.slice(2));
    return BLOCKS.indexOf(k)>=0;
  });
}
function blockOn(k){
  if(k.indexOf("x:")===0){var b=findBlock(k.slice(2));return !!(b&&b.on!==false)}
  return shown(k);
}

function offerFor(q){if(!shown("offers"))return {qty:q,price:Number(P.price)*q,label:q+" قطع"};var o=st.off||(P.offers||[]).filter(function(x){return x.qty===q})[0];return o||{qty:q,price:Number(P.price)*q,label:q+" قطع"}}
function totals(){var o=offerFor(st.qty),sub=Number(o.price)||0,del=delFor(st.wilaya,st.dtype,sub);return {sub:sub,del:del,total:sub+del,label:o.label||("× "+st.qty)}}

function moreHTML(){
  var others=(S.products||[]).filter(function(x){return x.active!==false&&x.id!==P.id&&inCatalog(x)});
  if(!others.length)return "";
  return '<section class="card"><h2 class="h1" style="font-size:20px;text-align:center">🛍️ منتجات أخرى</h2><div class="grid" style="gap:10px;margin-top:12px">'+
    others.slice(0,4).map(function(x){var h=x.hide||{},img=(h.images?[]:(x.images||[]))[0]||"";return '<a class="card pcard" style="padding:10px;border-radius:16px;box-shadow:none;border:1px solid var(--line)" href="?id='+encodeURIComponent(x.id)+'"><div style="display:flex;gap:10px;align-items:center">'+(img?'<img src="'+esc(img)+'" alt="'+esc(x.name)+'" style="width:56px;height:56px;object-fit:cover;border-radius:12px;flex:none" loading="lazy">':'')+'<div style="min-width:0"><b style="font-size:14px">'+esc(x.name)+'</b><div class="pr" style="font-size:15px;margin-top:2px">'+fmt(x.price)+' '+esc(x.currency||"دج")+'</div></div></div></a>'}).join("")+'</div></section>';
}

function blockHTML(k){
  if(!blockOn(k))return "";
  if(k.indexOf("x:")===0){
    var xb=findBlock(k.slice(2)); if(!xb)return "";
    if(xb.type==="heading")return xb.text?'<section class="card"><h2 class="h1" style="font-size:22px;margin-top:0">'+esc(xb.text)+'</h2></section>':"";
    if(xb.type==="text")return xb.text?'<section class="card"><p class="desc">'+esc(xb.text)+'</p></section>':"";
    if(xb.type==="image")return xb.url?'<section class="card"><div class="hero-img"><img src="'+esc(xb.url)+'" alt="'+esc(xb.alt||P.name)+'" loading="lazy"></div></section>':"";
    if(xb.type==="bullets")return (xb.items||[]).length?'<section class="card"><ul class="bullets">'+xb.items.map(function(x){return '<li>'+esc(x)+'</li>'}).join("")+'</ul></section>':"";
    if(xb.type==="button"){var bl=xb.text||"اطلب الآن";return xb.url?'<a class="cta" href="'+esc(xb.url)+'" target="_blank" rel="noopener">'+esc(bl)+'</a>':'<button type="button" class="cta go-form">'+esc(bl)+'</button>'}
    return "";
  }
  if(k==="head"){
    var hd=(shown("headline")&&P.headline)?P.headline:P.name;
    if(!hd)return "";
    return '<section class="card"><h1 class="h1" style="margin-top:0">'+esc(hd)+'</h1>'+(shown("subtitle")&&P.subtitle?'<p class="sub">'+esc(P.subtitle)+'</p>':'')+'</section>';
  }
  if(k==="gallery"){
    if(!shown("images")||!(P.images||[]).length)return "";
    return '<section class="card"><button type="button" class="hero-img zoomable" id="mainImg" aria-label="تكبير صورة المنتج"><img src="'+esc(P.images[0])+'" alt="'+esc(P.name)+'"></button>'+
      (MODE!=="landing"&&P.images.length>1?'<div class="thumbs">'+P.images.map(function(im,i){return '<button type="button" class="thumb'+(i===0?" on":"")+'" data-img="'+esc(im)+'"><img src="'+esc(im)+'" alt="صورة '+(i+1)+'" loading="lazy"></button>'}).join("")+'</div>':'')+'</section>';
  }
  if(k==="price"){
    var out='<section class="card"><div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap"><b class="price">'+fmt(P.price)+' '+esc(P.currency||"دج")+'</b>'+(shown("oldPrice")&&P.oldPrice>P.price?'<s class="old">'+fmt(P.oldPrice)+'</s><span class="save">توفّر '+fmt(P.oldPrice-P.price)+'</span>':'')+'</div>';
    if(shown("sizes")&&(P.sizes||[]).length)out+='<label class="lbl">📏 المقاس</label><div class="chips" style="justify-content:flex-start">'+P.sizes.map(function(s){return '<button type="button" class="chip'+(st.size===s?" on":"")+'" data-size="'+esc(s)+'" style="flex:none;padding:8px 14px">'+esc(s)+'</button>'}).join("")+'</div>';
    if(shown("colors")&&(P.colors||[]).length)out+='<label class="lbl">🎨 اللون</label><div class="chips" style="justify-content:flex-start">'+P.colors.map(function(c){return '<button type="button" class="chip'+(st.color===c?" on":"")+'" data-color="'+esc(c)+'" style="flex:none;padding:8px 14px">'+esc(c)+'</button>'}).join("")+'</div>';
    return out+'</section>';
  }
  if(k==="offers"){
    if(!shown("offers")||!(P.offers||[]).length)return "";
    return '<section class="card"><h2 class="h1" style="font-size:20px;text-align:center">🎁 اختار العرض</h2><div class="offers" id="offers">'+offersHTML()+'</div></section>';
  }
  if(k==="bullets"){
    if(!shown("bullets")||!(P.bullets||[]).length)return "";
    return '<section class="card"><ul class="bullets">'+P.bullets.map(function(b){return '<li>'+esc(b)+'</li>'}).join("")+'</ul></section>';
  }
  if(k==="desc"){
    if(!shown("description")||!P.description)return "";
    return '<section class="card"><p class="desc">'+esc(P.description)+'</p></section>';
  }
  if(k==="delivery"){
    var d=S.delivery||{};
    return '<section class="card"><h2 class="h1" style="font-size:19px;margin-top:0">🚚 التوصيل</h2><ul class="bullets">'+
      '<li>🏠 للدار: '+fmt(d.home==null?0:d.home)+' '+esc(P.currency||"دج")+'</li>'+
      '<li>🏢 للمكتب: '+fmt(d.office==null?0:d.office)+' '+esc(P.currency||"دج")+'</li>'+
      (d.freeFrom>0?'<li>🎉 توصيل بلاش من '+fmt(d.freeFrom)+' '+esc(P.currency||"دج")+'</li>':'')+
      '<li>📍 58 ولاية · 💵 الدفع عند الاستلام</li></ul></section>';
  }
  if(k==="form")return formHTML();
  if(k==="more")return MODE==="landing"?"":moreHTML();
  if(k==="trust")return '<section class="card"><div class="chips" style="gap:8px;justify-content:center"><span>💵 الدفع عند الاستلام</span><span>🚚 توصيل 58 ولاية</span><span>🔄 استبدال إذا فيه عيب</span></div></section>';
  return "";
}

function productHTML(){
  var L=layoutShow();
  var body=L.map(blockHTML).filter(Boolean).join("");
  return '<div class="grid">'+body+
  '<footer class="foot"><b>'+esc(S.brand||"")+'</b><br>© '+new Date().getFullYear()+' — الدفع عند الاستلام</footer></div>';
}
function offersHTML(){return (P.offers||[]).map(function(o,i){var on=Number(o.qty)===Number(st.qty);var unit=Number(o.price)/Number(o.qty);return '<button type="button" class="offer'+(on?" on":"")+'" data-qty="'+o.qty+'">'+(o.badge?'<span class="badge">'+esc(o.badge)+'</span>':'')+'<span><span class="t">'+esc(o.label||(o.qty+" قطع"))+'</span><br><span class="n">'+fmt(unit)+' '+esc(P.currency||"دج")+' للقطعة</span></span><span class="p">'+fmt(o.price)+' '+esc(P.currency||"دج")+'</span></button>'}).join("")}
function wopts(){return WIL.filter(function(w){return !wOff(w[0])}).map(function(w){return '<option value="'+w[0]+'"'+(String(st.wilaya)===String(w[0])?" selected":"")+'>'+w[0]+' - '+esc(w[1])+'</option>'}).join("")}
function communeHTML(){var list=CM[("0"+st.wilaya).slice(-2)]||CM[String(st.wilaya)];if(list&&list.length)return '<select id="fCommune" class="in" required><option value="">🏘️ البلدية</option>'+list.map(function(c){return '<option>'+esc(c)+'</option>'}).join("")+'</select>';return '<input id="fCommune" class="in" placeholder="🏘️ البلدية" required>'}
function ctaText(){return (P&&P.cta)?P.cta:"🛒 اطلب الآن"}
function formHTML(){return '<section class="card" id="order"><h2 class="h1" style="font-size:20px;text-align:center">املأ معلوماتك 🚀</h2><p class="sub" style="text-align:center">💵 الدفع عند الاستلام · 🚚 58 ولاية</p>'+
 '<label class="lbl" for="fName">الاسم</label><input id="fName" class="in" autocomplete="name" placeholder="الاسم الكامل">'+
 '<label class="lbl" for="fPhone">الهاتف</label><input id="fPhone" class="in" dir="ltr" inputmode="tel" placeholder="0555123456">'+
 '<div class="two"><div><label class="lbl" for="fWilaya">الولاية</label><select id="fWilaya" class="in"><option value="">📍 الولاية</option>'+wopts()+'</select></div><div><label class="lbl" for="fCommune">البلدية</label><span id="communeWrap">'+communeHTML()+'</span></div></div>'+
 '<label class="lbl">نوع التوصيل</label><div class="row" id="dtypeRow"><button type="button" class="chip'+(st.dtype==="home"?" on":"")+'" data-dtype="home">🏠 للدار</button><button type="button" class="chip'+(st.dtype==="office"?" on":"")+'" data-dtype="office">🏢 للمكتب</button></div>'+
 '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px"><span class="lbl" style="margin:0">الكمية</span><div class="qty"><button type="button" class="qb" data-step="-1">−</button><span class="qv" id="qval">'+st.qty+'</span><button type="button" class="qb plus" data-step="1">+</button></div></div>'+
 '<div class="sum"><div class="r"><span>المنتج</span><span>'+esc(P.name)+'</span></div><div class="r"><span>الكمية</span><span id="sQty">'+st.qty+'</span></div><div class="r"><span>ثمن السلعة</span><span id="sSub"></span></div><div class="r"><span>التوصيل</span><span id="sDel"></span></div><div class="r total"><span>المجموع</span><span id="sTotal"></span></div></div>'+
 '<button type="button" class="cta" id="submitBtn">'+esc(ctaText())+'</button><p class="note">بالضغط على «اطلب الآن» تسجّل طلبك — ما تخلصش قبل ما توصلك.</p><div class="err" id="errBox"></div></section>'}

function fillCommunes(){var w=$("#communeWrap");if(w&&st.wilaya)w.innerHTML=communeHTML()}
function paint(){var t=totals();$("#sQty")&&($("#sQty").textContent=st.qty);$("#qval")&&($("#qval").textContent=st.qty);$("#sSub")&&($("#sSub").textContent=fmt(t.sub)+" "+(P.currency||"دج"));$("#sDel")&&($("#sDel").textContent=t.del?fmt(t.del)+" "+(P.currency||"دج"):"بلاش 🎉");$("#sTotal")&&($("#sTotal").textContent=fmt(t.total)+" "+(P.currency||"دج"));$("#stickyP")&&($("#stickyP").textContent=fmt(t.total)+" "+(P.currency||"دج"));var o=$("#offers");o&&(o.innerHTML=offersHTML());$$('#dtypeRow .chip').forEach(function(b){b.classList.toggle("on",b.getAttribute("data-dtype")===st.dtype)})}
function setQty(q){st.qty=Math.max(1,Math.min(20,parseInt(q,10)||1));st.off=null;paint()}
function phoneOk(v){var d=String(v||"").replace(/[\s\-\.]/g,"").replace(/^\+?213/,"0").replace(/^00213/,"0");if(/^[567]\d{8}$/.test(d))d="0"+d;return /^0[567]\d{8}$/.test(d)?d:null}
function err(m,focus){var b=$("#errBox");if(!b)return;if(!focus){b.textContent=m;b.classList.add("show")}else{b.classList.remove("show")}var s=$("#submitBtn");if(s){s.disabled=false;s.textContent=ctaText()}st.busy=false;var el=focus?$(focus):null;if(el){var p=el.parentNode;var old=p.querySelector(".ferr");if(old)old.remove();var d=document.createElement("div");d.className="ferr";d.textContent=m;if(el.nextSibling)p.insertBefore(d,el.nextSibling);else p.appendChild(d);el.classList.add("bad");try{el.focus({preventScroll:true})}catch(e){}el.scrollIntoView({behavior:"smooth",block:"center"});setTimeout(function(){el.classList.remove("bad")},3000);setTimeout(function(){if(d.parentNode)d.remove()},6000)}}
function submit(){
 if(st.busy)return; var e=$("#errBox");if(e)e.classList.remove("show");
 var name=($("#fName").value||"").trim(), ph=phoneOk($("#fPhone").value), w=$("#fWilaya").value, c=$("#fCommune")?($("#fCommune").value||"").trim():"";
 if(name.length<2)return err("اكتب اسمك الكامل.",'#fName');
 if(!ph)return err("رقم الهاتف ماشي صحيح (05/06/07).",'#fPhone');
 if(!w)return err("اختار الولاية.",'#fWilaya');
 if(!c)return err("اكتب البلدية.",'#fCommune');
 if(shown("sizes")&&(P.sizes||[]).length&&!st.size)return err("اختار المقاس.");
 if(shown("colors")&&(P.colors||[]).length&&!st.color)return err("اختار اللون.");
 var t=totals(), ref="ORD-"+Date.now().toString(36).toUpperCase().slice(-6)+Math.floor(Math.random()*90+10);
 var d={ref:ref,product:P.name,name:name,phone:ph,wilaya:String(w),wilaya_name:wName(Number(w)),commune:c,offer:t.label,qty:st.qty,price:t.sub,delivery:t.del,total:t.total,delivery_type:st.dtype,size:st.size,color:st.color,page:MODE==="landing"?"landing":"product",url:location.href,ts:new Date().toISOString()};
 st.busy=true; var b=$("#submitBtn");if(b){b.disabled=true;b.textContent="⏳ جاري تسجيل الطلب…"}
 try{ if(navigator.sendBeacon){ navigator.sendBeacon(S.endpoint, new Blob([JSON.stringify(d)],{type:"text/plain;charset=utf-8"})); } else { fetch(S.endpoint,{method:"POST",mode:"no-cors",keepalive:true,headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(d)}).catch(function(){}) } }catch(e){}
 done(d);
}
function done(d){
 try{sessionStorage.setItem("cod_last_order",JSON.stringify({total:d.total,qty:d.qty,offer:d.offer,ref:d.ref,product:P.name}))}catch(e){}
 location.href="thanks.html?total="+encodeURIComponent(d.total)+"&qty="+encodeURIComponent(d.qty)+"&ref="+encodeURIComponent(d.ref)+"&offer="+encodeURIComponent(d.offer);
}

function productView(){
 st.qty=(shown("offers")&&P.offers&&P.offers[0])?P.offers[0].qty:1;
 if(P.headline||P.name)document.title=(P.headline||P.name)+" — الدفع عند الاستلام";
 $("#app").innerHTML=productHTML(); paint();
 if($("#order")){
  var bar=document.createElement("div");bar.className="sticky";bar.innerHTML='<div class="sticky-in"><div><b id="stickyP"></b><small>الدفع عند الاستلام</small></div><button type="button" class="cta sm" id="stickyBtn">🛒 اطلب الآن</button></div>';document.body.appendChild(bar);
  var sb=$("#stickyBtn");if(sb)sb.addEventListener("click",function(){var f=$("#order");if(f)f.scrollIntoView({behavior:"smooth"})});
  paint();
 }
 var lb=document.createElement("div");lb.className="lb";lb.id="lb";lb.setAttribute("aria-hidden","true");lb.innerHTML='<img alt="">';document.body.appendChild(lb);
 var lbOpen=function(src){if(!src)return;var im=lb.querySelector("img");im.src=src;im.alt=P.name;lb.classList.add("on");lb.setAttribute("aria-hidden","false");document.body.classList.add("lb-open")};
 var lbClose=function(){if(!lb.classList.contains("on"))return;lb.classList.remove("on");lb.setAttribute("aria-hidden","true");document.body.classList.remove("lb-open")};
 lb.addEventListener("click",lbClose);
 document.addEventListener("keydown",function(ev){if(ev.key==="Escape")lbClose()});
 document.addEventListener("click",function(ev){
  var t=ev.target;
  var gf=t.closest(".go-form");if(gf){var f=$("#order");if(f)f.scrollIntoView({behavior:"smooth"});return}
  var q=t.closest("[data-qty]");if(q){st.qty=parseInt(q.getAttribute("data-qty"),10);st.off=null;paint();return}
  var s=t.closest("[data-step]");if(s){setQty(st.qty+parseInt(s.getAttribute("data-step"),10));return}
  var dt=t.closest("[data-dtype]");if(dt){st.dtype=dt.getAttribute("data-dtype");paint();return}
  var sz=t.closest("[data-size]");if(sz){st.size=sz.getAttribute("data-size");$$("[data-size]").forEach(function(b){b.classList.toggle("on",b===sz)});return}
  var co=t.closest("[data-color]");if(co){st.color=co.getAttribute("data-color");$$("[data-color]").forEach(function(b){b.classList.toggle("on",b===co)});return}
  var th=t.closest("[data-img]");if(th){var mi=$("#mainImg");if(mi)mi.innerHTML='<img src="'+th.getAttribute("data-img")+'" alt="'+P.name+'">';$$(".thumb").forEach(function(x){x.classList.toggle("on",x===th)});return}
  var mi2=t.closest("#mainImg");if(mi2){var im=mi2.querySelector("img");lbOpen(im?im.getAttribute("src"):"");return}
  if(t.closest("#submitBtn"))submit();
 });
 document.addEventListener("change",function(ev){
  if(ev.target.id==="fWilaya"){st.wilaya=ev.target.value;var cw=$("#communeWrap");if(cw)cw.innerHTML=communeHTML();paint()}
 });
}
var q=new URLSearchParams(location.search), id=q.get("id");
if(id){
  P=findP(id);
  var pt=pageType(P), wantL=q.get("p")==="landing";
  MODE=(wantL&&pt!=="product")||pt==="landing"?"landing":"product";
  productView();
}else{ $("#brandTxt")&&($("#brandTxt").textContent=S.brand||"المتجر"); listView(); }
loadCommunes();
})();
