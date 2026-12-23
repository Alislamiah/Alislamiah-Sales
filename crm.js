
import {initializeApp,getApps} from "https://www.gstatic.com/firebasejs/13.0.0/firebase-app.js";
import {getAuth,onAuthStateChanged,signOut} from "https://www.gstatic.com/firebasejs/13.0.0/firebase-auth.js";
import {
 getFirestore,collection,addDoc,getDocs,doc,updateDoc,deleteDoc,serverTimestamp
} from "https://www.gstatic.com/firebasejs/13.0.0/firebase-firestore.js";

const firebaseConfig={
 apiKey:"AIzaSyBrv1ky0Br5nLb68uvdXE3o6QdzTKpIU4g",
 authDomain:"alislamiah-ai-34202.firebaseapp.com",
 projectId:"alislamiah-ai-34202",
 storageBucket:"alislamiah-ai-34202.firebasestorage.app",
 messagingSenderId:"683051452829",
 appId:"1:683051452829:web:e96e40422c7f31e563c774",
 measurementId:"G-LFQLND010S"
};

const app=getApps().length?getApps()[0]:initializeApp(firebaseConfig);
const auth=getAuth(app);
const db=getFirestore(app);
const page=document.body.dataset.page;
const root=document.getElementById("app");

const definitions={
 customers:{
  title:"Customers",subtitle:"Manage your customer relationships.",
  fields:[
   ["name","Full Name","text",true],
   ["email","Email Address","email",false],
   ["company","Company","text",false],
   ["phone","Phone Number","tel",false]
  ],
  columns:["name","email","company","phone"],
  labels:["Name","Email","Company","Phone"]
 },
 leads:{
  title:"Leads",subtitle:"Manage and qualify your potential customers.",
  fields:[
   ["name","Lead Name","text",true],
   ["email","Email Address","email",false],
   ["source","Lead Source","text",false],
   ["status","Status","select",true,["New","Contacted","Qualified","Disqualified"]]
  ],
  columns:["name","email","source","status"],
  labels:["Name","Email","Source","Status"]
 },
 opportunities:{
  title:"Opportunities",subtitle:"Track your sales pipeline and business opportunities.",
  fields:[
   ["name","Opportunity Name","text",true],
   ["customer","Customer","text",false],
   ["amount","Expected Value","number",true],
   ["stage","Stage","select",true,["Qualification","Proposal","Negotiation","Won","Lost"]]
  ],
  columns:["name","customer","amount","stage"],
  labels:["Opportunity","Customer","Value","Stage"]
 },
 sales:{
  title:"Sales",subtitle:"Manage completed sales and revenue.",
  fields:[
   ["name","Sale / Product","text",true],
   ["customer","Customer","text",true],
   ["amount","Sale Amount","number",true],
   ["date","Sale Date","date",true]
  ],
  columns:["name","customer","amount","date"],
  labels:["Sale","Customer","Amount","Date"]
 },
 activities:{
  title:"Activities",subtitle:"Manage tasks, calls, meetings and follow-ups.",
  fields:[
   ["name","Activity Title","text",true],
   ["type","Activity Type","select",true,["Call","Meeting","Email","Task"]],
   ["date","Due Date","date",true],
   ["status","Status","select",true,["Pending","In Progress","Completed"]]
  ],
  columns:["name","type","date","status"],
  labels:["Activity","Type","Due Date","Status"]
 }
};

let user=null;
let data=[];
let editing=null;
let busy=false;

