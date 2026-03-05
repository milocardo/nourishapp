import { useState, useEffect, useRef, useCallback } from "react";

// ─── Goals calculator ────────────────────────────────────────────────────────
const calcGoals = (cal) => ({
  calories: cal,
  protein:  Math.round(cal * 0.22 / 4),
  carbs:    Math.round(cal * 0.44 / 4),
  fat:      Math.round(cal * 0.28 / 9),
  fiber:    25,
  sugar:    Math.round(cal * 0.05 / 4),
  sodium:   2000,
});
const DEFAULT_GOALS = calcGoals(1800);

// ─── Palette — Calm-inspired deep blue + soft lavender ───────────────────────
const P = {
  bg:          "#0E1729",          // deep midnight
  bgMid:       "#152035",          // slightly lighter layer
  card:        "#1A2840",          // card surface
  cardBorder:  "rgba(255,255,255,0.07)",
  cardGlow:    "rgba(99,179,237,0.08)",
  text:        "#EEF2FF",          // soft white-blue
  textMid:     "#94A8C7",          // muted blue-grey
  textLight:   "#526480",          // dim
  accent:      "#63B3ED",          // calm sky blue
  accentSoft:  "rgba(99,179,237,0.15)",
  accentGlow:  "rgba(99,179,237,0.3)",
  teal:        "#4FD1C5",          // headspace teal
  lavender:    "#A78BFA",          // soft purple
  rose:        "#F9A8C9",          // gentle pink
  sage:        "#6EE7B7",          // soft green
  gold:        "#FCD34D",          // warm yellow
  danger:      "#FC8181",
  gradTop:     "linear-gradient(180deg, #0E1729 0%, #152035 100%)",
};

const MACRO_COLORS = {
  calories: P.accent,
  protein:  P.teal,
  fiber:    P.sage,
  carbs:    P.gold,
  fat:      P.rose,
  sugar:    P.lavender,
  sodium:   "#FDA4AF",
};
const UNITS = { calories:"kcal", protein:"g", fiber:"g", carbs:"g", fat:"g", sugar:"g", sodium:"mg" };

const COMMON_FOODS = [
  { name:"Chicken Breast",  sub:"100g", calories:165, protein:31, fat:3.6, carbs:0,  fiber:0,   sugar:0,   sodium:74  },
  { name:"Brown Rice",      sub:"100g", calories:216, protein:5,  fat:1.8, carbs:45, fiber:3.5, sugar:0.7, sodium:10  },
  { name:"Banana",          sub:"1 medium", calories:89, protein:1.1,fat:0.3,carbs:23,fiber:2.6,sugar:12,  sodium:1   },
  { name:"Greek Yogurt",    sub:"150g", calories:100, protein:17, fat:0.7, carbs:6,  fiber:0,   sugar:6,   sodium:60  },
  { name:"Avocado",         sub:"half", calories:160, protein:2,  fat:15,  carbs:9,  fiber:7,   sugar:0.7, sodium:7   },
  { name:"Egg",             sub:"1 large", calories:78, protein:6, fat:5,  carbs:0.6,fiber:0,   sugar:0.6, sodium:62  },
  { name:"Oats",            sub:"100g", calories:389, protein:17, fat:7,   carbs:66, fiber:10.6,sugar:1,   sodium:2   },
  { name:"Salmon",          sub:"100g", calories:208, protein:20, fat:13,  carbs:0,  fiber:0,   sugar:0,   sodium:59  },
  { name:"Broccoli",        sub:"100g", calories:34,  protein:2.8,fat:0.4, carbs:7,  fiber:2.6, sugar:1.7, sodium:33  },
  { name:"Whole Milk",      sub:"250ml",calories:150, protein:8,  fat:8,   carbs:12, fiber:0,   sugar:12,  sodium:120 },
  { name:"Almonds",         sub:"30g",  calories:174, protein:6,  fat:15,  carbs:6,  fiber:3.5, sugar:1.2, sodium:0   },
  { name:"Sweet Potato",    sub:"100g", calories:86,  protein:1.6,fat:0.1, carbs:20, fiber:3,   sugar:4.2, sodium:55  },
];

const todayKey = () => new Date().toISOString().split("T")[0];
const scaleN = (v, g) => Math.round(v * g / 100 * 10) / 10;

// ─── Soft Ring ────────────────────────────────────────────────────────────────
function Ring({ value, max, color, size=100, stroke=9, children }) {
  const r=(size-stroke)/2, circ=2*Math.PI*r, dash=Math.min(value/max,1)*circ;
  return (
    <div style={{ position:"relative", width:size, height:size, flexShrink:0 }}>
      <svg width={size} height={size} style={{ transform:"rotate(-90deg)", position:"absolute", inset:0 }}>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={stroke}/>
        <circle cx={size/2} cy={size/2} r={r} fill="none" stroke={color} strokeWidth={stroke}
          strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
          style={{ transition:"stroke-dasharray 0.7s cubic-bezier(.4,2,.55,1)", filter:`drop-shadow(0 0 6px ${color}70)` }}/>
      </svg>
      <div style={{ position:"absolute", inset:0, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center" }}>
        {children}
      </div>
    </div>
  );
}

// ─── Pill bar ─────────────────────────────────────────────────────────────────
function MacroBar({ label, value, max, color, unit }) {
  const pct=Math.min((value/max)*100,100), over=value>max;
  return (
    <div style={{ marginBottom:16 }}>
      <div style={{ display:"flex", justifyContent:"space-between", marginBottom:6, fontSize:12 }}>
        <span style={{ color:P.textMid, textTransform:"uppercase", letterSpacing:1.2, fontFamily:"'DM Mono',monospace", fontSize:10 }}>{label}</span>
        <span style={{ color:over?P.danger:P.text, fontWeight:500, fontFamily:"'DM Mono',monospace", fontSize:12 }}>{value.toFixed(0)}<span style={{ color:P.textLight }}> / {max} {unit}</span></span>
      </div>
      <div style={{ height:7, background:"rgba(255,255,255,0.05)", borderRadius:10, overflow:"hidden" }}>
        <div style={{ height:"100%", width:`${pct}%`, borderRadius:10, background:over?P.danger:color,
          boxShadow:`0 0 8px ${over?P.danger:color}60`, transition:"width 0.6s cubic-bezier(.4,2,.55,1)" }}/>
      </div>
    </div>
  );
}

// ─── Calorie line graph ───────────────────────────────────────────────────────
function CalorieGraph({ log, goals }) {
  const days=[];
  for(let i=13;i>=0;i--){
    const d=new Date(); d.setDate(d.getDate()-i);
    const key=d.toISOString().split("T")[0];
    const cal=(log[key]||[]).reduce((s,e)=>s+(e.calories||0),0);
    days.push({key,label:d.toLocaleDateString("en-US",{month:"numeric",day:"numeric"}),cal,isToday:i===0});
  }
  const maxCal=Math.max(goals.calories*1.4,...days.map(d=>d.cal),500);
  const W=420,H=130,pL=38,pR=22,pT=22,pB=28,gW=W-pL-pR,gH=H-pT-pB;
  const xP=i=>pL+(i/(days.length-1))*gW, yP=c=>pT+gH-(c/maxCal)*gH;
  const pts=days.map((d,i)=>`${xP(i)},${yP(d.cal)}`).join(" ");
  const fill=`${xP(0)},${pT+gH} ${pts} ${xP(days.length-1)},${pT+gH}`;
  return (
    <div style={{ background:P.card, borderRadius:20, border:`1px solid ${P.cardBorder}`, padding:"18px 14px 10px", marginBottom:14, boxShadow:`0 4px 24px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.05)` }}>
      <div style={{ fontSize:10, fontFamily:"'DM Mono',monospace", color:P.textLight, letterSpacing:2, textTransform:"uppercase", marginBottom:12 }}>Calories · 14 Days</div>
      <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ overflow:"visible" }}>
        <defs>
          <linearGradient id="calFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={P.accent} stopOpacity="0.3"/>
            <stop offset="100%" stopColor={P.accent} stopOpacity="0"/>
          </linearGradient>
        </defs>
        {[0,goals.calories].map(v=>(
          <g key={v}>
            <line x1={pL} y1={yP(v)} x2={W-pR} y2={yP(v)} stroke="rgba(255,255,255,0.06)" strokeWidth="1"/>
            <text x={pL-5} y={yP(v)+4} textAnchor="end" fontSize="8" fill={P.textLight} fontFamily="'DM Mono',monospace">{v}</text>
          </g>
        ))}
        <line x1={pL} y1={yP(goals.calories)} x2={W-pR} y2={yP(goals.calories)} stroke={P.accent} strokeWidth="1" strokeDasharray="4,4" opacity="0.4"/>
        <text x={W-pR+3} y={yP(goals.calories)+4} fontSize="8" fill={P.accent} fontFamily="'DM Mono',monospace" opacity="0.7">goal</text>
        <polygon points={fill} fill="url(#calFill)"/>
        <polyline points={pts} fill="none" stroke={P.accent} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" style={{ filter:`drop-shadow(0 0 6px ${P.accent}80)` }}/>
        {days.map((d,i)=>d.cal>0&&(
          <g key={d.key}>
            <circle cx={xP(i)} cy={yP(d.cal)} r={d.isToday?5.5:3.5}
              fill={d.cal>goals.calories?P.rose:d.isToday?P.accent:P.bgMid}
              stroke={d.cal>goals.calories?P.rose:P.accent} strokeWidth="2"
              style={{ filter:`drop-shadow(0 0 4px ${P.accent}80)` }}/>
            {d.isToday&&<text x={xP(i)} y={yP(d.cal)-10} textAnchor="middle" fontSize="9" fill={P.accent} fontFamily="'DM Mono',monospace" fontWeight="bold">{d.cal}</text>}
          </g>
        ))}
        {days.map((d,i)=>(i%2===0)&&(
          <text key={d.key} x={xP(i)} y={H} textAnchor="middle" fontSize="8" fill={d.isToday?P.accent:P.textLight} fontFamily="'DM Mono',monospace" fontWeight={d.isToday?"bold":"normal"}>{d.isToday?"Today":d.label}</text>
        ))}
      </svg>
    </div>
  );
}

