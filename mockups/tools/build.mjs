// Writes the mockups: node mockups/tools/build.mjs mockups/app
// Every page in mockups/app and mockups/index.html comes from this file; edit here, not there.
import { writeFileSync } from 'node:fs';
const out = process.argv[2];
const M = { a: '.-', b: '-...', c: '-.-.', d: '-..', e: '.', f: '..-.', g: '--.', h: '....', i: '..', j: '.---', k: '-.-', l: '.-..', m: '--', n: '-.', o: '---', p: '.--.', q: '--.-', r: '.-.', s: '...', t: '-', u: '..-', v: '...-', w: '.--', x: '-..-', y: '-.--', z: '--..', 0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-', 5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.', '.': '.-.-.-', ',': '--..--', '?': '..--..', '/': '-..-.' };
const code = (c) => `<span class="code">${[...M[c]].map((s) => `<i class="${s === '.' ? 'dit' : 'dah'}"></i>`).join('')}</span>`;
const lessons = [['Telegraph Boy', 'tean', 41, 96], ['Wichita Lineman', 'teanois14', 58, 93], ['Lend Me Your Ears', 'ois14rhd25', 64, 91], ['Radio Relay', '14rhd25luc', 37, 84], ['Communication Breakdown', '25lucmw36?'], ['New Paragraph', 'mw36?fy'], ['Persistence Prevails', '36?fypg79/'], ['Lake Erie Swing', 'pg79/bv'], ['Final Countdown', 'bvkj80'], ['Graduation', 'kj80xqz']];
const courses = [['Beginner', 'telegraph_boy', 'Learn each symbol separately.', 'Finished · 3 h 20 min'], ['Intermediate', 'telegraph_lesson', 'Learn symbols by first listening to morse and then to voice.', 'Lesson 4 of 10 · 38 min this week'], ['Advanced', 'marine_field_telegraph', 'Learn symbols by listening only to morse.', 'Not started'], ['Sending Practice', 'sending_practice', 'Send the group you received.', 'Lesson 2 of 10 · 12 min this week']];
const week = [['Mon', 10], ['Tue', 12], ['Wed', 10], ['Thu', 15], ['Fri', 10], ['Sat', 11], ['Sun', 6]];
const I = {
  logo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 19v-7.2a7.5 7.5 0 0 1 15 0V19h-4.2v-6.2h1.4v-1a4.7 4.7 0 0 0-9.4 0v1h1.4V19z" fill="currentColor"/></svg>',
  play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l12-7z" fill="currentColor"/></svg>',
  stop: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6h12v12H6z" fill="currentColor"/></svg>',
  practice: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 14v-3a8 8 0 0 1 16 0v3M4 14h3v6H4zM17 14h3v6h-3z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
  lessons: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 6h14M5 12h14M5 18h9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  progress: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20V11M12 20V4M19 20v-6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  settings: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9M17 7h3M4 17h3M11 17h9" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><circle cx="15" cy="7" r="2" fill="none" stroke="currentColor" stroke-width="1.8"/><circle cx="9" cy="17" r="2" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
  back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
};
const css = `:root{--shell:#57514a;--shell2:#474039;--paper:#efeae0;--paper2:#e3dccf;--ink:#2a2622;--mute:#695f54;--line:#cfc6b6;--onshell:#efeae0;--onshell2:#d3cabb;--focus:#2a2622}
*{box-sizing:border-box;margin:0}html{-webkit-text-size-adjust:100%}
body{min-height:100dvh;display:flex;flex-direction:column;font:16px/1.45 "Libre Franklin",system-ui,sans-serif;background:var(--shell);color:var(--ink)}
::selection{background:var(--ink);color:var(--paper)}
a{color:inherit;text-decoration:none}button{font:inherit;cursor:pointer;border:0;color:inherit}svg{width:24px;height:24px;flex:none}
.num{font-variant-numeric:tabular-nums lining-nums}
:focus-visible{outline:3px solid var(--focus);outline-offset:2px}.top :focus-visible,.shell :focus-visible{outline-color:var(--onshell)}
.top{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px;color:var(--onshell);width:100%;max-width:520px;margin:0 auto}
.brand{display:flex;align-items:center;gap:8px;font-weight:600;font-size:18px}.brand svg{width:26px;height:26px}
.top a.who{font-size:14px;color:var(--onshell2);padding:10px 0}
.top h1{font-size:18px;font-weight:600;display:flex;align-items:center;gap:6px}.top h1 a{display:grid;place-items:center;width:44px;height:44px;margin:-10px 0 -10px -12px}
main{flex:1;width:100%;max-width:520px;margin:0 auto;padding:0 8px 16px;display:flex;flex-direction:column;gap:8px}
.sheet{background:var(--paper);border-radius:4px;overflow:hidden;box-shadow:0 1px 2px rgba(20,16,12,.35),0 6px 14px -8px rgba(20,16,12,.5)}
.photo{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;filter:sepia(.55) saturate(.55) contrast(.8) brightness(1.12);background:#b9b0a1}
.pad{padding:16px}
.serif{font-family:"Old Standard TT",Georgia,serif}
.kicker{font-size:14px;color:var(--mute)}
.lesson{display:grid;grid-template-columns:auto 1fr;column-gap:14px;align-items:center}
.lesson .n{font:400 56px/1 "Old Standard TT",Georgia,serif;min-width:34px;text-align:center}
.lesson h2{font-size:22px;line-height:1.2;font-weight:600}
.chars{display:grid;grid-template-columns:repeat(5,1fr);gap:14px 4px;margin-top:16px}
.chars div{display:grid;justify-items:center;gap:5px;min-width:22px}.chars b{font:700 20px/1 "Old Standard TT",Georgia,serif;text-transform:uppercase}
.code{display:flex;gap:2px;align-items:center;height:5px}.dit{width:4px;height:4px;border-radius:50%;background:var(--mute)}.dah{width:10px;height:4px;border-radius:2px;background:var(--mute)}
.go{display:flex;align-items:center;gap:14px;margin-top:18px}
.play{width:72px;height:72px;border-radius:50%;background:var(--ink);color:var(--paper);display:grid;place-items:center;box-shadow:0 2px 3px rgba(20,16,12,.3),0 8px 14px -8px rgba(20,16,12,.6)}.play svg{width:34px;height:34px}
.go p{font-weight:600;font-size:18px}.go small{display:block;font-weight:400;font-size:14px;color:var(--mute)}
.links{display:flex;gap:8px;margin-top:16px}
.btn{flex:1;min-height:48px;display:grid;place-items:center;border:1.5px solid var(--ink);border-radius:4px;font-weight:600;font-size:15px;background:transparent}
h3{font-size:15px;font-weight:600;display:flex;justify-content:space-between;align-items:baseline}h3 span{font-weight:400;color:var(--mute)}
.meter{margin-top:10px;height:10px;border-radius:2px;background:var(--paper2);box-shadow:inset 0 0 0 1px var(--line)}.meter i{display:block;height:100%;border-radius:2px;background:var(--ink)}
.facts{display:grid;grid-template-columns:repeat(3,1fr);margin-top:18px;padding-top:14px;border-top:1px solid var(--line)}
.facts b{display:block;font:400 38px/1 "Old Standard TT",Georgia,serif}.facts span{font-size:13px;color:var(--mute)}
.week{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;margin-top:12px;text-align:center;font-size:12px;color:var(--mute)}
.week b{display:block;height:38px;line-height:38px;border-radius:2px;background:#6f665b;color:var(--paper);font-weight:600;font-size:14px;margin-bottom:4px}
.week .part b{background:transparent;box-shadow:inset 0 0 0 1.5px #6f665b;color:var(--ink)}.week .none b{background:var(--paper2);color:var(--mute);font-weight:400}
.course h2{font:400 32px/1.15 "Libre Franklin",sans-serif;color:var(--mute);padding:10px 12px 8px}
.course p{padding:10px 12px 2px;color:var(--mute);font-size:15px}.course .state{padding:0 12px 12px;color:var(--ink);font-weight:600;font-size:14px}
.rows a{display:grid;grid-template-columns:44px 1fr auto;column-gap:12px;align-items:center;padding:10px 14px 10px 10px;border-bottom:1px solid var(--line);min-height:64px}
.rows a:last-child{border:0}.rows .n{font:400 36px/1 "Old Standard TT",Georgia,serif;text-align:center}
.rows strong{display:block;font-size:17px;font-weight:500;line-height:1.25}.rows em{font-style:normal;font-size:14px;color:var(--mute);letter-spacing:.14em;text-transform:uppercase}
.rows .st{text-align:right;font-size:13px;color:var(--mute);line-height:1.3}.rows .st b{display:block;color:var(--ink);font-size:14px}
.rows [aria-current]{background:var(--paper2)}.rows [aria-current] strong{font-weight:700}
.now{position:sticky;bottom:57px;z-index:2;background:var(--paper);box-shadow:0 -1px 0 var(--line),0 -8px 16px -8px rgba(20,16,12,.5);width:100%;max-width:520px;margin:0 auto}
.now .in{display:grid;grid-template-columns:44px 1fr auto;column-gap:12px;align-items:center;padding:10px 14px 10px 10px}
.now .n{font:400 36px/1 "Old Standard TT",Georgia,serif;text-align:center}.now strong{display:block;font-size:17px;line-height:1.25}.now span{font-size:14px;color:var(--mute)}
.now button{width:52px;height:52px;border-radius:50%;background:var(--ink);color:var(--paper);display:grid;place-items:center}
.now .meter{margin:0;border-radius:0;height:4px;box-shadow:none}.now .meter i{border-radius:0}
.cal{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin-top:12px}.cal i{aspect-ratio:1;border-radius:2px;background:#6f665b}.cal .p{background:transparent;box-shadow:inset 0 0 0 1.5px #6f665b}.cal .o{background:var(--paper2)}.cal .f{background:transparent;box-shadow:inset 0 0 0 1px var(--line)}
.dow{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin-top:12px;font-size:12px;color:var(--mute);text-align:center}.dow+.cal{margin-top:4px}
.grid40{display:grid;grid-template-columns:repeat(8,1fr);gap:4px;margin-top:12px}
.grid40 div{aspect-ratio:1;border-radius:2px;display:grid;place-items:center;font:700 19px/1 "Old Standard TT",Georgia,serif;text-transform:uppercase}
.a0{box-shadow:inset 0 0 0 1px var(--line);color:#8b8175}.a1{background:#d6cdbd}.a2{background:#a99e8e}.a3{background:#6f665b;color:var(--paper)}.a4{background:var(--ink);color:var(--paper)}
.key{display:flex;gap:14px;flex-wrap:wrap;margin-top:12px;font-size:13px;color:var(--mute)}.key span{display:flex;align-items:center;gap:6px}.key i{width:14px;height:14px;border-radius:2px}
.notes{margin-top:12px;display:grid;gap:10px;font-size:15px}.notes p{padding-top:10px;border-top:1px solid var(--line)}.notes time{display:block;font-size:13px;color:var(--mute)}
.tabs{position:sticky;bottom:0;z-index:3;background:var(--shell2);color:var(--onshell2);display:grid;grid-template-columns:repeat(4,1fr);padding:4px 8px calc(4px + env(safe-area-inset-bottom))}
.tabs a{display:grid;justify-items:center;gap:1px;padding:5px 0;min-height:49px;font-size:12px;border-radius:4px}.tabs [aria-current]{color:var(--onshell);font-weight:600;background:rgba(239,234,224,.12)}.tabs :focus-visible{outline-color:var(--onshell)}
.sample{font-size:12px;text-align:center;color:var(--onshell2);padding:6px 0}
.form label,.lbl{display:block;font-weight:600;font-size:15px;margin-top:16px}
.form input,.form select,.set input[type=number],.set select{width:100%;height:48px;border:1.5px solid var(--ink);border-radius:4px;background:#f8f5ee;padding:0 12px;font:inherit;color:var(--ink)}
.hint{font-size:13px;color:var(--mute);margin-top:4px}
.btn.solid{background:var(--ink);color:var(--paper);width:100%;margin-top:20px;min-height:52px;font-size:16px}
.form h2,.title{font-size:24px;line-height:1.2;font-weight:600}.form>p,.lead{color:var(--mute);margin-top:6px;font-size:15px}
.alt{margin-top:18px;padding-top:14px;border-top:1px solid var(--line);font-size:15px}.alt a,.tl{font-weight:600;text-decoration:underline;text-underline-offset:3px}
.note{font-size:15px}.note b{display:block;font-size:16px}
.boxes{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;margin-top:10px;max-width:360px}
.boxes span{aspect-ratio:1;border-radius:2px;display:grid;place-items:center;font:700 30px/1 "Old Standard TT",Georgia,serif;text-transform:uppercase;box-shadow:inset 0 0 0 1.5px var(--ink);background:#f8f5ee}
.boxes .cur{box-shadow:inset 0 0 0 3px var(--ink)}.boxes .ok{background:#6f665b;color:var(--paper);box-shadow:none}.boxes .bad{background:transparent;box-shadow:inset 0 0 0 1.5px var(--ink);text-decoration:line-through;text-decoration-thickness:2px;color:var(--mute)}
.under{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;max-width:360px;text-align:center;font-size:13px;color:var(--mute);margin-top:4px}.under b{color:var(--ink);font:700 18px/1.2 "Old Standard TT",Georgia,serif;text-transform:uppercase}
.step{display:flex;justify-content:space-between;align-items:baseline;font-size:14px;color:var(--mute)}
.set{display:grid;grid-template-columns:1fr 156px;gap:2px 16px;align-items:center;padding:14px 0;border-top:1px solid var(--line)}.set:first-of-type{border:0;padding-top:8px}
.set label{font-weight:600;font-size:15px}.set small{grid-column:1;font-size:13px;color:var(--mute);line-height:1.4}.set>:nth-child(2){grid-row:span 2}
.set input[type=range]{width:100%;accent-color:var(--ink);height:32px}.set output{display:block;text-align:right;font-size:14px}
.list a{display:flex;justify-content:space-between;align-items:center;min-height:52px;border-top:1px solid var(--line);font-weight:600;font-size:15px}.list a:first-child{border:0}.list span{font-weight:400;color:var(--mute);font-size:14px}
table{width:100%;border-collapse:collapse;font-size:15px;margin-top:8px}th{text-align:left;font-size:13px;font-weight:600;color:var(--mute);padding:8px 8px 8px 0;border-bottom:1.5px solid var(--ink)}td{padding:12px 8px 12px 0;border-bottom:1px solid var(--line)}td:last-child,th:last-child{text-align:right;padding-right:0}
.scroll{overflow-x:auto}.link{margin-top:12px;padding:10px 12px;background:#f8f5ee;box-shadow:inset 0 0 0 1px var(--line);border-radius:4px;font-size:14px;overflow-wrap:anywhere}
.big{font:400 64px/1 "Old Standard TT",Georgia,serif;margin-top:6px}
@media(min-width:760px){
main.sign,main.join{max-width:960px}main.copy,main.session{max-width:640px;display:flex;flex-direction:column}
main.settings>.sheet{grid-column:span 3}main.admin>.people{grid-column:span 4}main.admin>.invite{grid-column:span 2}
.hero .form{justify-content:flex-start}
}
.wide{display:none}
.hero .go{margin-top:20px}
.notes.short p:nth-child(n+3){display:none}
@media(min-width:760px){
body:before{content:"";position:fixed;z-index:3;top:0;left:0;right:0;height:60px;background:var(--shell2);box-shadow:0 1px 0 rgba(20,16,12,.35)}
.top{position:sticky;top:0;z-index:4;height:60px;max-width:1200px;padding:0 24px}
.tabs{position:fixed;top:0;bottom:auto;left:50%;transform:translateX(-50%);z-index:5;background:transparent;display:flex;gap:4px;padding:8px 0}
.tabs a{display:flex;align-items:center;gap:8px;padding:0 14px;min-height:44px;font-size:15px}.tabs svg{width:20px;height:20px}
main{max-width:1200px;padding:20px 24px 24px;display:grid;gap:16px;align-items:start;align-content:start;grid-template-columns:repeat(6,minmax(0,1fr))}
main>*{grid-column:span 6}
.pad{padding:20px}
.now{max-width:1152px;bottom:0;border-radius:4px 4px 0 0;overflow:hidden}
main.practice{align-items:stretch}
.hero{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr)}
.hero .photo{aspect-ratio:auto;height:100%;min-height:340px;object-position:12% center}
main.courses{align-items:stretch}
.hero .pad{padding:24px;display:flex;flex-direction:column;justify-content:center}
.practice .today,.practice .weekly{grid-column:span 3}
.week b{height:56px;line-height:56px;font-size:16px}
.notes.short p:nth-child(n+3){display:block}
main.courses .course,main.progress>.sheet{grid-column:span 3}
main.progress>.lately{grid-column:span 6}
}
@media(min-width:760px) and (max-width:1099px){.tabs{left:auto;right:16px;transform:none}.top a.who{display:none}}
@media(min-width:1100px){
.hero{grid-template-columns:minmax(0,1.45fr) minmax(0,1fr)}
.hero .photo{min-height:440px;object-position:center}
.practice .week b{height:92px;line-height:92px;font-size:18px}
.hero .pad{padding:32px}
.hero .lesson .n{font-size:76px}.hero .lesson h2{font-size:30px}.hero .kicker{font-size:15px}
.hero .chars b{font-size:23px}.hero .play{width:88px;height:88px}.hero .play svg{width:40px;height:40px}.hero .go p{font-size:20px}
.practice .today,.practice .weekly,.practice .lately,main.progress>.sheet,main.progress>.lately{grid-column:span 2}
.notes.short p:nth-child(n+3){display:none}
main.courses{grid-template-columns:repeat(4,minmax(0,1fr))}main.courses .course{grid-column:span 1}main.courses>.sample{grid-column:1/-1}
.course h2{font-size:26px}
main.lessons .side{display:grid;gap:16px;grid-column:span 2;position:sticky;top:80px}
main.lessons .rows{grid-column:span 4}
.now{display:none}
.player{display:grid;grid-template-columns:auto 1fr auto;column-gap:14px;align-items:center}
.player .n{font:400 56px/1 "Old Standard TT",Georgia,serif}.player strong{display:block;font-size:19px;line-height:1.25}.player span span{font-size:14px;color:var(--mute)}
.player button{width:64px;height:64px;border-radius:50%;background:var(--ink);color:var(--paper);display:grid;place-items:center}
.player .meter,.player h3{grid-column:1/-1}.player h3{margin-top:18px}
}
`;
const tabs = (cur) => `<nav class="tabs" aria-label="Main">${[['Practice', 'home.html', I.practice], ['Lessons', 'courses.html', I.lessons], ['Progress', 'progress.html', I.progress], ['Settings', '#', I.settings]].map(([t, h, i]) => `<a href="${h}"${t === cur ? ' aria-current="page"' : ''}>${i}<span>${t}</span></a>`).join('')}</nav>`;
const page = (title, cur, top, body, extra = '', nav = tabs(cur)) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#57514a"><title>${title} — ZeroBeat mockup</title><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Libre+Franklin:wght@400;500;600;700&family=Old+Standard+TT:wght@400;700&display=swap" rel="stylesheet"><link rel="stylesheet" href="app.css"></head><body><header class="top">${top}</header><main class="${title.toLowerCase().split(' ')[0]}">${body}<p class="sample">Sample data</p></main>${extra}${nav}</body></html>`;
const brand = `<a class="brand" href="home.html">${I.logo}ZeroBeat</a><a class="who" href="#">ana_k</a>`;
const weekRow = `<div class="week" aria-label="Minutes this week">${week.map(([d, m], i) => `<div${i === 6 ? ' class="part"' : ''}><b class="num">${m}</b>${d}</div>`).join('')}</div>`;
const notes = `<p><time>Today</time>6 minutes of Radio Relay. 4 more to reach today’s goal.</p>
<p><time>Saturday</time>Copy mode on Radio Relay: 84%, up from 77%. C was missed most, usually heard as K.</p>
<p><time>18 December</time>Lend Me Your Ears passed 90% in Copy mode.</p>
<p><time>14 December</time>Ten days in a row.</p>`;
const cur = lessons[3];

