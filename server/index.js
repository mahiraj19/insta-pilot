import express from 'express';
import path from 'node:path';
import {root,data,readJSON,writeJSON,historyPath,settingsPath,generate,render,missingCredentials,dayIST} from './core.js';
const app=express();app.use(express.json({limit:'8kb'}));
app.use('/api',(_req,res,next)=>{res.set('Cache-Control','no-store');next();});
async function history(){let local=[];try{local=await readJSON(path.join(data,'local-history.json'));}catch(e){if(e.code!=='ENOENT')throw e;}return [...await readJSON(historyPath),...local].sort((a,b)=>b.createdAt.localeCompare(a.createdAt));}
app.get('/api/state',async(_req,res)=>res.json({settings:await readJSON(settingsPath),history:await history(),integration:{ai:!!(process.env.GEMINI_API_KEY&&process.env.GEMINI_MODEL),credentialsReady:!missingCredentials().length,missing:missingCredentials(),liveLocal:false},today:dayIST()}));
app.patch('/api/settings',async(req,res)=>{if(typeof req.body.enabled!=='boolean')return res.status(400).json({error:'Expected enabled boolean'});const s=await readJSON(settingsPath);s.enabled=req.body.enabled;await writeJSON(settingsPath,s);res.json(s);});
app.post('/api/preview',async(req,res)=>{const h=await history();if(typeof req.body?.exclude==='string')h.push({quote:req.body.exclude});res.json(await generate(h));});
app.get('/api/image',async(req,res)=>{const quote=req.query.quote;if(typeof quote!=='string'||quote.length<1||quote.length>145||quote.split(/\s+/).some(w=>w.length>24))return res.status(400).json({error:'Invalid quote'});const jpg=await render(quote);if(req.query.download==='1')res.attachment('instapilot-quote.jpg');res.type('jpeg').send(jpg);});
app.use(express.static(path.join(root,'dist')));
app.get('/',(_req,res)=>res.sendFile(path.join(root,'dist','index.html')));
app.use((err,_req,res,_next)=>{console.error(err.message);res.status(500).json({error:'Request failed. Check the local server logs.'});});
const port=Number(process.env.PORT||3001);
app.listen(port,'127.0.0.1',()=>console.log('InstaPilot API on http://127.0.0.1:'+port));