const css=`
*{box-sizing:border-box;margin:0;padding:0;font-family:Segoe UI,Tahoma,Arial}
body{background:#f4f6fa;color:#172b4d;min-height:100vh}
button,input,select{font:inherit}
button{cursor:pointer}
.top{height:64px;background:white;border-bottom:1px solid #e4eaf2;display:flex;align-items:center;padding:0 22px;gap:13px;position:sticky;top:0;z-index:5}
.brand{display:flex;align-items:center;gap:10px;font-size:18px;font-weight:750;min-width:220px}
.brandlogo{width:37px;height:37px;background:linear-gradient(135deg,#0878e8,#00b9ef);border-radius:10px;color:white;display:grid;place-items:center}
.topright{margin-left:auto;display:flex;align-items:center;gap:12px;font-size:12px;color:#718096}
.avatar{width:35px;height:35px;border-radius:50%;background:#e4f0ff;color:#0878e8;display:grid;place-items:center;font-weight:bold}
.layout{display:flex;min-height:calc(100vh - 64px)}
.side{width:245px;background:white;border-right:1px solid #e4eaf2;padding:20px 12px;flex-shrink:0}
.navtitle{font-size:11px;color:#94a3b8;padding:13px 12px 7px;letter-spacing:1px}
.nav{width:100%;border:0;background:none;text-align:left;padding:12px;border-radius:7px;color:#52647d;display:block;font-size:14px;text-decoration:none;margin:2px 0}
.nav:hover,.nav.active{background:#eaf3ff;color:#0878e8;font-weight:650}
.nav span{display:inline-block;width:27px;font-size:17px}
.main{flex:1;min-width:0;padding:28px}
.heading{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:24px}
.heading h1{font-size:25px;font-weight:650}
.heading p{font-size:13px;color:#8492a6;margin-top:6px}
.primary{background:#0878e8;color:white;border:0;border-radius:7px;padding:11px 17px;font-weight:650}
.secondary{background:white;border:1px solid #dce4ee;border-radius:7px;padding:9px 12px;color:#34445c}
.danger{color:#d34b4b}
.toolbar{display:flex;gap:10px;margin-bottom:16px}
.toolbar input{padding:11px 13px;border:1px solid #dce4ee;border-radius:7px;background:white;outline:none;width:min(100%,350px)}
.panel{background:white;border:1px solid #e4eaf2;border-radius:10px;padding:20px;margin-bottom:18px}
.tablewrap{overflow-x:auto}
table{width:100%;border-collapse:collapse;text-align:left;min-width:550px}
th{font-size:12px;color:#8795a8;padding:14px 10px;border-bottom:1px solid #e4eaf2}
td{font-size:13px;padding:14px 10px;border-bottom:1px solid #edf1f6}
tr:last-child td{border-bottom:0}
.actions{display:flex;gap:6px}
.empty{text-align:center;color:#94a3b8;padding:35px}
.stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin-bottom:20px}
.stat{background:white;border:1px solid #e4eaf2;border-radius:10px;padding:20px}
.stat small{color:#718096;font-size:13px}
.stat strong{display:block;font-size:26px;margin-top:12px}
.stat p{color:#94a3b8;font-size:11px;margin-top:5px}
.modal{display:none;position:fixed;inset:0;background:#07122599;z-index:20;align-items:center;justify-content:center;padding:15px}
.modal.show{display:flex}
.dialog{background:white;width:100%;max-width:460px;padding:25px;border-radius:13px;max-height:90vh;overflow:auto}
.dialog h2{font-size:20px;margin-bottom:18px}
.field{margin-bottom:13px}
.field label{display:block;font-size:12px;color:#64748b;margin-bottom:6px}
.field input,.field select{width:100%;padding:12px;border:1px solid #dce4ee;border-radius:7px;outline:none;background:white}
.modalactions{display:flex;gap:10px;margin-top:20px}
.modalactions button{flex:1}
.toast{position:fixed;bottom:20px;right:20px;background:#152b46;color:white;padding:13px 18px;border-radius:8px;z-index:30;display:none;font-size:13px}
.chart{display:flex;align-items:end;gap:12px;height:210px;padding:10px 5px 0;border-bottom:1px solid #e4eaf2}
.barwrap{flex:1;height:100%;display:flex;flex-direction:column;justify-content:end;align-items:center;gap:8px}
.bar{width:min(36px,80%);background:linear-gradient(#45b3ff,#0878e8);border-radius:5px 5px 0 0;min-height:3px}
.barlabel{font-size:10px;color:#8492a6;margin-bottom:8px}
.info{font-size:13px;color:#64748b;line-height:2.3;overflow-wrap:anywhere}
.info strong{color:#172b4d}
@media(max-width:850px){.stats{grid-template-columns:repeat(2,1fr)}}
@media(max-width:650px){
 .top{padding:0 12px}.brand{min-width:0;font-size:16px}.topright #topEmail{display:none}
 .side{width:65px;padding:15px 6px}
 .side .navtitle{display:none}.side .nav{font-size:0;text-align:center;padding:13px 4px}
 .side .nav span{font-size:20px;width:auto}
 .main{padding:19px 12px}.heading h1{font-size:22px}
 .stats{gap:9px}.stat{padding:13px}.stat strong{font-size:22px}
}
`;
const style=document.createElement("style");
style.textContent=css;
document.head.appendChild(style);

