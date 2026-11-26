/* v272: معلومات الطلاب (stuinfo) — الجهاز ما يكتب نسخة قديمة فوق الأحدث.
   السبب: INF ينقرأ مرة وحدة بالجلسة، وinfSave چان يكتب الملف كله من هالنسخة القديمة،
   فتعديل طالب واحد يرجّع معلومات طلاب ثانيين انصلحت بعد فتح الصفحة.
   الحل: (١) الحفظ يقرا آخر نسخة من الملف ويبدّل بس الطالب اللي انعدل. (٢) INF يتحدّث وحده كل ٢٠ ثانية. */
(function(){
  if(typeof infSave!=="function")return;
  function rd(k){return DB.doc("stuinfo/"+k).get().then(function(s){try{return s.exists?JSON.parse(s.data().json||"{}"):{}}catch(e){return {}}})}
  function put(id,v,k){var o=INF[id];if(o&&typeof o=="object"&&v&&typeof v=="object"){for(var a in o)if(!(a in v))delete o[a];for(var b in v)o[b]=v[b]}else INF[id]=v;INF_G[id]=k}
  window.infSave=function(id){
    if(!DB||!INF)return;
    var k2=INF_G[id]||gKey(ST.find(function(x){return x.id==id}));INF_G[id]=k2;
    var mine=INF[id]===undefined?undefined:JSON.parse(JSON.stringify(INF[id]));
    return q("stuinfo/"+k2,function(){return retry(function(){return rd(k2).then(function(o){
      if(mine===undefined)delete o[id];else o[id]=mine;
      for(var i in o)if(i!==id)put(i,o[i],k2);
      return DB.doc("stuinfo/"+k2).set({json:JSON.stringify(o),w:272});
    })})});
  };
  var busy=0;
  function sync(){
    if(busy||!INF||!DB||typeof INFK=="undefined")return;busy=1;var ch=0;
    Promise.all(INFK.map(function(k){return rd(k).then(function(o){for(var id in o){if(JSON.stringify(INF[id])!==JSON.stringify(o[id])){put(id,o[id],k);ch=1}}})})).then(function(){
      busy=0;
      var ae=document.activeElement,typing=ae&&(/INPUT|TEXTAREA|SELECT/.test(ae.tagName)||ae.isContentEditable);
      if(ch&&!SPFE&&!typing&&typeof render=="function")try{render()}catch(e){}
    },function(){busy=0});
  }
  window.inf272=sync;
  setInterval(function(){if(!document.hidden)sync()},20000);
})();
