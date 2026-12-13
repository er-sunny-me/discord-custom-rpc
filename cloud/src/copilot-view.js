export const assistantHTML=`
<section id="sec_copilot" class="sec-pane hidden">
  <div class="ai-bar">
    <div class="seg" role="group" aria-label="Assistant mode">
      <button id="aiAsk" onclick="aiMode(false)">Ask</button>
      <button id="aiAgent" onclick="aiMode(true)">Agent</button>
    </div>
    <button class="chip" onclick="aiNew()">＋ New chat</button>
    <button class="chip" onclick="aiDrawer('history')">History</button>
    <button class="chip" onclick="aiDrawer('memory')">Memory</button>
  </div>
  <div id="aiDrawer" hidden></div>
  <div class="ai-conversation">
    <div id="aiThread" role="log" aria-label="Chat messages" tabindex="0"></div>
    <div id="aiPending" hidden><i></i><i></i><i></i><span>Working…</span></div>
    <form id="aiCompose" onsubmit="aiSend();return false">
      <textarea id="aiPrompt" rows="2" maxlength="1200" aria-label="Message Copilot" placeholder="GTA 5 laga do PS5 par…" onkeydown="if(event.key==='Enter'&&!event.shiftKey&&!event.isComposing){event.preventDefault();aiSend()}"></textarea>
      <div class="ai-row">
        <input id="aiFile" type="file" accept="image/jpeg,image/png,image/webp" hidden onchange="aiUpload(this)">
        <button type="button" class="chip" onclick="document.getElementById('aiFile').click()">＋ Image</button>
        <button type="button" class="chip" id="aiMic" onclick="aiVoice()">Voice</button>
        <button type="button" class="chip" id="aiUndo" onclick="aiRequestUndo()">Undo</button>
        <button type="submit" class="btn primary" id="aiSubmit">Send ↑</button>
      </div>
    </form>
  </div>
  <div class="ai-row ai-meta"><span id="aiUsage">Checking limits…</span><span>Cloudflare Workers AI</span></div>
  <p class="ai-meta" id="aiModeNote"></p>
  <details class="ai-info"><summary>Privacy and usage</summary>
    Chat sends your message, recent conversation, preferences and activity settings to Cloudflare Workers AI. Avoid private information. Voice clips are transcribed on Cloudflare. Each chat, transcription and image upload counts once, including failed model calls. The daily limit resets at midnight UTC. History and memory stay in this browser under your Discord account.
  </details>
</section>`;

export const assistantCSS=`
#aiFloat{position:fixed;right:24px;bottom:22px;z-index:12;display:flex;align-items:center;gap:8px;box-shadow:0 8px 28px #06041d85;border-radius:28px;padding:12px 18px}
.tab[data-tab=copilot] svg{color:#d7b6ff}
.ai-bar,.ai-row,.ai-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.ai-bar{margin-bottom:14px}.ai-bar .seg{margin-right:auto}
.ai-conversation,#aiDrawer{background:var(--panel);border:1px solid var(--line);border-radius:18px;min-width:0}
.ai-conversation{overflow:hidden;background:radial-gradient(ellipse at 20% 0,#34245470,transparent 55%),var(--panel)}
#aiThread{height:clamp(330px,46dvh,650px);padding:20px;overflow:auto;scrollbar-width:thin;overscroll-behavior:contain;overflow-wrap:anywhere}
.ai-welcome h2{font-size:23px;letter-spacing:-.8px;margin:12px 0 6px}
.ai-welcome>svg{width:35px;height:35px;color:var(--accent)}
.ai-welcome p,.ai-meta,.ai-info,.ai-small{font-size:13px;color:var(--muted)}
.ai-prompts{display:grid;grid-template-columns:1fr 1fr;gap:9px;margin-top:19px}
.ai-prompts button,.ai-history{font:inherit;font-size:13px;line-height:1.45;text-align:left;cursor:pointer;background:#ffffff05;border:1px solid var(--line);padding:12px;color:var(--text);border-radius:12px;overflow-wrap:anywhere}
.ai-prompts button:hover,.ai-history:hover{background:var(--accent-soft);border-color:var(--accent)}
.ai-prompts strong{display:block;color:#dacaff;font-size:14px;margin-bottom:5px}
.ai-bubble{margin:0 0 18px;white-space:pre-wrap;line-height:1.6;font-size:14px}
.ai-bubble.user{background:#47356c;padding:10px 15px;border-radius:16px 16px 3px 16px;width:fit-content;margin-left:auto;max-width:90%}
.ai-bubble.assistant:before{content:"✦  Copilot";display:block;color:#d5beff;font-weight:650;margin-bottom:5px}
.ai-card{border:1px solid #ae97ff50;padding:15px;background:#131222;border-radius:15px;margin:12px 0}
.ai-card h3{font-size:16px;margin:5px 0}.ai-card details{font-size:13px;margin-top:10px}
.ai-card summary,.ai-info summary{cursor:pointer}
.ai-card pre{font-size:12px;white-space:pre-wrap;overflow-wrap:anywhere}
.ai-card .ai-actions{margin-top:12px}
.ai-line{white-space:pre-wrap;color:#d2cde8;margin:5px 0;font-size:14px}
.ai-thumb{width:48px;height:48px;object-fit:cover;border-radius:10px;float:right;margin-left:7px}
#aiCompose{margin:10px;padding:12px;background:#11101f;border:1px solid #ffffff26;border-radius:15px}
#aiCompose:focus-within{border-color:var(--accent)}
#aiPrompt{border:0;resize:vertical;background:none;padding:3px;box-shadow:none;max-height:150px}
#aiSubmit{margin-left:auto}
.ai-meta{justify-content:space-between;margin-top:11px;font-size:12px}
.ai-info{margin-top:12px;font-size:12px}
#aiDrawer{margin-bottom:12px;padding:15px;max-height:265px;overflow:auto}
#aiDrawer textarea{margin:10px 0;resize:vertical} .ai-history{display:block;width:100%;margin-bottom:7px}
#aiPending{padding:4px 20px;color:var(--muted);font-size:13px}
#aiPending i{display:inline-block;width:6px;height:6px;background:var(--accent);border-radius:50%;margin-right:5px;animation:pulseAI .85s alternate infinite}
#aiPending i:nth-child(2){animation-delay:.15s}#aiPending i:nth-child(3){animation-delay:.3s;margin-right:12px}
@keyframes pulseAI{from{opacity:.3}to{opacity:1;transform:translateY(-3px)}}
@media(prefers-reduced-motion:reduce){#aiPending i{animation:none}}
@media(max-width:650px){#aiFloat{right:14px;bottom:calc(78px + env(safe-area-inset-bottom));padding:10px 14px}
#aiThread{padding:14px;height:clamp(290px,45dvh,500px)}
.ai-prompts{grid-template-columns:1fr}.ai-bar .chip{flex:1;justify-content:center}
#aiCompose .chip,#aiCompose .btn{font-size:12px;padding:6px 8px}
#aiCompose .ai-row{gap:5px}#aiCompose{padding:8px;margin:6px}
}
`;