function esc(v){
 return String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
function money(v){
 return Number(v||0).toLocaleString("en-US",{maximumFractionDigits:2});
}
function collectionRef(type){
 return collection(db,"users",user.uid,"sales",type,"records");
}
function toast(text){
 const el=document.getElementById("toast");
 el.textContent=text;el.style.display="block";
 setTimeout(()=>el.style.display="none",2600);
}
function shell(){
 const links=[
  ["dashboard","▦","Dashboard","index.html"],
  ["customers","♙","Customers","customers.html"],
  ["leads","♧","Leads","leads.html"],
  ["opportunities","◎","Opportunities","opportunities.html"],
  ["sales","▤","Sales","sales.html"],
  ["activities","◷","Activities","activities.html"],
  ["reports","▥","Reports","reports.html"],
  ["settings","⚙","Settings","settings.html"]
 ];
 root.innerHTML=`
 <header class="top">
  <div class="brand"><div class="brandlogo">AS</div>Alislamiah Sales</div>
  <div class="topright"><span id="topEmail"></span><div class="avatar" id="avatar">A</div></div>
 </header>
 <div class="layout">
  <aside class="side">
   <div class="navtitle">WORKSPACE</div>
   ${links.map(x=>`<a class="nav ${page===x[0]?"active":""}" href="${x[3]}"><span>${x[1]}</span>${x[2]}</a>`).join("")}
   <div class="navtitle">ACCOUNT</div>
   <button class="nav" id="logout"><span>↪</span>Sign out</button>
  </aside>
  <main class="main" id="content"></main>
 </div>
 <div class="modal" id="modal">
  <div class="dialog">
   <h2 id="modalTitle"></h2>
   <form id="recordForm"><div id="fields"></div>
    <div class="modalactions">
     <button type="button" class="secondary" id="cancel">Cancel</button>
     <button class="primary" id="save">Save</button>
    </div>
   </form>
  </div>
 </div>
 <div class="toast" id="toast"></div>`;
 document.getElementById("logout").onclick=async()=>{
  if(confirm("Sign out of Alislamiah Sales?")){
   await signOut(auth);location.replace("signin.html");
  }
 };
}

async function load(type){
 const snap=await getDocs(collectionRef(type));
 return snap.docs.map(d=>({id:d.id,...d.data()}));
}
async function loadAll(){
 const types=Object.keys(definitions);
 const result=await Promise.all(types.map(load));
 types.forEach((t,i)=>window.crmData[t]=result[i]);
}
window.crmData={};

function table(type){
 const cfg=definitions[type];
 const rows=window.crmData[type]||[];
 return `<div class="toolbar"><input id="searchRecords" placeholder="Search ${cfg.title.toLowerCase()}..."></div>
 <div class="panel"><div class="tablewrap"><table>
 <thead><tr>${cfg.labels.map(x=>`<th>${x}</th>`).join("")}<th>Actions</th></tr></thead>
 <tbody id="recordsBody"></tbody>
 </table></div></div>`;
}
function drawTable(type){
 const cfg=definitions[type];
 const query=(document.getElementById("searchRecords")?.value||"").toLowerCase();
 const rows=(window.crmData[type]||[]).filter(r=>
  Object.values(r).some(v=>String(v??"").toLowerCase().includes(query))
 );
 const body=document.getElementById("recordsBody");
 if(!body)return;
 body.innerHTML=rows.length?rows.map(r=>`
 <tr>${cfg.columns.map(k=>`<td>${k==="amount"?money(r[k]):esc(r[k])}</td>`).join("")}
 <td><div class="actions">
 <button class="secondary" data-edit="${esc(r.id)}">Edit</button>
 <button class="secondary danger" data-delete="${esc(r.id)}">Delete</button>
 </div></td></tr>`).join(""):`<tr><td colspan="${cfg.columns.length+1}" class="empty">No records found</td></tr>`;
 body.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>openForm(type,b.dataset.edit));
 body.querySelectorAll("[data-delete]").forEach(b=>b.onclick=()=>removeRecord(type,b.dataset.delete));
}
function openForm(type,id=null){
 editing=id;
 const cfg=definitions[type];
 const old=(window.crmData[type]||[]).find(x=>x.id===id)||{};
 document.getElementById("modalTitle").textContent=(id?"Edit ":"New ")+cfg.title;
 document.getElementById("fields").innerHTML=cfg.fields.map(f=>{
  const [key,label,input,required,options]=f;
  const value=old[key]??"";
  if(input==="select")return `<div class="field"><label>${label}</label>
  <select name="${key}" ${required?"required":""}>
  ${options.map(o=>`<option value="${esc(o)}" ${value===o?"selected":""}>${esc(o)}</option>`).join("")}
  </select></div>`;
  return `<div class="field"><label>${label}</label>
  <input name="${key}" type="${input}" value="${esc(value)}"
  ${required?"required":""} ${input==="number"?'min="0" step="0.01"':""}></div>`;
 }).join("");
 document.getElementById("modal").classList.add("show");
}
async function removeRecord(type,id){
 if(!confirm("Delete this record?"))return;
 try{
  await deleteDoc(doc(collectionRef(type),id));
  await loadAll();render();toast("Record deleted");
 }catch(e){console.error(e);toast("Delete failed: "+e.message)}
}
function bindForm(type){
 document.getElementById("cancel").onclick=()=>document.getElementById("modal").classList.remove("show");
 document.getElementById("recordForm").onsubmit=async e=>{
  e.preventDefault();
  if(busy)return;
  busy=true;
  const btn=document.getElementById("save");btn.disabled=true;
  try{
   const values=Object.fromEntries(new FormData(e.target).entries());
   if("amount" in values)values.amount=Number(values.amount);
   if(editing){
    await updateDoc(doc(collectionRef(type),editing),{...values,updatedAt:serverTimestamp()});
   }else{
    await addDoc(collectionRef(type),{...values,createdAt:serverTimestamp(),updatedAt:serverTimestamp()});
   }
   document.getElementById("modal").classList.remove("show");
   await loadAll();render();toast("Saved successfully");
  }catch(err){console.error(err);toast("Save failed: "+err.message)}
  finally{busy=false;btn.disabled=false}
 };
}
function renderChart(sales){
 const months=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
 const values=Array(12).fill(0);
 sales.forEach(s=>{
  const d=new Date((s.date||"")+"T12:00:00");
  if(!isNaN(d.getTime()))values[d.getMonth()]+=Number(s.amount||0);
 });
 const max=Math.max(...values,1);
 return `<div class="chart">${values.map((v,i)=>`
 <div class="barwrap"><div class="bar" title="${money(v)}" style="height:${Math.max(3,v/max*88)}%"></div>
 <div class="barlabel">${months[i]}</div></div>`).join("")}</div>`;
}
function render(){
 const content=document.getElementById("content");
 if(definitions[page]){
  const cfg=definitions[page];
  content.innerHTML=`
   <div class="heading"><div><h1>${cfg.title}</h1><p>${cfg.subtitle}</p></div>
   <button class="primary" id="add">＋ Add ${cfg.title.slice(0,-1)||cfg.title}</button></div>
   ${table(page)}`;
  document.getElementById("add").onclick=()=>openForm(page);
  document.getElementById("searchRecords").oninput=()=>drawTable(page);
  drawTable(page);bindForm(page);
  return;
 }
 if(page==="reports"){
  const sales=window.crmData.sales||[];
  const revenue=sales.reduce((n,s)=>n+Number(s.amount||0),0);
  const avg=sales.length?revenue/sales.length:0;
  const leads=window.crmData.leads||[];
  const won=(window.crmData.opportunities||[]).filter(x=>x.stage==="Won").length;
  content.innerHTML=`
   <div class="heading"><div><h1>Reports & Analytics</h1><p>Monitor your sales performance and business growth.</p></div></div>
   <div class="stats">
    <div class="stat"><small>Total Revenue</small><strong>${money(revenue)}</strong><p>Recorded sales</p></div>
    <div class="stat"><small>Average Sale</small><strong>${money(avg)}</strong><p>Average transaction</p></div>
    <div class="stat"><small>Total Sales</small><strong>${sales.length}</strong><p>Recorded transactions</p></div>
    <div class="stat"><small>Total Customers</small><strong>${window.crmData.customers.length}</strong><p>Customer records</p></div>
    <div class="stat"><small>Active Leads</small><strong>${leads.filter(x=>!["Disqualified","Qualified"].includes(x.status)).length}</strong><p>Potential customers</p></div>
    <div class="stat"><small>Won Opportunities</small><strong>${won}</strong><p>Successful deals</p></div>
   </div>
   <div class="panel"><h3 style="margin-bottom:20px">Monthly Sales Performance</h3>${renderChart(sales)}</div>`;
  return;
 }
 if(page==="settings"){
  content.innerHTML=`
   <div class="heading"><div><h1>Settings</h1><p>Manage your Alislamiah Sales account.</p></div></div>
   <div class="panel" style="max-width:650px">
    <h3 style="margin-bottom:15px">Account Information</h3>
    <div class="info">
     Name: <strong>${esc(user.displayName||"User")}</strong><br>
     Email: <strong>${esc(user.email||"Not provided")}</strong><br>
     UID: <strong>${esc(user.uid)}</strong><br>
     Provider: <strong>${esc(user.providerData.map(p=>p.providerId).join(", ")||"Firebase")}</strong>
    </div>
    <hr style="border:0;border-top:1px solid #e4eaf2;margin:18px 0">
    <h3 style="margin-bottom:10px">Application</h3>
    <div class="info">Alislamiah Sales<br>CRM Platform<br>Data storage: Firebase Cloud Firestore</div>
    <button class="primary" id="settingsLogout" style="margin-top:18px">Sign out</button>
   </div>`;
  document.getElementById("settingsLogout").onclick=async()=>{
   if(confirm("Sign out?")){await signOut(auth);location.replace("signin.html")}
  };
  return;
 }
 content.innerHTML=`<h1>Page not found</h1>`;
}

shell();
onAuthStateChanged(auth,async u=>{
 if(!u){location.replace("signin.html");return}
 user=u;
 document.getElementById("topEmail").textContent=u.email||u.displayName||"Account";
 document.getElementById("avatar").textContent=(u.displayName||u.email||"A")[0].toUpperCase();
 try{
  await loadAll();
  render();
 }catch(e){
  console.error(e);
  document.getElementById("content").innerHTML=
   `<div class="panel">Unable to load Firestore data: ${esc(e.message)}</div>`;
 }
});
