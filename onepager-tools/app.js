(function(){
var S=JSON.parse(document.getElementById('src').textContent);
var sheet=document.querySelector('.sheet'),bar=document.getElementById('editbar');
if(!sheet||!bar)return;
var bEdit=bar.querySelector('[data-a=edit]'),bSave=bar.querySelector('[data-a=save]'),bCancel=bar.querySelector('[data-a=cancel]'),msg=bar.querySelector('.editmsg');
var api=null,busy=false;
function esc(s){return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/ /g,'&nbsp;')}
function ser(n){var o='';n.childNodes.forEach(function(c){
  if(c.nodeType===3){o+=esc(c.nodeValue);return}
  if(c.nodeType!==1)return;
  var t=c.tagName.toLowerCase(),k=c.getAttribute('class');
  if(t==='br')o+='<br>';
  else if(t==='strong'||t==='b')o+='<strong>'+ser(c)+'</strong>';
  else if(t==='em'||t==='i')o+='<em>'+ser(c)+'</em>';
  else if(t==='span'&&k&&/^[A-Za-z0-9 _-]+$/.test(k))o+='<span class="'+k+'">'+ser(c)+'</span>';
  else if(t==='span'&&!k)o+='<span>'+ser(c)+'</span>';
  else if(t==='div'||t==='p')o+=(o?'<br>':'')+ser(c);
  else o+=ser(c);
});return o}
function clean(el){return ser(el).replace(/(<br>)+$/,'')}
function tpl(){var t=document.createElement('template');t.innerHTML=S.body;return t}
function each(fn){sheet.querySelectorAll('[data-e]').forEach(fn)}
function find(t,el){return t.content.querySelector('[data-e="'+el.getAttribute('data-e')+'"]')}
function say(k){msg.textContent=k?(bar.getAttribute('data-m-'+k)||''):''}
function mode(on){
  sheet.classList.toggle('editing',on);
  each(function(el){
    if(on){el.setAttribute('contenteditable','plaintext-only');if(el.contentEditable!=='plaintext-only')el.setAttribute('contenteditable','true')}
    else el.removeAttribute('contenteditable');
  });
  bEdit.hidden=on;bSave.hidden=!on;bCancel.hidden=!on;
}
function revert(){var t=tpl();each(function(el){var te=find(t,el);if(te)el.innerHTML=te.innerHTML})}
function build(body){
  var css=document.getElementById('css').textContent,app=document.getElementById('app').textContent;
  var json=JSON.stringify({skel:S.skel,head:S.head,body:body}).replace(/</g,'\\u003c');
  return S.skel+'\n'+S.head+'<style id="css">'+css+'</style>\n'+body+'\n<script type="application/json" id="src">'+json+'</scr'+'ipt>\n<script id="app">'+app+'</scr'+'ipt>\n</body></html>';
}
function save(){
  if(busy||!api)return;
  var t=tpl(),changed=false;
  each(function(el){var te=find(t,el);if(!te)return;var h=clean(el);if(h!==te.innerHTML){te.innerHTML=h;changed=true}});
  if(!changed){mode(false);say('');return}
  busy=true;say('saving');
  api.publish(build(t.innerHTML)).then(function(){say('saved')},function(e){
    busy=false;var c=e&&e.code;
    if(c==='conflict'){say('conflict');return}
    if(c==='not_writer'||c==='not_granted'||c==='not_declared'||c==='consent_required'||c==='capability_disabled'||c==='capability_removed'){
      revert();mode(false);bEdit.hidden=true;say('readonly');return}
    say('fail');
  });
}
bEdit.addEventListener('click',function(){say('');mode(true)});
bCancel.addEventListener('click',function(){if(busy)return;revert();mode(false);say('')});
bSave.addEventListener('click',save);
sheet.addEventListener('keydown',function(e){if(e.key==='Enter'&&e.target.closest&&e.target.closest('[contenteditable]'))e.preventDefault()});
sheet.addEventListener('paste',function(e){
  var el=e.target.closest&&e.target.closest('[contenteditable]');if(!el||el.contentEditable==='plaintext-only')return;
  e.preventDefault();var x=(e.clipboardData||window.clipboardData).getData('text/plain').replace(/\s*\n\s*/g,' ');
  var s=window.getSelection();if(!s.rangeCount)return;var r=s.getRangeAt(0);r.deleteContents();r.insertNode(document.createTextNode(x));s.collapseToEnd();
});
if(window.claude&&window.claude.use)window.claude.use('artifact').then(function(a){if(a&&a.publish){api=a;bar.hidden=false}},function(){});
})();
