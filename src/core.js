/* Core for the word game. Plain script, sets window.Core.
 *
 * NOTES FOR THEME AUTHORS
 * - Every `tile` / `word` passed to a callback is a plain lowercase STRING ('sh', 'h', 'hen'), never an element.
 * - Core never speaks by itself. Call core.say() in your callbacks.
 * - tileBuilder: slotsEl gets <button class="slot" data-i="0">, trayEl gets <button class="tile" data-tile="h">.
 *   A filled slot has .filled, data-tile and the letters as its text. The tray tile it came from gets .used (hidden, keeps its space).
 *   While a tile jumps back its slot has .hop. A hint adds .wiggle to the right tile. Finished: slotsEl has .done.
 *   If onFull returns true nothing is moved: call reset() on the builder when your scene is ready.
 * - choices: <button class="choice" data-word="hut"> holding <span class="choice-pic">svg</span><span class="choice-label">.
 *   Order is kept as given. core.css hides .choice-label from sight; a theme may show it. Classes: .hop, .wiggle, .chosen.
 * - sentence: slotsEl gets <button class="slot slot-word">, trayEl gets <button class="chip">.
 *   After onDone the swap part opens by itself: swappable slots get .swap (a tap moves to the next option) and the tray
 *   is refilled with one <div class="swap-group" data-i="1"> per swap, holding chips (.on = chosen now).
 *   onDone(text) and onSwap(text, words) get text with a capital and a full stop.
 * - Extra, beyond the contract: Core.pages {12:{page,date,title,words,sentence}}, Core.beyond, Core.names, builder.hint().
 */
