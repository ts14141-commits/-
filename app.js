// Simple web prototype for "決断の行方" (Japanese UI)
// Client-side only: no backend. Data resets on refresh.

const roles = [
  {id:'r1', title:'患者', desc:'当事者として治療と尊厳を求める', goals:['生存','尊厳']},
  {id:'r2', title:'患者の家族', desc:'家族の安全と回復を優先する', goals:['家族の安全']},
  {id:'r3', title:'医師', desc:'患者を救いたいが感染防止も考える', goals:['患者救済','公衆衛生']},
  {id:'r4', title:'政府官僚', desc:'社会全体の安定を重視する', goals:['秩序','社会安定']},
  {id:'r5', title:'旅館経営者', desc:'地域経済と営業を守りたい', goals:['営業維持']},
  {id:'r6', title:'弁護士', desc:'法と人権を守る立場', goals:['法的正義']},
  {id:'r7', title:'記者', desc:'情報を伝えるが影響力を持つ', goals:['報道']},
  {id:'r8', title:'市民', desc:'日常生活と安全を優先', goals:['日常生活']},
];

const events = [
  {id:'e1', title:'村でハンセン病の人が見つかる', desc:'村で新たな患者が発見された。対応は？'},
  {id:'e2', title:'政府が隔離政策を強化する', desc:'政府が隔離を法的に強める決断をした。'},
  {id:'e3', title:'療養所の待遇が問題に', desc:'療養所での待遇悪化が判明した。'},
  {id:'e4', title:'元患者が旅館に宿泊しようとする', desc:'旅館に元患者が宿泊希望。経営者はどうする？'},
  {id:'e5', title:'ハンセン病国賠訴訟', desc:'元患者が国を相手取って賠償を求める。'}
];

let players = [];
let playerTurnIndex = 0;
let currentEventIndex = 0;
let choices = {}; // playerId -> {choice, reason}
let votes = {}; // playerId -> count

// DOM
const roleSelect = document.getElementById('roleSelect');
const addPlayerBtn = document.getElementById('addPlayer');
const playerNameInput = document.getElementById('playerName');
const playersList = document.getElementById('playersList');
const startGameBtn = document.getElementById('startGame');
const setupDiv = document.getElementById('setup');
const gameDiv = document.getElementById('game');
const eventTitle = document.getElementById('eventTitle');
const eventDesc = document.getElementById('eventDesc');
const roundNum = document.getElementById('roundNum');
const submitChoiceBtn = document.getElementById('submitChoice');
const choiceButtons = document.querySelectorAll('.choiceBtn');
const reasonInput = document.getElementById('reason');
const scoresDiv = document.getElementById('scores');
const voteModal = document.getElementById('voteModal');
const voteList = document.getElementById('voteList');
const openVoteBtn = document.getElementById('openVote');
const closeVoteBtn = document.getElementById('closeVote');
const endScreen = document.getElementById('endScreen');
const finalScores = document.getElementById('finalScores');
const restartBtn = document.getElementById('restart');

// init roles dropdown
roles.forEach(r => {
  const o = document.createElement('option');
  o.value = r.id; o.textContent = r.title + ' — ' + r.desc;
  roleSelect.appendChild(o);
});

function renderPlayers(){
  playersList.innerHTML = '';
  players.forEach((p, idx) => {
    const d = document.createElement('div');
    d.textContent = `${idx+1}. ${p.name}（${p.role.title}） 共感:${p.empathy} 社会:${p.social} 人権:${p.human}`;
    playersList.appendChild(d);
  });
}

addPlayerBtn.addEventListener('click', ()=>{
  const name = playerNameInput.value.trim() || '名無し';
  const roleId = roleSelect.value;
  const role = roles.find(r => r.id === roleId);
  const p = {id: 'p'+Date.now()+Math.random().toString(36).slice(2,5), name, role, empathy:0, social:0, human:0};
  players.push(p);
  playerNameInput.value='';
  renderPlayers();
});

startGameBtn.addEventListener('click', ()=>{
  if(players.length < 2){ alert('最低2人必要です'); return; }
  setupDiv.classList.add('hidden');
  gameDiv.classList.remove('hidden');
  currentEventIndex = 0;
  playerTurnIndex = 0;
  showEvent();
  updateScores();
});

function showEvent(){
  if(currentEventIndex >= events.length){
    endGame(); return;
  }
  const e = events[currentEventIndex];
  eventTitle.textContent = e.title;
  eventDesc.textContent = e.desc;
  roundNum.textContent = currentEventIndex + 1;
  // reset choices for round
  choices = {};
  votes = {};
  players.forEach(p => votes[p.id]=0);
  playerTurnIndex = 0;
  highlightCurrentPlayer();
}

