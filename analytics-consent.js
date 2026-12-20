(()=>{const ID="G-7PE99FE0CV";const key="af-analytics-consent";
const polish=document.createElement("style");
polish.textContent=`
html{max-width:100%;overflow-x:clip;scroll-padding-top:90px}
body{width:100%;max-width:100%;overflow-x:clip}
img,video,iframe,svg{max-width:100%}
.wrap,.productContent,.panel,.heroGrid,.heroCopy,.heroMedia,.sectionHead,.productTools,.productToolbar{min-width:0;max-width:100%}
p,h1,h2,h3,a,button,small{overflow-wrap:anywhere}
@media(max-width:700px){
 .wrap{width:calc(100% - 32px);margin-inline:auto}
 header{max-width:100%;overflow:hidden}
 .nav{width:100%;min-width:0;gap:12px}
 .brand{min-width:0;white-space:nowrap;font-size:clamp(16px,4.8vw,20px)}
 .navright{min-width:0;gap:8px}
 .navcta{white-space:nowrap;padding:10px 12px;font-size:11px}
 .heroGrid{width:100%;min-width:0}
 .heroCopy{width:100%;min-width:0}
 .heroText{width:100%;max-width:100%}
 .heroMedia{width:100%;max-width:100%;min-width:0}
 .productGrid{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
 .product{min-width:0;width:100%;max-width:100%}
 .productVisual{width:100%;min-width:0}
 .productVisual img{max-width:100%;width:100%;object-fit:contain}
 .productContent{min-width:0;width:100%;padding:12px}
 .product h3,.product p,.priceLine,.reviewMini{min-width:0;overflow-wrap:anywhere}
 .productFoot{min-width:0;flex-wrap:wrap}
 .productFoot a{max-width:100%;white-space:normal}
 .brandRail,.brandViewport,.brandTrack{max-width:100%}
 .brandRail{overflow:hidden}
 .categoryGrid,.manifestoGrid,.two,.grid{min-width:0;max-width:100%}
 .compareModal{padding:10px;max-width:100vw}
 .compareBox{width:100%;max-width:100%;overflow-x:auto}
 .compareTable{min-width:520px}
}
@media(max-width:460px){
 .productGrid{grid-template-columns:minmax(0,1fr);gap:14px}
 .productVisual{height:190px}
 .productContent{padding:16px}
 .product h3{font-size:18px}
 .product p{font-size:12px}
 .reviewMini{min-height:0;font-size:11px}
 .productFoot{align-items:stretch;flex-direction:column}
 .productFoot a{width:100%}
 .navcta{padding:10px 11px}
 .heroText{font-size:14px}
}
`;
document.head.appendChild(polish);
function load(){if(window.afGaLoaded)return;window.afGaLoaded=true;window.dataLayer=window.dataLayer||[];window.gtag=function(){window.dataLayer.push(arguments)};window.gtag("js",new Date());window.gtag("config",ID);const s=document.createElement("script");s.async=true;s.src="https://www.googletagmanager.com/gtag/js?id="+ID;document.head.appendChild(s)}
function normalizeEditorialLabels(){
 const positive=/^(gelobt|stärken?( laut vergleich)?|positiv|vorteile?|das spricht dafür|pluspunkte|beliebt|kaufcheck)$/i;
 const negative=/^(kritik|zu beachten|beachten|negativ|nachteile?|das solltest du beachten|minuspunkte|das solltest du wissen)$/i;
 document.querySelectorAll(".reviewMini").forEach(box=>{const labels=[...box.querySelectorAll("b,strong")];labels.forEach((label,i)=>{const raw=label.textContent.replace(/:$/,"").trim();if(positive.test(raw)||i===0)label.textContent="Positiv:";else if(negative.test(raw)||i===1)label.textContent="Negativ:";});});
 document.querySelectorAll("main h2").forEach(h=>{const raw=h.textContent.trim();if(/^(das spricht dafür|vorteile?|stärken|positiv|pluspunkte)$/i.test(raw))h.textContent="Positiv";else if(/^(das solltest du beachten|das solltest du wissen|nachteile?|kritik|negativ|minuspunkte)$/i.test(raw))h.textContent="Negativ";});
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",normalizeEditorialLabels);else normalizeEditorialLabels();
// Enforce new-tab navigation for every external link, including dynamically created links.
document.addEventListener("click",event=>{
 const link=event.target.closest("a[href]");
 if(!link)return;
 let url;
 try{url=new URL(link.href,location.href)}catch{return}
 if(!/^https?:$/.test(url.protocol)||url.origin===location.origin)return;
 event.preventDefault();
 window.open(url.href,"_blank","noopener,noreferrer");
},true);
document.addEventListener("click",event=>{const link=event.target.closest("a[href]");if(!link||localStorage.getItem(key)!=="accepted"||typeof window.gtag!=="function")return;let target;try{target=new URL(link.href,location.href)}catch{return}if(!/^https?:$/.test(target.protocol)||target.hostname===location.hostname)return;const heading=document.querySelector("main h1")||document.querySelector("h1");const merchant=target.hostname.replace(/^www\./,"");window.gtag("event","merchant_click",{product_name:heading?heading.textContent.trim():document.title,merchant_domain:merchant,link_text:(link.innerText||link.getAttribute("aria-label")||"").trim().slice(0,100),link_url:target.origin+target.pathname,page_path:location.pathname});});
const saved=localStorage.getItem(key);if(saved==="accepted"){load();return}if(saved==="rejected")return;
const box=document.createElement("aside");box.id="af-consent";box.setAttribute("role","dialog");box.setAttribute("aria-label","Datenschutzeinstellungen");box.innerHTML='<p><strong>Deine Privatsphäre ist uns wichtig.</strong><br>Wir möchten Google Analytics nutzen, um unsere Website zu verbessern. Analytics wird nur aktiviert, wenn du zustimmst. <a href="/datenschutz.html">Datenschutzerklärung</a></p><div class="af-actions"><button class="af-yes" type="button">Analyse erlauben</button><button class="af-no" type="button">Nur notwendige</button></div>';document.body.appendChild(box);box.querySelector(".af-yes").addEventListener("click",()=>{localStorage.setItem(key,"accepted");box.remove();load()});box.querySelector(".af-no").addEventListener("click",()=>{localStorage.setItem(key,"rejected");box.remove()});
})();