// ─── Weight graph ─────────────────────────────────────────────────────────────
function WeightGraph({ weightLog, onAdd, onUpload }) {
  const [showAdd,setShowAdd]=useState(false);
  const [newW,setNewW]=useState("");
  const fileRef=useRef();
  const entries=Object.entries(weightLog).sort((a,b)=>a[0].localeCompare(b[0]));
  const hasData=entries.length>0;
  const vals=entries.map(([,v])=>v);
  const minW=Math.max(0,Math.min(...vals)-3), maxW=Math.max(...vals)+3;
  const W=420,H=120,pL=38,pR=10,pT=18,pB=26,gW=W-pL-pR,gH=H-pT-pB;
  const xP=i=>pL+(entries.length<2?gW/2:(i/(entries.length-1))*gW);
  const yP=v=>pT+gH-((v-minW)/(maxW-minW||1))*gH;
  const pts=entries.map(([,v],i)=>`${xP(i)},${yP(v)}`).join(" ");
  const fill=entries.length>=2?`${xP(0)},${pT+gH} ${pts} ${xP(entries.length-1)},${pT+gH}`:"";
  const handleCSV=(file)=>{
    if(!file)return;
    const r=new FileReader();
    r.onload=e=>{
      const parsed={};
      e.target.result.split("\n").filter(Boolean).forEach(line=>{
        const[date,weight]=line.split(/[,;\t]/);
        if(date&&weight){const w=parseFloat(weight.trim());if(!isNaN(w))parsed[date.trim().replace(/\//g,"-")]=w;}
      });
      if(Object.keys(parsed).length>0)onUpload(parsed);
    };
    r.readAsText(file);
  };
  return (
    <div style={{ background:P.card, borderRadius:20, border:`1px solid ${P.cardBorder}`, padding:"18px 14px 14px", marginBottom:14, boxShadow:`0 4px 24px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.05)` }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12 }}>
        <div style={{ fontSize:10, fontFamily:"'DM Mono',monospace", color:P.textLight, letterSpacing:2, textTransform:"uppercase" }}>Weight · kg</div>
        <div style={{ display:"flex", gap:6 }}>
          <button onClick={()=>fileRef.current.click()} style={{ fontSize:10, color:P.textMid, background:"rgba(255,255,255,0.06)", border:`1px solid ${P.cardBorder}`, borderRadius:8, padding:"5px 10px", cursor:"pointer", fontFamily:"'DM Sans',sans-serif" }}>📎 CSV</button>
          <button onClick={()=>setShowAdd(v=>!v)} style={{ fontSize:10, color:P.bg, background:P.teal, border:"none", borderRadius:8, padding:"5px 12px", cursor:"pointer", fontFamily:"'DM Sans',sans-serif", fontWeight:700 }}>+ Log</button>
        </div>
      </div>
      <input ref={fileRef} type="file" accept=".csv,.txt" style={{ display:"none" }} onChange={e=>handleCSV(e.target.files[0])}/>
      {showAdd&&(
        <div style={{ display:"flex", gap:8, marginBottom:14, alignItems:"center" }}>
          <input type="number" step="0.1" placeholder="Weight in kg" value={newW} onChange={e=>setNewW(e.target.value)}
            style={{ flex:1, background:"rgba(255,255,255,0.06)", border:`1px solid ${P.cardBorder}`, borderRadius:12, padding:"10px 14px", color:P.text, fontSize:15, fontFamily:"'DM Mono',monospace", outline:"none" }}/>
          <button onClick={()=>{if(newW){onAdd(todayKey(),parseFloat(newW));setNewW("");setShowAdd(false);}}} style={{ padding:"10px 16px", borderRadius:12, background:P.teal, color:P.bg, fontWeight:700, fontSize:13, border:"none", cursor:"pointer" }}>Save</button>
          <button onClick={()=>setShowAdd(false)} style={{ padding:"10px", borderRadius:12, background:"rgba(255,255,255,0.06)", color:P.textMid, border:`1px solid ${P.cardBorder}`, cursor:"pointer" }}>✕</button>
        </div>
      )}
      {!hasData?(
        <div style={{ textAlign:"center", padding:"20px 0", color:P.textLight, fontSize:12, lineHeight:1.6 }}>
          No weight data yet.<br/><span style={{ fontSize:10 }}>Log a weight or upload a CSV (date, kg per line)</span>
        </div>
      ):(
        <>
          <svg width="100%" viewBox={`0 0 ${W} ${H}`} style={{ overflow:"visible" }}>
            <defs>
              <linearGradient id="wFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={P.teal} stopOpacity="0.25"/>
                <stop offset="100%" stopColor={P.teal} stopOpacity="0"/>
              </linearGradient>
            </defs>
            {[minW,maxW].map(v=>(
              <g key={v}>
                <line x1={pL} y1={yP(v)} x2={W-pR} y2={yP(v)} stroke="rgba(255,255,255,0.06)" strokeWidth="1"/>
                <text x={pL-5} y={yP(v)+4} textAnchor="end" fontSize="8" fill={P.textLight} fontFamily="'DM Mono',monospace">{v.toFixed(1)}</text>
              </g>
            ))}
            {fill&&<polygon points={fill} fill="url(#wFill)"/>}
            {entries.length>=2&&<polyline points={pts} fill="none" stroke={P.teal} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" style={{ filter:`drop-shadow(0 0 5px ${P.teal}80)` }}/>}
            {entries.map(([,v],i)=>(
              <circle key={i} cx={xP(i)} cy={yP(v)} r={i===entries.length-1?5:3}
                fill={i===entries.length-1?P.teal:P.bgMid} stroke={P.teal} strokeWidth="2"
                style={{ filter:`drop-shadow(0 0 4px ${P.teal}70)` }}/>
            ))}
            {entries.length>0&&<text x={xP(entries.length-1)} y={yP(vals[vals.length-1])-10} textAnchor="middle" fontSize="9" fill={P.teal} fontFamily="'DM Mono',monospace" fontWeight="bold">{vals[vals.length-1]} kg</text>}
            {entries.map(([k,],i)=>{
              const lbl=new Date(k+"T12:00:00").toLocaleDateString("en-US",{month:"numeric",day:"numeric"});
              if(entries.length<=7||i%Math.ceil(entries.length/7)===0)
                return <text key={k} x={xP(i)} y={H} textAnchor="middle" fontSize="8" fill={P.textLight} fontFamily="'DM Mono',monospace">{lbl}</text>;
              return null;
            })}
          </svg>
          {entries.length>1&&(
            <div style={{ fontSize:11, color:P.textMid, fontFamily:"'DM Mono',monospace", marginTop:8, display:"flex", gap:16 }}>
              <span>Start <strong style={{ color:P.text }}>{vals[0]} kg</strong></span>
              <span>Now <strong style={{ color:P.text }}>{vals[vals.length-1]} kg</strong></span>
              <span style={{ color:vals[vals.length-1]<vals[0]?P.sage:P.rose }}>
                {vals[vals.length-1]<vals[0]?"▼":"▲"} {Math.abs(vals[vals.length-1]-vals[0]).toFixed(1)} kg
              </span>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ─── Gram Picker ──────────────────────────────────────────────────────────────
function GramPicker({ food, onConfirm, onCancel }) {
  const [grams,setGrams]=useState("100");
  const g=parseFloat(grams)||100;
  const sc={calories:scaleN(food.calories,g),protein:scaleN(food.protein,g),carbs:scaleN(food.carbs,g),fat:scaleN(food.fat,g)};
  return (
    <div style={{ position:"fixed",inset:0,background:"rgba(5,10,20,0.75)",zIndex:300,display:"flex",alignItems:"flex-end",justifyContent:"center",backdropFilter:"blur(8px)" }} onClick={onCancel}>
      <div onClick={e=>e.stopPropagation()} style={{ background:"linear-gradient(160deg,#1E2F4A,#162238)",borderRadius:"24px 24px 0 0",width:"100%",maxWidth:480,padding:"22px 22px 40px",boxShadow:"0 -10px 50px rgba(0,0,0,0.6), 0 -1px 0 rgba(255,255,255,0.08)" }}>
        <div style={{ width:36,height:4,background:"rgba(255,255,255,0.15)",borderRadius:2,margin:"0 auto 20px" }}/>
        <div style={{ fontSize:16,fontWeight:700,color:P.text,marginBottom:2,fontFamily:"'Nunito',sans-serif" }}>{food.name}</div>
        <div style={{ fontSize:11,color:P.textLight,fontFamily:"'DM Mono',monospace",marginBottom:18 }}>per 100g · {food.calories} kcal</div>
        <div style={{ fontSize:12,fontWeight:600,color:P.textMid,marginBottom:8 }}>How many grams?</div>
        <input type="number" value={grams} onChange={e=>setGrams(e.target.value)} autoFocus
          style={{ width:"100%",background:"rgba(255,255,255,0.07)",border:`1.5px solid ${P.accent}50`,borderRadius:16,padding:"14px",color:P.text,fontSize:24,fontFamily:"'DM Mono',monospace",fontWeight:700,textAlign:"center",outline:"none",marginBottom:12,boxShadow:`0 0 0 3px ${P.accentGlow}` }}/>
        <div style={{ display:"flex",gap:8,marginBottom:18 }}>
          {[50,100,150,200,300].map(gv=>(
            <button key={gv} onClick={()=>setGrams(String(gv))} style={{ flex:1,padding:"9px 0",borderRadius:12,background:grams===String(gv)?P.accentSoft:"rgba(255,255,255,0.05)",border:`1px solid ${grams===String(gv)?P.accent+"60":"rgba(255,255,255,0.08)"}`,color:grams===String(gv)?P.accent:P.textMid,fontSize:11,fontWeight:700,cursor:"pointer",fontFamily:"'DM Mono',monospace",transition:"all 0.15s" }}>{gv}g</button>
          ))}
        </div>
        <div style={{ background:"rgba(255,255,255,0.04)",borderRadius:16,padding:"14px 18px",marginBottom:18,display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:10,border:"1px solid rgba(255,255,255,0.07)" }}>
          {[["Cal",sc.calories,"kcal",P.accent],["Prot",sc.protein,"g",P.teal],["Carbs",sc.carbs,"g",P.gold],["Fat",sc.fat,"g",P.rose]].map(([l,v,u,c])=>(
            <div key={l} style={{ textAlign:"center" }}>
              <div style={{ fontSize:17,fontWeight:800,color:c,fontFamily:"'DM Mono',monospace",textShadow:`0 0 10px ${c}60` }}>{v}</div>
              <div style={{ fontSize:9,color:P.textLight,marginTop:2 }}>{l} {u}</div>
            </div>
          ))}
        </div>
        <div style={{ display:"grid",gridTemplateColumns:"1fr 2fr",gap:10 }}>
          <button onClick={onCancel} style={{ padding:"15px",borderRadius:16,background:"rgba(255,255,255,0.06)",color:P.textMid,fontWeight:600,fontSize:13,border:"1px solid rgba(255,255,255,0.08)",cursor:"pointer" }}>Cancel</button>
          <button onClick={()=>onConfirm(food,g)} style={{ padding:"15px",borderRadius:16,background:`linear-gradient(135deg,${P.accent},${P.teal})`,color:"#0E1729",fontWeight:800,fontSize:14,border:"none",cursor:"pointer",boxShadow:`0 4px 20px ${P.accent}50` }}>Add to Log ✓</button>
        </div>
      </div>
    </div>
  );
}

// ─── Scan Modal ───────────────────────────────────────────────────────────────
function ScanModal({ onClose, onAdd, apiKey }) {
  const fileRef=useRef();
  const [step,setStep]=useState("upload");
  const [imgData,setImgData]=useState(null);
  const [parsed,setParsed]=useState(null);
  const [grams,setGrams]=useState("100");
  const [error,setError]=useState(null);
  const handleFile=useCallback((file)=>{
    if(!file)return;
    const r=new FileReader();
    r.onload=e=>{setImgData(e.target.result);setStep("scanning");scan(e.target.result);};
    r.readAsDataURL(file);
  },[]);
  const scan=async(dataUrl)=>{
    setError(null);
    try{
      const b64=dataUrl.split(",")[1],mt=dataUrl.split(";")[0].split(":")[1];
      const res=await fetch("https://api.anthropic.com/v1/messages",{method:"POST",headers:{"Content-Type":"application/json","x-api-key":apiKey,"anthropic-version":"2023-06-01","anthropic-dangerous-direct-browser-access":"true"},
        body:JSON.stringify({model:"claude-sonnet-4-20250514",max_tokens:800,
          messages:[{role:"user",content:[{type:"image",source:{type:"base64",media_type:mt,data:b64}},
            {type:"text",text:`Extract nutrition facts. Return ONLY JSON:
{"name":"product name","per100g":{"calories":n,"protein":n,"carbs":n,"fat":n,"fiber":n,"sugar":n,"sodium":n},"servingSize":"Xg or null"}
Convert to per-100g if needed. 0 for missing. ONLY JSON.`}]}]})});
      const data=await res.json();
      setParsed(JSON.parse(data.content.map(c=>c.text||"").join("").replace(/```json|```/g,"").trim()));
      setStep("preview");
    }catch(e){setError("Couldn't read the label. Try a clearer photo.");setStep("upload");}
  };
  const handleAdd=()=>{
    const g=parseFloat(grams)||100,p=parsed.per100g;
    onAdd({name:parsed.name,calories:scaleN(p.calories,g),protein:scaleN(p.protein,g),carbs:scaleN(p.carbs,g),fat:scaleN(p.fat,g),fiber:scaleN(p.fiber,g),sugar:scaleN(p.sugar,g),sodium:scaleN(p.sodium,g)});
    onClose();
  };
  const sc=parsed?(()=>{const g=parseFloat(grams)||100,p=parsed.per100g;return{calories:scaleN(p.calories,g),protein:scaleN(p.protein,g),carbs:scaleN(p.carbs,g),fat:scaleN(p.fat,g)};})():null;
  return (
    <div style={{ position:"fixed",inset:0,background:"rgba(5,10,20,0.8)",zIndex:200,display:"flex",alignItems:"flex-end",justifyContent:"center",backdropFilter:"blur(8px)" }} onClick={onClose}>
      <div onClick={e=>e.stopPropagation()} style={{ background:"linear-gradient(160deg,#1E2F4A,#162238)",borderRadius:"24px 24px 0 0",width:"100%",maxWidth:480,padding:"22px 22px 40px",maxHeight:"92vh",overflowY:"auto",boxShadow:"0 -10px 50px rgba(0,0,0,0.5), 0 -1px 0 rgba(255,255,255,0.08)" }}>
        <div style={{ width:36,height:4,background:"rgba(255,255,255,0.15)",borderRadius:2,margin:"0 auto 20px" }}/>
        <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:20 }}>
          <div style={{ fontSize:18,fontWeight:700,color:P.text,fontFamily:"'Nunito',sans-serif" }}>Scan Label</div>
          <button onClick={onClose} style={{ width:32,height:32,borderRadius:"50%",background:"rgba(255,255,255,0.08)",border:"1px solid rgba(255,255,255,0.1)",color:P.textMid,fontSize:16,cursor:"pointer" }}>×</button>
        </div>
        {error&&<div style={{ background:"rgba(252,129,129,0.1)",border:"1px solid rgba(252,129,129,0.3)",borderRadius:12,padding:"10px 14px",fontSize:13,color:P.danger,marginBottom:14 }}>{error}</div>}
        {step==="upload"&&(<>
          <input ref={fileRef} type="file" accept="image/*" style={{ display:"none" }} onChange={e=>handleFile(e.target.files[0])}/>
          <div onClick={()=>fileRef.current.click()} style={{ border:"2px dashed rgba(99,179,237,0.3)",borderRadius:20,padding:"40px 20px",textAlign:"center",cursor:"pointer",background:"rgba(99,179,237,0.05)",transition:"all 0.2s" }}>
            <div style={{ fontSize:40,marginBottom:12 }}>📷</div>
            <div style={{ fontSize:15,fontWeight:700,color:P.text,marginBottom:4,fontFamily:"'Nunito',sans-serif" }}>Take a photo or upload</div>
            <div style={{ fontSize:12,color:P.textMid }}>Point at a nutrition label</div>
          </div>
          <div style={{ display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginTop:12 }}>
            <button onClick={()=>{fileRef.current.setAttribute("capture","environment");fileRef.current.click();}} style={{ padding:"13px",borderRadius:14,background:`linear-gradient(135deg,${P.accent},${P.teal})`,color:P.bg,fontWeight:700,fontSize:13,border:"none",cursor:"pointer" }}>📷 Camera</button>
            <button onClick={()=>{fileRef.current.removeAttribute("capture");fileRef.current.click();}} style={{ padding:"13px",borderRadius:14,background:"rgba(255,255,255,0.07)",color:P.text,fontWeight:600,fontSize:13,border:"1px solid rgba(255,255,255,0.1)",cursor:"pointer" }}>🖼 Gallery</button>
          </div>
        </>)}
        {step==="scanning"&&(
          <div style={{ textAlign:"center",padding:"40px 0" }}>
            {imgData&&<img src={imgData} style={{ width:110,height:110,objectFit:"cover",borderRadius:16,marginBottom:20,border:"1px solid rgba(255,255,255,0.1)" }}/>}
            <div style={{ fontSize:13,color:P.textMid,marginBottom:14 }}>Reading label…</div>
            <div style={{ display:"flex",justifyContent:"center",gap:6 }}>
              {[0,1,2].map(i=><div key={i} style={{ width:8,height:8,borderRadius:"50%",background:P.accent,animation:`pulse 1.2s ${i*0.2}s infinite` }}/>)}
            </div>
            <style>{`@keyframes pulse{0%,100%{opacity:0.3;transform:scale(0.8)}50%{opacity:1;transform:scale(1.2)}}`}</style>
          </div>
        )}
        {step==="preview"&&parsed&&(<>
          {imgData&&<img src={imgData} style={{ width:"100%",height:110,objectFit:"cover",borderRadius:16,marginBottom:14,border:"1px solid rgba(255,255,255,0.08)" }}/>}
          <div style={{ background:"rgba(255,255,255,0.04)",borderRadius:16,padding:14,marginBottom:14,border:"1px solid rgba(255,255,255,0.07)" }}>
            <div style={{ fontSize:13,fontWeight:700,color:P.text,marginBottom:10,fontFamily:"'Nunito',sans-serif" }}>{parsed.name}</div>
            <div style={{ display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:6 }}>
              {[["Cal",parsed.per100g.calories,"kcal",P.accent],["Prot",parsed.per100g.protein,"g",P.teal],["Carbs",parsed.per100g.carbs,"g",P.gold],["Fat",parsed.per100g.fat,"g",P.rose]].map(([l,v,u,c])=>(
                <div key={l} style={{ textAlign:"center",background:"rgba(255,255,255,0.04)",borderRadius:10,padding:"8px 4px",border:"1px solid rgba(255,255,255,0.06)" }}>
                  <div style={{ fontSize:14,fontWeight:700,color:c,fontFamily:"'DM Mono',monospace" }}>{v}</div>
                  <div style={{ fontSize:8,color:P.textLight,marginTop:1 }}>{l}/{u}</div>
                </div>
              ))}
            </div>
          </div>
          <div style={{ background:"rgba(255,255,255,0.04)",borderRadius:16,padding:14,marginBottom:14,border:"1px solid rgba(255,255,255,0.07)" }}>
            <div style={{ fontSize:12,fontWeight:600,color:P.textMid,marginBottom:10 }}>How many grams?</div>
            <input type="number" value={grams} onChange={e=>setGrams(e.target.value)}
              style={{ width:"100%",background:"rgba(255,255,255,0.06)",border:`1px solid ${P.accent}50`,borderRadius:12,padding:"11px",color:P.text,fontSize:20,fontFamily:"'DM Mono',monospace",fontWeight:700,textAlign:"center",outline:"none",marginBottom:10 }}/>
            <div style={{ display:"flex",gap:6 }}>
              {[50,100,150,200].map(gv=>(
                <button key={gv} onClick={()=>setGrams(String(gv))} style={{ flex:1,padding:"7px 0",borderRadius:10,background:grams===String(gv)?P.accentSoft:"rgba(255,255,255,0.04)",border:`1px solid ${grams===String(gv)?P.accent+"60":"rgba(255,255,255,0.07)"}`,color:grams===String(gv)?P.accent:P.textMid,fontSize:11,fontWeight:700,cursor:"pointer",fontFamily:"'DM Mono',monospace" }}>{gv}g</button>
              ))}
            </div>
          </div>
          {sc&&(
            <div style={{ background:P.accentSoft,borderRadius:14,padding:12,marginBottom:14,display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:8,border:`1px solid ${P.accent}30` }}>
              {[["Cal",sc.calories,"kcal",P.accent],["Prot",sc.protein,"g",P.teal],["Carbs",sc.carbs,"g",P.gold],["Fat",sc.fat,"g",P.rose]].map(([l,v,u,c])=>(
                <div key={l} style={{ textAlign:"center" }}>
                  <div style={{ fontSize:16,fontWeight:800,color:c,fontFamily:"'DM Mono',monospace" }}>{v}</div>
                  <div style={{ fontSize:9,color:P.textLight }}>{l} {u}</div>
                </div>
              ))}
            </div>
          )}
          <div style={{ display:"grid",gridTemplateColumns:"1fr 2fr",gap:10 }}>
            <button onClick={()=>{setStep("upload");setParsed(null);setImgData(null);}} style={{ padding:"14px",borderRadius:14,background:"rgba(255,255,255,0.06)",color:P.textMid,fontWeight:600,fontSize:13,border:"1px solid rgba(255,255,255,0.08)",cursor:"pointer" }}>↩ Rescan</button>
            <button onClick={handleAdd} style={{ padding:"14px",borderRadius:14,background:`linear-gradient(135deg,${P.accent},${P.teal})`,color:P.bg,fontWeight:800,fontSize:14,border:"none",cursor:"pointer",boxShadow:`0 4px 20px ${P.accent}50` }}>Add to Log ✓</button>
          </div>
        </>)}
      </div>
    </div>
  );
}

// ─── Main App ──────────────────────────────────────────────────────────────────
export default function NutritionTracker() {
  const [log,setLog]=useState({});
  const [goals,setGoals]=useState(DEFAULT_GOALS);
  const [view,setView]=useState("today");
  const [form,setForm]=useState({name:"",calories:"",protein:"",fiber:"",carbs:"",fat:"",sugar:"",sodium:""});
  const [search,setSearch]=useState("");
  const [toast,setToast]=useState(null);
  const [activeDay,setActiveDay]=useState(todayKey());
  const [showScan,setShowScan]=useState(false);
  const [editingCal,setEditingCal]=useState(false);
  const [foodCounts,setFoodCounts]=useState({});
  const [gramFood,setGramFood]=useState(null);
  const [weightLog,setWeightLog]=useState({});
  const [apiKey,setApiKey]=useState(()=>localStorage.getItem('anthropic-api-key')||'');
  const calRef=useRef();

  useEffect(()=>{
    (async()=>{
      try{const r=localStorage.getItem("nutrition-log");if(r)setLog(JSON.parse(r));}catch{}
      try{const r=localStorage.getItem("nutrition-goals");if(r)setGoals(JSON.parse(r));}catch{}
      try{const r=localStorage.getItem("food-counts");if(r)setFoodCounts(JSON.parse(r));}catch{}
      try{const r=localStorage.getItem("weight-log");if(r)setWeightLog(JSON.parse(r));}catch{}
    })();
  },[]);

  useEffect(()=>{if(editingCal&&calRef.current)calRef.current.focus();},[editingCal]);

  const saveLog=nl=>{setLog(nl);try{localStorage.setItem("nutrition-log",JSON.stringify(nl));}catch{}};
  const saveGoals=g=>{setGoals(g);try{localStorage.setItem("nutrition-goals",JSON.stringify(g));}catch{}};
  const saveCounts=fc=>{setFoodCounts(fc);try{localStorage.setItem("food-counts",JSON.stringify(fc));}catch{}};
  const saveWeight=wl=>{setWeightLog(wl);try{localStorage.setItem("weight-log",JSON.stringify(wl));}catch{}};
  const showToast=msg=>{setToast(msg);setTimeout(()=>setToast(null),2400);};

  const addEntry=(food,grams=100)=>{
    const r=grams/100;
    const entry={id:Date.now(),time:new Date().toLocaleTimeString([],{hour:"2-digit",minute:"2-digit"}),
      name:food.name+(grams!==100?` (${grams}g)`:""),
      calories:Math.round((food.calories||0)*r),protein:Math.round((food.protein||0)*r*10)/10,
      fiber:Math.round((food.fiber||0)*r*10)/10,carbs:Math.round((food.carbs||0)*r*10)/10,
      fat:Math.round((food.fat||0)*r*10)/10,sugar:Math.round((food.sugar||0)*r*10)/10,sodium:Math.round((food.sodium||0)*r)};
    const day=todayKey();
    saveLog({...log,[day]:[...(log[day]||[]),entry]});
    const nc={...foodCounts,[food.name]:(foodCounts[food.name]||0)+1};
    saveCounts(nc);
    showToast(`${food.name} added`);
    setForm({name:"",calories:"",protein:"",fiber:"",carbs:"",fat:"",sugar:"",sodium:""});
    setGramFood(null);
    setView("today");
  };

  const removeEntry=(day,id)=>saveLog({...log,[day]:(log[day]||[]).filter(e=>e.id!==id)});
  const sortedFoods=[...COMMON_FOODS].sort((a,b)=>(foodCounts[b.name]||0)-(foodCounts[a.name]||0));
  const todayEntries=log[todayKey()]||[];
  const totals=todayEntries.reduce((acc,e)=>{Object.keys(acc).forEach(k=>{acc[k]+=(e[k]||0);});return acc;},{calories:0,protein:0,fiber:0,carbs:0,fat:0,sugar:0,sodium:0});
  const remaining=goals.calories-totals.calories;
  const filtered=sortedFoods.filter(f=>f.name.toLowerCase().includes(search.toLowerCase()));
  const historyDays=Object.keys(log).sort((a,b)=>b.localeCompare(a)).slice(0,14);

  const handleCalChange=v=>{const g=calcGoals(v);saveGoals(g);showToast(`Goals updated for ${v} kcal`);};

  const inputStyle={width:"100%",background:"rgba(255,255,255,0.05)",border:"1px solid rgba(255,255,255,0.1)",borderRadius:14,padding:"12px 16px",color:P.text,fontSize:14,marginBottom:8,fontFamily:"'DM Sans',sans-serif",outline:"none"};

  const NAVICONS=[["today","☀️","Today"],["add","＋","Add"],["history","📈","History"],["goals","🎯","Goals"]];

  return (
    <div style={{ minHeight:"100vh", background:P.bg, fontFamily:"'DM Sans',sans-serif", color:P.text, position:"relative" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Nunito:wght@400;600;700;800;900&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600&family=DM+Mono:wght@400;500&display=swap');
        *{box-sizing:border-box;margin:0;padding:0;}
        input::placeholder{color:${P.textLight};}
        .entry-row:hover .del-btn{opacity:1!important;}
        .food-card{transition:all 0.18s;cursor:pointer;}
        .food-card:hover{background:rgba(99,179,237,0.1)!important;border-color:rgba(99,179,237,0.3)!important;transform:translateY(-2px);box-shadow:0 8px 24px rgba(0,0,0,0.3)!important;}
        .nav-btn{transition:all 0.2s;cursor:pointer;border:none;background:none;}
        input:focus{border-color:${P.accent}!important;box-shadow:0 0 0 3px ${P.accentGlow}!important;}
        .scan-btn:hover{transform:translateY(-2px);box-shadow:0 8px 30px rgba(99,179,237,0.4)!important;}
        .scan-btn{transition:all 0.2s;}
        .cal-edit:hover{background:rgba(99,179,237,0.12)!important;}
      `}</style>

      {/* Ambient glow orbs */}
      <div style={{ position:"fixed",top:-120,right:-80,width:350,height:350,borderRadius:"50%",background:"radial-gradient(circle,rgba(99,179,237,0.08) 0%,transparent 70%)",pointerEvents:"none",zIndex:0 }}/>
      <div style={{ position:"fixed",bottom:-100,left:-60,width:300,height:300,borderRadius:"50%",background:"radial-gradient(circle,rgba(79,209,197,0.07) 0%,transparent 70%)",pointerEvents:"none",zIndex:0 }}/>

      {showScan&&<ScanModal apiKey={apiKey} onClose={()=>setShowScan(false)} onAdd={food=>{addEntry(food,100);showToast(`📷 ${food.name} added`);}}/>}
      {gramFood&&<GramPicker food={gramFood} onConfirm={(f,g)=>addEntry(f,g)} onCancel={()=>setGramFood(null)}/>}

      {toast&&(
        <div style={{ position:"fixed",top:24,left:"50%",transform:"translateX(-50%)",background:"linear-gradient(135deg,#1E3A5F,#1A3050)",color:P.text,padding:"12px 24px",borderRadius:50,fontWeight:600,fontSize:13,zIndex:999,fontFamily:"'Nunito',sans-serif",boxShadow:`0 8px 30px rgba(0,0,0,0.4), 0 0 0 1px rgba(255,255,255,0.1)`,whiteSpace:"nowrap",border:`1px solid ${P.accent}40` }}>
          ✦ {toast}
        </div>
      )}

      <div style={{ maxWidth:480, margin:"0 auto", position:"relative", zIndex:1 }}>

        {/* ── TOP BAR ── */}
        <div style={{ padding:"20px 20px 16px", background:`linear-gradient(180deg,${P.bg} 0%,transparent 100%)`, position:"sticky", top:0, zIndex:10 }}>
          <div style={{ background:"rgba(26,40,64,0.85)", backdropFilter:"blur(20px)", borderRadius:22, padding:"14px 18px", border:"1px solid rgba(255,255,255,0.08)", boxShadow:"0 4px 30px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.08)", display:"flex", alignItems:"center", justifyContent:"space-between" }}>
            <div>
              <div style={{ fontSize:9, fontFamily:"'DM Mono',monospace", color:P.textLight, letterSpacing:2.5, textTransform:"uppercase", marginBottom:3 }}>Remaining Today</div>
              <div style={{ fontSize:32, fontWeight:900, fontFamily:"'Nunito',sans-serif", color:remaining<0?P.danger:P.accent, lineHeight:1, textShadow:remaining<0?`0 0 20px ${P.danger}60`:`0 0 20px ${P.accent}60` }}>{remaining.toFixed(0)}<span style={{ fontSize:13, color:P.textMid, fontWeight:400, marginLeft:4 }}>kcal</span></div>
              <div style={{ fontSize:10, color:P.textLight, marginTop:3, fontFamily:"'DM Mono',monospace" }}>{totals.calories.toFixed(0)} eaten today</div>
            </div>
            <div style={{ textAlign:"right" }}>
              <div style={{ fontSize:9, fontFamily:"'DM Mono',monospace", color:P.textLight, letterSpacing:2, textTransform:"uppercase", marginBottom:6 }}>Daily Goal</div>
              {editingCal?(
                <input ref={calRef} type="number" defaultValue={goals.calories}
                  onBlur={e=>{const v=parseInt(e.target.value)||1800;handleCalChange(v);setEditingCal(false);}}
                  onKeyDown={e=>{if(e.key==="Enter")e.target.blur();}}
                  style={{ width:100, background:P.accentSoft, border:`1.5px solid ${P.accent}`, borderRadius:12, padding:"7px 10px", color:P.accent, fontSize:18, fontFamily:"'DM Mono',monospace", fontWeight:800, textAlign:"center", outline:"none" }}/>
              ):(
                <div className="cal-edit" onClick={()=>setEditingCal(true)} style={{ display:"inline-flex", alignItems:"center", gap:6, background:"rgba(255,255,255,0.06)", border:"1px solid rgba(255,255,255,0.1)", borderRadius:12, padding:"7px 12px", cursor:"pointer", transition:"background 0.15s" }}>
                  <span style={{ fontSize:18, fontWeight:800, fontFamily:"'Nunito',sans-serif", color:P.text }}>{goals.calories}</span>
                  <span style={{ fontSize:10, color:P.textLight }}>kcal ✏️</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── NAV ── */}
        <div style={{ padding:"0 20px 16px" }}>
          <div style={{ display:"flex", gap:6, background:"rgba(26,40,64,0.7)", backdropFilter:"blur(12px)", borderRadius:18, padding:6, border:"1px solid rgba(255,255,255,0.07)" }}>
            {NAVICONS.map(([v,icon,label])=>(
              <button key={v} className="nav-btn" onClick={()=>setView(v)} style={{ flex:1, padding:"10px 4px 8px", borderRadius:13, display:"flex", flexDirection:"column", alignItems:"center", gap:3, background:view===v?"rgba(99,179,237,0.15)":"transparent", border:view===v?`1px solid ${P.accent}40`:"1px solid transparent", boxShadow:view===v?`0 0 16px ${P.accent}30`:"none", transition:"all 0.2s" }}>
                <span style={{ fontSize:16 }}>{icon}</span>
                <span style={{ fontSize:10, fontWeight:700, color:view===v?P.accent:P.textLight, fontFamily:"'Nunito',sans-serif", letterSpacing:0.3 }}>{label}</span>
              </button>
            ))}
          </div>
        </div>

        <div style={{ padding:"0 20px 100px" }}>

          {/* ── TODAY ── */}
          {view==="today"&&(<>
            {/* Main ring card */}
            <div style={{ background:"linear-gradient(145deg,#1E3050,#162438)", borderRadius:24, border:"1px solid rgba(255,255,255,0.08)", padding:"22px 20px", marginBottom:14, boxShadow:"0 8px 40px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.07)", display:"flex", alignItems:"center", gap:18 }}>
              <Ring value={totals.calories} max={goals.calories} color={P.accent} size={116} stroke={10}>
                <div style={{ fontSize:24, fontWeight:900, fontFamily:"'Nunito',sans-serif", color:P.text, lineHeight:1, textShadow:`0 0 20px ${P.accent}40` }}>{totals.calories.toFixed(0)}</div>
                <div style={{ fontSize:9, color:P.textLight, marginTop:2, letterSpacing:0.5 }}>kcal eaten</div>
              </Ring>
              <div style={{ flex:1 }}>
                {[["Protein",totals.protein,goals.protein,MACRO_COLORS.protein,"g"],
                  ["Fiber",  totals.fiber,  goals.fiber,  MACRO_COLORS.fiber,  "g"],
                  ["Carbs",  totals.carbs,  goals.carbs,  MACRO_COLORS.carbs,  "g"]].map(([l,v,m,c,u])=>(
                  <div key={l} style={{ marginBottom:11 }}>
                    <div style={{ display:"flex", justifyContent:"space-between", fontSize:11, fontFamily:"'DM Mono',monospace", marginBottom:4 }}>
                      <span style={{ color:P.textMid }}>{l}</span>
                      <span style={{ color:v>m?P.danger:P.text, fontWeight:600 }}>{v.toFixed(0)}<span style={{ color:P.textLight, fontWeight:400 }}>/{m}{u}</span></span>
                    </div>
                    <div style={{ height:6, background:"rgba(255,255,255,0.05)", borderRadius:10, overflow:"hidden" }}>
                      <div style={{ height:"100%", width:`${Math.min((v/m)*100,100)}%`, background:c, borderRadius:10, boxShadow:`0 0 8px ${c}50`, transition:"width 0.6s ease" }}/>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Mini macro cards */}
            <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:10, marginBottom:14 }}>
              {[["fat","Fat"],["sugar","Sugar"],["sodium","Sodium"]].map(([k,l])=>(
                <div key={k} style={{ background:"linear-gradient(145deg,#1A2840,#162035)", border:"1px solid rgba(255,255,255,0.07)", borderRadius:18, padding:"14px 8px", textAlign:"center", boxShadow:"0 4px 16px rgba(0,0,0,0.3)" }}>
                  <Ring value={totals[k]} max={goals[k]} color={MACRO_COLORS[k]} size={52} stroke={5}>
                    <span style={{ fontSize:9, fontFamily:"'DM Mono',monospace", color:MACRO_COLORS[k], fontWeight:700 }}>{Math.round((totals[k]/goals[k])*100)}%</span>
                  </Ring>
                  <div style={{ fontSize:9, color:P.textMid, textTransform:"uppercase", letterSpacing:0.8, marginTop:8 }}>{l}</div>
                  <div style={{ fontSize:13, fontWeight:700, marginTop:2, fontFamily:"'DM Mono',monospace", color:P.text }}>{totals[k].toFixed(0)}<span style={{ fontSize:8, color:P.textLight, marginLeft:1 }}>{UNITS[k]}</span></div>
                  <div style={{ fontSize:8, color:P.textLight, fontFamily:"'DM Mono',monospace" }}>/{goals[k]}{UNITS[k]}</div>
                </div>
              ))}
            </div>

            {/* Log */}
            <div style={{ background:"linear-gradient(145deg,#1A2840,#162035)", borderRadius:22, border:"1px solid rgba(255,255,255,0.07)", padding:"18px 16px", boxShadow:"0 4px 20px rgba(0,0,0,0.3)" }}>
              <div style={{ fontSize:10, fontFamily:"'DM Mono',monospace", color:P.textLight, letterSpacing:2, textTransform:"uppercase", marginBottom:14 }}>Today's Log · {todayEntries.length} items</div>
              {todayEntries.length===0?(
                <div style={{ textAlign:"center", padding:"24px 0", color:P.textLight, fontSize:13, lineHeight:1.8 }}>
                  Nothing logged yet.<br/>
                  <span style={{ color:P.accent, fontWeight:600, cursor:"pointer" }} onClick={()=>setView("add")}>+ Add your first meal</span>
                </div>
              ):todayEntries.map(e=>(
                <div key={e.id} className="entry-row" style={{ display:"flex", alignItems:"center", padding:"11px 0", borderBottom:"1px solid rgba(255,255,255,0.05)", gap:10 }}>
                  <div style={{ flex:1 }}>
                    <div style={{ fontSize:13, fontWeight:600, marginBottom:3, color:P.text, fontFamily:"'Nunito',sans-serif" }}>{e.name}</div>
                    <div style={{ fontSize:10, color:P.textLight, fontFamily:"'DM Mono',monospace" }}>{e.time} · P:{e.protein.toFixed(0)}g · C:{e.carbs.toFixed(0)}g · F:{e.fat.toFixed(0)}g</div>
                  </div>
                  <div style={{ textAlign:"right" }}>
                    <div style={{ fontWeight:800, color:P.accent, fontFamily:"'Nunito',sans-serif", fontSize:15, textShadow:`0 0 10px ${P.accent}50` }}>{e.calories.toFixed(0)}</div>
                    <div style={{ fontSize:9, color:P.textLight }}>kcal</div>
                  </div>
                  <button className="del-btn" onClick={()=>removeEntry(todayKey(),e.id)} style={{ opacity:0, color:P.danger, fontSize:18, width:26, height:26, transition:"opacity 0.2s", flexShrink:0, background:"none", border:"none", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center" }}>×</button>
                </div>
              ))}
            </div>
          </>)}

          {/* ── ADD ── */}
          {view==="add"&&(<>
            <button className="scan-btn" onClick={()=>setShowScan(true)} style={{ width:"100%", padding:"18px 20px", borderRadius:20, background:`linear-gradient(135deg,${P.accent},${P.teal})`, color:P.bg, border:"none", cursor:"pointer", marginBottom:20, display:"flex", alignItems:"center", gap:14, boxShadow:`0 6px 24px ${P.accent}40`, fontFamily:"'DM Sans',sans-serif" }}>
              <div style={{ width:44, height:44, borderRadius:14, background:"rgba(255,255,255,0.2)", display:"flex", alignItems:"center", justifyContent:"center", fontSize:22, flexShrink:0 }}>📷</div>
              <div style={{ textAlign:"left" }}>
                <div style={{ fontSize:15, fontWeight:800, marginBottom:2, fontFamily:"'Nunito',sans-serif" }}>Scan Nutrition Label</div>
                <div style={{ fontSize:11, opacity:0.8 }}>AI reads the label automatically</div>
              </div>
              <div style={{ marginLeft:"auto", fontSize:18, opacity:0.7 }}>›</div>
            </button>

            <div style={{ fontSize:10, fontFamily:"'DM Mono',monospace", color:P.textLight, letterSpacing:2, textTransform:"uppercase", marginBottom:12 }}>Quick Add</div>
            <input placeholder="Search foods…" value={search} onChange={e=>setSearch(e.target.value)} style={{ ...inputStyle, marginBottom:12 }}/>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10, marginBottom:26 }}>
              {filtered.map((f,i)=>{
                const cnt=foodCounts[f.name]||0;
                return (
                  <div key={i} className="food-card" onClick={()=>setGramFood(f)} style={{ background:"linear-gradient(145deg,#1A2840,#162035)", border:"1px solid rgba(255,255,255,0.07)", borderRadius:16, padding:"14px 12px", position:"relative", boxShadow:"0 4px 14px rgba(0,0,0,0.25)" }}>
                    {cnt>0&&<div style={{ position:"absolute", top:8, right:9, fontSize:8, fontFamily:"'DM Mono',monospace", color:P.accent, background:P.accentSoft, borderRadius:8, padding:"2px 7px", fontWeight:700, border:`1px solid ${P.accent}40` }}>×{cnt}</div>}
                    <div style={{ fontSize:12, fontWeight:700, marginBottom:6, lineHeight:1.3, color:P.text, paddingRight:cnt>0?30:0, fontFamily:"'Nunito',sans-serif" }}>{f.name}</div>
                    <div style={{ fontSize:11, color:P.textMid, marginBottom:4, fontFamily:"'DM Mono',monospace" }}>{f.sub}</div>
                    <div style={{ fontSize:13, fontFamily:"'DM Mono',monospace", color:P.accent, fontWeight:700, textShadow:`0 0 8px ${P.accent}50` }}>{f.calories} kcal</div>
                    <div style={{ fontSize:9, color:P.textLight, marginTop:3 }}>P:{f.protein}g · C:{f.carbs}g · F:{f.fat}g</div>
                  </div>
                );
              })}
            </div>

            <div style={{ fontSize:10, fontFamily:"'DM Mono',monospace", color:P.textLight, letterSpacing:2, textTransform:"uppercase", marginBottom:12 }}>Custom Entry</div>
            <div style={{ background:"linear-gradient(145deg,#1A2840,#162035)", borderRadius:20, border:"1px solid rgba(255,255,255,0.07)", padding:18, boxShadow:"0 4px 20px rgba(0,0,0,0.3)" }}>
              {[["name","Food name","text"],["calories","Calories (kcal)","number"],["protein","Protein (g)","number"],["carbs","Carbs (g)","number"],["fat","Fat (g)","number"],["fiber","Fiber (g)","number"],["sugar","Sugar (g)","number"],["sodium","Sodium (mg)","number"]].map(([key,label,type])=>(
                <input key={key} type={type} placeholder={label} value={form[key]} onChange={e=>setForm(f=>({...f,[key]:e.target.value}))} style={inputStyle}/>
              ))}
              <button onClick={()=>{if(form.name&&form.calories)addEntry(form,100);}} style={{ width:"100%", padding:"14px", borderRadius:16, marginTop:4, background:form.name&&form.calories?`linear-gradient(135deg,${P.accent},${P.teal})`:"rgba(255,255,255,0.06)", color:form.name&&form.calories?P.bg:P.textLight, fontWeight:800, fontSize:14, border:"none", cursor:"pointer", fontFamily:"'Nunito',sans-serif", boxShadow:form.name&&form.calories?`0 4px 20px ${P.accent}40`:"none", transition:"all 0.2s" }}>Add to Log</button>
            </div>
          </>)}

          {/* ── HISTORY ── */}
          {view==="history"&&(<>
            <div style={{ fontSize:10, fontFamily:"'DM Mono',monospace", color:P.textLight, letterSpacing:2, textTransform:"uppercase", marginBottom:14 }}>Past 14 Days</div>
            <CalorieGraph log={log} goals={goals}/>
            <WeightGraph weightLog={weightLog}
              onAdd={(day,w)=>{const wl={...weightLog,[day]:w};saveWeight(wl);showToast(`Weight logged: ${w} kg`);}}
              onUpload={p=>{const wl={...weightLog,...p};saveWeight(wl);showToast(`${Object.keys(p).length} entries imported`);}}/>
            {historyDays.length===0?(
              <div style={{ textAlign:"center", padding:"30px 0", color:P.textLight }}>No history yet.</div>
            ):historyDays.map(day=>{
              const entries=log[day]||[];
              const dt=entries.reduce((a,e)=>({calories:a.calories+(e.calories||0),protein:a.protein+(e.protein||0)}),{calories:0,protein:0});
              const isToday=day===todayKey(),isActive=activeDay===day;
              return (
                <div key={day} onClick={()=>setActiveDay(isActive?null:day)} style={{ background:isActive?"rgba(99,179,237,0.1)":"linear-gradient(145deg,#1A2840,#162035)", border:`1px solid ${isActive?P.accent+"50":"rgba(255,255,255,0.07)"}`, borderRadius:16, padding:16, marginBottom:8, cursor:"pointer", transition:"all 0.2s", boxShadow:isActive?`0 4px 20px ${P.accent}20`:"0 2px 10px rgba(0,0,0,0.2)" }}>
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                    <div>
                      <div style={{ fontSize:13, fontWeight:700, color:P.text, fontFamily:"'Nunito',sans-serif" }}>{isToday?"Today":new Date(day+"T12:00:00").toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric"})}</div>
                      <div style={{ fontSize:10, color:P.textMid, fontFamily:"'DM Mono',monospace", marginTop:2 }}>{entries.length} items · {dt.protein.toFixed(0)}g protein</div>
                    </div>
                    <div>
                      <div style={{ textAlign:"right", fontFamily:"'Nunito',sans-serif", fontWeight:800, fontSize:16, color:dt.calories>goals.calories?P.rose:P.accent }}>{dt.calories.toFixed(0)}</div>
                      <div style={{ fontSize:9, color:P.textLight, textAlign:"right" }}>kcal</div>
                    </div>
                  </div>
                  {isActive&&entries.length>0&&(
                    <div style={{ marginTop:12, borderTop:"1px solid rgba(255,255,255,0.06)", paddingTop:12 }}>
                      {entries.map(e=>(
                        <div key={e.id} style={{ display:"flex", justifyContent:"space-between", fontSize:12, padding:"4px 0", color:P.textMid }}>
                          <span>{e.name}</span><span style={{ fontFamily:"'DM Mono',monospace", color:P.accent }}>{e.calories.toFixed(0)} kcal</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </>)}

          {/* ── GOALS ── */}
          {view==="goals"&&(<>
            <div style={{ fontSize:10, fontFamily:"'DM Mono',monospace", color:P.textLight, letterSpacing:2, textTransform:"uppercase", marginBottom:8, marginTop:4 }}>API Key (for label scan)</div>
            <div style={{ background:"linear-gradient(145deg,#1A2840,#162035)", borderRadius:14, padding:14, marginBottom:20, border:"1px solid rgba(255,255,255,0.07)" }}>
              <div style={{ fontSize:11, color:P.textMid, marginBottom:10 }}>Required for 📷 Scan feature. Get yours at console.anthropic.com</div>
              <input type="password" placeholder="sk-ant-..." value={apiKey}
                onChange={e=>{setApiKey(e.target.value);localStorage.setItem('anthropic-api-key',e.target.value);}}
                style={{ width:"100%", background:"rgba(255,255,255,0.05)", border:"1px solid rgba(255,255,255,0.1)", borderRadius:12, padding:"11px 14px", color:P.text, fontSize:13, fontFamily:"'DM Mono',monospace", outline:"none" }}/>
              {apiKey&&<div style={{ fontSize:10, color:P.sage, marginTop:6 }}>✓ API key saved</div>}
            </div>
            <div style={{ fontSize:10, fontFamily:"'DM Mono',monospace", color:P.textLight, letterSpacing:2, textTransform:"uppercase", marginBottom:4 }}>Daily Targets</div>
            <div style={{ fontSize:11, color:P.textMid, marginBottom:10 }}>Tailored for a woman · 32 yrs · 72 kg · 178 cm</div>
            <div style={{ background:P.accentSoft, border:`1px solid ${P.accent}30`, borderRadius:14, padding:"10px 14px", marginBottom:18, fontSize:11, color:P.accent, fontFamily:"'DM Mono',monospace" }}>
              💡 Changing calories auto-updates all macros
            </div>
            <div style={{ background:"linear-gradient(145deg,#1A2840,#162035)", borderRadius:22, padding:18, marginBottom:20, border:"1px solid rgba(255,255,255,0.07)", boxShadow:"0 4px 20px rgba(0,0,0,0.3)" }}>
              {[["calories","Calories","kcal",MACRO_COLORS.calories,true],["protein","Protein","g",MACRO_COLORS.protein,false],["fiber","Fiber","g",MACRO_COLORS.fiber,false],["carbs","Carbs","g",MACRO_COLORS.carbs,false],["fat","Fat","g",MACRO_COLORS.fat,false],["sugar","Sugar","g",MACRO_COLORS.sugar,false],["sodium","Sodium","mg",MACRO_COLORS.sodium,false]].map(([k,l,u,c,isMain])=>(
                <div key={k} style={{ display:"flex", alignItems:"center", gap:12, marginBottom:14 }}>
                  <div style={{ width:10, height:10, borderRadius:"50%", background:c, flexShrink:0, boxShadow:`0 0 6px ${c}80` }}/>
                  <div style={{ flex:1, fontSize:13, fontWeight:isMain?700:500, color:P.text, fontFamily:"'Nunito',sans-serif" }}>{l}</div>
                  <input type="number" value={goals[k]}
                    onChange={e=>{const v=parseFloat(e.target.value)||0;if(k==="calories")handleCalChange(v);else saveGoals({...goals,[k]:v});}}
                    style={{ width:80, background:isMain?P.accentSoft:"rgba(255,255,255,0.05)", border:`1px solid ${isMain?P.accent+"60":"rgba(255,255,255,0.1)"}`, borderRadius:10, padding:"7px 10px", color:isMain?P.accent:P.text, fontSize:13, textAlign:"right", fontFamily:"'DM Mono',monospace", outline:"none", fontWeight:isMain?800:400 }}/>
                  <div style={{ fontSize:10, color:P.textLight, minWidth:28 }}>{u}</div>
                </div>
              ))}
            </div>
            <div style={{ fontSize:10, fontFamily:"'DM Mono',monospace", color:P.textLight, letterSpacing:2, textTransform:"uppercase", marginBottom:14 }}>Today's Progress</div>
            <div style={{ background:"linear-gradient(145deg,#1A2840,#162035)", borderRadius:22, padding:18, border:"1px solid rgba(255,255,255,0.07)", boxShadow:"0 4px 20px rgba(0,0,0,0.3)" }}>
              {Object.entries(MACRO_COLORS).map(([k,c])=>(
                <MacroBar key={k} label={k} value={totals[k]||0} max={goals[k]} color={c} unit={UNITS[k]}/>
              ))}
            </div>
          </>)}

        </div>
      </div>

      {/* Bottom safe area */}
      <div style={{ height:20 }}/>
    </div>
  );
}
