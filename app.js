const labClues = [
  ['公開メモ','お知らせ：研修ページへようこそ。<br>メモ：FLAG{public_note_found}'],
  ['HTMLソース','&lt;!-- FLAG{html_comments_count} --&gt;\n&lt;h1&gt;ようこそ！&lt;/h1&gt;'],
  ['robots.txt','User-agent: *\nDisallow: /old-backup\n# FLAG{robots_is_not_secret}'],
  ['HTTP応答ヘッダー','HTTP/1.1 200 OK\nContent-Type: text/html\nX-Training-Flag: FLAG{header_trail_mix}'],
  ['Cookie','session=demo-session; HttpOnly\ntraining_hint=FLAG{cookie_crumbs}'],
  ['URLパラメーター','/shop/item?id=12&hint=FLAG%7Burl_decode_win%7D'],
  ['アクセスログ','10.0.0.8 GET /home 200\n10.0.0.8 GET /training 200 FLAG{logs_tell_stories}'],
  ['Base64メモ','保存されたメモ: RkxBR3tiYXNlNjRfbm90X3NlY3JldH0='],
  ['HTML表示','案内: FLAG&#123;entity_decode&#125;'],
  ['公開JavaScript設定','window.training = {\n  mode: "demo",\n  trainingFlag: "FLAG{client_code_is_public}"\n};'],
  ['ファイル一覧','readme.txt\nflag-final.txt — FLAG{names_are_clues}\nlogo.svg'],
  ['Wiki編集履歴','v3 現在: 演習のお知らせ\nv2 以前: FLAG{history_keeps_traces}'],
  ['練習用バックアップ','backup-01.txt\n復旧確認用: FLAG{backup_breadcrumb}'],
  ['DNS TXTレコード','example.training TXT "training=FLAG{txt_record_clue}"'],
  ['メールヘッダー','From: lab@example.training\nSubject: 演習のお知らせ\nX-Lab-Note: FLAG{mail_headers_matter}'],
  ['QR読み取り結果','このQRの演習リンク：/practice?flag=FLAG%7Bqr_is_just_a_link%7D'],
  ['転送先情報','302 Location: /welcome?flag=FLAG{follow_the_redirect}'],
  ['開発資料','main.js.map\n// sourceMappingURL に関する練習メモ: FLAG{maps_reveal_context}'],
  ['画像情報','ファイル: poster-demo.jpg\nコメント: FLAG{metadata_is_data}'],
  ['模擬404ページ','ページが見つかりませんでした。\ndebug clue: FLAG{errors_can_leak}'],
  ['模擬API応答','{\n  "status": "ok",\n  "training_flag": "FLAG{json_is_readable}"\n}'],
  ['URLの全パラメーター','?hint=first&hint=FLAG%7Bread_every_parameter%7D'],
  ['公開鍵コメント','ssh-ed25519 AAAA... demo-key\nComment: FLAG{public_means_public}'],
  ['User-Agentログ','GET /guide 200 UA="DemoBrowser"\nGET /check 200 UA="FLAG{user_agent_clue}"'],
  ['ラボ最終メモ','おつかれさま！安全な模擬環境で25個の手掛かりを確認しました。\n学んだ証拠：FLAG{practice_complete_safely}']
];
const solved = new Set(JSON.parse(localStorage.getItem('flagquest-solved') || '[]'));
let streak = Number(localStorage.getItem('flagquest-streak') || 0);
let active = null;
let hintIndex = 0;
const stageList = document.querySelector('#stageList');
const dialog = document.querySelector('#challengeDialog');

