import { useState, useEffect, useRef, useCallback } from "react";

// ─── System Prompt ─────────────────────────────────────────────────────────
const SYSTEM_PROMPT =
  "You are ARIA — a precise, knowledgeable, and friendly AI assistant. " +
  "Be concise by default; expand when depth is needed. Help with writing, " +
  "code, math, research, planning, translation, analysis, and creative work. " +
  "Format code in markdown code blocks with language tags. Use **bold** and *italic* " +
  "where helpful. Say so plainly when you don't know something.";

// ─── Constants ──────────────────────────────────────────────────────────────
const STARTERS = [
  { label: "Write",     text: "Draft a professional email declining a meeting politely" },
  { label: "Explain",   text: "How does HTTPS actually work under the hood?" },
  { label: "Code",      text: "Write a Python function to flatten a nested list of any depth" },
  { label: "Analyze",   text: "Key tradeoffs between SQL and NoSQL databases?" },
  { label: "Create",    text: "Write a short noir detective story opening, 3 paragraphs" },
  { label: "Translate", text: "Translate 'The early bird catches the worm' into French, Spanish, Japanese, and Arabic" },
];

const CAPS = [
  "Writing & editing",   "Code & debugging",
  "Research & analysis", "Math & reasoning",
  "Translation",         "Creative writing",
  "Planning & strategy", "General Q&A",
];

// ─── Icons ──────────────────────────────────────────────────────────────────
const IC = {
  Send:   () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>,
  Mic:    () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>,
  Square: () => <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><rect x="4" y="4" width="16" height="16" rx="3"/></svg>,
  VolOn:  () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>,
  VolOff: () => <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="23" y1="9" x2="17" y2="15"/><line x1="17" y1="9" x2="23" y2="15"/></svg>,
  Trash:  () => <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>,
  Copy:   () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>,
  Check:  () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>,
  Retry:  () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 .49-3.5"/></svg>,
  Export: () => <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>,
  Zap:    () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>,
  Free:   () => <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>,
  Dot:    ({ c }) => <svg width="8" height="8" viewBox="0 0 8 8"><circle cx="4" cy="4" r="3.5" fill={c}/></svg>,
};

// ─── Helpers ─────────────────────────────────────────────────────────────────
const uid    = () => Math.random().toString(36).slice(2, 10);
const fmtT   = (ms) => new Date(ms).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
const fmtDur = (s)  => s < 60 ? s + "s" : Math.floor(s / 60) + "m " + (s % 60) + "s";

// ─── Markdown ─────────────────────────────────────────────────────────────────
function CopyBtn({ text }) {
  const [done, setDone] = useState(false);
  return (
    <button className={"md-copy" + (done ? " md-done" : "")} onClick={() => {
      navigator.clipboard.writeText(text).then(() => { setDone(true); setTimeout(() => setDone(false), 2000); });
    }}>
      {done ? <><IC.Check /> Copied</> : <><IC.Copy /> Copy</>}
    </button>
  );
}

function CodeBlock({ lang, code }) {
  return (
    <div className="cb">
      <div className="cb-top"><span className="cb-lang">{lang || "text"}</span><CopyBtn text={code} /></div>
      <pre className="cb-pre"><code className="cb-code">{code}</code></pre>
    </div>
  );
}