writeFileSync(`${out}/app.css`, css);
writeFileSync(`${out}/home.html`, page('Practice', 'Practice', brand, `
<section class="sheet hero"><img class="photo" src="img/telegraph_lesson.png" alt="Two men at a table: one in headphones writes down what he hears, the other watches.">
<div class="pad"><p class="kicker">Intermediate · Lesson 4 of 10</p>
<div class="lesson"><span class="n num">4</span><h2>${cur[0]}</h2></div>
<div class="chars" role="img" aria-label="Characters in this lesson: ${[...cur[1]].join(' ')}">${[...cur[1]].map((c) => `<div><b>${c}</b>${code(c)}</div>`).join('')}</div>
<div class="go"><button class="play" aria-label="Play lesson 4">${I.play}</button><p>Play<small class="num">15 wpm, spaced at 5 · 701 Hz</small></p></div>
<div class="links"><a class="btn" href="#">Copy mode</a><a class="btn" href="lessons.html">Change lesson</a></div></div></section>
<section class="sheet pad today"><h3>Today <span class="num">6 of 10 minutes</span></h3>
<div class="meter" role="img" aria-label="6 of 10 minutes practised today"><i style="width:60%"></i></div>
<div class="facts"><div><b class="num">12</b><span>day streak</span></div><div><b class="num">19</b><span>longest</span></div><div><b class="num">22</b><span>of 40 characters</span></div></div></section>
<section class="sheet pad weekly"><h3>This week <span class="num">74 minutes</span></h3>${weekRow}</section>
<section class="sheet pad lately"><h3>Lately</h3><div class="notes short">${notes}</div></section>`));