function render(){
  const query = document.querySelector('#search').value.trim().toLowerCase();
  const filter = document.querySelector('#filter').value;
  const filtered = questions.filter(q=>(!query || `${q.title} ${q.prompt} ${q.category}`.toLowerCase().includes(query)) && (filter==='all' || q.difficulty===filter));
  stageList.innerHTML = questionCategories.map(cat=>{
    const items=filtered.filter(q=>q.category===cat.name);
    if(!items.length)return '';
    const count=questions.filter(q=>q.category===cat.name && solved.has(q.id)).length;
    return `<section class="stage"><div class="stage-heading"><div class="stage-icon">${cat.icon}</div><div><h3>${cat.name} <span class="dim">${cat.count}問</span></h3><p>${cat.subtitle}</p></div><span class="stage-count">${count} / ${cat.count} CLEARED</span></div><div class="cards">${items.map(q=>`<article class="card ${solved.has(q.id)?'solved':''}" role="button" tabindex="0" data-id="${q.id}"><div class="card-top"><span class="qid">Q${String(q.id).padStart(3,'0')}</span><span class="difficulty ${q.difficulty}">${q.difficulty}</span></div><h4>${q.title}</h4><div class="card-foot"><span>${q.practice?'模擬サイト演習':'セキュリティ基礎'}</span><span class="card-check">${solved.has(q.id)?'✓':'→'}</span></div></article>`).join('')}</div></section>`;
  }).join('');
  document.querySelectorAll('.card').forEach(card=>{
    card.addEventListener('click',()=>openQuestion(Number(card.dataset.id)));
    card.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openQuestion(Number(card.dataset.id));}});
  });
  const n=solved.size;
  document.querySelector('#solvedCount').textContent=n;
  document.querySelector('#percent').textContent=`${n}%`;
  document.querySelector('#progressBar').style.width=`${n}%`;
  document.querySelector('#streak').textContent=streak;
}
function openQuestion(id){
  active=questions.find(q=>q.id===id); hintIndex=0;
  document.querySelector('#dialogStage').textContent=`${active.category} · ${active.difficulty}`;
  document.querySelector('#challengeNumber').textContent=`CHALLENGE ${String(id).padStart(3,'0')} / 100`;
  document.querySelector('#challengeTitle').textContent=active.title;
  document.querySelector('#challengeDesc').textContent=active.prompt;
  document.querySelector('#hintBox').hidden=true;
  document.querySelector('#feedback').textContent='';
  document.querySelector('#feedback').className='feedback';
  document.querySelector('#flagInput').value='';
  document.querySelector('#hintBtn').hidden=solved.has(id);
  document.querySelector('#hintBtn').disabled=false;
  document.querySelector('#hintBtn').textContent='💡 ヒントを見る (0/3)';
  document.querySelector('#nextBtn').hidden=!solved.has(id);
  document.querySelector('#explanation').hidden=!solved.has(id);
  document.querySelector('#explanation p').textContent=active.explanation;
  document.querySelector('#hintCost').textContent=solved.has(id)?'クリア済み':'';
  const box=document.querySelector('#labBox');
  box.hidden=!active.practice;
  if(active.practice){
    const clue=labClues[id-76];
    box.innerHTML=`<div class="lab-label">SIMULATED SITE / ${clue[0]}</div><p class="lab-content"></p><div class="lab-entry"><input id="labSearch" placeholder="ページ内の手掛かりを検索" aria-label="模擬サイトを検索"><button type="button" id="labOpen">表示する</button></div><div class="lab-result" aria-live="polite"></div>`;
    document.querySelector('#labOpen').addEventListener('click',()=>showClue(clue));
    document.querySelector('#labSearch').addEventListener('keydown',e=>{if(e.key==='Enter')showClue(clue)});
    document.querySelector('#labSearch').addEventListener('input',e=>{if(e.target.value.trim().length>1)showClue(clue)});
    showClue(clue);
  }
  dialog.showModal();
  document.querySelector('#flagInput').focus();
}
function showClue(clue){
  const content=document.querySelector('.lab-content');
  if(content)content.innerHTML=clue[1].replaceAll('\n','<br>');
  const result=document.querySelector('.lab-result');
  if(result)result.textContent=`✓ 模擬データを表示しました：${clue[0]}`;
}
document.querySelector('#answerForm').addEventListener('submit',e=>{
  e.preventDefault(); if(!active)return;
  const value=document.querySelector('#flagInput').value.trim();
  const feedback=document.querySelector('#feedback');
  if(value.toLowerCase()===active.answer.toLowerCase()){
    const fresh=!solved.has(active.id);
    solved.add(active.id);
    if(fresh)streak++;
    localStorage.setItem('flagquest-solved',JSON.stringify([...solved]));
    localStorage.setItem('flagquest-streak',String(streak));
    feedback.textContent=fresh?'正解！FLAGを発見しました。':'正解です。クリア済みの問題です。';
    feedback.className='feedback success';
    document.querySelector('#nextBtn').hidden=false;
    document.querySelector('#hintBtn').hidden=true;
    document.querySelector('#hintCost').textContent='';
    document.querySelector('#explanation').hidden=false;
    document.querySelector('#explanation p').textContent=active.explanation;
    render();
  }else{
    streak=0; localStorage.setItem('flagquest-streak','0');
    feedback.textContent='違うようです。ヒントを見たり、もう一度考えてみよう。';
    feedback.className='feedback error'; render();
  }
});
document.querySelector('#hintBtn').addEventListener('click',()=>{
  if(!active || hintIndex>=active.hints.length)return;
  hintIndex++;
  const box=document.querySelector('#hintBox');
  box.textContent=`ヒント ${hintIndex}：${active.hints[hintIndex-1]}`;box.hidden=false;
  document.querySelector('#hintBtn').textContent=hintIndex<active.hints.length?`💡 次のヒントを見る (${hintIndex}/3)`:'ヒントをすべて表示しました (3/3)';
  document.querySelector('#hintBtn').disabled=hintIndex>=active.hints.length;
  document.querySelector('#hintCost').textContent=`ヒント ${hintIndex}/3`;
});
document.querySelector('#nextBtn').addEventListener('click',()=>{
  if(!active)return;
  const next=questions.find(q=>q.id>active.id&&!solved.has(q.id))||questions.find(q=>!solved.has(q.id));
  if(next)openQuestion(next.id);else{dialog.close();document.querySelector('#quests').scrollIntoView({behavior:'smooth'});}
});
document.querySelector('#closeDialog').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
document.querySelector('#search').addEventListener('input',render);
document.querySelector('#filter').addEventListener('change',render);
document.querySelector('#startBtn').addEventListener('click',()=>{
  const next=questions.find(q=>!solved.has(q.id));
  if(next)openQuestion(next.id);else document.querySelector('#quests').scrollIntoView({behavior:'smooth'});
});
document.querySelector('#resetBtn').addEventListener('click',()=>{
  if(!solved.size)return;
  if(confirm('クリア記録をすべて削除しますか？この操作は取り消せません。')){
    solved.clear();streak=0;localStorage.removeItem('flagquest-solved');localStorage.removeItem('flagquest-streak');render();
  }
});
render();
