import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import sharp from 'sharp';
import { fileURLToPath } from 'node:url';
export const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
export const data=path.join(root,'data');
export const historyPath=path.join(data,'history.json');
export const settingsPath=path.join(data,'settings.json');
export const readJSON=async p=>JSON.parse(await fs.readFile(p,'utf8'));
export async function writeJSON(p, value){const t=p+'.tmp';await fs.writeFile(t,JSON.stringify(value,null,2)+'\n');await fs.rename(t,p);}
export function dayIST(date=new Date()){return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(date);}
export const quotes=[
'Small steps still change the direction of your life.',
'Build the habit before you chase the result.',
'Your quiet effort is worth more than a loud promise.',
'The work you do today makes tomorrow less uncertain.',
'Begin before your confidence catches up.',
'Progress is not a performance. Keep showing up.',
'Let your consistency speak when motivation goes quiet.',
'You can be proud of a day that nobody else notices.',
'Make the next choice a little better than the last.',
'Rest is part of building something that lasts.',
'Be patient with the progress you cannot yet measure.',
'Give your future self a reason to thank you.',
'The first step does not need to look impressive.',
'Keep your plans simple and your effort honest.',
'One deliberate hour can change an ordinary day.',
'Growth often feels like starting again.',
'Choose a pace you can return to tomorrow.',
'There is strength in finishing the small things.',
'Your attention is a resource. Spend it with care.',
'Do not confuse a slow season with a wasted life.',
'Make space for the person you are becoming.',
'The next chapter needs action, not perfection.',
'Discipline is a promise you renew with yourself.',
'Take the lesson with you, not the regret.',
'You are allowed to learn at your own pace.',
'Make today a foundation, not a final verdict.',
'Let curiosity be bigger than your fear of failure.',
'Keep building even when the applause is absent.',
'Be consistent with what matters, gentle with yourself.',
'A fresh start can be as small as one better decision.',
'Your direction matters more than your speed.',
'An ordinary day is an opportunity to practice courage.'
];
const normalize=s=>s.toLowerCase().replace(/[^a-z0-9 ]/g,'').replace(/\s+/g,' ').trim();
export async function jsonFetch(url,options={}){
 const r=await fetch(url,{...options,signal:AbortSignal.timeout(40000)});
 let body;try{body=await r.json()}catch{throw new Error('Service returned invalid JSON (HTTP '+r.status+')');}
 if(!r.ok||body.error)throw new Error('External service request failed (HTTP '+r.status+')');return body;
}
export async function generate(history=[]){
 const used=new Set(history.map(x=>normalize(x.quote||'')));
 const key=process.env.GEMINI_API_KEY, model=process.env.GEMINI_MODEL;
 if(key&&model){
  try{
   if(!/^gemini-[\w.-]+$/.test(model))throw Error('Invalid model name');
   const prompt='Write one fresh, original English motivational quote, 7–18 words, no famous attribution, no hashtags, no medical or financial claims, no quotation marks. Return only the quote. Avoid these recent quotes: '+JSON.stringify(history.slice(-90).map(x=>x.quote));
   const v=await jsonFetch('https://generativelanguage.googleapis.com/v1beta/models/'+model+':generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:{temperature:0.9,maxOutputTokens:150}})});
   const q=v.candidates?.[0]?.content?.parts?.map(p=>p.text||'').join(' ').trim().replace(/^["“]|["”]$/g,'');
   if(q&&q.length<=145&&q.length>=20&&!/[\n<>#]/.test(q)&&!used.has(normalize(q)))return makePost(q,'Gemini');
  }catch{console.warn('AI unavailable; using local quote library.');}
 }
 const available=quotes.filter(q=>!used.has(normalize(q)));
 if(!available.length)throw Error('Quote library exhausted. Add fresh quotes or configure Gemini.');
 return makePost(available[crypto.randomInt(available.length)],'Local quote bank');
}
export function makePost(quote,source){return {quote,source,caption:quote+'\n\nSave this reminder for the days you need it.\n\n#DailyMotivation #Mindset #SelfGrowth #Consistency #PositiveHabits'};}
function escapeXML(s){return s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));}
export function svgFor(quote){
 const words=quote.split(/\s+/);let lines=[],line='';
 for(const w of words){if(line&&line.length+w.length>21){lines.push(line);line=w;}else line+=(line?' ':'')+w;}if(line)lines.push(line);
 const font=lines.length>6?50:62, step=font*1.21, y=540-(lines.length-1)*step/2;
 return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1080" viewBox="0 0 1080 1080"><defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="#142e2a"/><stop offset="1" stop-color="#091d1a"/></linearGradient></defs><rect width="1080" height="1080" fill="url(#bg)"/><circle cx="950" cy="150" r="320" fill="none" stroke="#a6c19b" opacity=".18"/><circle cx="950" cy="150" r="250" fill="none" stroke="#a6c19b" opacity=".18"/><rect x="49" y="49" width="982" height="982" rx="8" stroke="#b2c7a6" opacity=".35" fill="none"/><text x="92" y="145" font-family="sans-serif" font-size="28" fill="#cae3b9" letter-spacing="6">DAILY PERSPECTIVE</text><text x="82" y="335" font-family="serif" font-size="180" fill="#b9d5a8" opacity=".6">“</text><g text-anchor="middle" font-family="Georgia,serif" font-size="${font}" fill="#f7f5e8">${lines.map((l,i)=>`<text x="540" y="${y+i*step}">${escapeXML(l)}</text>`).join('')}</g><path d="M92 894 H988" stroke="#a6c19b" opacity=".45"/><text x="92" y="950" font-family="sans-serif" font-size="24" fill="#cae3b9" letter-spacing="4">INSTAPILOT AI</text><text x="988" y="950" text-anchor="end" font-family="sans-serif" font-size="22" fill="#cae3b9">SHOW UP FOR YOU.</text></svg>`;
}
export const render=quote=>sharp(Buffer.from(svgFor(quote))).jpeg({quality:92}).toBuffer();
export function missingCredentials(){return ['CLOUDINARY_CLOUD_NAME','CLOUDINARY_API_KEY','CLOUDINARY_API_SECRET','IG_USER_ID','IG_ACCESS_TOKEN','IG_API_VERSION'].filter(k=>!process.env[k]);}
export async function uploadImage(jpg,day){
 const cloud=process.env.CLOUDINARY_CLOUD_NAME;
 if(!/^[a-zA-Z0-9_-]+$/.test(cloud))throw Error('Invalid cloud name');
 const timestamp=String(Math.floor(Date.now()/1000)), public_id='instapilot/'+day;
 const signature=crypto.createHash('sha1').update('public_id='+public_id+'&timestamp='+timestamp+process.env.CLOUDINARY_API_SECRET).digest('hex');
 const form=new FormData();for(const [k,v] of Object.entries({timestamp,public_id,signature,api_key:process.env.CLOUDINARY_API_KEY}))form.append(k,v);
 form.append('file',new Blob([jpg],{type:'image/jpeg'}),'quote.jpg');
 const result=await jsonFetch('https://api.cloudinary.com/v1_1/'+cloud+'/image/upload',{method:'POST',body:form});
 if(!result.secure_url?.startsWith('https://'))throw Error('Missing public image URL');return result.secure_url;
}
export async function igCall(endpoint,params={},method='POST'){
 const v=process.env.IG_API_VERSION,id=process.env.IG_USER_ID;
 if(!/^v\d+\.\d+$/.test(v)||!/^\d+$/.test(id))throw Error('Invalid Instagram API version or user ID');
 const url='https://graph.instagram.com/'+v+'/'+endpoint;
 const headers={Authorization:'Bearer '+process.env.IG_ACCESS_TOKEN};
 return jsonFetch(url+(method==='GET'?'?'+new URLSearchParams(params):''),{method,headers,...(method==='POST'?{body:new URLSearchParams(params)}:{})});
}
export async function publish(image_url,caption,onContainer){
 const id=process.env.IG_USER_ID;
 const container=await igCall(id+'/media',{image_url,caption});
 if(!container.id)throw Error('No creation ID returned');
 await onContainer(container.id);
 for(let i=0;i<10;i++){
  const s=await igCall(container.id,{fields:'status_code'},'GET');
  if(s.status_code==='FINISHED'){const published=await igCall(id+'/media_publish',{creation_id:container.id});if(!published.id)throw Error('No media ID returned');return published.id;}
  if(['ERROR','EXPIRED','PUBLISHED'].includes(s.status_code))throw Error('Media container status: '+s.status_code);
  await new Promise(r=>setTimeout(r,5000));
 }
 throw Error('Media container not ready; inspect before retrying.');
}