writeFileSync(`${out}/courses.html`, page('Courses', 'Lessons', brand, courses.map(([t, img, sum, st], i) => `<a class="sheet course" href="lessons.html"><h2>${t}</h2><img class="photo" src="img/${img}.png" alt=""${i > 1 ? ' loading="lazy"' : ''}><p>${sum}</p><p class="state num">${st}</p></a>`).join('')));

writeFileSync(`${out}/lessons.html`, page('Lessons · Intermediate', 'Lessons', `<h1><a href="courses.html" aria-label="Back to courses">${I.back}</a>Intermediate</h1><a class="who" href="#">ana_k</a>`,
`<div class="side wide"><section class="sheet course"><img class="photo" src="img/telegraph_lesson.png" alt=""><p>Learn symbols by first listening to morse and then to voice.</p><p class="state num">Lesson 4 of 10 · 38 min this week</p></section>
<section class="sheet pad player"><span class="n num">4</span><span><strong>${cur[0]}</strong><span class="num">Playing · 2:14</span></span><button aria-label="Stop">${I.stop}</button><h3>Today <span class="num">8 of 10 minutes</span></h3><div class="meter" role="img" aria-label="8 of 10 minutes practised today"><i style="width:80%"></i></div></section></div><nav class="sheet rows" aria-label="Lessons">${lessons.map(([t, ch, min, acc], i) => `<a href="#"${i === 3 ? ' aria-current="true"' : ''}><span class="n num">${i + 1}</span><span><strong>${t}</strong><em>${ch}</em></span><span class="st num">${min ? `<b>${min} min</b>Copy ${acc}%` : 'Not started'}</span></a>`).join('')}</nav>`,
`<div class="now"><div class="meter" role="img" aria-label="8 of 10 minutes practised today"><i style="width:80%"></i></div><div class="in"><span class="n num">4</span><span><strong>${cur[0]}</strong><span class="num">Playing · 2:14 · 8 of 10 minutes today</span></span><button aria-label="Stop">${I.stop}</button></div></div>`));

