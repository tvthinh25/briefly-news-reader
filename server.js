import express from "express";
import Parser from "rss-parser";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const parser = new Parser({ timeout: 15000, headers: { "User-Agent": "BrieflyNewsReader/2.0" } });
const PORT = process.env.PORT || 3000;
app.use(express.json({limit:"2mb"}));
app.use(express.static(path.join(__dirname,"public")));

const feeds = [
 {id:"google-dc",name:"Google News · Data Center",category:"Data Center",url:"https://news.google.com/rss/search?q=data+center+OR+datacenter&hl=en-US&gl=US&ceid=US:en"},
 {id:"dcd",name:"Data Center Dynamics",category:"Data Center",url:"https://www.datacenterdynamics.com/en/rss/"},
 {id:"google-ai",name:"Google News · AI & GPU",category:"AI & GPU",url:"https://news.google.com/rss/search?q=AI+infrastructure+OR+GPU+data+center+OR+NVIDIA&hl=en-US&gl=US&ceid=US:en"},
 {id:"nvidia",name:"NVIDIA Blog",category:"AI & GPU",url:"https://blogs.nvidia.com/feed/"},
 {id:"google-power",name:"Google News · Power & Cooling",category:"Power & Energy",url:"https://news.google.com/rss/search?q=data+center+power+OR+UPS+OR+liquid+cooling+OR+CRAH&hl=en-US&gl=US&ceid=US:en"},
 {id:"google-cloud",name:"Google News · Cloud",category:"Cloud",url:"https://news.google.com/rss/search?q=cloud+computing+OR+hyperscale+data+center&hl=en-US&gl=US&ceid=US:en"},
 {id:"register",name:"The Register",category:"Technology",url:"https://www.theregister.com/headlines.atom"}
];
const clean=s=>String(s||"").replace(/<[^>]*>/g," ").replace(/&nbsp;/g," ").replace(/&amp;/g,"&").replace(/&#39;/g,"'").replace(/\s+/g," ").trim();
const cache={items:[],updatedAt:null,feedStatus:[]};

async function refreshFeeds(){
 const settled=await Promise.allSettled(feeds.map(async f=>{
   const parsed=await parser.parseURL(f.url);
   return (parsed.items||[]).slice(0,25).map((x,i)=>({
    id:`${f.id}-${x.guid||x.link||i}`,title:clean(x.title),summary:clean(x.contentSnippet||x.summary||x.content||x.description||""),
    url:x.link||"",publishedAt:x.isoDate||x.pubDate||"",source:f.name,category:f.category,
    author:clean(x.creator||x.author||""),image:x.enclosure?.url||""
   }));
 }));
 cache.items=settled.flatMap(x=>x.status==="fulfilled"?x.value:[]);
 cache.items.sort((a,b)=>new Date(b.publishedAt||0)-new Date(a.publishedAt||0));
 cache.updatedAt=new Date().toISOString();
 cache.feedStatus=settled.map((x,i)=>({name:feeds[i].name,ok:x.status==="fulfilled",error:x.status==="rejected"?String(x.reason?.message||"Unavailable"):null}));
 return cache;
}
app.get("/api/news",async(req,res)=>{
 try{
  if(!cache.updatedAt||Date.now()-new Date(cache.updatedAt).getTime()>30*60*1000) await refreshFeeds();
  const cat=(req.query.category||"All").toLowerCase(),q=(req.query.q||"").toLowerCase().trim();
  const items=cache.items.filter(n=>(cat==="all"||n.category.toLowerCase()===cat)&&(!q||`${n.title} ${n.summary} ${n.source} ${n.category}`.toLowerCase().includes(q))).slice(0,120);
  res.json({items,feeds:cache.feedStatus,updatedAt:cache.updatedAt,refreshIntervalMinutes:30});
 }catch(e){res.status(502).json({error:"Unable to retrieve news feeds",detail:String(e.message||e)});}
});
app.post("/api/refresh",async(_req,res)=>{try{await refreshFeeds();res.json({updatedAt:cache.updatedAt,count:cache.items.length,feeds:cache.feedStatus});}catch(e){res.status(502).json({error:String(e.message||e)});}});
app.post("/api/translate",async(req,res)=>{
 const {text,target="vi",source="en"}=req.body||{};
 if(!text||typeof text!=="string"||text.length>4500)return res.status(400).json({error:"Text is required (max 4500 characters)."});
 try{
  const p=new URLSearchParams({q:text,langpair:`${source}|${target}`});
  const r=await fetch(`https://api.mymemory.translated.net/get?${p}`);
  if(!r.ok)throw new Error(`Translation service ${r.status}`);
  const d=await r.json(),translated=d.responseData?.translatedText;
  if(!translated)throw new Error("No translation returned");
  res.json({translatedText:translated,provider:"MyMemory"});
 }catch(e){res.status(502).json({error:"Translation temporarily unavailable",detail:String(e.message||e)});}
});
app.post("/api/summarize",async(req,res)=>{
 const {title="",text=""}=req.body||{};
 const source=clean(`${title}. ${text}`).slice(0,5000);
 if(!source.trim())return res.status(400).json({error:"No article text supplied."});
 // Deterministic local fallback: concise sentence extraction, no external AI key required.
 const sentences=source.split(/(?<=[.!?])\s+/).filter(s=>s.length>35);
 const picked=sentences.slice(0,3);
 res.json({summary:picked.length?picked.join(" "):source.slice(0,420),provider:"On-device-style extractive summary",note:"Summary is generated from available RSS title/description, not the full publisher article."});
});
app.get("/api/health",(_req,res)=>res.json({ok:true,version:"2.0"}));
app.get("*",(_req,res)=>res.sendFile(path.join(__dirname,"public","index.html")));
app.listen(PORT,()=>console.log(`Briefly v2 running on http://localhost:${PORT}`));
