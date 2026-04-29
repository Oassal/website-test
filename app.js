let questions = [];


const totalEl = document.getElementById('total');
const currentEl = document.getElementById('current');
const questionEl = document.getElementById('question');
const choicesEl = document.getElementById('choices');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const submitBtn = document.getElementById('submitBtn');
const resultEl = document.getElementById('result');
const adminToggle = document.getElementById('adminToggle');
const adminPanel = document.getElementById('adminPanel');
const adminForm = document.getElementById('adminForm');
const adminQuestion = document.getElementById('adminQuestion');
const adminChoices = document.getElementById('adminChoices');
const adminAnswer = document.getElementById('adminAnswer');
const adminSave = document.getElementById('adminSave');
const adminNew = document.getElementById('adminNew');
const adminList = document.getElementById('adminList');
const adminExport = document.getElementById('adminExport');
const adminImport = document.getElementById('adminImport');
const adminImportBtn = document.getElementById('adminImportBtn');
const optShuffleQuestions = document.getElementById('optShuffleQuestions');
const optShuffleChoices = document.getElementById('optShuffleChoices');
const restartBtn = document.getElementById('restartBtn');

let current = 0;
let answers = [];
let questionsToUse = [];
let editingIndex = -1;

function loadQuestions(){
  try{
    const raw = localStorage.getItem('qcm_questions');
    if(raw) return JSON.parse(raw);
  }catch(e){console.error('load error',e)}
  return [
    {question: "What is the capital of France?", choices:["Berlin","London","Paris","Rome"], answer:2},
    {question: "Which language runs in the browser?", choices:["Python","Java","C#","JavaScript"], answer:3},
    {question: "2 + 2 * 2 = ?", choices:["6","8","4","2"], answer:0}
  ];
}

function saveQuestions(){
  localStorage.setItem('qcm_questions', JSON.stringify(questions));
}

function renderQuestion() {
  const q = questionsToUse[current];
  totalEl.textContent = questionsToUse.length;
  currentEl.textContent = current + 1;
  questionEl.textContent = q.question;
  choicesEl.innerHTML = '';
  q.choices.forEach((c, i) => {
    const li = document.createElement('li');
    const id = `q${current}_c${i}`;
    li.innerHTML = `<label for="${id}"><input type="radio" name="choice" id="${id}" value="${i}" ${answers[current]===i? 'checked' : ''}>${c}</label>`;
    li.addEventListener('click', ()=> { document.getElementById(id).checked = true; });
    choicesEl.appendChild(li);
  });
  prevBtn.disabled = current === 0;
  if (current === questionsToUse.length - 1) {
    nextBtn.style.display = 'none';
    submitBtn.style.display = '';
  } else {
    nextBtn.style.display = '';
    submitBtn.style.display = 'none';
  }
}

function saveAnswer() {
  const checked = document.querySelector('input[name="choice"]:checked');
  if (checked) answers[current] = Number(checked.value);
}

prevBtn.addEventListener('click', ()=>{
  saveAnswer();
  if (current>0) current--;
  renderQuestion();
});

nextBtn.addEventListener('click', ()=>{
  saveAnswer();
  if (current < questions.length -1) current++;
  renderQuestion();
});

submitBtn.addEventListener('click', ()=>{
  saveAnswer();
  showResults();
});

function showResults(){
  let score = 0;
  const list = document.createElement('div');
  questionsToUse.forEach((q, i) => {
    const your = answers[i];
    const isCorrect = your === q.answer;
    if (isCorrect) score++;
    const row = document.createElement('div');
    row.innerHTML = `<strong>Q${i+1}.</strong> ${q.question} <br> Your answer: <span class="${isCorrect? 'correct':'wrong'}">${your==null? 'No answer' : q.choices[your]}</span> — Correct: <strong>${q.choices[q.answer]}</strong>`;
    row.style.marginTop = '8px';
    list.appendChild(row);
  });
  const pct = Math.round((score / questionsToUse.length) * 100);
  resultEl.innerHTML = `<h2>Result: ${score} / ${questionsToUse.length} (${pct}%)</h2>`;
  resultEl.appendChild(list);
  resultEl.style.display = '';
  document.querySelector('.controls').style.display = 'none';
}

// initialize
document.addEventListener('DOMContentLoaded', ()=>{
  // load saved questions (or defaults)
  questions = loadQuestions();
  renderAdminList();
  startQuiz();
  // admin toggle
  adminToggle.addEventListener('click', ()=>{
    adminPanel.style.display = adminPanel.style.display === 'none' ? '' : 'none';
  });
  adminNew.addEventListener('click', ()=>{ editingIndex = -1; adminForm.reset(); adminImport.value = ''; });
  adminSave.addEventListener('click', (e)=>{
    e.preventDefault();
    const qText = adminQuestion.value.trim();
    const choices = adminChoices.value.split(',').map(s=>s.trim()).filter(Boolean);
    const ans = Number(adminAnswer.value);
    if(!qText || choices.length<2 || isNaN(ans) || ans<0 || ans>=choices.length){ alert('Please provide valid data'); return; }
    const item = {question: qText, choices, answer: ans};
    if(editingIndex>=0){ questions[editingIndex] = item; } else { questions.push(item); }
    saveQuestions(); renderAdminList(); startQuiz(); adminForm.reset(); editingIndex=-1;
  });
  adminList.addEventListener('click', (ev)=>{
    const li = ev.target.closest('li'); if(!li) return;
    const idx = Number(li.dataset.idx);
    if(ev.target.classList.contains('edit')){
      editingIndex = idx; const it = questions[idx]; adminQuestion.value = it.question; adminChoices.value = it.choices.join(', '); adminAnswer.value = it.answer;
    } else if(ev.target.classList.contains('del')){
      if(!confirm('Delete question?')) return; questions.splice(idx,1); saveQuestions(); renderAdminList(); startQuiz();
    }
  });
  adminExport.addEventListener('click', ()=>{ adminImport.value = JSON.stringify(questions, null, 2); });
  adminImportBtn.addEventListener('click', ()=>{
    try{ const parsed = JSON.parse(adminImport.value); if(Array.isArray(parsed)){ questions = parsed; saveQuestions(); renderAdminList(); startQuiz(); adminImport.value=''; } else alert('Invalid JSON'); }
    catch(e){alert('Invalid JSON')}
  });
  restartBtn.addEventListener('click', ()=> startQuiz());
});

function renderAdminList(){
  adminList.innerHTML = '';
  questions.forEach((q,i)=>{
    const li = document.createElement('li'); li.dataset.idx = i;
    li.innerHTML = `<span>${i+1}. ${q.question}</span><div><button class="edit btn">Edit</button><button class="del btn">Delete</button></div>`;
    adminList.appendChild(li);
  });
}

function shuffle(a){
  for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
}

function startQuiz(){
  // prepare questionsToUse as deep copy
  questionsToUse = questions.map(q=>({question:q.question, choices: q.choices.slice(), answer: q.answer}));
  if(optShuffleQuestions.checked) shuffle(questionsToUse);
  if(optShuffleChoices.checked){
    questionsToUse.forEach(q=>{
      const original = q.choices.slice(); const mapping = original.map((c,idx)=>({c,idx}));
      shuffle(mapping);
      q.choices = mapping.map(m=>m.c);
      q.answer = mapping.findIndex(m=>m.idx===q.answer);
    });
  }
  answers = new Array(questionsToUse.length).fill(null);
  current = 0; resultEl.style.display = 'none'; document.querySelector('.controls').style.display = '';
  renderQuestion();
}