const cal = 'ddddodd ddddddd dodpddd ddddddd ddddddp'.split(' ').join('');
const acc = { t: 4, e: 4, a: 4, n: 4, o: 4, i: 4, s: 3, 1: 4, 4: 3, r: 3, h: 3, d: 2, 2: 3, 5: 3, l: 2, u: 2, c: 1, m: 2, w: 1, 3: 1, 6: 1, '?': 1 };
const all = 'teanois14rhd25lucmw36?fypg79/bvkj80xqz.,'.split('');
writeFileSync(`${out}/progress.html`, page('Progress', 'Progress', brand, `
<section class="sheet pad"><h3>Streak <span class="num">longest 19 days</span></h3>
<div class="facts" style="margin-top:6px;border:0;padding-top:6px"><div><b class="num">12</b><span>day streak</span></div><div><b class="num">31</b><span>days practised</span></div><div><b class="num">6 h 05</b><span>in all</span></div></div>
<div class="dow" aria-hidden="true"><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span><span>S</span></div>
<div class="cal" role="img" aria-label="The last five weeks: 32 days met the goal, 2 were part done, 2 were missed.">${[...cal].map((c) => `<i class="${c === 'd' ? '' : c}"></i>`).join('')}</div>
<div class="key"><span><i style="background:#6f665b"></i>Goal met</span><span><i style="box-shadow:inset 0 0 0 1.5px #6f665b"></i>Some practice</span><span><i style="background:var(--paper2)"></i>None</span></div></section>
<section class="sheet pad"><h3>Characters <span class="num">22 of 40 heard</span></h3>
<div class="grid40" role="img" aria-label="Copy accuracy for each of the 40 characters">${all.map((c) => `<div class="a${acc[c] ?? 0}">${c}</div>`).join('')}</div>
<div class="key"><span><i class="a4"></i>95% and up</span><span><i class="a3"></i>85%</span><span><i class="a2"></i>70%</span><span><i class="a1"></i>Under 70%</span><span><i class="a0"></i>Not yet</span></div></section>
<section class="sheet pad lately"><h3>Lately</h3><div class="notes">${notes}</div></section>`));


