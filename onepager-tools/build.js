// สร้างหน้า one-pager ที่ผู้ใช้กดแก้ข้อความเองได้
// ใช้: node build.js <th|en> <ไฟล์หน้าเข้า> <ไฟล์ออก>
// ไฟล์เข้าเป็นหน้าที่อ่านจาก artifact ล่าสุด (มีหรือไม่มีโครง doctype ก็ได้) หรือไฟล์ต้นทางที่ยังไม่มีปุ่มแก้
// สคริปต์จะใส่ data-e ให้ทุกข้อความ แล้วเขียนสำเนา markup ลง JSON #src ให้ตรงกับที่แสดง
const fs=require('fs'),path=require('path');const {chromium}=require('playwright');
const [lang,inFile,outFile]=process.argv.slice(2);
const D=__dirname;
const SKEL=fs.readFileSync(path.join(D,'skel.txt'),'utf8');
const app=fs.readFileSync(path.join(D,'app.js'),'utf8').trim(), ecss=fs.readFileSync(path.join(D,'edit.css'),'utf8');
const BAR={
 th:'<div id="editbar" hidden data-m-saving="กำลังบันทึก…" data-m-saved="บันทึกแล้ว กำลังโหลดใหม่" data-m-conflict="มีฉบับใหม่กว่าเข้ามาก่อน หน้านี้จะโหลดใหม่ แล้วแก้อีกครั้ง" data-m-readonly="มุมมองนี้แก้ไม่ได้" data-m-fail="บันทึกไม่สำเร็จ ลองกดบันทึกอีกครั้ง"><span class="editmsg" role="status"></span><button type="button" data-a="edit">แก้ข้อความ</button><button type="button" data-a="cancel" hidden>ยกเลิก</button><button type="button" data-a="save" hidden>บันทึก</button></div>',
 en:'<div id="editbar" hidden data-m-saving="Saving…" data-m-saved="Saved. Reloading" data-m-conflict="A newer version came in first. The page will reload; edit again after." data-m-readonly="This view cannot be edited" data-m-fail="Could not save. Press Save again."><span class="editmsg" role="status"></span><button type="button" data-a="edit">Edit text</button><button type="button" data-a="cancel" hidden>Cancel</button><button type="button" data-a="save" hidden>Save</button></div>'};
if(!BAR[lang]||!inFile||!outFile){console.error('usage: node build.js <th|en> <in.html> <out.html>');process.exit(1)}
let src=fs.readFileSync(inFile,'utf8');
if(/^<!doctype/i.test(src)){src=src.slice(src.indexOf('<body>')+6).replace(/^\n/,'').replace(/\n?<\/body><\/html>\s*$/,'')}
const i=src.indexOf('<style'),i2=src.indexOf('>',i)+1,j=src.indexOf('</style>');
const head=src.slice(0,i);
let css=src.slice(i2,j);const m=css.indexOf(ecss.trimStart().slice(0,30));if(m>=0)css=css.slice(0,m).replace(/\n+$/,'\n');
let markup=src.slice(j+8);
for(const cut of ['<script type="application/json" id="src">','<div id="editbar"']){const k=markup.indexOf(cut);if(k>=0)markup=markup.slice(0,k)}
markup=markup.trim()+'\n'+BAR[lang];
(async()=>{
 const b=await chromium.launch();const pg=await b.newPage();
 const r=await pg.evaluate((markup)=>{
   const t=document.createElement('template');t.innerHTML=markup;
   const sheet=t.content.querySelector('.sheet');
   sheet.querySelectorAll('[data-e]').forEach(e=>e.removeAttribute('data-e'));
   const C=[...sheet.querySelectorAll('h1,h2,h3,p,dt,dd,li,figcaption span,.eyebrow,.k,.alt,.no,.tale,.ph,.sub,.latin')];
   const set=new Set(C);const warn=[];let n=0;
   for(const el of C){
     if([...el.querySelectorAll('*')].some(x=>set.has(x))){for(const c of el.childNodes)if(c.nodeType===3&&c.nodeValue.trim())warn.push(c.nodeValue.trim().slice(0,40));continue}
     el.setAttribute('data-e','e'+(++n));
   }
   const w=document.createTreeWalker(sheet,NodeFilter.SHOW_TEXT);let x;const unc=[];
   while(x=w.nextNode()){if(x.nodeValue.trim()&&!x.parentElement.closest('[data-e]'))unc.push(x.nodeValue.trim().slice(0,40))}
   return {body:t.innerHTML,n,warn,unc};
 },markup);
 await b.close();
 console.log('แก้ได้',r.n,'จุด | ข้อความที่แก้ไม่ได้:',r.unc.concat(r.warn));
 const json=JSON.stringify({skel:SKEL,head,body:r.body}).replace(/</g,'\\u003c');
 fs.writeFileSync(outFile,head+'<style id="css">'+css+ecss+'</style>\n'+r.body+'\n<script type="application/json" id="src">'+json+'</script>\n<script id="app">'+app+'</script>');
})();
