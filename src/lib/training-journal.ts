// @ts-nocheck
/* eslint-disable */
// Ported unchanged from the original Training Journal demo (vanilla JS, hash navigation).
import { hasCurrentAcceptance, journalSchema } from './journal-data';
import { buildGoalPlan, GOALS, phaseFor } from './goal-plan';
import { addCustomExercise, findExercise, readCustomExercises, searchExercises } from './exercise-catalog';
export function startTrainingJournal() {
  if (!hasCurrentAcceptance(localStorage)) return () => {};
  const listeners = new AbortController();
  const key = 'training-program-demo-browser-v1';
  let firstDay = '2026-11-30';
  let demoToday = '2026-12-07';
  const format = new Intl.DateTimeFormat('en-US', {weekday:'short', month:'short', day:'numeric', timeZone:'UTC'});
  const dateLabel = date => format.format(new Date(date + 'T12:00:00Z'));
  const dateOffset = (date, days) => new Date(Date.parse(date + 'T00:00:00Z') + days * 86400000).toISOString().slice(0,10);
  const main = document.querySelector('#main');
  const dialog = document.querySelector('#dialog');
  const nav = document.querySelector('#navigation');
  const notice = document.querySelector('#notice');
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let blocks = ['Foundation', 'Strength base', 'Power', 'Technique', 'Integration', 'Consolidation'];
  const library = {
    'Front squat': ['kg', ''],
    'Back squat': ['kg', ''],
    'Hang power clean': ['kg', ''],
    'Clean deadlift': ['kg', ''],
    'Split jerk': ['kg', ''],
    'Single-arm dumbbell row': ['lb', 'Weight per dumbbell · reps per side'],
    'Pull-up': ['', 'Bodyweight'],
    'Pike push-up': ['', 'Bodyweight']
  };
  const templates = [
    ['Clean & squat', [['Hang power clean', 3, 3, 35], ['Front squat', 3, 5, 45]]],
    ['Jerk & pull', [['Split jerk', 3, 3, 30], ['Clean deadlift', 3, 4, 55]]],
    ['Squat & upper body', [['Front squat', 3, 5, 40], ['Single-arm dumbbell row', 3, 8, 30]]]
  ];
  const blankSet = () => ({reps:null, load:null, done:false});
  function initialState() {
    const sessions = [];
    for (let week = 1; week <= 24; week++) {
      for (const [slot, [title, exercises]] of templates.entries()) {
        const plan = exercises.map(([name, sets, reps, load], i) => ({
          id:'p' + i, name, unit:library[name][0],
          target:{sets:week % 4 === 0 ? 2 : sets, reps, load:load + [0,2.5,5,-5][(week-1)%4]}
        }));
        const s = {
          id:`w${week}-${slot+1}`, week, title, date:dateOffset(firstDay, (week-1)*7+[0,2,5][slot]),
          plan, status:week===1?'Completed':'Planned', log:[]
        };
        if (week === 1) {
          s.log = plan.map(m => ({
            ...structuredClone(m),
            sets:Array.from({length:m.target.sets}, () => ({reps:m.target.reps, load:m.target.load, done:true})),
            note:m.name==='Single-arm dumbbell row'?'Kept the shoulder steady and paused briefly at the top.':''
          }));
        }
        sessions.push(s);
      }
    }
    return {version:1,sessions};
  }

  let state = initialState();
  let storageOK = true;
  let storageLocked = false;
  let hasExistingData = false;
  try {
    const raw = localStorage.getItem(key);
    hasExistingData = raw !== null;
    if (raw) {
      const saved = JSON.parse(raw);
      if (saved.program) journalSchema.parse(saved);
      else if (saved.version !== 1 || !Array.isArray(saved.sessions) || saved.sessions.length !== 72) throw Error('Unknown demo data');
      state = saved;
    }
  } catch {
    storageOK = false;
    storageLocked = true;
  }
  const customProgram = state.program;
  const totalWeeks = customProgram?.weeks ?? 24;
  const totalSessions = state.sessions.length;
  if (customProgram) {
    firstDay = customProgram.startDate;
    const now = new Date();
    demoToday = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
    blocks = Array.from({length:Math.ceil(totalWeeks/4)}, (_, i) => [...new Set(Array.from({length:Math.min(4,totalWeeks-i*4)},(_,j)=>phaseFor(i*4+j+1,totalWeeks)))].join(' / '));
    for (const name of Object.keys(library)) delete library[name];
    for (const s of state.sessions) for (const m of s.plan) library[m.name] = [m.unit, [/dumbbell/i.test(m.name) ? 'Weight per dumbbell' : '', /Single-arm|Single-leg|lunge|bound|Dead bug/i.test(m.name) ? 'Reps per side' : ''].filter(Boolean).join(' · ')];
    const kind = document.querySelector('#program-kind');
    if (kind) kind.textContent = GOALS[customProgram.goal].title;
    const brandNote = document.querySelector('.brand small');
    if (brandNote) brandNote.textContent = 'GOAL PLAN';
  }
  const endDate = dateOffset(firstDay, totalWeeks*7-1);
  let noticeTimer;
  let query = '';
  let searchTimer;
  let saveAnnouncementTimer;

  function paintStorage() {
    document.body.dataset.storage = storageOK ? 'ok' : 'error';
    document.querySelector('#storage-status').textContent = storageOK ? 'Saved in this browser' : 'Changes are temporary';
  }
  function save() {
    if (!hasCurrentAcceptance(localStorage)) {
      storageOK = false;
      storageLocked = true;
      paintStorage();
      return false;
    }
    if (!storageLocked) {
      try {
        localStorage.setItem(key, JSON.stringify(state));
        storageOK = true;
      } catch {
        storageOK = false;
      }
    }
    paintStorage();
    clearTimeout(saveAnnouncementTimer);
    saveAnnouncementTimer = setTimeout(() => {
      document.querySelector('#storage-status').textContent = storageOK ? 'Changes saved in this browser' : 'Browser storage is unavailable. Changes are temporary.';
    }, 650);
    return storageOK;
  }
  function tell(message) {
    notice.textContent = message;
    notice.classList.add('is-visible');
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => { notice.classList.remove('is-visible'); notice.textContent = ''; }, 3700);
  }
  function head(kicker, title, message = '') {
    return `<header class="page-head"><span class="kicker">${esc(kicker)}</span><h1>${esc(title)}</h1>${message ? `<p class="muted">${esc(message)}</p>` : ''}</header>`;
  }
  function status(s) {
    return `<span class="pill ${s.status==='Planned'?'neutral':''}">${s.status}</span>`;
  }
  function sessionList(sessions) {
    return sessions.map(s => `<div class="row"><div><p class="muted aside-label">${dateLabel(s.date)} · Week ${s.week}</p><a href="#session/${s.id}">${esc(s.title)}</a></div>${status(s)}</div>`).join('');
  }
  const byDate = (a,b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id, 'en', {numeric:true});
  const sorted = sessions => [...sessions].sort(byDate);
  const completed = () => state.sessions.filter(s => s.status === 'Completed');
  const blockOf = week => Math.ceil(week/4);
  const targetText = m => m.target ? `${m.target.sets} × ${m.target.reps}${m.target.load===null?'':` at ${m.target.load} ${m.unit}`}` : 'Added during training';
  const resultText = (s,m) => `${s.load===null?'':s.load + ' ' + m.unit + ' × '}${s.reps} reps`;
  function today() {
    const next = sorted(state.sessions.filter(s => s.status !== 'Completed' && (customProgram || s.date>=demoToday)))[0];
    const active = sorted(state.sessions.filter(s => s.status === 'In progress'));
    const week = next?.week ?? totalWeeks;
    const block = blockOf(week);
    const activity = sorted(state.sessions.filter(s => s.date >= demoToday && s.date < dateOffset(demoToday,7)));
    return head(`${customProgram ? 'YOUR CALENDAR' : 'DEMO CALENDAR'} · ${dateLabel(demoToday).toUpperCase()}`, 'Today', customProgram ? 'Your goal plan. Adjust the schedule around recovery and your other training.' : 'Try the Training Journal with fictional workouts.') +
      `<div class="home-grid"><section class="hero" aria-labelledby="next-title">
      <span class="kicker">${next?.date===demoToday ? 'TODAY’S WORKOUT' : 'NEXT WORKOUT'}</span>
      <h2 id="next-title">${next ? esc(next.title) : 'Program complete'}</h2>
      <p class="muted">${next ? `Week ${week} · ${dateLabel(next.date)} · ${blocks[block-1]}` : 'Open your demo history to see what you recorded.'}</p>
      <a class="button" href="${next ? '#session/'+next.id : '#history'}">${next ? next.status==='In progress'?'Resume workout':'Open workout' : 'View history'} <span aria-hidden="true">→</span></a>
      ${next ? `<div class="hero-meta">${next.plan.map(m=>esc(m.name)).join(' · ')}</div>` : ''}</section>
      <section class="panel stack"><div class="section-head"><h2>This week</h2><a href="#program/${week}">Full program</a></div>
      <div>${sessionList(activity) || '<p class="muted">No workouts scheduled this week.</p>'}</div></section></div>
      ${active.some(s=>s.id!==next?.id) ? `<section class="panel section-gap stack"><h2>In progress</h2><div>${sessionList(active.filter(s=>s.id!==next?.id))}</div></section>` : ''}
      <section class="panel section-gap stack"><div class="section-head"><div><span class="kicker">${totalWeeks}-WEEK ${customProgram ? esc(GOALS[customProgram.goal].title.toUpperCase()) : 'STRENGTH PROGRAM'}</span><h2>${completed().length} of ${totalSessions} sessions completed</h2></div><a class="button secondary" href="#program/${week}">Browse program</a></div>
      <progress class="progress" max="${totalSessions}" value="${completed().length}" aria-label="Program completion"></progress></section>`;
  }
  function program(week) {
    const block = blockOf(week);
    const cards = blocks.map((name, i) => {
      const start = i*4+1;
      const count = completed().filter(s=>blockOf(s.week)===i+1).length;
      const blockTotal = state.sessions.filter(s=>blockOf(s.week)===i+1).length;
      return `<a class="block-link" href="#program/${start}" ${i+1===block?'aria-current="true"':''}><span class="kicker">BLOCK ${i+1}</span><strong>${name}</strong><small>Weeks ${start}–${Math.min(start+3,totalWeeks)} · ${count}/${blockTotal} done</small></a>`;
    }).join('');
    const weeks = Array.from({length:4},(_,i)=>(block-1)*4+i+1).filter(w=>w<=totalWeeks);
    return head('TRAINING PLAN', `${totalWeeks}-week program`, customProgram ? GOALS[customProgram.goal].summary : 'Six blocks of four weeks. Open a session to change its date or preview a movement swap.') +
      (customProgram ? `<p class="fitness-warning">${esc(GOALS[customProgram.goal].advice)} Start with comfortable loads and 2–3 repetitions in reserve. Warm up first. Rest 2–3 minutes for compound lifts and jumps; 1–2 for accessories. Increase weight only after controlled sets with 2–3 reps left. Do not load jumps. Every fourth week and the final week use two sets. No guaranteed outcome.</p><p class="muted section-gap">Week ${week} · ${phaseFor(week,totalWeeks)}${week%4===0 || week===totalWeeks ? ' · Lower volume' : ''}</p>` : '') +
      `<nav class="block-grid" aria-label="Training blocks">${cards}</nav>
      <section class="section-gap stack"><div class="section-head"><h2>${blocks[block-1]}</h2><div class="week-nav" aria-label="Weeks">${weeks.map(w=>`<a class="button ${w===week?'active':''}" href="#program/${w}" ${w===week?'aria-current="page"':''}>Week ${w}</a>`).join('')}</div></div>
      ${sorted(state.sessions.filter(s=>s.week===week)).map(s=>`<article class="panel session-card"><div class="section-head"><div><p class="muted aside-label">${dateLabel(s.date)}</p><h3>${esc(s.title)}</h3></div>${status(s)}</div><p>${s.plan.map(m=>esc(m.name)).join(' · ')}</p><div class="actions"><a class="button secondary" href="#session/${s.id}">${s.status==='Completed'?'Review workout':'Open session'}</a></div></article>`).join('')}</section>`;
  }
  function historyResults(list) {
    const needle = query.trim().toLowerCase();
    const matches = sorted(list).reverse().filter(s => [s.title, ...s.log.map(m=>m.name)].some(name=>name.toLowerCase().includes(needle)));
    return sessionList(matches) || '<p class="muted">No matching workouts.</p>';
  }
  function announceHistory(list) {
    const needle = query.trim().toLowerCase();
    const count = list.filter(s => [s.title, ...s.log.map(m=>m.name)].some(name=>name.toLowerCase().includes(needle))).length;
    const summary = document.querySelector('#history-summary');
    if (summary) summary.textContent = `${count} matching ${count === 1 ? 'workout' : 'workouts'}.`;
  }
  function historySessions(block, week) {
    return completed().filter(s=>(!block || blockOf(s.week)===block) && (!week || s.week===week));
  }
  function history(block = 0, week = 0) {
    const list = historySessions(block, week);
    const weeks = Array.from({length:4},(_,i)=>(block-1)*4+i+1).filter(w=>w<=totalWeeks);
    return head('TRAINING RECORDS', 'History', 'Search by movement or session name to find exact sets and notes.') +
      `<section class="panel stack"><div class="section-head"><h2>${block ? blocks[block-1] : 'Completed sessions'}</h2><span class="pill">${list.length} ${list.length===1?'workout':'workouts'}</span></div>
      <div class="history-filters"><label>Training block<select id="history-block"><option value="0">All blocks</option>${blocks.map((name,i)=>`<option value="${i+1}" ${block===i+1?'selected':''}>${name}</option>`).join('')}</select></label>
      ${block ? `<label>Week<select id="history-week"><option value="0">All weeks</option>${weeks.map(w=>`<option value="${w}" ${week===w?'selected':''}>Week ${w}</option>`).join('')}</select></label>` : ''}</div>
      <label>Search<input type="search" id="history-search" value="${esc(query)}" placeholder="e.g. dumbbell row"></label>
      <p id="history-summary" role="status" aria-live="polite" aria-atomic="true"></p><div id="history-results">${historyResults(list)}</div></section>
      <div class="actions section-gap"><button type="button" class="secondary" data-action="reset">${customProgram ? 'Reset plan workouts' : 'Reset demo data'}</button></div>`;
  }
  function lastSet(s,m,i) {
    const prior = sorted(completed().filter(p=>p.id!==s.id && byDate(p,s)<0 && p.log.some(x=>x.name===m.name && x.sets.some(y=>y.done)))).at(-1);
    if (!prior) return '—';
    const exercise = prior.log.find(x=>x.name===m.name && x.sets.some(y=>y.done));
    const set = exercise.sets[i];
    return set?.done ? `<a href="#session/${prior.id}">${esc(resultText(set,exercise))}</a>` : '—';
  }
  function editor(s,m) {
    return `<section class="panel stack" data-movement="${m.id}"><div><h2>${esc(m.name)}</h2><p class="muted aside-label">Target · ${esc(targetText(m))}${library[m.name]?.[1] ? ' · '+esc(library[m.name][1]) : ''}</p></div>
      <div class="set-grid"><div class="set-line head" aria-hidden="true"><span>Set</span><span>${m.unit?'Weight ('+m.unit+')':'Weight'}</span><span>Reps</span><span>Done</span></div>
      ${m.sets.map((set,i)=>`<div class="set-line" data-set="${i}"><span class="set-number">${i+1}</span>
      ${m.unit ? `<label class="set-field" for="${s.id}-${m.id}-${i}-load">Weight (${esc(m.unit)})<input id="${s.id}-${m.id}-${i}-load" type="number" min="0" max="2000" step="any" inputmode="decimal" data-field="load" value="${esc(set.load)}" aria-label="${esc(m.name)} set ${i+1} weight in ${m.unit}"></label>` : '<span class="muted">—</span>'}
      <label class="set-field" for="${s.id}-${m.id}-${i}-reps"><span data-required-label>Reps${set.done?' (required)':''}</span><input id="${s.id}-${m.id}-${i}-reps" type="number" min="1" max="1000" step="1" inputmode="numeric" data-field="reps" value="${esc(set.reps)}" ${set.done?'required':''} aria-label="${esc(m.name)} set ${i+1} reps"></label>
      <button type="button" class="${set.done?'set-counted':''}" data-action="done" aria-pressed="${set.done}" aria-label="${esc(m.name)} set ${i+1} done">${set.done?'✓':'○'}</button>
      <span class="set-ref">Last time · ${lastSet(s,m,i)}</span></div>`).join('')}</div>
      <button type="button" class="secondary" data-action="add-set">+ Add set</button>
      <label>Movement note<textarea data-field="note" placeholder="e.g. Pause briefly at the top">${esc(m.note)}</textarea></label></section>`;
  }
  function session(s, editing) {
    if (!s) return head('TRAINING JOURNAL','Session unavailable') + '<a href="#program/2">Open program</a>';
    const back = s.status==='Completed' ? `#history/${blockOf(s.week)}/${s.week}` : `#program/${s.week}`;
    const title = `<a class="back" href="${back}">← ${s.status==='Completed'?'History':'Program'}</a>` +
      head(`BLOCK ${blockOf(s.week)} · WEEK ${s.week} · ${dateLabel(s.date).toUpperCase()}`,s.title);
    if (s.status==='Planned') {
      const canPlan = customProgram || s.date >= demoToday;
      return title + `<div class="stack editor"><section class="panel stack"><div class="section-head"><h2>Planned movements</h2>${status(s)}</div>
        <div>${s.plan.map(m=>`<div class="row"><div><h3>${esc(m.name)}</h3><p class="muted">${esc(targetText(m))}</p></div>${canPlan?`<button type="button" data-action="swap" data-plan="${m.id}">Swap</button>`:''}</div>`).join('')}</div>
        <div class="actions"><button type="button" class="primary" data-action="start">Start workout</button>${canPlan?'<button type="button" class="secondary" data-action="move">Move session</button>':''}</div></section></div>`;
    }
    if (s.status==='Completed' && !editing) {
      return title + `<div class="stack editor"><div class="section-head">${status(s)}<a class="button" href="#edit/${s.id}">Edit recorded results</a></div>
        ${s.log.map(m=>`<section class="panel stack"><h2>${esc(m.name)}</h2><p class="muted">Planned · ${esc(targetText(m))}</p><div class="review-list">
        ${m.sets.map((set,i)=>`<div class="row"><span>Set ${i+1}</span><strong>${set.done?esc(resultText(set,m)):'Not recorded'}</strong></div>`).join('')}</div>
        ${m.note?`<div><h3>Movement note</h3><p class="note">${esc(m.note)}</p></div>`:''}</section>`).join('')}</div>`;
    }
    return title + `<div class="stack editor"><div class="section-head">${status(s)}<button type="button" class="secondary" data-action="add-movement">+ Add movement</button></div>
      ${s.log.map(m=>editor(s,m)).join('')}<div class="actions">
      <button type="button" class="primary" data-action="finish">${editing?'Save corrections':'Finish workout'}</button>
      ${editing?'':'<button type="button" class="secondary" data-action="save-exit">Save and exit</button>'}</div>
      <p class="muted aside-label">Mark each completed set as done. Your entries save as you type.</p></div>`;
  }

  let recordQuery = '';
  let recordChoice = null;
  function recordList() {
    const items = searchExercises(recordQuery, readCustomExercises(localStorage));
    return items.length ? `<ul class="record-list">${items.map(e => `<li><button type="button" class="secondary" data-record-pick="${esc(e.name)}" aria-pressed="${recordChoice?.name===e.name}">${esc(e.name)}${e.barPath?' <small>Bar path</small>':''}</button></li>`).join('')}</ul>` : '<p class="muted">No matching exercise. Add it as a custom exercise below.</p>';
  }
  function record() {
    const chosen = recordChoice ? `<p><strong>Selected:</strong> ${esc(recordChoice.name)}${recordChoice.barPath?' · bar path review planned for this lift':''}</p>` : '<p class="muted">No exercise selected yet.</p>';
    return head('RECORD YOUR WORKOUT','Record a set','Choose an exercise to film. Filming, stick figure and rep counting are not available yet.') +
      `<section class="stack section-gap" aria-labelledby="pick-title"><h2 id="pick-title">Choose an exercise</h2>
      <label for="record-search">Search exercises</label><input id="record-search" type="search" autocomplete="off" value="${esc(recordQuery)}">
      <div id="record-results">${recordList()}</div>
      <form id="record-custom" class="stack"><label for="record-custom-name">Or add your own exercise</label>
      <input id="record-custom-name" maxlength="80" autocomplete="off"><p class="field-error" id="record-custom-error" role="alert"></p>
      <button type="submit" class="secondary">Add custom exercise</button></form>
      <div id="record-choice" role="status">${chosen}</div>
      <button type="button" class="primary" disabled>Start camera — coming next</button>
      <p class="muted aside-label">When filming arrives, rep counts and bar paths will be estimates and a training aid, not medical or safety advice.</p></section>`;
  }
  function route() {
    const [view,id,weekId] = location.hash.substring(1).split('/');
    const block = Math.max(0,Math.min(blocks.length,parseInt(id,10)||0));
    const week = parseInt(weekId,10);
    return {view,id,block,historyWeek:block && blockOf(week)===block ? week : 0,s:state.sessions.find(s=>s.id===id)};
  }
  function render(focus = false) {
    const {view,id,block,historyWeek,s} = route();
    const selected = view==='record' ? 'record' : view==='history' || s?.status==='Completed' ? 'history' : view==='program' || s?.status==='Planned' ? 'program' : 'today';
    nav.innerHTML = [['today','Today'],[customProgram?'program/1':'program/2','Program'],['history','History'],['record','Record']].map(([href,label])=>`<a href="#${href}" ${href.split('/')[0]===selected?'aria-current="page"':''}>${label}</a>`).join('');
    if (view==='session' || view==='edit') main.innerHTML = session(s,view==='edit' && s?.status==='Completed');
    else if (view==='program') main.innerHTML = program(Math.max(1,Math.min(totalWeeks,parseInt(id,10)||(customProgram?1:2))));
    else if (view==='history') main.innerHTML = history(block,historyWeek);
    else if (view==='record') main.innerHTML = record();
    else main.innerHTML = today();
    const title = main.querySelector('h1')?.textContent || 'My log';
    document.title = `Training Journal · ${title}`;
    if (view === 'history') announceHistory(historySessions(block,historyWeek));
    if (focus) {
      window.scrollTo(0,0);
      main.focus({preventScroll:true});
    }
  }
  function changeSession(locationHash, message) {
    const stored = save();
    if (location.hash===locationHash) render(); else location.hash=locationHash;
    if (message) tell(stored ? message : 'Browser storage is unavailable. Your edits are temporary.');
  }

  function formDialog(title, body, submitLabel, onSubmit) {
    const opener = document.activeElement;
    const openerAction = opener?.dataset?.action;
    const openerMovement = opener?.closest('[data-movement]')?.dataset.movement;
    dialog.onclose = () => {
      const target = opener?.isConnected ? opener : openerMovement
        ? main.querySelector(`[data-movement="${openerMovement}"] [data-action="${openerAction}"]`)
        : main.querySelector(`[data-action="${openerAction}"]`);
      if (target) target.focus(); else main.focus({preventScroll:true});
    };
    dialog.innerHTML = `<form novalidate class="stack"><h2 id="dialog-title">${title}</h2>${body}
      <p id="dialog-error" class="error" role="alert" data-error hidden></p>
      <div class="actions"><button type="submit" class="primary">${submitLabel}</button><button type="button" class="secondary" data-cancel>Cancel</button></div></form>`;
    const form = dialog.querySelector('form');
    const error = form.querySelector('[data-error]');
    form.querySelector('[data-cancel]').onclick = () => dialog.close();
    form.onsubmit = event => {
      event.preventDefault();
      const invalid = form.querySelector('input:invalid, select:invalid');
      if (invalid) {
        invalid.setAttribute('aria-invalid', 'true');
        invalid.setAttribute('aria-describedby', 'dialog-error');
        error.textContent = invalid.validationMessage;
        error.hidden = false;
        invalid.focus();
        return;
      }
      const issue = onSubmit(new FormData(form));
      if (issue) {
        error.textContent = issue;
        error.hidden = false;
        const field = form.querySelector('input, select');
        field?.setAttribute('aria-invalid', 'true');
        field?.setAttribute('aria-describedby', 'dialog-error');
        field?.focus();
      }
    };
    form.addEventListener('input', event => {
      event.target.removeAttribute('aria-invalid');
      event.target.removeAttribute('aria-describedby');
      error.hidden = true;
    });
    dialog.showModal();
    return form;
  }

  function addMovement(s) {
    const names = Object.keys(library);
    formDialog('Add movement', `<label>Exercise library<select name="movement">
      ${names.map(name=>`<option>${esc(name)}</option>`).join('')}</select></label>
      <label>Or enter a custom name<input name="custom" maxlength="80" placeholder="Custom movement (optional)"></label>
      <p class="muted">Adds one blank set to this workout. A custom movement uses kg.</p>`,
    'Add to workout', fields => {
      const custom = fields.get('custom').trim();
      const name = custom || fields.get('movement');
      const unit = custom ? 'kg' : library[name][0];
      const id = 'extra-' + (s.log.length+1);
      s.log.push({id,name,unit,target:null,sets:[blankSet()],note:''});
      dialog.close();
      changeSession(location.hash, 'Movement added to this workout.');
      main.querySelector(`[data-movement="${id}"] input`).focus();
    });
  }

  function moveSession(s) {
    const form = formDialog('Move session', `<p>${esc(s.title)} is scheduled for <strong>${dateLabel(s.date)}</strong>.</p>
      <label>New date (required)<input type="date" name="date" required value="${s.date}" min="${customProgram ? firstDay : demoToday}" max="${endDate}"></label>
      <p class="muted" id="move-preview" aria-live="polite"></p>`, 'Move this session', fields => {
      const nextDate = fields.get('date');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(nextDate) || nextDate<(customProgram?firstDay:demoToday) || nextDate>endDate) return customProgram ? 'Choose a date within your plan calendar.' : 'Choose a date within the remaining demo calendar.';
      s.date = nextDate;
      dialog.close();
      changeSession(location.hash, 'Session moved to ' + dateLabel(nextDate) + '.');
    });
    const paint = () => {
      const date = form.elements.date.value;
      const count = state.sessions.filter(other=>other.id!==s.id && other.date===date).length;
      form.querySelector('#move-preview').textContent = date && form.elements.date.validity.valid ?
        `${dateLabel(s.date)} → ${dateLabel(date)}. This session stays in Week ${s.week}. Other sessions keep their dates.${count ? ` There ${count===1?'is one other session':'are '+count+' other sessions'} on the new date.` : ''}` : 'Choose a new date to preview the move.';
      form.querySelector('[type=submit]').disabled = !date || date===s.date || !form.elements.date.validity.valid;
    };
    form.addEventListener('input',paint);
    paint();
  }

  function swapMovement(s, original) {
    if (!original) return;
    const originalName = original.name;
    const isJump = name => /jump|bound/i.test(name);
    const choices = (customProgram ? [...new Set(state.sessions.flatMap(s=>s.plan.map(m=>m.name)))].filter(name=>isJump(name)===isJump(originalName)) : Object.keys(library)).filter(name=>name!==originalName);
    const preferred = choices.find(name=>!s.plan.some(m=>m.name===name));
    const getAffected = (scope, replacement) => sorted(state.sessions.filter(candidate =>
      candidate.status==='Planned' && (customProgram || candidate.date>=demoToday) &&
      (candidate.id===s.id || scope==='future' && byDate(candidate,s)>0) &&
      candidate.plan.some(m=>m.name===originalName) && !candidate.plan.some(m=>m.name===replacement)
    ));
    const form = formDialog('Swap movement', `<p>Replace <strong>${esc(originalName)}</strong> with</p>
      <label>Replacement<select name="replacement">${choices.map(name=>`<option${name===preferred?' selected':''}>${esc(name)}</option>`).join('')}</select></label>
      <fieldset><legend>Apply to</legend><label><input type="radio" name="scope" value="one" checked> This session</label>
      <label><input type="radio" name="scope" value="future"> This and later planned sessions</label></fieldset>
      <p class="muted">Sets and reps carry over. Enter a new weight when you train.</p>
      <div id="swap-preview" aria-live="polite"></div>`, 'Apply swap', fields => {
      const replacement = fields.get('replacement');
      const affected = getAffected(fields.get('scope'), replacement);
      if (!affected.some(candidate=>candidate.id===s.id)) return 'Choose a movement that is not already in this session.';
      for (const candidate of affected) {
        for (const movement of candidate.plan.filter(m=>m.name===originalName)) {
          movement.name = replacement;
          movement.unit = library[replacement][0];
          movement.target.load = null;
        }
      }
      dialog.close();
      changeSession(location.hash, `Updated ${affected.length} ${affected.length===1?'session':'sessions'}.`);
    });
    const paint = () => {
      const fields = new FormData(form);
      const affected = getAffected(fields.get('scope'),fields.get('replacement'));
      const canApply = affected.some(candidate=>candidate.id===s.id);
      form.elements.replacement.setAttribute('aria-invalid', String(!canApply));
      form.elements.replacement.setAttribute('aria-describedby', 'swap-preview');
      form.querySelector('#swap-preview').innerHTML = canApply ?
        `<strong>${affected.length} ${affected.length===1?'session':'sessions'} will change</strong>
        <ul class="affected">${affected.map(candidate=>`<li>${dateLabel(candidate.date)} · Week ${candidate.week} · ${esc(candidate.title)}</li>`).join('')}</ul>
        <p class="muted aside-label">Includes planned sessions with ${esc(originalName)} that do not already have the replacement.</p>` :
        '<p class="error">That movement is already in this session.</p>';
      form.querySelector('[type=submit]').disabled = !canApply;
    };
    form.addEventListener('change',paint);
    paint();
  }

  function showFieldError(input) {
    const row = input.closest('[data-set]');
    if (!row) return;
    let error = row.querySelector('[data-field-error]');
    if (!error) {
      error = document.createElement('p');
      error.className = 'error field-error';
      error.dataset.fieldError = '';
      error.id = `${input.id}-error`;
      error.setAttribute('role', 'alert');
      row.append(error);
    }
    error.textContent = input.validity.valueMissing ? 'Enter reps before marking this set as done.' : input.validationMessage;
    input.setAttribute('aria-invalid', 'true');
    input.setAttribute('aria-describedby', error.id);
    input.focus();
  }
  function reportInvalid() {
    const invalid = main.querySelector('input:invalid');
    if (invalid) showFieldError(invalid);
    return !!invalid;
  }

  function resetDemo() {
    formDialog(customProgram ? 'Reset this plan?' : 'Reset this demo?', customProgram ? '<p>This deletes all recorded results and date or movement edits in this plan. Export a backup from Your data first if you want to keep them.</p>' : '<p>This restores the sample program and removes your demo edits from this browser.</p>', customProgram ? 'Reset plan' : 'Reset demo', () => {
      state = customProgram ? buildGoalPlan(customProgram) : initialState();
      storageLocked = false;
      query = '';
      dialog.close();
      changeSession('#today', 'Sample program restored.');
    });
  }

  main.addEventListener('click', event => {
    const pick = event.target.closest('[data-record-pick]');
    if (pick) {
      const name = pick.dataset.recordPick;
      recordChoice = findExercise(name) || {name, barPath:false};
      main.querySelectorAll('[data-record-pick]').forEach(b => b.setAttribute('aria-pressed', String(b === pick)));
      main.querySelector('#record-choice').innerHTML = `<p><strong>Selected:</strong> ${esc(name)}${recordChoice.barPath?' · bar path review planned for this lift':''}</p>`;
      return;
    }
    const button = event.target.closest('[data-action]');
    if (!button) return;
    const action = button.dataset.action;
    const {s, view} = route();
    if (action==='reset') {
      resetDemo();
      return;
    }
    if (!s) return;
    if (action==='start' && s.status==='Planned') {
      s.status = 'In progress';
      s.log = s.plan.map(m=>({...structuredClone(m),sets:Array.from({length:m.target.sets},blankSet),note:''}));
      changeSession('#session/'+s.id);
      main.querySelector('h2')?.setAttribute('tabindex','-1');
      main.querySelector('h2')?.focus();
      return;
    }
    if (s.status==='Planned' && (customProgram || s.date>=demoToday)) {
      if (action==='move') moveSession(s);
      if (action==='swap') swapMovement(s,s.plan.find(m=>m.id===button.dataset.plan));
      return;
    }
    if (!(s.status==='In progress' || s.status==='Completed' && view==='edit')) return;
    const card = button.closest('[data-movement]');
    const movement = s.log.find(m=>m.id===card?.dataset.movement);
    const row = button.closest('[data-set]');
    const set = movement?.sets[Number(row?.dataset.set)];
    if (action==='done' && set) {
      if (!set.done) {
        const repsInput = row.querySelector('[data-field="reps"]');
        repsInput.required = true;
        const invalid = row.querySelector('input:invalid');
        if (invalid) {
          showFieldError(invalid);
          repsInput.required = false;
          return;
        }
      }
      set.done = !set.done;
      row.querySelector('[data-field="reps"]').required = set.done;
      row.querySelector('[data-required-label]').textContent = set.done ? 'Reps (required)' : 'Reps';
      button.textContent = set.done?'✓':'○';
      button.setAttribute('aria-pressed',String(set.done));
      button.classList.toggle('set-counted',set.done);
      save();
      tell(set.done ? 'Set marked done.' : 'Set marked not done.');
    }
    if (action==='add-set' && movement && !reportInvalid()) {
      movement.sets.push(blankSet());
      save();
      card.outerHTML = editor(s,movement);
      main.querySelector(`[data-movement="${movement.id}"] [data-set="${movement.sets.length-1}"] [data-field="reps"]`).focus();
    }
    if (action==='add-movement' && !reportInvalid()) addMovement(s);
    if (action==='save-exit' && !reportInvalid()) changeSession('#today','Workout saved in this browser.');
    if (action==='finish' && !reportInvalid()) {
      if (!s.log.some(m=>m.sets.some(set=>set.done))) {
        tell('Mark at least one set as done before finishing.');
        return;
      }
      if (s.status==='In progress' && s.log.some(m=>m.sets.some(set=>!set.done && (set.reps!==null || set.load!==null)))) {
        formDialog('Finish this workout?', '<p>Some entries are still unmarked. You can finish now or go back and mark those sets as done. Unmarked entries stay available in Edit recorded results.</p>', 'Finish workout', () => {
          dialog.close();
          s.status = 'Completed';
          changeSession('#session/'+s.id,customProgram ? 'Workout saved to history.' : 'Workout saved to demo history.');
        });
        return;
      }
      s.status = 'Completed';
      changeSession('#session/'+s.id,view==='edit'?'Corrections saved.':customProgram?'Workout saved to history.':'Workout saved to demo history.');
    }
  }, {signal:listeners.signal});

  main.addEventListener('input', event => {
    const element = event.target;
    const {s,block,historyWeek} = route();
    if (element.id==='history-search') {
      query = element.value;
      const list = historySessions(block,historyWeek);
      document.querySelector('#history-results').innerHTML = historyResults(list);
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => announceHistory(list), 300);
      return;
    }
    if (element.validity?.valid) {
      element.removeAttribute('aria-invalid');
      element.removeAttribute('aria-describedby');
      element.closest('[data-set]')?.querySelector('[data-field-error]')?.remove();
    }
    const field = element.dataset.field;
    if (!field || !s) return;
    const movement = s.log.find(m=>m.id===element.closest('[data-movement]')?.dataset.movement);
    if (!movement) return;
    if (field==='note') movement.note = element.value;
    else {
      if (!element.validity.valid) return;
      const set = movement.sets[Number(element.closest('[data-set]').dataset.set)];
      set[field] = element.value===''?null:element.valueAsNumber;
    }
    save();
  }, {signal:listeners.signal});
  main.addEventListener('input', event => {
    if (event.target.id !== 'record-search') return;
    recordQuery = event.target.value;
    main.querySelector('#record-results').innerHTML = recordList();
  }, {signal:listeners.signal});
  main.addEventListener('submit', event => {
    if (event.target.id !== 'record-custom') return;
    event.preventDefault();
    const input = main.querySelector('#record-custom-name');
    const error = main.querySelector('#record-custom-error');
    try {
      if (!hasCurrentAcceptance(localStorage)) throw new Error('Accept the current notice before saving.');
      addCustomExercise(localStorage, input.value);
      const name = input.value.trim().replace(/\s+/g,' ');
      recordChoice = findExercise(name) || {name, barPath:false};
      input.value = ''; input.removeAttribute('aria-invalid'); error.textContent = '';
      recordQuery = '';
      render();
      tell('Exercise added and selected.');
    } catch (e) {
      input.setAttribute('aria-invalid','true');
      error.textContent = 'Enter an exercise name of 1 to 80 characters.';
      input.focus();
    }
  }, {signal:listeners.signal});
  main.addEventListener('change', event => {
    if (event.target.id==='history-block') location.hash = '#history/' + event.target.value;
    if (event.target.id==='history-week') location.hash = '#history/' + route().block + '/' + event.target.value;
  }, {signal:listeners.signal});

  window.addEventListener('hashchange', () => {
    if (dialog.open) dialog.close();
    render(true);
  }, {signal:listeners.signal});
  // Merely opening a journal must never rewrite existing training records.
  if (!hasExistingData && !storageLocked) save(); else paintStorage();
  render();
  return () => {
    listeners.abort();
    clearTimeout(noticeTimer);
    clearTimeout(searchTimer);
    clearTimeout(saveAnnouncementTimer);
    if (dialog.open) dialog.close();
    delete document.body.dataset.storage;
  };
}