(function () {
  'use strict';

  /* ---------- notebook ---------- */
  var PAGES = [
    [12, '2026-05-18', 'Small words 1', 'he me by do to no go', ''],
    [13, '2026-05-21', 'at', 'bat cat hat mat rat', 'It is a hat.'],
    [14, '2026-05-25', 'ad', 'dad lad mad pad sad', 'The lad is sad.'],
    [15, '2026-07-02', 'am', 'dam ham jam ram yam', 'Sam ate jam.'],
    [16, '2026-07-06', 'ap', 'gap lap map nap tap', 'It is a cap.'],
    [17, '2026-07-08', 'Small words 2', 'the ate and has his saw', ''],
    [18, '2026-07-13', 'ed', 'bed fed led red wed', 'The bed is red.'],
    [19, '2026-07-15', 'en', 'Ben den hen pen ten', 'A hen is in the pen.'],
    [20, '2026-07-17', 'Short e', 'Ted fed Meg keg ten Jen jet wet', ''],
    [21, '2026-07-21', 'Small words 3', 'put had got this with came from', ''],
    [22, '2026-08-04', 'id', 'did kid hid lid rid', 'The kid hid.'],
    [23, '2026-08-06', 'im', 'sim rim Tim dim him', 'He is Tim.'],
    [24, '2026-08-11', 'ip', 'dip lip tip sip zip', 'She can sip it.'],
    [25, '2026-08-13', 'Short i', 'lid pig sip fin dim kit', ''],
    [26, '2026-08-19', 'Small words 4', 'oh put too wow came', ''],
    [27, '2026-09-03', 'od', 'cod God nod pod rod', 'This is a rod.'],
    [28, '2026-09-10', 'op', 'cop hop mop top pop', 'I saw a cop.'],
    [29, '2026-09-15', 'ox', 'ox box fox pox', 'I saw an ox.'],
    [30, '2026-09-21', 'Small words 5', 'he she but has the her', ''],
    [31, '2026-09-28', 'ub', 'cub tub rub sub', 'She saw a cub.'],
    [32, '2026-09-30', 'ug', 'bug hug jug mug pug rug', 'A pug is on the rug.'],
    [33, '2026-10-07', 'Short u', 'tub bud rug hut fun hum', ''],
    [34, '2026-11-17', 'ch at the start', 'chat chap chit chin chop chum', ''],
    [35, '2026-11-19', 'ch at the start, nch at the end', 'chin pinch chap bench chum lunch', ''],
    [36, '2026-11-26', 'sh at the end', 'cash dish fish wish rush mesh', ''],
    [37, '2026-12-07', 'ee', 'bee feed seed jeep eel cheek sheep feet', ''],
    [38, '2026-12-15', 'ee again', 'cheek bee meet seed sheep jeep keep', '']
  ];

  // word | kind | meaning (8 words at most) | Hinglish
  var MEANINGS = [
    'he|small|use for a boy: he runs|woh (ladka)',
    'me|small|myself: give it to me|mujhe, main',
    'by|small|next to: sit by me|paas mein',
    'do|small|to make it happen: do it|karna',
    'to|small|towards: go to the park|ko, ki taraf',
    'no|small|the opposite of yes|nahi',
    'go|action|to move to a place|jaana',
    'bat|thing|you hit a ball with it|balla (chamgadar bhi)',
    'cat|animal|a furry pet that says meow|billi',
    'hat|thing|you wear it on your head|topi',
    'mat|thing|a flat thing to sit on|chatai',
    'rat|animal|a small animal with a long tail|chooha',
    'dad|person|your father|papa',
    'lad|person|a boy|ladka',
    'mad|feeling|very angry|bahut gussa',
    'pad|thing|sheets of paper to write on|kaagaz ka pad',
    'sad|feeling|not happy|udaas, dukhi',
    'dam|thing|a big wall that stops river water|baandh',
    'ham|thing|a kind of meat|ek tarah ka meat',
    'jam|thing|sweet fruit spread for bread|bread wala meetha jam',
    'ram|animal|a male sheep with horns|mendha (nar bhed)',
    'yam|thing|a vegetable that grows under the ground|ratalu',
    'gap|thing|an empty space between two things|beech ki khaali jagah',
    'lap|thing|your upper legs when you sit|godi',
    'map|thing|a drawing that shows places|naksha',
    'nap|action|a short sleep|chhoti neend, jhapki',
    'tap|thing|water comes out of it|nal',
    'the|small|points to one: the red ball|woh wala (ek khaas cheez)',
    'ate|action|eat, but already done|khaya',
    'and|small|joins two things: you and me|aur',
    'has|small|he has a ball|uske paas hai',
    'his|small|it belongs to a boy|uska (ladke ka)',
    'saw|action|see, but already done|dekha (aari bhi)',
    'bed|thing|you sleep on it|bistar, palang',
    'fed|action|gave food to someone|khana khilaya',
    'led|action|went in front and showed the way|raasta dikhaya',
    'red|colour|the colour of a ripe tomato|laal',
    'wed|action|to get married|shaadi karna',
    'ben|name|a name|ek naam',
    'den|thing|the home of a wild animal|maand, jaanwar ka ghar',
    'hen|animal|a bird that lays eggs|murgi',
    'pen|thing|you write with it|kalam, pen (baada bhi)',
    'ten|number|the number after nine|das (10)',
    'ted|name|a name|ek naam',
    'meg|name|a name|ek naam',
    'keg|thing|a small barrel for drinks|chhota drum',
    'jen|name|a name|ek naam',
    'jet|thing|a very fast aeroplane|tez hawai jahaaz',
    'wet|describing|full of water, not dry|geela',
    'put|action|to place a thing somewhere|rakhna',
    'had|small|has, but before: I had milk|paas tha',
    'got|action|get, but already done|mila',
    'this|small|the one right here|yeh',
    'with|small|together: come with me|ke saath',
    'came|action|come, but already done|aaya',
    'from|small|where it starts: from my home|se (ghar se)',
    'did|action|do, but already done|kiya',
    'kid|person|a child|bachcha',
    'hid|action|hide, but already done|chhup gaya',
    'lid|thing|the cover of a box or pot|dhakkan',
    'rid|small|get rid of: throw it away|chhutkara',
    'sim|thing|the tiny card inside a phone|phone ka SIM card',
    'rim|thing|the edge of a round thing|gol cheez ka kinara',
    'tim|name|a name|ek naam',
    'dim|describing|not bright, a little dark|dheemi roshni',
    'him|small|use for a boy: call him|usko (ladke ko)',
    'dip|action|put in and take out quickly|dubona',
    'lip|thing|the soft edge of your mouth|honth',
    'tip|thing|the pointed end of something|nok, sira',
    'sip|action|drink a tiny bit|chhota ghoont peena',
    'zip|thing|it opens and closes your bag|zip, chain',
    'pig|animal|a pink farm animal that says oink|suar',
    'fin|thing|it helps a fish swim|machhli ka pankh',
    'kit|thing|a set of things for one job|kaam ke saamaan ka set',
    'oh|small|say it when you are surprised|arre!',
    'too|small|also: I want one too|bhi',
    'wow|small|say it when something is amazing|waah!',
    'cod|animal|a big fish from the sea|ek badi samudri machhli',
    'god|small|the one we pray to|Bhagwan',
    'nod|action|move your head to say yes|haan mein sir hilana',
    'pod|thing|a green cover with peas inside|matar ki phali',
    'rod|thing|a long, thin stick|dandi, chhad',
    'cop|person|a police officer|police wala',
    'hop|action|jump on one foot|ek pair par koodna',
    'mop|thing|you clean the floor with it|pochha',
    'top|thing|the highest part|sabse upar (lattu bhi)',
    'pop|action|burst with a small sound|phatak se phootna',
    'ox|animal|a strong animal that pulls a cart|bail',
    'box|thing|you keep things inside it|dibba',
    'fox|animal|a wild animal with a bushy tail|lomdi',
    'pox|thing|an illness with spots on the skin|daane wali bimaari',
    'she|small|use for a girl: she sings|woh (ladki)',
    'but|small|small, but strong|lekin, par',
    'her|small|use for a girl: call her|usko, uska (ladki)',
    'cub|animal|a baby bear or lion|sher ya bhaalu ka bachcha',
    'tub|thing|a big bowl for a bath|nahane ka tub',
    'rub|action|press and move your hand on something|ragadna',
    'sub|thing|a boat that goes under water|pandubbi',
    'bug|animal|a small insect|keeda',
    'hug|action|hold someone close with love|gale lagana',
    'jug|thing|you pour water from it|paani ka jug',
    'mug|thing|a big cup with a handle|bada cup',
    'pug|animal|a small dog with a flat face|chhota chapti naak wala kutta',
    'rug|thing|a small carpet|chhota kaaleen',
    'bud|thing|a flower that has not opened|kali',
    'hut|thing|a small, simple house|jhopdi',
    'fun|feeling|when you enjoy something|mazaa',
    'hum|action|sing with your lips closed|gungunana',
    'chat|action|a friendly talk|gapshap',
    'chap|person|a friendly word for a man|aadmi, banda',
    'chit|thing|a small piece of paper with writing|parchi',
    'chin|thing|the part of face below your mouth|thodi',
    'chop|action|cut into small pieces|kaatna',
    'chum|person|a close friend|pakka dost',
    'pinch|action|squeeze skin with two fingers|chutki kaatna',
    'bench|thing|a long seat for many people|lambi seat, bench',
    'lunch|thing|the food you eat at noon|dopahar ka khana',
    'cash|thing|money in notes and coins|note aur sikke',
    'dish|thing|a plate or bowl for food|plate, bartan',
    'fish|animal|it swims and lives in water|machhli',
    'wish|action|to want something very much|ichchha, kaash',
    'rush|action|to go very fast|jaldi karna',
    'mesh|thing|a net with many small holes|jaali',
    'bee|animal|a flying insect that makes honey|madhumakkhi',
    'feed|action|give food to someone|khana khilana',
    'seed|thing|a plant grows from it|beej',
    'jeep|thing|a car for rough roads|jeep gaadi',
    'eel|animal|a long fish like a snake|saanp jaisi machhli',
    'cheek|thing|the soft side of your face|gaal',
    'sheep|animal|a farm animal that gives wool|bhed',
    'feet|thing|you stand on them|dono pair',
    'meet|action|to see and talk to someone|milna',
    'keep|action|to have it and not give away|apne paas rakhna',
    'a|small|one of something: a cat|ek',
    'an|small|one, before a, e, i, o, u|ek (an apple)',
    'can|small|able to: I can jump|sakna (kar sakta hoon)',
    'cap|thing|a soft hat with a front flap|topi',
    'i|small|yourself: I am here|main',
    'in|small|inside: in the box|andar, mein',
    'is|small|it is hot today|hai',
    'it|small|use for a thing: it fell|yeh, woh (cheez)',
    'on|small|on top: on the bed|upar, par',
    'sam|name|a name|ek naam'
  ];
  var BEYOND = [
    'ship|thing|a very big boat|bada paani ka jahaaz',
    'shop|thing|a place where you buy things|dukaan',
    'moon|thing|it shines in the night sky|chaand',
    'rain|thing|water that falls from the clouds|baarish',
    'tree|thing|a tall plant with a trunk|ped'
  ];
  var EXTRA = { cheep: 'the sound a baby chick makes' };
  var STAGES = [
    ['at and ad', [12, 13, 14]],
    ['am and ap', [15, 16, 17]],
    ['ed and en', [18, 19, 20, 21]],
    ['id, im and ip', [22, 23, 24, 25, 26]],
    ['od, op and ox', [27, 28, 29, 30]],
    ['ub and ug', [31, 32, 33]],
    ['ch and sh', [34, 35, 36]],
    ['ee', [37, 38]]
  ];
  var NAMED = ['ben', 'ted', 'meg', 'jen', 'tim', 'sam'];
  var COMMON_NAMES = ('aarav aditi aditya akash amit amrit ananya anil anita anjali anu arjun aryan asha deepa dev diya gita ' +
    'gopal isha ishaan kabir karan kavya kiran lata leela maya meena meera mohan neha nisha nitin pooja priya rahul raj ' +
    'raju rani ravi rekha ria riya rohan rohit sanjay sara seema sia simran sita sonu sunil tara uma vijay zoya ' +
    'adam alex amy anna ben dan emma eva jane jim joe john kate lucy mary max mia nina paul peter ram ria sue tom zara').split(' ');

  function cap(w) { return w.charAt(0).toUpperCase() + w.slice(1); }
  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function parse(line) {
    var p = line.split('|'), w = p[0];
    var up = NAMED.indexOf(w) >= 0 || w === 'god' || w === 'i';
    return { w: w, display: up ? cap(w) : w, pages: [], stage: 0, kind: p[1], meaning: p[2], hinglish: p[3] };
  }
  function tokens(s) { return s.toLowerCase().replace(/[^a-z ]/g, '').split(' ').filter(Boolean); }

  var pages = {}, words = {}, beyond = {}, stages = [];
  MEANINGS.forEach(function (l) { var e = parse(l); words[e.w] = e; });
  PAGES.forEach(function (p) {
    var o = { page: p[0], date: p[1], title: p[2], words: p[3].split(' '), sentence: p[4] };
    pages[o.page] = o;
    o.words.map(function (w) { return w.toLowerCase(); }).concat(tokens(o.sentence)).forEach(function (w) {
      if (words[w] && words[w].pages.indexOf(o.page) < 0) words[w].pages.push(o.page);
    });
  });
  STAGES.forEach(function (s, i) {
    var list = [];
    s[1].forEach(function (p) {
      pages[p].words.concat(tokens(pages[p].sentence)).forEach(function (w) {
        w = w.toLowerCase();
        if (list.indexOf(w) < 0) list.push(w);
        if (words[w] && !words[w].stage) words[w].stage = i + 1;
      });
    });
    stages.push({ n: i + 1, title: s[0], pages: s[1].slice(), words: list, beyond: false });
  });
  BEYOND.forEach(function (l) { var e = parse(l); e.stage = 9; beyond[e.w] = e; });
  stages.push({ n: 9, title: 'Beyond the notebook', pages: [], words: Object.keys(beyond), beyond: true });

  /* ---------- storage, with a memory fallback ---------- */
  var mem = {};
  function read(key, dflt) {
    if (has(mem, key)) return mem[key];
    try { var s = window.localStorage.getItem('wordgame.' + key); if (s) return (mem[key] = JSON.parse(s)); } catch (e) { /* blocked */ }
    return dflt;
  }
  function write(key, val) {
    mem[key] = val;
    try { window.localStorage.setItem('wordgame.' + key, JSON.stringify(val)); return true; } catch (e) { return false; }
  }
  var progress = {
    get: function (id) { var v = read('p.' + id, null); return v && typeof v === 'object' ? Object.assign({}, v) : {}; },
    set: function (id, patch) { var v = Object.assign(progress.get(id), patch || {}); write('p.' + id, v); return Object.assign({}, v); },
    clear: function (id) { mem['p.' + id] = {}; try { window.localStorage.removeItem('wordgame.p.' + id); } catch (e) { /* blocked */ } }
  };
  function clean(raw) { return String(raw == null ? '' : raw).toLowerCase().replace(/[^a-z]/g, ''); }
  var names = {
    list: function () { var l = read('names', []); return Array.isArray(l) ? l.slice() : []; },
    add: function (raw) {
      var n = clean(raw), l = names.list();
      if (!n) return false;
      if (l.indexOf(n) < 0) { l.push(n); write('names', l); }
      return true;
    },
    remove: function (raw) { var n = clean(raw); write('names', names.list().filter(function (x) { return x !== n; })); }
  };

  /* ---------- voice ---------- */
  var speech = null; // {finish}
  function synth() { try { return window.speechSynthesis && window.SpeechSynthesisUtterance ? window.speechSynthesis : null; } catch (e) { return null; } }
  function voice(s) {
    var v = [];
    try { v = s.getVoices() || []; } catch (e) { /* none */ }
    function pick(re) { return v.filter(function (x) { return re.test(x.lang); })[0]; }
    return pick(/^en[-_]IN/i) || pick(/^en[-_]GB/i) || pick(/^en/i) || null;
  }
  function stopSay() {
    var cur = speech; speech = null;
    if (cur) cur.finish(false);
    var s = synth();
    if (s) try { s.cancel(); } catch (e) { /* ignore */ }
  }
  function say(text, opts) {
    var s = synth(), rate = (opts && opts.rate) || 0.8;
    text = String(text == null ? '' : text).trim();
    var busy = false;
    try { busy = !!(s && (s.speaking || s.pending)); } catch (e) { /* ignore */ }
    stopSay();
    return new Promise(function (resolve) {
      if (!s || !text) { resolve(false); return; }
      var over = false, timers = [];
      var me = {
        finish: function (ok) {
          if (over) return;
          over = true;
          timers.forEach(clearTimeout);
          if (speech === me) speech = null;
          resolve(ok);
        }
      };
      speech = me;
      function speak() {
        if (over) return;
        try {
          var u = new window.SpeechSynthesisUtterance(text), v = voice(s), started = false;
          u.rate = rate; u.lang = v ? v.lang : 'en-IN'; if (v) u.voice = v;
          u.onstart = function () { started = true; };
          u.onend = function () { me.finish(true); };
          u.onerror = function () { me.finish(false); };
          me.u = u; // keep a reference, or some browsers drop onend
          if (s.paused) s.resume();
          s.speak(u);
          timers.push(setTimeout(function () { if (!started) giveUp(); }, 2500));
          timers.push(setTimeout(giveUp, 3000 + text.length * 220 / rate));
        } catch (e) { me.finish(false); }
      }
      function giveUp() { if (over) return; try { s.cancel(); } catch (e) { /* ignore */ } me.finish(false); }
      // some browsers drop a line spoken right after cancel()
      if (busy) timers.push(setTimeout(speak, 70)); else speak();
    });
  }

  /* ---------- word checker ---------- */
  var dict = null;
  function dictionary() {
    if (!dict) { dict = new Set(String(window.__DICT__ || '').toLowerCase().split(/\s+/).filter(Boolean)); dict.add('cheep'); Object.keys(beyond).forEach(function (w) { dict.add(w); }); }
    return dict;
  }
  var NEAR = { mn: 1, nm: 1, bd: 1, db: 1, au: 1, ua: 1 };
  function distance(a, b) {
    var prev = [], i, j, cur;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur = [i];
      for (j = 1; j <= b.length; j++) {
        var c = a[i - 1] === b[j - 1] ? 0 : NEAR[a[i - 1] + b[j - 1]] ? 0.5 : 1;
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + c);
      }
      prev = cur;
    }
    return prev[b.length];
  }
  function shared(a, b) { var n = 0; while (n < a.length && a[n] === b[n]) n++; return n; }
  function nearestTo(w) {
    var top = null;
    Object.keys(words).forEach(function (k) {
      if (k === w) return;
      var d = distance(w, k), s = shared(w, k);
      if (d > 1.5 || d >= w.length) return;
      if (!top || d < top.d || (d === top.d && s > top.s)) top = { k: k, d: d, s: s };
    });
    return top ? words[top.k].display : null;
  }
  function checkWord(raw) {
    var typed = String(raw == null ? '' : raw).trim(), first = typed.split(/\s+/)[0], more = /\s/.test(typed);
    var w = clean(first), tail = more ? ' I check one word at a time.' : '';
    function out(status, entry, nearest, msg) {
      return { status: status, word: entry ? entry.display : status === 'name' ? cap(w) : w, pages: entry ? entry.pages.slice() : [], entry: entry || null, nearest: nearest, message: msg + tail };
    }
    if (!w) { tail = ''; return out('empty', null, null, typed ? 'Use English letters, a to z.' : 'Type a word first.'); }
    if (has(words, w)) {
      var e = words[w];
      var where = 'In the notebook, page ' + e.pages.join(', ') + '.';
      return out('notebook', e, null, e.kind === 'name' ? where + ' It is a name.' : where);
    }
    if (names.list().indexOf(w) >= 0 || COMMON_NAMES.indexOf(w) >= 0) return out('name', null, null, 'This is a name.');
    if (dictionary().has(w)) {
      var m = has(beyond, w) ? beyond[w].meaning : has(EXTRA, w) ? EXTRA[w] : '';
      return out('real', null, nearestTo(w), 'A real word, not in the notebook yet.' + (m ? ' It means: ' + m + '.' : ''));
    }
    return out('unknown', null, nearestTo(w), "I don't know this one, ask Papa.");
  }

  /* ---------- shared parts ---------- */
  function reducedMotion() { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  function call(fn) { return typeof fn === 'function' ? fn.apply(null, [].slice.call(arguments, 1)) : undefined; }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function button(cls, label) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = cls;
    if (label) b.setAttribute('aria-label', label);
    return b;
  }
  function flash(el, cls, ms, later) {
    if (!el) return;
    el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
    later(function () { el.classList.remove(cls); }, ms);
  }
  function timerBox() {
    var ids = [];
    return {
      later: function (fn, ms) { ids.push(setTimeout(fn, ms)); },
      clear: function () { ids.forEach(clearTimeout); ids = []; }
    };
  }

  /* One row engine for letters and for sentence chips. */
  function row(o) {
    var T = timerBox(), slots = [], pieces = [], placed = [], locked = false, dead = false, attempts = 0;
    function same(a, b) { return a.toLowerCase() === b.toLowerCase(); }
    function paint(i) {
      var s = slots[i], p = placed[i];
      s.classList.toggle('filled', !!p);
      s.textContent = p ? p.text : '';
      if (p) s.setAttribute('data-tile', p.text.toLowerCase()); else s.removeAttribute('data-tile');
      s.setAttribute('aria-label', p ? p.text + ', tap to take it out' : 'empty space ' + (i + 1));
    }
    function lift(i) {
      var p = placed[i]; if (!p) return;
      placed[i] = null; p.el.classList.remove('used'); p.el.disabled = false; paint(i);
    }
    function hint() {
      var i = placed.indexOf(null); if (i < 0 || dead || locked) return;
      var p = pieces.filter(function (x) { return same(x.text, o.target[i]) && placed.indexOf(x) < 0; })[0];
      if (p) flash(p.el, 'wiggle', 1300, T.later);
    }
    function place(p, ev) {
      if (locked || dead || placed.indexOf(p) >= 0) return;
      var i = placed.indexOf(null); if (i < 0) return;
      placed[i] = p; p.el.classList.add('used'); p.el.disabled = true; paint(i);
      if (ev && ev.detail === 0) { // keyboard: keep the focus useful
        var next = pieces.filter(function (x) { return placed.indexOf(x) < 0; })[0];
        (placed.indexOf(null) < 0 || !next ? slots[i] : next.el).focus();
      }
      flash(slots[i], 'pop', 300, T.later);
      call(o.onPlace, p.text.toLowerCase(), i);
      if (!dead && placed.indexOf(null) < 0) full();
    }
    function full() {
      var bad = [];
      placed.forEach(function (p, i) { if (!same(p.text, o.target[i])) bad.push(i); });
      var str = placed.map(function (p) { return p.text.toLowerCase(); }).join(o.joiner);
      var handled = call(o.onFull, str) === true;
      if (dead || placed.indexOf(null) >= 0) return; // the theme already reset it
      if (!bad.length) {
        locked = true; o.slotsEl.classList.add('done');
        call(o.onDone, str);
        return;
      }
      if (handled) return;
      attempts++;
      var i = bad[0], miss = placed[i].text.toLowerCase(), back = [i];
      if (o.allBack || attempts > 1) back = bad;
      else bad.forEach(function (j) { if (j !== i && same(placed[j].text, o.target[i])) back.push(j); }); // free the tile this space needs
      locked = true;
      back.forEach(function (j) { slots[j].classList.add('hop'); });
      call(o.onMiss, miss, i, attempts);
      T.later(function () {
        back.forEach(function (j) { slots[j].classList.remove('hop'); lift(j); });
        locked = false;
        if (attempts > 1) hint();
      }, reducedMotion() ? 250 : 520);
    }
    function build() {
      o.slotsEl.textContent = ''; o.trayEl.textContent = '';
      o.slotsEl.classList.remove('done');
      slots = o.target.map(function (_, i) {
        var s = button(o.slotClass); s.setAttribute('data-i', i);
        s.addEventListener('click', function () { if (!locked && !dead) lift(i); });
        o.slotsEl.appendChild(s); return s;
      });
      placed = o.target.map(function () { return null; });
      slots.forEach(function (_, i) { paint(i); });
      pieces = order.map(function (text) {
        var b = button(o.pieceClass, text); b.textContent = text; b.setAttribute('data-tile', text.toLowerCase());
        var p = { text: text, el: b };
        b.addEventListener('click', function (ev) { place(p, ev); });
        o.trayEl.appendChild(b); return p;
      });
      locked = false; attempts = 0;
    }
    var all = o.target.concat(o.extras || []), order = shuffle(all), spelled = o.target.join('|').toLowerCase();
    for (var t = 0; t < 12 && order.slice(0, o.target.length).join('|').toLowerCase() === spelled; t++) order = shuffle(all);
    build();
    return {
      slots: function () { return slots; },
      hint: hint,
      reset: function () { if (dead) return; T.clear(); build(); },
      destroy: function () { dead = true; T.clear(); o.slotsEl.textContent = ''; o.trayEl.textContent = ''; o.slotsEl.classList.remove('done'); }
    };
  }

  function tileBuilder(o) {
    var r = row({
      slotsEl: o.slotsEl, trayEl: o.trayEl, target: o.target, extras: o.extras, joiner: '',
      slotClass: 'slot', pieceClass: 'tile', onPlace: o.onPlace, onMiss: o.onMiss, onFull: o.onFull, onDone: o.onDone
    });
    return { reset: r.reset, destroy: r.destroy, hint: r.hint };
  }

  function choices(o) {
    var T = timerBox(), over = false, misses = 0, btns = {};
    o.el.textContent = '';
    o.options.forEach(function (op) {
      var b = button('choice', op.label || op.word); b.setAttribute('data-word', op.word);
      var pic = document.createElement('span'); pic.className = 'choice-pic'; pic.innerHTML = op.svg || ''; pic.setAttribute('aria-hidden', 'true');
      var lab = document.createElement('span'); lab.className = 'choice-label'; lab.textContent = op.label || op.word;
      b.appendChild(pic); b.appendChild(lab); btns[op.word] = b;
      b.addEventListener('click', function () {
        if (over) return;
        if (op.word === o.answer) { over = true; b.classList.add('chosen'); call(o.onDone, op.word); return; }
        misses++;
        flash(b, 'hop', 520, T.later);
        if (misses > 1) T.later(function () { if (!over) flash(btns[o.answer], 'wiggle', 1300, T.later); }, 500);
        call(o.onMiss, op.word);
      });
      o.el.appendChild(b);
    });
    return { destroy: function () { over = true; T.clear(); o.el.textContent = ''; } };
  }

  function sentence(o) {
    var swaps = o.swaps || {}, now = o.words.slice(), r;
    function text(list) { var s = cap(list.join(' ')); return /[.!?]$/.test(s) ? s : s + '.'; }
    function openSwaps() {
      var slots = r.slots(), keys = Object.keys(swaps);
      now = o.words.slice();
      var openedAt = Date.now(); // a quick double tap should not swap a word
      slots.forEach(function (old, i) { // fresh nodes drop the take-it-out tap
        var s = old.cloneNode(false); s.textContent = now[i]; s.setAttribute('aria-label', now[i]);
        old.parentNode.replaceChild(s, old); slots[i] = s;
        if (!has(swaps, i)) { s.disabled = true; return; }
        s.classList.add('swap'); s.setAttribute('aria-label', now[i] + ', tap to change');
        s.addEventListener('click', function () { var l = swaps[i]; set(i, l[(l.indexOf(now[i]) + 1) % l.length]); });
      });
      o.trayEl.textContent = '';
      var groups = {};
      keys.forEach(function (k) {
        var g = document.createElement('div'); g.className = 'swap-group'; g.setAttribute('data-i', k); groups[k] = [];
        swaps[k].forEach(function (w) {
          var b = button('chip', w); b.textContent = w; b.setAttribute('data-tile', w);
          b.addEventListener('click', function () { set(+k, w); });
          g.appendChild(b); groups[k].push(b);
        });
        o.trayEl.appendChild(g);
      });
      function mark() {
        keys.forEach(function (k) {
          groups[k].forEach(function (b, j) { var on = swaps[k][j] === now[k]; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
        });
      }
      function set(i, w) {
        if (Date.now() - openedAt < 350) return;
        now[i] = w; slots[i].textContent = w; slots[i].setAttribute('data-tile', w); slots[i].setAttribute('aria-label', w + ', tap to change');
        mark(); call(o.onSwap, text(now), now.slice());
      }
      mark();
    }
    r = row({
      slotsEl: o.slotsEl, trayEl: o.trayEl, target: o.words, joiner: ' ', allBack: true,
      slotClass: 'slot slot-word', pieceClass: 'chip',
      onPlace: o.onPlace, onMiss: function (w) { call(o.onMiss, w); },
      onDone: function () { if (Object.keys(swaps).length) openSwaps(); call(o.onDone, text(o.words)); }
    });
    return { reset: r.reset, destroy: r.destroy, hint: r.hint };
  }

  window.Core = {
    words: words, stages: stages, pages: pages, beyond: beyond, names: names,
    say: say, stopSay: stopSay, checkWord: checkWord,
    tileBuilder: tileBuilder, choices: choices, sentence: sentence,
    progress: progress, reducedMotion: reducedMotion
  };
})();