function parseInline(text) {
  if (!text) return null;
  const out = []; let s = text; let k = 0;
  while (s.length > 0) {
    const bm = /\*\*([^*]+)\*\*/.exec(s);
    const cm = /`([^`]+)`/.exec(s);
    const im = /\*([^*\n]+)\*/.exec(s);
    const cands = [
      bm ? { i: bm.index, len: bm[0].length, node: <strong key={k++}>{bm[1]}</strong> } : null,
      cm ? { i: cm.index, len: cm[0].length, node: <code className="ic" key={k++}>{cm[1]}</code> } : null,
      im ? { i: im.index, len: im[0].length, node: <em key={k++}>{im[1]}</em> } : null,
    ].filter(Boolean).sort((a, b) => a.i - b.i);
    if (!cands.length) { out.push(s); break; }
    const f = cands[0];
    if (f.i > 0) out.push(s.slice(0, f.i));
    out.push(f.node);
    s = s.slice(f.i + f.len);
  }
  return out;
}

function Markdown({ text }) {
  if (!text) return null;
  const parts = text.split(/(```[\s\S]*?```)/g);
  const els = []; let gi = 0;
  parts.forEach((part) => {
    if (part.startsWith("```")) {
      const nl = part.indexOf("\n");
      const lang = nl > 3 ? part.slice(3, nl).trim() : "";
      const code = (nl > 0 ? part.slice(nl + 1) : part.slice(3)).replace(/```\s*$/, "").replace(/\n$/, "");
      els.push(<CodeBlock key={gi++} lang={lang} code={code} />); return;
    }
    const lines = part.split("\n"); let li = 0;
    while (li < lines.length) {
      const line = lines[li];
      if (line.startsWith("### ")) { els.push(<h3 className="mh3" key={gi++}>{parseInline(line.slice(4))}</h3>); li++; continue; }
      if (line.startsWith("## "))  { els.push(<h2 className="mh2" key={gi++}>{parseInline(line.slice(3))}</h2>); li++; continue; }
      if (line.startsWith("# "))   { els.push(<h1 className="mh1" key={gi++}>{parseInline(line.slice(2))}</h1>); li++; continue; }
      if (/^[-*] /.test(line)) {
        const items = [];
        while (li < lines.length && /^[-*] /.test(lines[li])) { items.push(<li key={li}>{parseInline(lines[li].slice(2))}</li>); li++; }
        els.push(<ul className="mul" key={gi++}>{items}</ul>); continue;
      }
      if (/^\d+\. /.test(line)) {
        const items = [];
        while (li < lines.length && /^\d+\. /.test(lines[li])) { items.push(<li key={li}>{parseInline(lines[li].replace(/^\d+\. /, ""))}</li>); li++; }
        els.push(<ol className="mol" key={gi++}>{items}</ol>); continue;
      }
      if (/^-{3,}$/.test(line.trim())) { els.push(<hr className="mhr" key={gi++} />); li++; continue; }
      if (!line.trim()) { li++; continue; }
      els.push(<p className="mp" key={gi++}>{parseInline(line)}</p>); li++;
    }
  });
  return <>{els}</>;
}

// ─── Waveform ─────────────────────────────────────────────────────────────────
function Waveform({ color }) {
  return (
    <div className="wav">
      {[0,1,2,3,4].map((i) => (
        <span key={i} className="wav-b" style={{ background: color || "var(--ac)", animationDelay: i * 0.13 + "s" }} />
      ))}
    </div>
  );
}

// ─── Message ──────────────────────────────────────────────────────────────────
function Msg({ msg, canRegen, onRegen, isStreaming }) {
  const [copied, setCopied] = useState(false);
  const isUser = msg.role === "user";
  const copy = () => {
    navigator.clipboard.writeText(msg.content).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); });
  };
  return (
    <div className={"mg " + (isUser ? "mg-u" : "mg-a")}>
      <div className="mg-meta">
        <span className={"mg-name " + (isUser ? "mg-name-u" : "mg-name-a")}>{isUser ? "You" : "ARIA"}</span>
        <span className="mg-time">{fmtT(msg.ts)}</span>
      </div>
      <div className={"bub " + (isUser ? "bub-u" : "bub-a")}>
        {isUser
          ? msg.content
          : <><Markdown text={msg.content} />{isStreaming && <span className="cursor" />}</>
        }
      </div>
      {!isStreaming && (
        <div className="mg-acts">
          <button className={"act" + (copied ? " act-ok" : "")} onClick={copy}>
            {copied ? <><IC.Check /> Copied</> : <><IC.Copy /> Copy</>}
          </button>
          {canRegen && <button className="act" onClick={onRegen}><IC.Retry /> Regenerate</button>}
        </div>
      )}
    </div>
  );
}

// ─── Thinking dots ────────────────────────────────────────────────────────────
function Thinking() {
  return (
    <div className="mg mg-a">
      <div className="mg-meta"><span className="mg-name mg-name-a">ARIA</span></div>
      <div className="bub bub-a think">
        <span className="td"/><span className="td" style={{animationDelay:".18s"}}/><span className="td" style={{animationDelay:".36s"}}/>
      </div>
    </div>
  );
}

// ─── Free Badge ───────────────────────────────────────────────────────────────
function FreeBadge() {
  return (
    <div className="free-badge">
      <IC.Free />
      <span>100% Free &nbsp;·&nbsp; Made by Shubham Shukla</span>
    </div>
  );
}

// ─── Sidebar ──────────────────────────────────────────────────────────────────
function Sidebar({ msgs, voice, onVoice, onClear, onExport, speaking, listening, busy, secs, puterReady }) {
  const tokens = Math.round(msgs.reduce((a, m) => a + m.content.length, 0) / 4);
  const statusColor = !puterReady ? "#FBB424" : listening ? "#FBB424" : busy ? "#818CF8" : speaking ? "var(--ac)" : "#4ADE80";
  const statusLabel = !puterReady ? "Loading…" : listening ? "Listening…" : busy ? "Thinking…" : speaking ? "Speaking…" : "Ready";
  return (
    <aside className="sb">
      <div className="sb-top">
        <div className="sb-orb">⚡</div>
        <div>
          <div className="sb-title">ARIA</div>
          <div className="sb-sub">by Shubham Shukla</div>
        </div>
      </div>

      <FreeBadge />

      <div className="sb-sec">
        <div className="sb-lbl">Status</div>
        <div className="sb-row"><IC.Dot c={statusColor} /><span className="sb-hi">{statusLabel}</span></div>
        <div className="sb-row"><IC.Dot c="#4ADE80" /><span className="sb-dim">100% Free · Always Online</span></div>
        <div className="sb-row"><IC.Dot c="#4ADE80" /><span className="sb-dim">Built by Shubham Shukla</span></div>
      </div>

      <div className="sb-sec sb-flex1">
        <div className="sb-lbl">Capabilities</div>
        {CAPS.map((c, i) => (
          <div key={c} className="cap">
            <span className={"cap-d" + (busy && i % 3 === 0 ? " cap-d-on" : "")} />
            {c}
          </div>
        ))}
      </div>

      <div className="sb-sec">
        <div className="sb-lbl">Session</div>
        <div className="sb-kv"><span>Messages</span><span>{msgs.length}</span></div>
        <div className="sb-kv"><span>Est. tokens</span><span>{tokens.toLocaleString()}</span></div>
        <div className="sb-kv"><span>Duration</span><span>{fmtDur(secs)}</span></div>
        <div className="sb-kv"><span>API Cost</span><span style={{color:"var(--ac)"}}>$0.00</span></div>
      </div>

      <div className="sb-btns">
        <button className={"sbb" + (voice ? " sbb-on" : "")} onClick={onVoice}>
          {voice ? <IC.VolOn /> : <IC.VolOff />}
          {voice ? "Voice on" : "Voice off"}
        </button>
        <button className="sbb" onClick={onExport}>
          <IC.Export /> Export chat
        </button>
        <button className="sbb sbb-del" onClick={onClear}>
          <IC.Trash /> Clear conversation
        </button>
      </div>
    </aside>
  );
}

// ─── CSS ──────────────────────────────────────────────────────────────────────
const STYLES = `
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap');
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
:root{
  --bg:#08080C;--sf:#0E0E16;--up:#131320;--bd:#1C1C2C;--bdh:#272738;
  --ac:#2DD4BF;--acl:rgba(45,212,191,0.09);--acm:rgba(45,212,191,0.17);
  --tx:#E2E2EF;--dim:#6A6A8E;--mut:#363650;--ub:#101628;
  --red:#F87171;--redl:rgba(248,113,113,0.09);
  --fn:'Inter',system-ui,sans-serif;--mo:'JetBrains Mono',monospace;
}
html,body,#root{height:100%;background:var(--bg)}
body{font-family:var(--fn);-webkit-font-smoothing:antialiased;color:var(--tx)}
.app{display:flex;height:100vh;overflow:hidden}

/* Sidebar */
.sb{width:238px;flex-shrink:0;background:var(--sf);border-right:1px solid var(--bd);display:flex;flex-direction:column;overflow:hidden}
.sb-top{display:flex;align-items:center;gap:10px;padding:20px 18px 14px;border-bottom:1px solid var(--bd)}
.sb-orb{width:32px;height:32px;border-radius:9px;background:linear-gradient(135deg,#2DD4BF,#0891B2);display:flex;align-items:center;justify-content:center;font-size:15px;flex-shrink:0;box-shadow:0 2px 14px rgba(45,212,191,0.28)}
.sb-title{font-size:14.5px;font-weight:700;color:var(--tx);letter-spacing:-0.3px}
.sb-sub{font-size:10px;color:var(--dim);margin-top:1px}
.sb-sec{padding:13px 18px 10px;border-bottom:1px solid var(--bd)}
.sb-flex1{flex:1;overflow-y:auto}
.sb-lbl{font-size:9.5px;font-weight:700;letter-spacing:1.1px;text-transform:uppercase;color:var(--mut);margin-bottom:9px}
.sb-row{display:flex;align-items:center;gap:8px;margin-bottom:6px}
.sb-hi{font-size:12.5px;color:var(--tx);font-weight:500}
.sb-dim{font-size:12.5px;color:var(--dim)}
.cap{display:flex;align-items:center;gap:8px;padding:5px 7px;border-radius:6px;font-size:12.5px;color:var(--dim);cursor:default;transition:background .12s,color .12s}
.cap:hover{background:var(--up);color:var(--tx)}
.cap-d{width:5px;height:5px;border-radius:50%;background:var(--mut);flex-shrink:0;transition:background .3s}
.cap-d-on{background:var(--ac)!important;box-shadow:0 0 6px rgba(45,212,191,0.5)}
.sb-kv{display:flex;justify-content:space-between;margin-bottom:5px;font-size:11.5px}
.sb-kv span:first-child{color:var(--dim)}.sb-kv span:last-child{color:var(--tx);font-weight:500;font-variant-numeric:tabular-nums}
.sb-btns{padding:12px 18px 16px;display:flex;flex-direction:column;gap:5px}
.sbb{display:flex;align-items:center;gap:8px;padding:7px 10px;border-radius:7px;font-size:12.5px;color:var(--dim);background:none;border:1px solid transparent;cursor:pointer;font-family:var(--fn);transition:all .14s;width:100%;text-align:left}
.sbb:hover{background:var(--up);border-color:var(--bd);color:var(--tx)}
.sbb-on{background:var(--acl)!important;border-color:rgba(45,212,191,.2)!important;color:var(--ac)!important}
.sbb-del:hover{background:var(--redl)!important;border-color:rgba(248,113,113,.2)!important;color:var(--red)!important}

/* Free badge */
.free-badge{display:flex;align-items:center;gap:7px;padding:8px 18px;background:rgba(45,212,191,0.06);border-bottom:1px solid rgba(45,212,191,0.12);font-size:11px;color:var(--ac);font-weight:500}

/* Main */
.main{flex:1;display:flex;flex-direction:column;min-width:0;background:var(--bg)}
.hdr{height:52px;display:flex;align-items:center;justify-content:space-between;padding:0 22px;border-bottom:1px solid var(--bd);background:var(--sf);flex-shrink:0}
.hdr-l{display:flex;align-items:center;gap:10px;min-width:0}
.hdr-t{font-size:13.5px;font-weight:600;color:var(--tx);letter-spacing:-0.2px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hdr-badge{display:flex;align-items:center;gap:4px;font-size:10.5px;color:var(--ac);background:var(--acl);border:1px solid rgba(45,212,191,.2);padding:2px 8px;border-radius:20px;font-weight:500;white-space:nowrap}
.hdr-badge-free{display:flex;align-items:center;gap:4px;font-size:10.5px;color:#4ADE80;background:rgba(74,222,128,0.08);border:1px solid rgba(74,222,128,.2);padding:2px 8px;border-radius:20px;font-weight:600;white-space:nowrap}
.hdr-r{display:flex;align-items:center;gap:4px;flex-shrink:0}
.hbtn{display:flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:7px;border:1px solid var(--bd);background:none;color:var(--dim);cursor:pointer;transition:all .14s}
.hbtn:hover{background:var(--up);border-color:var(--bdh);color:var(--tx)}
.hbtn-on{color:var(--ac)!important;border-color:rgba(45,212,191,.25)!important;background:var(--acl)!important}

/* Messages */
.msgs{flex:1;overflow-y:auto;padding:26px 26px 10px;display:flex;flex-direction:column;scrollbar-width:thin;scrollbar-color:var(--bdh) transparent}
.msgs::-webkit-scrollbar{width:4px}.msgs::-webkit-scrollbar-thumb{background:var(--bdh);border-radius:4px}
.mg{display:flex;flex-direction:column;margin-bottom:20px;animation:fadeUp .22s ease both}
@keyframes fadeUp{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
.mg-u{align-items:flex-end}.mg-a{align-items:flex-start}
.mg-meta{display:flex;align-items:center;gap:7px;margin-bottom:5px}
.mg-u .mg-meta{flex-direction:row-reverse}
.mg-name{font-size:11.5px;font-weight:600;letter-spacing:.05px}
.mg-name-a{color:var(--ac)}.mg-name-u{color:var(--dim)}
.mg-time{font-size:10.5px;color:var(--mut);font-variant-numeric:tabular-nums}
.bub{max-width:76%;font-size:14px;line-height:1.67;word-break:break-word;padding:12px 16px}
.bub-a{background:var(--up);border:1px solid var(--bd);border-left:2px solid var(--ac);border-radius:3px 10px 10px 10px;color:var(--tx)}
.bub-u{background:var(--ub);border:1px solid rgba(45,212,191,.11);border-radius:10px 3px 10px 10px;color:var(--tx);white-space:pre-wrap}
.mg-acts{display:flex;gap:4px;margin-top:5px;opacity:0;transition:opacity .14s}
.mg:hover .mg-acts{opacity:1}
.mg-u .mg-acts{justify-content:flex-end}
.act{display:flex;align-items:center;gap:4px;padding:3px 8px;border-radius:5px;font-size:11px;color:var(--dim);background:var(--up);border:1px solid var(--bd);cursor:pointer;font-family:var(--fn);transition:all .13s}
.act:hover{color:var(--tx);border-color:var(--bdh)}.act-ok{color:var(--ac)!important;border-color:rgba(45,212,191,.2)!important}

/* Streaming cursor */
.cursor{display:inline-block;width:2px;height:14px;background:var(--ac);margin-left:2px;vertical-align:middle;animation:blink .8s ease infinite}
@keyframes blink{0%,100%{opacity:1}50%{opacity:0}}

/* Thinking */
.think{display:flex;align-items:center;gap:5px;padding:13px 18px}
.td{width:6px;height:6px;border-radius:50%;background:var(--ac);opacity:.3;display:inline-block;animation:tdot 1.3s ease-in-out infinite}
@keyframes tdot{0%,60%,100%{transform:translateY(0);opacity:.3}30%{transform:translateY(-5px);opacity:1}}

/* Waveform */
.wav{display:flex;align-items:center;gap:2.5px;height:18px}
.wav-b{width:2.5px;border-radius:2px;animation:wpulse .85s ease-in-out infinite alternate}
.wav-b:nth-child(1){height:4px}.wav-b:nth-child(2){height:9px}.wav-b:nth-child(3){height:15px}.wav-b:nth-child(4){height:9px}.wav-b:nth-child(5){height:4px}
@keyframes wpulse{from{transform:scaleY(.4)}to{transform:scaleY(1.3)}}

/* Empty state */
.empty{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:40px 24px;text-align:center;user-select:none}
.e-orb{width:60px;height:60px;border-radius:18px;background:linear-gradient(135deg,#2DD4BF,#0891B2);display:flex;align-items:center;justify-content:center;font-size:28px;margin-bottom:20px;box-shadow:0 8px 36px rgba(45,212,191,.22),0 0 0 1px rgba(45,212,191,.13)}
.e-title{font-size:19px;font-weight:700;color:var(--tx);letter-spacing:-.5px;margin-bottom:7px}
.e-sub{font-size:13.5px;color:var(--dim);max-width:300px;line-height:1.65;margin-bottom:30px}
.grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;width:100%;max-width:480px}
.card{padding:13px 15px;background:var(--sf);border:1px solid var(--bd);border-radius:10px;text-align:left;cursor:pointer;transition:all .14s;font-family:var(--fn)}
.card:hover{background:var(--up);border-color:var(--bdh);transform:translateY(-1px)}
.card-lbl{font-size:11.5px;font-weight:700;color:var(--ac);margin-bottom:3px;letter-spacing:.2px}
.card-txt{font-size:12.5px;color:var(--dim);line-height:1.45}

/* Puter login notice */
.puter-notice{margin:0 22px 10px;padding:10px 14px;border-radius:8px;background:rgba(129,140,248,0.08);border:1px solid rgba(129,140,248,0.2);color:#a5b4fc;font-size:12.5px;line-height:1.6}
.puter-notice strong{color:#c4b5fd;font-weight:600}

/* Banners */
.ban{margin:0 22px 10px;padding:8px 14px;border-radius:8px;display:flex;align-items:center;gap:10px;font-size:12.5px}
.ban-listen{background:rgba(251,191,36,.07);border:1px solid rgba(251,191,36,.2);color:#FBB424}
.ban-speak{background:var(--acl);border:1px solid rgba(45,212,191,.2);color:var(--ac)}
.ban-err{background:var(--redl);border:1px solid rgba(248,113,113,.2);color:var(--red)}
.ban-btn{margin-left:auto;background:none;border:none;cursor:pointer;display:flex;align-items:center;gap:5px;font-size:12px;font-family:var(--fn);color:inherit;opacity:.8;transition:opacity .14s}
.ban-btn:hover{opacity:1}

/* Input */
.inp-shell{padding:10px 18px 14px;border-top:1px solid var(--bd);background:var(--sf);flex-shrink:0}
.inp-box{display:flex;align-items:flex-end;gap:8px;background:var(--up);border:1px solid var(--bdh);border-radius:12px;padding:10px 10px 10px 16px;transition:border-color .18s,box-shadow .18s}
.inp-box:focus-within{border-color:rgba(45,212,191,.32);box-shadow:0 0 0 3px rgba(45,212,191,.06)}
.ta{flex:1;background:none;border:none;outline:none;resize:none;color:var(--tx);font-size:14px;font-family:var(--fn);line-height:1.55;min-height:22px;max-height:130px;overflow-y:auto;padding:1px 0;scrollbar-width:thin}
.ta::placeholder{color:var(--mut)}
.inp-r{display:flex;align-items:center;gap:5px;flex-shrink:0}
.ibtn{width:34px;height:34px;border-radius:8px;border:1px solid var(--bd);background:none;color:var(--dim);cursor:pointer;display:flex;align-items:center;justify-content:center;font-family:var(--fn);transition:all .14s;flex-shrink:0}
.ibtn:hover{background:var(--bd);color:var(--tx)}
.ibtn-mic{background:rgba(251,191,36,.09)!important;border-color:rgba(251,191,36,.3)!important;color:#FBB424!important;animation:micr 1.6s ease infinite}
@keyframes micr{0%,100%{box-shadow:0 0 0 0 rgba(251,191,36,.25)}50%{box-shadow:0 0 0 5px rgba(251,191,36,0)}}
.sbtn{width:34px;height:34px;border-radius:8px;border:none;background:var(--ac);color:#031311;cursor:pointer;font-weight:700;display:flex;align-items:center;justify-content:center;font-family:var(--fn);transition:all .14s;flex-shrink:0}
.sbtn:hover:not(:disabled){background:#38E8D2;box-shadow:0 4px 16px rgba(45,212,191,.32);transform:translateY(-1px)}
.sbtn:disabled{opacity:.25;cursor:not-allowed;transform:none}
.inp-foot{display:flex;justify-content:space-between;align-items:center;margin-top:7px;padding:0 3px}
.inp-hint{font-size:10.5px;color:var(--mut)}
.inp-hint kbd{font-size:9.5px;background:var(--up);border:1px solid var(--bdh);border-radius:4px;padding:1px 4px;font-family:var(--fn);color:var(--dim);margin:0 1px}
.cc{font-size:10.5px;color:var(--mut);font-variant-numeric:tabular-nums}

/* Markdown */
.mp{margin-bottom:8px;line-height:1.7}.mp:last-child{margin-bottom:0}
.mh1{font-size:18px;font-weight:700;color:var(--tx);margin:14px 0 8px;letter-spacing:-.4px}
.mh2{font-size:15px;font-weight:700;color:var(--tx);margin:12px 0 6px}
.mh3{font-size:13.5px;font-weight:700;color:var(--tx);margin:10px 0 5px}
.mul,.mol{padding-left:20px;margin:8px 0}.mul li,.mol li{margin-bottom:4px;line-height:1.6}
.mul{list-style:disc}.mol{list-style:decimal}
.mhr{border:none;border-top:1px solid var(--bd);margin:14px 0}
.ic{font-family:var(--mo);font-size:12.5px;background:rgba(45,212,191,.09);border:1px solid rgba(45,212,191,.18);color:#7EDDD0;padding:1.5px 5px;border-radius:4px}

/* Code block */
.cb{background:#0A0A0F;border:1px solid var(--bdh);border-radius:8px;overflow:hidden;margin:10px 0;font-size:0}
.cb:first-child{margin-top:0}.cb:last-child{margin-bottom:0}
.cb-top{display:flex;align-items:center;justify-content:space-between;padding:8px 14px;background:var(--up);border-bottom:1px solid var(--bd)}
.cb-lang{font-size:11px;font-weight:600;color:var(--dim);font-family:var(--mo);letter-spacing:.3px}
.md-copy{display:flex;align-items:center;gap:4px;padding:3px 8px;border-radius:5px;font-size:11px;color:var(--dim);background:none;border:1px solid var(--bd);cursor:pointer;font-family:var(--fn);transition:all .13s}
.md-copy:hover{color:var(--tx);border-color:var(--bdh)}.md-done{color:var(--ac)!important;border-color:rgba(45,212,191,.2)!important}
.cb-pre{padding:14px 16px;overflow-x:auto;scrollbar-width:thin;scrollbar-color:var(--bdh) transparent}
.cb-code{font-family:var(--mo);font-size:12.5px;line-height:1.65;color:#B8BFD0;white-space:pre;display:block}

/* Mobile */
@media(max-width:640px){
  .sb{display:none}
  .msgs{padding:16px 14px 8px}
  .inp-shell{padding:8px 12px 12px}
  .grid{grid-template-columns:1fr}
  .bub{max-width:90%}
  .hdr{padding:0 14px}
}
`;

// ─── App ──────────────────────────────────────────────────────────────────────
export default function App() {
  const [messages,    setMessages]    = useState([]);
  const [input,       setInput]       = useState("");
  const [streaming,   setStreaming]   = useState(false); // streaming in progress
  const [streamingId, setStreamingId] = useState(null);  // id of msg being streamed
  const [listening,   setListening]   = useState(false);
  const [speaking,    setSpeaking]    = useState(false);
  const [voice,       setVoice]       = useState(true);
  const [error,       setError]       = useState(null);
  const [secs,        setSecs]        = useState(0);
  const [title,       setTitle]       = useState("New conversation");
  const [puterReady,  setPuterReady]  = useState(false);
  const [showNotice,  setShowNotice]  = useState(false);

  const bottomRef = useRef(null);
  const taRef     = useRef(null);
  const recRef    = useRef(null);
  const voicesR   = useRef([]);
  const timerR    = useRef(null);

  // ── Load Puter.js script ─────────────────────────────────────────────────
  useEffect(() => {
    if (window.puter) { setPuterReady(true); return; }
    const s = document.createElement("script");
    s.src = "https://js.puter.com/v2/";
    s.async = true;
    s.onload = () => setPuterReady(true);
    s.onerror = () => setError("Failed to load Puter.js. Check your internet connection.");
    document.head.appendChild(s);
    return () => { try { document.head.removeChild(s); } catch(e) {} };
  }, []);

  // ── Session timer ────────────────────────────────────────────────────────
  useEffect(() => {
    timerR.current = setInterval(() => setSecs((s) => s + 1), 1000);
    return () => clearInterval(timerR.current);
  }, []);

  // ── Load TTS voices ──────────────────────────────────────────────────────
  useEffect(() => {
    const load = () => { voicesR.current = window.speechSynthesis ? window.speechSynthesis.getVoices() : []; };
    load();
    if (window.speechSynthesis) window.speechSynthesis.addEventListener("voiceschanged", load);
    return () => { if (window.speechSynthesis) window.speechSynthesis.removeEventListener("voiceschanged", load); };
  }, []);

  // ── Scroll to bottom ─────────────────────────────────────────────────────
  useEffect(() => {
    if (bottomRef.current) bottomRef.current.scrollIntoView({ behavior: "smooth" });
  }, [messages, streaming]);

  // ── Textarea resize ──────────────────────────────────────────────────────
  const resizeTA = () => {
    const el = taRef.current; if (!el) return;
    el.style.height = "auto";
    el.style.height = Math.min(el.scrollHeight, 130) + "px";
  };

  // ── Stop speaking ────────────────────────────────────────────────────────
  const stopSpeak = useCallback(() => {
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    setSpeaking(false);
  }, []);

  // ── Speak text ───────────────────────────────────────────────────────────
  const speak = useCallback((text) => {
    if (!voice || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const clean = text
      .replace(/```[\s\S]*?```/g, "code block.")
      .replace(/[*_`#~>]/g, "")
      .replace(/\n+/g, " ").trim();
    const u = new SpeechSynthesisUtterance(clean);
    u.rate = 1.0; u.pitch = 1.05; u.volume = 1;
    const vs = voicesR.current;
    const pref = vs.find((v) => ["Google UK English Female","Samantha","Karen","Moira"].some((n) => v.name.includes(n)))
      || vs.find((v) => v.lang.startsWith("en-")) || vs[0];
    if (pref) u.voice = pref;
    u.onstart = () => setSpeaking(true);
    u.onend = u.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(u);
  }, [voice]);

  // ── Send message via Puter.js ─────────────────────────────────────────────
  const send = useCallback(async (text) => {
    const t = (text || "").trim();
    if (!t || streaming) return;
    if (!puterReady) { setError("AI is still loading, please wait a moment."); return; }

    stopSpeak();
    setError(null);
    setShowNotice(false);

    const userMsg = { role: "user", content: t, ts: Date.now(), id: uid() };
    const history = [...messages, userMsg];
    setMessages(history);
    setInput("");
    setTimeout(resizeTA, 0);
    if (messages.length === 0) setTitle(t.length > 44 ? t.slice(0, 44) + "…" : t);

    // Create placeholder message for streaming
    const aiId = uid();
    const aiMsg = { role: "assistant", content: "", ts: Date.now(), id: aiId };
    setMessages([...history, aiMsg]);
    setStreaming(true);
    setStreamingId(aiId);

    try {
      const puter = window.puter;

      // Build messages array for Puter with system prompt
      const apiMsgs = [
        { role: "user", content: SYSTEM_PROMPT + "\n\nNow begin the conversation." },
        { role: "assistant", content: "Understood. I'm ARIA, ready to help." },
        ...history.map(({ role, content }) => ({ role, content })),
      ];

      // Use streaming for real-time text appearance
      let fullText = "";
      const response = await puter.ai.chat(apiMsgs, {
        model: "claude-3-7-sonnet",
        stream: true,
      });

      for await (const chunk of response) {
        const piece = chunk?.text || chunk?.toString?.() || "";
        fullText += piece;
        setMessages((prev) =>
          prev.map((m) => m.id === aiId ? { ...m, content: fullText } : m)
        );
      }

      setStreaming(false);
      setStreamingId(null);
      speak(fullText);
    } catch (e) {
      setStreaming(false);
      setStreamingId(null);
      const msg = e?.message || String(e) || "";
      // Puter might need user to log in
      if (msg.toLowerCase().includes("auth") || msg.toLowerCase().includes("login") || msg.toLowerCase().includes("sign")) {
        setShowNotice(true);
        setMessages((prev) => prev.filter((m) => m.id !== streamingId));
      } else {
        setError(msg || "Something went wrong. Please try again.");
        setMessages((prev) => prev.filter((m) => m.content !== ""));
      }
    }
  }, [messages, streaming, puterReady, speak, stopSpeak, streamingId]);

  // ── Regenerate ─────────────────────────────────────────────────────────
  const regenerate = useCallback(() => {
    const lastAI = messages.map((m) => m.role).lastIndexOf("assistant");
    if (lastAI < 0) return;
    const trimmed = messages.slice(0, lastAI);
    setMessages(trimmed);
    const lastUser = [...trimmed].reverse().find((m) => m.role === "user");
    if (lastUser) send(lastUser.content);
  }, [messages, send]);

  // ── Voice input ──────────────────────────────────────────────────────────
  const startListen = useCallback(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { setError("Voice input requires Chrome or Edge."); return; }
    stopSpeak();
    const r = new SR();
    r.lang = "en-US"; r.interimResults = false; r.maxAlternatives = 1;
    r.onstart  = () => setListening(true);
    r.onresult = (e) => { setListening(false); send(e.results[0][0].transcript); };
    r.onerror  = () => { setListening(false); setError("Voice input failed — please try again."); };
    r.onend    = () => setListening(false);
    recRef.current = r; r.start();
  }, [send, stopSpeak]);

  const stopListen = useCallback(() => { if (recRef.current) recRef.current.stop(); setListening(false); }, []);

  // ── Export ────────────────────────────────────────────────────────────────
  const exportChat = () => {
    if (!messages.length) return;
    const body = messages.filter(m => m.content).map((m) => "[" + fmtT(m.ts) + "] " + (m.role === "user" ? "You" : "ARIA") + ":\n" + m.content).join("\n\n---\n\n");
    const blob = new Blob(["ARIA Conversation\n" + new Date().toLocaleString() + "\n" + "=".repeat(50) + "\n\n" + body], { type: "text/plain" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "aria-chat-" + Date.now() + ".txt"; a.click();
  };

  // ── Clear ─────────────────────────────────────────────────────────────────
  const clear = () => { stopSpeak(); setMessages([]); setError(null); setTitle("New conversation"); setShowNotice(false); };
  const toggleVoice = () => { if (speaking) stopSpeak(); setVoice((v) => !v); };
  const handleKey = (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(input); } };

  const lastAI     = messages.map((m) => m.role).lastIndexOf("assistant");
  const visibleMsgs = messages.filter(m => m.content || m.id !== streamingId);
  const showEmpty  = messages.length === 0 && !streaming;

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: STYLES }} />
      <div className="app">

        <Sidebar
          msgs={messages.filter(m => m.content)}
          voice={voice}
          onVoice={toggleVoice}
          onClear={clear}
          onExport={exportChat}
          speaking={speaking}
          listening={listening}
          busy={streaming}
          secs={secs}
          puterReady={puterReady}
        />

        <main className="main">

          {/* Header */}
          <header className="hdr">
            <div className="hdr-l">
              <span className="hdr-t">{title}</span>
              <span className="hdr-badge"><IC.Zap />&nbsp;Built by Shubham Shukla</span>
              <span className="hdr-badge-free"><IC.Free />&nbsp;Free</span>
            </div>
            <div className="hdr-r">
              {speaking && <Waveform />}
              <button className={"hbtn" + (voice ? " hbtn-on" : "")} onClick={toggleVoice} title={voice ? "Mute voice" : "Enable voice"}>
                {voice ? <IC.VolOn /> : <IC.VolOff />}
              </button>
              <button className="hbtn" onClick={exportChat} title="Export" style={{ opacity: messages.filter(m=>m.content).length ? 1 : 0.3 }}>
                <IC.Export />
              </button>
              <button className="hbtn" onClick={clear} title="Clear chat">
                <IC.Trash />
              </button>
            </div>
          </header>

          {/* Messages */}
          <div className="msgs">
            {showEmpty ? (
              <div className="empty">
                <div className="e-orb">⚡</div>
                <div className="e-title">How can I help you today?</div>
                <div className="e-sub">
                  {puterReady
                    ? "Completely free — made by Shubham Shukla. Ask me anything."
                    : "Loading AI engine… please wait a moment."}
                </div>
                {puterReady && (
                  <div className="grid">
                    {STARTERS.map((s) => (
                      <button key={s.text} className="card" onClick={() => send(s.text)}>
                        <div className="card-lbl">{s.label}</div>
                        <div className="card-txt">{s.text}</div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <>
                {messages.map((m, i) => (
                  m.content || m.id === streamingId ? (
                    <Msg
                      key={m.id}
                      msg={m}
                      canRegen={i === lastAI && !streaming && m.content.length > 0}
                      onRegen={regenerate}
                      isStreaming={m.id === streamingId && streaming}
                    />
                  ) : null
                ))}
                {streaming && messages[messages.length - 1]?.role !== "assistant" && <Thinking />}
              </>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Puter login notice */}
          {showNotice && (
            <div className="puter-notice">
              <strong>One-time login required:</strong> A quick sign-in window may appear on first use.
              Create a <strong>free account</strong> (10 seconds, no credit card) and you can chat forever at no cost.
              <button onClick={() => setShowNotice(false)} style={{ float:"right", background:"none", border:"none", color:"#a5b4fc", cursor:"pointer", fontSize:15 }}>&#10005;</button>
            </div>
          )}

          {/* Status banners */}
          {listening && (
            <div className="ban ban-listen">
              <Waveform color="#FBB424" />
              <span>Listening — speak now…</span>
              <button className="ban-btn" onClick={stopListen}><IC.Square /> Stop</button>
            </div>
          )}
          {speaking && (
            <div className="ban ban-speak">
              <Waveform />
              <span>Speaking…</span>
              <button className="ban-btn" onClick={stopSpeak}><IC.Square /> Stop</button>
            </div>
          )}
          {error && (
            <div className="ban ban-err">
              <span>{error}</span>
              <button className="ban-btn" onClick={() => setError(null)} style={{ fontSize: 16 }}>&#10005;</button>
            </div>
          )}

          {/* Input */}
          <div className="inp-shell">
            <div className="inp-box">
              <textarea
                ref={taRef}
                className="ta"
                value={input}
                onChange={(e) => { setInput(e.target.value); resizeTA(); }}
                onKeyDown={handleKey}
                placeholder={puterReady ? "Message ARIA… (completely free)" : "Loading…"}
                rows={1}
                disabled={streaming || !puterReady}
              />
              <div className="inp-r">
                <button
                  className={"ibtn" + (listening ? " ibtn-mic" : "")}
                  onClick={listening ? stopListen : startListen}
                  title={listening ? "Stop" : "Voice input"}
                >
                  {listening ? <IC.Square /> : <IC.Mic />}
                </button>
                <button
                  className="sbtn"
                  onClick={() => send(input)}
                  disabled={!input.trim() || streaming || !puterReady}
                  title="Send"
                >
                  <IC.Send />
                </button>
              </div>
            </div>
            <div className="inp-foot">
              <span className="inp-hint">
                <kbd>Enter</kbd> send &nbsp;·&nbsp; <kbd>Shift+Enter</kbd> new line &nbsp;·&nbsp; <kbd>🎤</kbd> voice &nbsp;·&nbsp; <span style={{color:"var(--ac)"}}>$0 cost forever</span>
              </span>
              {input.length > 0 && <span className="cc">{input.length}</span>}
            </div>
          </div>

        </main>
      </div>
    </>
  );
}
