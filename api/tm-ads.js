import {createHash} from "node:crypto";
import {conversionCsv} from "../src/adOutcomes.js";

const FALLBACK_KEY = "sb_publishable_ShJs7HgeVml_QbQO5pvb1g_yCaWV8ai"; // публічний ключ, безпечний у браузері
const origin="https://jsyjqudermvbylaweuqj.supabase.co";
export default async function handler(req,res) {
 res.setHeader("Cache-Control","private, no-store, max-age=0");
 res.setHeader("Vercel-CDN-Cache-Control","no-store");
 const deny=()=>{res.setHeader("WWW-Authenticate",'Basic realm="TM Ads"');return res.status(401).end()};
 if (!["GET","HEAD"].includes(req.method)) return res.status(405).end();
 const token=(req.headers.authorization||"").match(/^Basic ([A-Za-z0-9+/=]{1,160})$/i);
 if(!token)return deny();
 const credentials=Buffer.from(token[1],"base64").toString("utf8").match(/^tmads:([a-f0-9]{48})$/);
 if(!credentials)return deny();
 const proof=createHash("sha256").update(credentials[1]).digest("hex");
 try {
  const result=await fetch(origin+"/rest/v1/rpc/tm_ads_export",{
   method:"POST",headers:{apikey:FALLBACK_KEY,"Content-Type":"application/json"},
   body:JSON.stringify({proof}),signal:AbortSignal.timeout(8000),redirect:"error"
  });
  if(result.status===403||result.status===401)return deny();
  if(!result.ok)throw new Error("feed unavailable");
  const records=await result.json();
  if(!Array.isArray(records))throw new Error("invalid data");
  const csv=conversionCsv(records)+"\r\n";
  res.setHeader("Content-Type","text/csv; charset=utf-8");
  res.setHeader("Content-Disposition",'attachment; filename="conversions.csv"');
  return res.status(200).end(req.method==="HEAD"?undefined:csv);
 }catch{return res.status(503).end()}
}
