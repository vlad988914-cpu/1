import React, {useState, useEffect} from "react";
import {supabase} from "./supabaseClient";
import {conversionCsv,clickId} from "./adOutcomes.js";

export const enabled = import.meta.env.VITE_TM_AD_OUTCOMES === "true";
export const currentClick = () => enabled ? clickId(window.location.search) : "";

export function AdConsent({choice}) {
  if (!currentClick()) return null;
  return <label style={{display:"block",fontSize:13,marginBottom:12}}>
    <input type="checkbox" ref={choice}/> Дозволяю зберегти ідентифікатор рекламного кліку та передати Google Ads результат заявки, час і суму оплати для оцінки реклами. Необов’язково.
  </label>;
}

const labels = {new:"Нова",invalid:"Нецільова",qualified:"Підтверджена",paid:"Оплачена"};
export function AdOutcomes(){
  const [rows,setRows]=useState([]),[error,setError]=useState(""),[busy,setBusy]=useState(false);
  async function refresh(){
    setBusy(true);
    try {
      const {data,error}=await supabase.from("tm_ad_leads").select("request_id,stage,revenue,paid_at,qualified_at,gclid")
        .order("request_id",{ascending:false}).limit(500);
      if(error) throw error;
      setRows(data); setError("");
    }catch{setRows([]);setError("Дані реклами недоступні. Оновіть список.");}
    finally{setBusy(false);}
  }
  useEffect(()=>{refresh()},[]);
  async function change(r,next_stage){
    let amount=null;
    if(next_stage==="paid"){
      const raw=window.prompt("Фактично отримано, грн")?.trim().replace(",",".");
      if(!raw)return;
      if(!/^\d{1,12}(\.\d{1,2})?$/.test(raw)||Number(raw)<=0)return window.alert("Перевірте суму");
      amount=Number(raw);
    }
    if(!window.confirm("Заявка №"+r.request_id+" — "+labels[next_stage]+(amount?" · "+amount+" грн":"")+"? Зміна остаточна."))return;
    setBusy(true);
    try{
      const {error}=await supabase.rpc("tm_outcome",{rid:r.request_id,next_stage,amount});
      if(error)throw error;
    }catch{window.alert("Не вдалося підтвердити зміну. Перевірте актуальний статус.");}
    finally{await refresh();}
  }
  function download(){
    const csv=conversionCsv(rows);
    if(!csv.includes("\n"))return window.alert("Немає підтверджених заявок");
    const a=document.createElement("a");
    a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));
    a.download="tm-google-ads.csv";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
  }
  return <details style={{padding:16,margin:12,border:"1px solid #888",borderRadius:12}}>
    <summary>Google Ads · результати заявок ({rows.length})</summary>
    <p>Лише заявки з рекламною міткою та згодою. Підтверджуйте після розмови з клієнтом. Оплату вносьте один раз після повного розрахунку.</p>
    <button type="button" disabled={busy} onClick={refresh}>Оновити</button>{" "}
    <button type="button" disabled={busy||!rows.length} onClick={download}>CSV для Google Ads</button>
    {error && <p role="alert">{error}</p>}
    {rows.length===500 && <p>Показано лише 500 останніх записів. Експорт обмежено цим списком.</p>}
    <div style={{maxHeight:300,overflowY:"auto"}}>{rows.map(r=><div key={r.request_id} style={{marginTop:10}}>
      №{r.request_id} · {labels[r.stage]} {r.stage==="paid" ? r.revenue+" грн":""}{" "}
      {(r.stage==="new"?["qualified","invalid"]:r.stage==="qualified"?["paid"]:[]).map(k=>
        <button key={k} type="button" disabled={busy} onClick={()=>change(r,k)}>{labels[k]}</button>)}
    </div>)}</div>
  </details>;
}
