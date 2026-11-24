import Foundation

/// السكربتات اللي تنحقن بالصفحة: نفس جسر تطبيق الأندرويد (window.SinaiApp) + لمسات آيفون أصلية
enum BridgeJS {
    static let start = #"""
(function(){
if(window.SinaiApp)return;
var P=function(o){try{webkit.messageHandlers.sinai.postMessage(o)}catch(e){}};
var N={can:false};
window.SinaiApp={
  isApp:function(){return true},ios:true,_n:N,
  share:function(n,d){P({op:'share',name:String(n||'file'),data:String(d||'')})},
  save:function(n,d){P({op:'share',name:String(n||'file'),data:String(d||'')})},
  siteUpdate:function(){P({op:'siteUpdate'})},
  notify:function(t,b){P({op:'notify',t:String(t||''),b:String(b||'')})},
  canNotify:function(){return N.can},
  enableNotify:function(){P({op:'enableNotify'})},
  setPoll:function(u,b){P({op:'setPoll',url:String(u||''),body:String(b||'')})},
  knownIds:function(c){P({op:'knownIds',ids:String(c||'')})},
  stopPoll:function(){P({op:'stopPoll'})},
  print:function(){P({op:'print'})},
  haptic:function(){P({op:'ok'})},
  openSettings:function(){P({op:'settings'})}
};
/* تنزيل الملفات (blob/data) ← نافذة المشاركة بالآيفون (واتساب، تيليجرام، الملفات، الطباعة…) */
window.__sinaiBlob=function(u,n){fetch(u).then(function(r){return r.blob()}).then(function(b){var f=new FileReader();f.onload=function(){SinaiApp.share(n||'file',f.result)};f.readAsDataURL(b)})};
document.addEventListener('click',function(e){var a=e.target&&e.target.closest&&e.target.closest('a[download]');if(!a)return;var h=a.href||'';if(h.indexOf('blob:')==0||h.indexOf('data:')==0){e.preventDefault();e.stopPropagation();if(h.indexOf('data:')==0)SinaiApp.share(a.download||'file',h);else window.__sinaiBlob(h,a.download)}},true);
var oc=HTMLAnchorElement.prototype.click;
HTMLAnchorElement.prototype.click=function(){var h=this.href||'';if(this.hasAttribute('download')&&(h.indexOf('blob:')==0||h.indexOf('data:')==0)){if(h.indexOf('data:')==0)SinaiApp.share(this.download||'file',h);else window.__sinaiBlob(h,this.download);return}return oc.apply(this,arguments)};
window.print=function(){SinaiApp.print()};
try{navigator.canShare=function(d){return!!(d&&d.files&&d.files.length)};
navigator.share=function(d){return new Promise(function(ok,no){var f=d&&d.files&&d.files[0];if(!f){no(new Error('x'));return}var r=new FileReader();r.onload=function(){SinaiApp.share(f.name||'file',r.result);ok()};r.onerror=function(){no(new Error('x'))};r.readAsDataURL(f)})}}catch(e){}
var op=window.open;window.open=function(u){if(u&&String(u).indexOf('blob:')==0){window.__sinaiBlob(u,'file.pdf');return null}return op.apply(window,arguments)};
/* اختيار الملفات: قائمة آيفون أصلية (مسح مستند بالكاميرا مع تصحيح تلقائي، كاميرا، الصور، الملفات) */
var CUR=null;
function wants(i){return i&&i.type==='file'&&!i.disabled}
function pick(i){CUR=i;P({op:'pick',multi:!!i.multiple,accept:String(i.accept||''),capture:i.hasAttribute('capture')})}
var ic=HTMLInputElement.prototype.click;
HTMLInputElement.prototype.click=function(){if(wants(this)){pick(this);return}return ic.apply(this,arguments)};
document.addEventListener('click',function(e){var t=e.target;if(t&&t.tagName==='INPUT'&&wants(t)){e.preventDefault();e.stopPropagation();pick(t)}},true);
window.__sinaiFiles=function(list){var i=CUR;CUR=null;if(!i||!list||!list.length)return;
  try{var dt=new DataTransfer();list.forEach(function(f){var b=atob(f.b64),u=new Uint8Array(b.length);for(var k=0;k<b.length;k++)u[k]=b.charCodeAt(k);dt.items.add(new File([u],f.name,{type:f.type,lastModified:Date.now()}))});
  i.files=dt.files;i.dispatchEvent(new Event('input',{bubbles:true}));i.dispatchEvent(new Event('change',{bubbles:true}))}catch(e){console.error('sinai files',e)}};
/* اهتزاز خفيف عند الضغط على الأزرار — إحساس تطبيق أصلي */
document.addEventListener('pointerdown',function(e){var t=e.target;if(t&&t.closest&&t.closest('button,.btn,a,[onclick],[role=button],label,summary,select'))P({op:'tap'})},{passive:true,capture:true});
})();
"""#

    static let end = #"""
(function(){
if(document.getElementById('sinai-ios-css'))return;
var s=document.createElement('style');s.id='sinai-ios-css';
s.textContent='*{-webkit-tap-highlight-color:transparent}a,img,button,.btn,[onclick]{-webkit-touch-callout:none}html{-webkit-text-size-adjust:100%}';
(document.head||document.documentElement).appendChild(s);
})();
"""#
}