const pub = `<a class="brand" href="signin.html">${I.logo}ZeroBeat</a>`;
writeFileSync(`${out}/signin.html`, page('Sign in', '', pub, `<section class="sheet hero"><img class="photo" src="img/telegraph_boy.png" alt="A telegraph messenger in a cap working a key.">
<form class="pad form"><h2>Sign in</h2><p>Learn Morse code by ear, a few minutes a day.</p>
<label for="u">Username</label><input id="u" autocomplete="username" value="ana_k">
<label for="p">Password</label><input id="p" type="password" autocomplete="current-password" value="correcthorse">
<button class="btn solid" type="button">Sign in</button>
<p class="alt">No account? <a href="visitor.html">Try a lesson without one</a>. Nothing is recorded until you sign in. Accounts are by invitation.</p>
<p class="hint">Forgot your password? Ask whoever invited you for a reset link.</p></form></section>`, '', ''));
writeFileSync(`${out}/join.html`, page('Join', '', pub, `<section class="sheet hero"><img class="photo" src="img/telegraph_boy.png" alt="">
<form class="pad form"><h2>Make your account</h2><p>You were invited to ZeroBeat. This link works once and expires on 2 January.</p>
<label for="u">Username</label><input id="u" autocomplete="username" value="">
<p class="hint">2 to 30 letters, digits, dots, dashes or underscores. No email is asked for.</p>
<label for="p">Password</label><input id="p" type="password" autocomplete="new-password">
<p class="hint">At least 10 characters.</p>
<label for="g">Daily goal</label><select id="g"><option>5 minutes</option><option selected>10 minutes</option><option>15 minutes</option><option>20 minutes</option></select>
<button class="btn solid" type="button">Make account</button></form></section>`, '', ''));
const vnav = `<nav class="tabs" aria-label="Main" style="grid-template-columns:repeat(3,1fr)"><a href="visitor.html" aria-current="page">${I.practice}<span>Practice</span></a><a href="courses.html">${I.lessons}<span>Lessons</span></a><a href="signin.html">${I.settings}<span>Sign in</span></a></nav>`;
writeFileSync(`${out}/visitor.html`, page('Practice as a visitor', 'Practice', `<a class="brand" href="visitor.html">${I.logo}ZeroBeat</a><a class="who" href="signin.html">Sign in</a>`, `
<section class="sheet hero"><img class="photo" src="img/telegraph_boy.png" alt="A telegraph messenger in a cap working a key.">
<div class="pad"><p class="kicker">Beginner · Lesson 1 of 10</p>
<div class="lesson"><span class="n num">1</span><h2>Telegraph Boy</h2></div>
<div class="chars" role="img" aria-label="Characters in this lesson: t e a n">${[...'tean'].map((c) => `<div><b>${c}</b>${code(c)}</div>`).join('')}</div>
<div class="go"><button class="play" aria-label="Play lesson 1">${I.play}</button><p>Play<small class="num">15 wpm, spaced at 5 · 701 Hz</small></p></div>
<div class="links"><a class="btn" href="#">Copy mode</a><a class="btn" href="courses.html">Change lesson</a></div></div></section>
<section class="sheet pad note"><b>This practice is not being recorded.</b>With an account ZeroBeat keeps your minutes, your streak and how well you copy each character. <a class="tl" href="signin.html">Sign in</a>, or ask for an invitation.</section>`, '', vnav));
writeFileSync(`${out}/copy.html`, page('Copy mode', 'Practice', `<h1><a href="home.html" aria-label="Back to Practice">${I.back}</a>Copy mode</h1><a class="who" href="#">ana_k</a>`, `
<section class="sheet pad"><p class="step"><span>4 · Radio Relay</span><span class="num">Group 7 of 20</span></p>
<div class="meter" role="img" aria-label="6 of 20 groups done"><i style="width:30%"></i></div>
<p class="lbl" id="q">Type what you hear</p>
<div class="boxes" role="textbox" aria-labelledby="q"><span>R</span><span>4</span><span class="cur"></span><span></span><span></span></div>
<div class="links"><button class="btn">Hear it again</button><button class="btn">Skip</button></div>
<p class="hint">Typing starts as soon as the group has played. Space or Enter sends it early.</p></section>
<section class="sheet pad"><h3>Last group <span>4 of 5</span></h3>
<div class="boxes" role="img" aria-label="You typed 1 H C 2 D. It was 1 H K 2 D. The third character was wrong."><span class="ok">1</span><span class="ok">H</span><span class="bad">K</span><span class="ok">2</span><span class="ok">D</span></div>
<div class="under" aria-hidden="true"><span></span><span></span><span>was <b>C</b></span><span></span><span></span></div></section>
<section class="sheet pad"><h3>So far <span class="num">26 of 30 characters · 87%</span></h3><p class="hint">Missed: C twice, L, U.</p></section>`));
writeFileSync(`${out}/summary.html`, page('Session summary', 'Practice', brand, `
<section class="sheet pad"><p class="kicker">Intermediate · 4 · Radio Relay</p><p class="big num">12 min</p>
<p class="lead" style="color:var(--ink);font-size:17px">That is today’s goal, and 13 days in a row.</p>
<div class="facts"><div><b class="num">18</b><span>minutes today</span></div><div><b class="num">13</b><span>day streak</span></div><div><b class="num">49</b><span>min on this lesson</span></div></div></section>
<section class="sheet pad"><h3>Copy mode <span class="num">20 groups</span></h3><p class="big num">88%</p>
<p class="lead">Up from 84% on Saturday.</p>
<div class="notes"><p><time>Missed most</time>C, 4 of 9 times, usually typed as K.</p><p><time>Never missed</time>1, 4, R, H.</p></div></section>
<div class="links" style="margin:4px 0"><a class="btn solid" style="margin:0" href="home.html">Done</a></div><div class="links" style="margin:0"><a class="btn" style="border-color:var(--onshell);color:var(--onshell)" href="lessons.html">Play again</a></div>`));
const set = (id, label, help, control) => `<div class="set"><label for="${id}">${label}</label>${control}<small>${help}</small></div>`;
writeFileSync(`${out}/settings.html`, page('Settings', 'Settings', brand, `
<section class="sheet pad"><h3>Sound</h3>
${set('wpm', 'Words per minute', 'Start with the speed you want to reach. Resist lowering it if you cannot copy every character.', '<input id="wpm" type="number" inputmode="numeric" min="5" max="40" value="15">')}
${set('fw', 'Farnsworth speed', 'Spacing between characters. Start at 5 to 7 and raise it until it equals the speed above.', '<input id="fw" type="number" inputmode="numeric" min="5" max="40" value="5">')}
${set('gs', 'Group size', 'Lessons are usually taught at 5 characters a group. Lower it if 5 is too many to hold.', '<input id="gs" type="number" inputmode="numeric" min="1" max="10" value="5">')}
${set('hz', 'Tone frequency', 'Usually 700 to 800 hertz. Change it if characters are hard to tell apart.', '<div><input id="hz" type="range" min="400" max="1000" value="701"><output for="hz" class="num">701 Hz</output></div>')}
${set('nz', 'Noise', 'A noise floor under the code, closer to a real band.', '<div><input id="nz" type="range" min="0" max="100" value="0"><output for="nz" class="num">Off</output></div>')}
<div class="links"><button class="btn">Play a sample</button></div></section>
<section class="sheet pad"><h3>Practice</h3>
${set('goal', 'Daily goal', 'A day counts toward your streak when you reach this.', '<select id="goal"><option>5 minutes</option><option selected>10 minutes</option><option>15 minutes</option><option>20 minutes</option></select>')}
${set('tz', 'Time zone', 'Decides when your day ends. You are asked before it changes when you travel.', '<select id="tz"><option>Europe/Sofia</option></select>')}
<h3 style="margin-top:22px">Account <span>ana_k</span></h3>
<nav class="list" aria-label="Account" style="margin-top:6px"><a href="#">Change password</a><a href="#">Export my practice <span>CSV</span></a><a href="#">Delete my account</a><a href="#">Sign out</a></nav>
<p class="hint" style="margin-top:14px">Voice acting by E3OF26S on voicebunny.com.</p></section>`));
writeFileSync(`${out}/admin.html`, page('Admin', '', `<a class="brand" href="home.html">${I.logo}ZeroBeat</a><a class="who" href="#">Admin · diman</a>`, `
<section class="sheet pad"><h3>Usage <span>last 7 days</span></h3><div class="facts" style="border:0;margin-top:4px;padding-top:6px;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:14px 0"><div><b class="num">5</b><span>of 7 people practised</span></div><div><b class="num">6 h 12</b><span>listened</span></div><div><b class="num">412</b><span>Copy mode groups</span></div><div><b class="num">3</b><span>streaks over 7 days</span></div></div></section>
<section class="sheet pad people"><h3>People <span>7</span></h3><div class="scroll"><table><thead><tr><th>Username</th><th>Last practised</th><th>Streak</th><th>Lesson</th><th>In all</th></tr></thead><tbody class="num">
${[['ana_k', 'Today', '12', '4', '6 h 05'], ['w4kbr', 'Today', '31', '9', '22 h 40'], ['mira', 'Yesterday', '4', '2', '1 h 15'], ['jonas.h', 'Yesterday', '8', '6', '9 h 02'], ['pete', '3 days ago', '0', '3', '2 h 48'], ['diman', '5 days ago', '0', '10', '14 h 30'], ['luca', 'Never', '0', '1', '0']].map((r) => `<tr>${r.map((c, i) => `<td>${i ? c : `<a class="tl" href="#">${c}</a>`}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>
<section class="sheet pad invite"><h3>Invite somebody</h3><p class="hint">A link that works once and expires in 7 days. No email is sent: pass it on yourself.</p><button class="btn solid" style="margin-top:14px">Make an invite link</button>
<p class="lbl">Open invites <span style="font-weight:400;color:var(--mute)">1</span></p><p class="link">zerobeat.diman.dev/join/k3Xw…9fQa<br><span style="color:var(--mute)">expires 2 January · <a class="tl" href="#">Copy</a> · <a class="tl" href="#">Withdraw</a></span></p></section>`, '', ''));
writeFileSync(`${out}/../index.html`, `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ZeroBeat mockups</title>
<style>*{box-sizing:border-box;margin:0}body{font:16px/1.5 system-ui,sans-serif;background:#e9e6df;color:#1d1b18;padding:24px 20px 64px}h1{font-size:24px;line-height:1.2}header p{max-width:62ch;margin-top:6px;color:#4a4640}
.row{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:36px 28px;margin-top:28px}h2{font-size:17px}.row p{font-size:14px;color:#4a4640;margin:4px 0 10px;min-height:4.4em}
.phone{width:100%;max-width:390px;aspect-ratio:390/844;border-radius:28px;overflow:hidden;box-shadow:0 12px 30px -12px rgba(0,0,0,.35),0 0 0 1px rgba(0,0,0,.12);background:#57514a}
iframe{width:390px;height:844px;border:0;transform-origin:0 0}a{color:#1d1b18;font-weight:600;text-decoration:underline;text-underline-offset:3px;display:inline-block;margin-top:10px;padding:6px 0}
@media(max-width:700px){.phone{display:none}.row p{min-height:0}a{padding:12px 0}}</style></head><body>
<header><h1>ZeroBeat mockups</h1><p>Eleven screens in the look of the Android app: its grey shell and light sheets warmed to a washed-out sepia, its four photographs, and its lesson rows with the large serif numeral. Sample data. On a phone, open each one full screen.</p></header>
<div class="row">${[['home.html', 'Practice', 'What a signed-in learner sees on opening the app: the lesson they were on, one tap from playing, and today’s progress.'], ['courses.html', 'Courses', 'The four courses as in the Android app, each with its photograph, plus where the learner stands in it.'], ['lessons.html', 'Lessons, playing', 'The ten lessons of a course with minutes and Copy mode accuracy, and the now-playing bar while a lesson plays.'], ['copy.html', 'Copy mode', 'Hear a group, type it, see what was right. Part-way through a round, with the last group marked.'], ['summary.html', 'Session summary', 'What is shown after stopping: the minutes, what they did to the day and the streak, and the Copy mode result.'], ['progress.html', 'Progress', 'Streak, the last five weeks, accuracy per character, and plain notes on what happened lately.'], ['settings.html', 'Settings', 'Speed, spacing, tone and noise from the Android app, plus the daily goal, time zone and account.'], ['visitor.html', 'Practice, no account', 'The trainer for a visitor: it plays, and says plainly that nothing is recorded.'], ['signin.html', 'Sign in', 'The public front door, with the way in for visitors.'], ['join.html', 'Join', 'Where an invite link lands: pick a username, a password and a daily goal.'], ['admin.html', 'Admin', 'Usage, people and invite links, for the site owner.']].map(([f, t, p]) => `<section><h2>${t}</h2><p>${p}</p><div class="phone"><iframe src="app/${f}" title="${t}" loading="lazy"></iframe></div><a href="app/${f}">Open full screen</a></section>`).join('')}</div>
<script>function fit(){document.querySelectorAll('.phone').forEach(p=>{const s=p.clientWidth/390;p.firstChild.style.transform='scale('+s+')'})}addEventListener('resize',fit);fit()</script></body></html>`);
