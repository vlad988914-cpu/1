export function clickId(search) {
  const ids = new URLSearchParams(search).getAll("gclid");
  return ids.length === 1 && /^[a-zA-Z0-9_][a-zA-Z0-9_-]{5,255}$/.test(ids[0]) ? ids[0] : "";
}

export function conversionCsv(rows) {
  const lines = ["Google Click ID,Conversion Name,Conversion Time,Conversion Value,Conversion Currency,Order ID"];
  const seen = new Set();
  for (const r of rows) {
    if (!/^[1-9]\d*$/.test(String(r.request_id)) || !r.gclid ||
        clickId("?gclid="+encodeURIComponent(r.gclid)) !== r.gclid ||
        !["qualified","paid"].includes(r.stage)) continue;
    function add(action, name, time, amount) {
      const id = "tm-"+action+"-"+r.request_id;
      if (seen.has(id) || !time || !Number.isFinite(Date.parse(time))) return;
      const timestamp = new Date(time).toISOString().slice(0,19).replace("T"," ")+"+00:00";
      lines.push([r.gclid,name,timestamp,amount,"UAH",id].join(","));
      seen.add(id);
    }
    add("lead", "TM | Підтверджена заявка",r.qualified_at,"0.00");
    const value = Number(r.revenue);
    if (r.stage === "paid" && value > 0 && value < 1e12 && Date.parse(r.paid_at)>=Date.parse(r.qualified_at))
      add("order","TM | Оплачене замовлення",r.paid_at,value.toFixed(2));
  }
  return lines.join("\r\n");
}