function highlightCurrentPlayer(){
  const p = players[playerTurnIndex];
  // show who should choose
  document.querySelector('#choiceArea h3').textContent = `あなたの選択 — 現在のプレイヤー: ${p.name}（${p.role.title}）`;
}

// choice handling
let selectedChoice = null;
choiceButtons.forEach(btn=>{
  btn.addEventListener('click', ()=>{
    // mark selected
    choiceButtons.forEach(b=>b.style.borderColor='#ccc');
    btn.style.borderColor='#1976d2';
    selectedChoice = btn.dataset.choice;
  });
});

submitChoiceBtn.addEventListener('click', ()=>{
  if(!selectedChoice){ alert('選択肢を選んでください'); return; }
  const player = players[playerTurnIndex];
  choices[player.id] = {choice:selectedChoice, reason: reasonInput.value.trim()};
  reasonInput.value='';
  selectedChoice = null;
  choiceButtons.forEach(b=>b.style.borderColor='#ccc');
  // advance turn
  if(playerTurnIndex + 1 < players.length){
    playerTurnIndex += 1;
    highlightCurrentPlayer();
  } else {
    // all chosen -> open vote
    openVote();
  }
});

function openVote(){
  voteList.innerHTML='';
  players.forEach(p=>{
    const d = document.createElement('div');
    const info = document.createElement('div');
    info.textContent = `${p.name}（${p.role.title}） 選択: ${choices[p.id]?.choice || '未選択'}`;
    const btn = document.createElement('button');
    btn.textContent = '+共感';
    btn.addEventListener('click', ()=>{
      votes[p.id] = (votes[p.id]||0)+1;
      p.empathy += 1;
      updateScores();
      btn.disabled = true;
    });
    d.appendChild(info);
    d.appendChild(btn);
    voteList.appendChild(d);
  });
  voteModal.classList.remove('hidden');
}

openVoteBtn.addEventListener('click', ()=>{
  openVote();
});
closeVoteBtn.addEventListener('click', ()=>{
  voteModal.classList.add('hidden');
  // apply simple scoring based on choices
  applyChoiceScoring();
  // reveal impact (random simple)
  applyRandomImpact();
  // next event after slight delay
  setTimeout(()=>{
    currentEventIndex += 1;
    showEvent();
    updateScores();
  }, 400);
});

function applyChoiceScoring(){
  // basic scoring mapping: A -> social +1, B -> human +1, C -> -1 human
  players.forEach(p=>{
    const c = choices[p.id]?.choice;
    if(c==='A'){ p.social += 1; }
    else if(c==='B'){ p.human += 1; }
    else if(c==='C'){ p.human -= 1; p.social -= 0; }
  });
}

function applyRandomImpact(){
  const impacts = [
    {text:'医学の進歩が報じられ、B選択が評価される', effect: (p)=>{ if(choices[p.id]?.choice==='B') p.human +=1 }},
    {text:'マスコミが偏見を煽り、社会圧力が高まる', effect: (p)=>{ if(choices[p.id]?.choice==='A') p.social +=1; if(choices[p.id]?.choice==='B') p.human -=1 }},
    {text:'裁判で国の責任が問われ、法的正義が注目される', effect: (p)=>{ if(p.role.id==='r6') p.human +=1; }}
  ];
  const pick = impacts[Math.floor(Math.random()*impacts.length)];
  // apply
  players.forEach(p=> pick.effect(p));
  // show as alert for now
  alert('影響カード: ' + pick.text);
}

function updateScores(){
  scoresDiv.innerHTML='';
  players.forEach(p=>{
    const s = document.createElement('div');
    s.textContent = `${p.name}: 共感 ${p.empathy} / 社会 ${p.social} / 人権 ${p.human}`;
    scoresDiv.appendChild(s);
  });
}

function endGame(){
  gameDiv.classList.add('hidden');
  endScreen.classList.remove('hidden');
  finalScores.innerHTML='';
  players.forEach(p=>{
    const d = document.createElement('div');
    const total = (p.empathy) + (p.human) + (p.social);
    d.textContent = `${p.name} — 共感:${p.empathy} 人権:${p.human} 社会:${p.social} 合計:${total}`;
    finalScores.appendChild(d);
  });
}

restartBtn.addEventListener('click', ()=>{
  location.reload();
});
