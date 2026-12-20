/*
 * Neon Arcade — a dark-premium game hub.
 * Six playable games (Snake, Pong, Brick Breaker, Flappy,
 * Memory Match, 2048) with localStorage best scores and
 * optional WebAudio bleeps. No backend, no build step.
 */
(function () {
  'use strict';

  function $(id) { return document.getElementById(id); }

  /* ---------------- store ---------------- */
  var STORE_KEY = 'neonArcadeV1';
  function loadStore() {
    try {
      var p = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
      return {
        best: (p.best && typeof p.best === 'object') ? p.best : {},
        playsBy: (p.playsBy && typeof p.playsBy === 'object') ? p.playsBy : {},
        plays: (typeof p.plays === 'number') ? p.plays : 0,
        sound: p.sound !== false
      };
    } catch (e) { return { best: {}, playsBy: {}, plays: 0, sound: true }; }
  }
  var store = loadStore();
  function saveStore() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(store)); } catch (e) { /* private mode */ }
  }

  /* ---------------- sound ---------------- */
  var actx = null;
  function beep(freq, dur, type) {
    if (!store.sound) return;
    try {
      if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      var o = actx.createOscillator(), g = actx.createGain();
      o.type = type || 'square';
      o.frequency.value = freq || 440;
      var t = actx.currentTime;
      g.gain.setValueAtTime(0.07, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + (dur || 0.09));
      o.connect(g); g.connect(actx.destination);
      o.start(t); o.stop(t + (dur || 0.09) + 0.02);
    } catch (e) { /* audio is a bonus */ }
  }
  function renderSoundBtn() {
    $('soundBtn').textContent = store.sound ? '🔊 Sound on' : '🔇 Sound off';
  }
  $('soundBtn').addEventListener('click', function () {
    store.sound = !store.sound;
    saveStore();
    renderSoundBtn();
    if (store.sound) beep(660, 0.1);
    toast(store.sound ? 'Sound on.' : 'Sound muted.');
  });

  /* ---------------- toast ---------------- */
  var toastTimer = null;
  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, 2600);
  }

  /* ---------------- game metadata ---------------- */
  var GAMES = [
    { id: 'snake', title: 'Snake', icon: '🐍', cat: 'Classic', desc: 'Eat apples, grow long, do not bite yourself. Speed ticks up as you grow.', controls: 'Arrows / WASD / D-pad', bestMode: 'max', bestLabel: 'Best score' },
    { id: 'pong', title: 'Pong', icon: '🏓', cat: 'Versus AI', desc: 'First to 7 wins. Your paddle follows the mouse — the AI does not miss often.', controls: 'Mouse / touch drag', bestMode: 'max', bestLabel: 'Best points' },
    { id: 'breaker', title: 'Brick Breaker', icon: '🧱', cat: 'Arcade', desc: 'Smash every brick with the ball. Three lives, levels speed up.', controls: 'Mouse move · Click/Space to launch', bestMode: 'max', bestLabel: 'Best score' },
    { id: 'flappy', title: 'Flappy', icon: '🐦', cat: 'Reflex', desc: 'One button, endless pipes. Tap to flap through the gaps.', controls: 'Click / Space / tap', bestMode: 'max', bestLabel: 'Best score' },
    { id: 'memory', title: 'Memory Match', icon: '🃏', cat: 'Puzzle', desc: 'Flip the cards and match all 8 pairs in as few moves as you can.', controls: 'Click / tap cards', bestMode: 'min', bestLabel: 'Fewest moves' },
    { id: 'g2048', title: '2048', icon: '🔢', cat: 'Puzzle', desc: 'Slide and merge tiles to build the legendary 2048 tile.', controls: 'Arrow keys / WASD / swipe', bestMode: 'max', bestLabel: 'Best score' },
    { id: 'tetris', title: 'Tetris', icon: '🧩', cat: 'Puzzle', desc: 'The falling-blocks legend. Clear lines, stack smart, chase the high score.', controls: '←→ move · ↑ rotate · ↓ soft drop · Space hard drop', bestMode: 'max', bestLabel: 'Best score',  },
    { id: 'invaders', title: 'Space Invaders', icon: '👾', cat: 'Arcade', desc: 'Defend Earth from the descending swarm. Waves get faster every round.', controls: '←→ / mouse move · Space / click to fire', bestMode: 'max', bestLabel: 'Best score',  },
    { id: 'minesweeper', title: 'Minesweeper', icon: '💣', cat: 'Puzzle', desc: '9×9 field, 10 mines. Left-click to reveal, right-click to flag. Beat the clock.', controls: 'Click reveal · Right-click flag', bestMode: 'min', bestLabel: 'Fastest (s)',  },
    { id: 'tictactoe', title: 'Tic-Tac-Toe', icon: '❌', cat: 'Versus AI', desc: 'You are X. The AI plays near-perfect minimax — draws are victories here.', controls: 'Click a square', bestMode: 'max', bestLabel: 'Most wins',  },
    { id: 'hangman', title: 'Hangman', icon: '🔤', cat: 'Word', desc: 'Guess the tech word letter by letter before the gallows finishes.', controls: 'Click letter tiles', bestMode: 'max', bestLabel: 'Most wins',  },
    { id: 'simon', title: 'Simon', icon: '🔴', cat: 'Reflex', desc: 'Watch the sequence, repeat it back. Every round adds one more light.', controls: 'Click the pads', bestMode: 'max', bestLabel: 'Best level',  },
    { id: 'aim', title: 'Aim Trainer', icon: '🎯', cat: 'Reflex', desc: '30 seconds, targets pop everywhere. Smaller target, bigger points.', controls: 'Mouse / tap targets', bestMode: 'max', bestLabel: 'Best score',  },
    { id: 'reaction', title: 'Reaction Time', icon: '⚡', cat: 'Reflex', desc: 'Wait for green… then tap as fast as humanly possible. Milliseconds matter.', controls: 'Click when it turns green', bestMode: 'min', bestLabel: 'Fastest (ms)',  },
    { id: 'fruit', title: 'Fruit Ninja', icon: '🍉', cat: 'Arcade', desc: 'Slice flying fruit with your cursor — but never touch the bombs.', controls: 'Drag / swipe to slice', bestMode: 'max', bestLabel: 'Best score', isNew: true },
    { id: 'dash', title: 'Neon Dash', icon: '🟦', cat: 'Reflex', desc: 'One-button auto-runner. Jump the spikes, time it right, survive the speed-up.', controls: 'Click / Space / ↑ to jump', bestMode: 'max', bestLabel: 'Best score', isNew: true },
    { id: 'cannon', title: 'Cannon Strike', icon: '🎯', cat: 'Arcade', desc: 'Aim high, mind the arc, smash the towers with 10 shells. Five points for style… well, fifty.', controls: '↑↓ angle · ←→ power · Space fire', bestMode: 'max', bestLabel: 'Best score', isNew: true },
    { id: 'stack', title: 'Stack Tower', icon: '🏗️', cat: 'Arcade', desc: 'Drop the sliding block dead-center or watch the overhang fall away.', controls: 'Click / Space to drop', bestMode: 'max', bestLabel: 'Best height', isNew: true },
    { id: 'highway', title: 'Highway Dodge', icon: '🏎️', cat: 'Arcade', desc: 'Weave through traffic at speed. Near misses pay, crashes cost lives.', controls: '←→ / A D steer · Space nitro', bestMode: 'max', bestLabel: 'Best score', isNew: true },
    { id: 'wordle', title: 'Wordle', icon: '🟩', cat: 'Word', desc: 'Guess the 5-letter word in 6 tries. Green right, yellow close, grey gone.', controls: 'Type letters · Enter · on-screen keys too', bestMode: 'max', bestLabel: 'Most wins', isNew: true },
    { id: 'sudoku', title: 'Sudoku', icon: '🔢', cat: 'Puzzle', desc: 'Classic 9×9 with a number pad. Wrong entries count as mistakes — beat the clock.', controls: 'Tap a cell, then a number', bestMode: 'min', bestLabel: 'Fastest (s)', isNew: true },
    { id: 'whack', title: 'Whack-a-Mole', icon: '🔨', cat: 'Reflex', desc: 'Moles pop, you bop. 30 seconds — streaks add bonus points.', controls: 'Click / tap the mole', bestMode: 'max', bestLabel: 'Best score', isNew: true },
    { id: 'stroop', title: 'Color Clash', icon: '🎨', cat: 'Reflex', desc: 'The word says RED but the ink is BLUE. Click the ink color, not the word!', controls: 'Click the correct ink color', bestMode: 'max', bestLabel: 'Best score', isNew: true },
    { id: 'brainquiz', title: 'Brain Quiz', icon: '🧠', cat: 'Puzzle', desc: '10 rapid-fire questions — maths and general knowledge against the clock.', controls: 'Click an answer', bestMode: 'max', bestLabel: 'Best score', isNew: true }
  ];
  function metaOf(id) {
    for (var i = 0; i < GAMES.length; i++) if (GAMES[i].id === id) return GAMES[i];
    return null;
  }
  function bestOf(id) {
    var v = store.best[id];
    return (typeof v === 'number') ? v : null;
  }
  function fmtBest(meta) {
    var b = bestOf(meta.id);
    return b === null ? '—' : String(b);
  }

  /* ---------------- lobby ---------------- */
  var lobbyQuery = '';
  var lobbyCat = 'All';

  function gameCategories() {
    var seen = {}, out = ['All'];
    GAMES.forEach(function (g) { if (!seen[g.cat]) { seen[g.cat] = 1; out.push(g.cat); } });
    return out;
  }

  function renderCatChips() {
    var row = $('catChips');
    if (!row) return;
    row.innerHTML = '';
    gameCategories().forEach(function (c) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'cat-chip' + (lobbyCat === c ? ' active' : '');
      var count = c === 'All' ? GAMES.length : GAMES.filter(function (g) { return g.cat === c; }).length;
      b.textContent = (c === 'All' ? 'All' : c) + ' (' + count + ')';
      b.addEventListener('click', function () { lobbyCat = c; renderCatChips(); renderLobby(); });
      row.appendChild(b);
    });
  }

  function renderStats() {
    $('statGames').textContent = GAMES.length;
    $('statPlays').textContent = store.plays;
    var recs = 0;
    GAMES.forEach(function (g) { if (bestOf(g.id) !== null) recs++; });
    $('statRecords').textContent = recs;
  }
  function renderLobby() {
    var grid = $('gameGrid');
    grid.innerHTML = '';
    var q = lobbyQuery.trim().toLowerCase();
    var shown = 0;
    GAMES.forEach(function (g) {
      if (lobbyCat !== 'All' && g.cat !== lobbyCat) return;
      if (q && (g.title + ' ' + g.desc + ' ' + g.cat).toLowerCase().indexOf(q) < 0) return;
      shown++;
      var card = document.createElement('article');
      card.className = 'game-card';
      var plays = store.playsBy[g.id] || 0;
      card.innerHTML =
        '<div class="game-top"><div class="game-icon"></div><div><div class="game-cat"></div><h3 class="game-title"></h3></div>' + (g.isNew ? '<span class="new-badge">NEW</span>' : '') + '</div>' +
        '<p class="game-desc"></p><p class="game-controls"></p>' +
        '<div class="game-foot"><span class="game-best"></span><span class="game-plays"></span><span class="btn primary small">▶ Play</span></div>';
      card.querySelector('.game-icon').textContent = g.icon;
      card.querySelector('.game-cat').textContent = g.cat;
      card.querySelector('.game-title').textContent = g.title;
      card.querySelector('.game-desc').textContent = g.desc;
      card.querySelector('.game-controls').textContent = g.controls;
      card.querySelector('.game-best').innerHTML = '<b></b> <span></span>';
      card.querySelector('.game-best b').textContent = fmtBest(g);
      card.querySelector('.game-best span').textContent = g.bestLabel.toLowerCase();
      card.querySelector('.game-plays').textContent = plays ? (plays + (plays === 1 ? ' play' : ' plays')) : '';
      card.addEventListener('click', function () { openGame(g.id); });
      grid.appendChild(card);
    });
    var empty = $('lobbyEmpty');
    if (empty) empty.hidden = shown > 0;
    renderStats();
  }

  /* ---------------- stage plumbing ---------------- */
  var cv = $('cv'), ctx = cv.getContext('2d');
  var W = 640, H = 420;
  var current = null;      // { meta, ctrl, update, draw, data, onAction, setDir }
  var currentScore = 0;
  var keys = {};

  function canvasPos(e) {
    var r = cv.getBoundingClientRect();
    return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height];
  }
  function setScore(n) {
    currentScore = n;
    $('hudScore').textContent = n;
  }
  function saveBest(meta, value) {
    if (meta.bestMode === 'max' && value <= 0) return false;
    var cur = bestOf(meta.id);
    var better = cur === null || (meta.bestMode === 'min' ? value < cur : value > cur);
    if (better) {
      store.best[meta.id] = value;
      saveStore();
      $('hudBest').textContent = value;
      return true;
    }
    return false;
  }
  function gameOver(meta, msg, scoreValue) {
    var isRecord = saveBest(meta, scoreValue);
    $('hudMsg').textContent = msg + (isRecord ? ' — new record!' : '');
    renderStats();
  }
  function setMsg(t) { $('hudMsg').textContent = t; }

  function startGame(meta) {
    if (current) { try { current.ctrl.abort(); } catch (e) { /* ignore */ } }
    var ctrl = ('AbortController' in window) ? new AbortController() : null;
    var signal = ctrl ? ctrl.signal : undefined;
    var sess = { meta: meta, ctrl: ctrl, data: {}, update: null, draw: null, onAction: null, setDir: null };
    current = sess;
    currentScore = 0;
    setScore(0);
    $('hudBest').textContent = fmtBest(meta);
    var isDom = ['memory', 'g2048', 'minesweeper', 'tictactoe', 'hangman', 'simon', 'reaction', 'wordle', 'sudoku', 'whack', 'stroop', 'brainquiz'].indexOf(meta.id) >= 0;
    cv.hidden = isDom;
    $('domStage').hidden = !isDom;
    $('touchPad').hidden = meta.id !== 'snake';
    var api = {
      cv: cv, ctx: ctx, signal: signal, sess: sess,
      setScore: setScore, msg: setMsg,
      over: function (msg, score) { gameOver(meta, msg, score); },
      beep: beep
    };
    var starter = STARTERS[meta.id];
    if (starter) starter(api);
    return sess;
  }

  function openGame(id) {
    var meta = metaOf(id);
    if (!meta) return;
    $('lobbyView').hidden = true;
    $('stageView').hidden = false;
    $('hudGame').textContent = meta.icon + ' ' + meta.title;
    $('hudControls').textContent = meta.controls;
    store.plays += 1;
    store.playsBy[id] = (store.playsBy[id] || 0) + 1;
    saveStore();
    renderStats();
    beep(520, 0.07);
    startGame(meta);
    window.scrollTo(0, 0);
  }

  function closeGame() {
    if (current && current.ctrl) { try { current.ctrl.abort(); } catch (e) { /* ignore */ } }
    current = null;
    $('stageView').hidden = true;
    $('lobbyView').hidden = false;
    renderLobby();
  }

  $('backBtn').addEventListener('click', closeGame);
  $('restartBtn').addEventListener('click', function () {
    if (current) { beep(440, 0.07); startGame(current.meta); }
  });
  $('brandHome').addEventListener('click', function (e) { e.preventDefault(); closeGame(); });
  document.querySelectorAll('#touchPad button').forEach(function (b) {
    b.addEventListener('click', function () {
      if (current && current.setDir) current.setDir(b.dataset.dir);
    });
  });

  window.addEventListener('keydown', function (e) {
    keys[e.key] = true;
    if ($('stageView').hidden) return;
    var k = e.key;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].indexOf(k) >= 0) e.preventDefault();
    if (k === ' ' && current && current.onAction) current.onAction();
    if (current && current.meta.id === 'g2048') {
      var dir = null;
      if (k === 'ArrowLeft' || k === 'a' || k === 'A') dir = 'left';
      else if (k === 'ArrowRight' || k === 'd' || k === 'D') dir = 'right';
      else if (k === 'ArrowUp' || k === 'w' || k === 'W') dir = 'up';
      else if (k === 'ArrowDown' || k === 's' || k === 'S') dir = 'down';
      if (dir && current.slide) current.slide(dir);
    }
  });
  window.addEventListener('keyup', function (e) { keys[e.key] = false; });

  var lastT = performance.now();
  function loop(now) {
    requestAnimationFrame(loop);
    var dt = Math.min(64, now - lastT);
    lastT = now;
    if (!current) return;
    if (current.update) {
      try { current.update(dt); } catch (e) { /* a broken frame never kills the page */ }
    }
    if (current.draw) {
      try { current.draw(); } catch (e) { /* ignore */ }
    }
  }
  requestAnimationFrame(loop);

  /* ================= games ================= */
  var STARTERS = {};

  /* ---- Snake ---- */
  STARTERS.snake = function (api) {
    var COLS = 25, ROWS = 16, CELL = 25, OX = 7, OY = 10;
    var snake, dir, pending, food, acc, over;
    function spawnFood() {
      var occ = {};
      snake.forEach(function (s) { occ[s[0] + ',' + s[1]] = 1; });
      var x, y;
      do { x = Math.floor(Math.random() * COLS); y = Math.floor(Math.random() * ROWS); } while (occ[x + ',' + y]);
      food = [x, y];
    }
    function reset() {
      snake = [[6, 8], [5, 8], [4, 8]];
      dir = [1, 0]; pending = [1, 0];
      acc = 0; over = false;
      api.setScore(0);
      spawnFood();
      api.msg('Eat the apples. Arrows / WASD / D-pad to steer.');
      api.sess.data = { head: snake[0].slice() };
    }
    function step() {
      if (pending[0] !== -dir[0] || pending[1] !== -dir[1]) dir = pending;
      var head = [snake[0][0] + dir[0], snake[0][1] + dir[1]];
      if (head[0] < 0 || head[1] < 0 || head[0] >= COLS || head[1] >= ROWS) { die(); return; }
      for (var i = 0; i < snake.length; i++) {
        if (snake[i][0] === head[0] && snake[i][1] === head[1]) { die(); return; }
      }
      snake.unshift(head);
      api.sess.data.head = head.slice();
      if (head[0] === food[0] && head[1] === food[1]) {
        api.setScore(snake.length * 10 - 30);
        api.beep(880, 0.08);
        spawnFood();
        api.msg('Ate one! Length ' + snake.length + '.');
      } else {
        snake.pop();
      }
    }
    function die() {
      over = true;
      api.beep(140, 0.3, 'sawtooth');
      api.over('Game over — you scored ' + Math.max(0, snake.length * 10 - 30) + '.', Math.max(0, snake.length * 10 - 30));
    }
    api.sess.setDir = function (d) {
      var map = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] };
      if (map[d]) pending = map[d];
    };
    cv.addEventListener('pointerdown', function () { /* tap canvas does nothing in snake */ }, { signal: api.signal });
    api.sess.update = function (dt) {
      if (over) return;
      acc += dt;
      var speed = Math.max(62, 118 - snake.length * 1.4);
      while (acc > speed) { acc -= speed; step(); if (over) break; }
    };
    api.sess.draw = function () {
      ctx.fillStyle = '#050508'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      for (var gx = 0; gx < COLS; gx++) for (var gy = 0; gy < ROWS; gy++) {
        ctx.fillRect(OX + gx * CELL + 1, OY + gy * CELL + 1, CELL - 2, CELL - 2);
      }
      ctx.fillStyle = '#f43f5e';
      ctx.beginPath(); ctx.arc(OX + food[0] * CELL + CELL / 2, OY + food[1] * CELL + CELL / 2, 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(OX + food[0] * CELL + CELL / 2 - 1, OY + food[1] * CELL + 1, 3, 7);
      snake.forEach(function (s, i) {
        ctx.fillStyle = i === 0 ? '#4ade80' : 'hsl(' + (140 - i * 1.5) + ',70%,' + Math.max(32, 52 - i * 0.6) + '%)';
        ctx.beginPath();
        ctx.roundRect(OX + s[0] * CELL + 2, OY + s[1] * CELL + 2, CELL - 4, CELL - 4, 6);
        ctx.fill();
        if (i === 0) {
          ctx.fillStyle = '#052e12';
          ctx.beginPath(); ctx.arc(OX + s[0] * CELL + 9, OY + s[1] * CELL + 9, 2, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.arc(OX + s[0] * CELL + 16, OY + s[1] * CELL + 9, 2, 0, Math.PI * 2); ctx.fill();
        }
      });
    };
    reset();
  };

  /* ---- Pong ---- */
  STARTERS.pong = function (api) {
    var ball, py, ay, pScore, aScore, over, winnerMsg;
    function resetBall(towardPlayer) {
      ball = { x: W / 2, y: H / 2, vx: (towardPlayer ? -3.4 : 3.4), vy: (Math.random() * 2 - 1) * 2.4 };
    }
    function reset() {
      py = H / 2 - 42; ay = H / 2 - 42;
      pScore = 0; aScore = 0; over = false;
      api.setScore(0);
      resetBall(Math.random() < 0.5);
      api.msg('First to 7. Move your mouse (or finger) to guard the left side.');
      api.sess.data = { ballY: ball.y };
    }
    cv.addEventListener('pointermove', function (e) {
      var p = canvasPos(e);
      py = Math.max(0, Math.min(H - 84, p[1] - 42));
    }, { signal: api.signal });
    api.sess.update = function (dt) {
      if (over) return;
      var f = Math.min(3, dt / 16.7);
      var target = ball.y - 42;
      if (ball.vx > 0) {
        var diff = target - ay;
        ay += Math.max(-3.6 * f, Math.min(3.6 * f, diff * 0.09 * f));
      } else {
        ay += (H / 2 - 42 - ay) * 0.03 * f;
      }
      ay = Math.max(0, Math.min(H - 84, ay));
      ball.x += ball.vx * f; ball.y += ball.vy * f;
      api.sess.data.ballY = ball.y;
      if (ball.y < 9) { ball.y = 9; ball.vy = Math.abs(ball.vy); }
      if (ball.y > H - 9) { ball.y = H - 9; ball.vy = -Math.abs(ball.vy); }
      if (ball.x < 34 && ball.y > py && ball.y < py + 84 && ball.vx < 0) {
        ball.vx = Math.min(7.5, Math.abs(ball.vx) * 1.06);
        ball.vy += (ball.y - (py + 42)) * 0.045;
        api.beep(660, 0.06);
      }
      if (ball.x > W - 34 && ball.y > ay && ball.y < ay + 84 && ball.vx > 0) {
        ball.vx = -Math.min(7.5, Math.abs(ball.vx) * 1.06);
        ball.vy += (ball.y - (ay + 42)) * 0.045;
        api.beep(520, 0.06);
      }
      if (ball.x < -12) { aScore++; afterPoint(false); }
      else if (ball.x > W + 12) { pScore++; afterPoint(true); }
    };
    function afterPoint(playerGot) {
      api.setScore(pScore);
      api.beep(playerGot ? 880 : 180, 0.1);
      if (pScore >= 7 || aScore >= 7) {
        over = true;
        var won = pScore > aScore;
        api.over((won ? 'You win ' : 'AI wins ') + pScore + '–' + aScore + '.', pScore);
      } else {
        api.msg((playerGot ? 'Point to you!' : 'Point to the AI.') + ' You ' + pScore + ' — ' + aScore + ' AI. First to 7.');
        resetBall(!playerGot);
      }
    }
    api.sess.draw = function () {
      ctx.fillStyle = '#050508'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.setLineDash([8, 10]); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(W / 2, 0); ctx.lineTo(W / 2, H); ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(W / 2, H / 2, 46, 0, Math.PI * 2); ctx.stroke();
      var pg = ctx.createLinearGradient(0, py, 0, py + 84);
      pg.addColorStop(0, '#8b5cf6'); pg.addColorStop(1, '#06b6d4');
      ctx.fillStyle = pg;
      ctx.beginPath(); ctx.roundRect(18, py, 12, 84, 6); ctx.fill();
      ctx.fillStyle = '#f472b6';
      ctx.beginPath(); ctx.roundRect(W - 30, ay, 12, 84, 6); ctx.fill();
      ctx.beginPath(); ctx.arc(ball.x, ball.y, 9, 0, Math.PI * 2);
      ctx.fillStyle = '#fff'; ctx.fill();
      ctx.font = '800 30px Inter, sans-serif'; ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fillText(pScore, W / 2 - 70, 44);
      ctx.fillText(aScore, W / 2 + 70, 44);
    };
    reset();
  };

  /* ---- Brick Breaker ---- */
  STARTERS.breaker = function (api) {
    var COLS = 8, ROWS = 5, BW = 68, BH = 20, GAP = 8, OX = (W - (COLS * BW + (COLS - 1) * GAP)) / 2, OY = 46;
    var COLORS = ['#a78bfa', '#818cf8', '#38bdf8', '#34d399', '#fbbf24'];
    var paddleX, ball, bricks, lives, score, launched, over;
    function newBricks() {
      bricks = [];
      for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) {
        bricks.push({ x: OX + c * (BW + GAP), y: OY + r * (BH + GAP), alive: true, color: COLORS[r] });
      }
    }
    function glueBall() { ball = { x: paddleX + 48, y: H - 40, vx: 3.2, vy: -3.8 }; }
    function reset() {
      paddleX = W / 2 - 48;
      lives = 3; score = 0; over = false;
      api.setScore(0);
      newBricks();
      launched = false; glueBall();
      api.msg('Move to aim, click or Space to launch.');
      api.sess.data = { launched: false };
    }
    function launch() {
      if (over || launched) return;
      launched = true;
      api.sess.data.launched = true;
      api.beep(660, 0.07);
    }
    cv.addEventListener('pointermove', function (e) {
      var p = canvasPos(e);
      paddleX = Math.max(0, Math.min(W - 96, p[0] - 48));
    }, { signal: api.signal });
    cv.addEventListener('pointerdown', launch, { signal: api.signal });
    api.sess.onAction = launch;
    api.sess.update = function (dt) {
      if (over) return;
      var f = Math.min(3, dt / 16.7);
      if (!launched) { ball.x = paddleX + 48; ball.y = H - 40; return; }
      ball.x += ball.vx * f; ball.y += ball.vy * f;
      api.sess.data.ballY = ball.y;
      if (ball.x < 9) { ball.x = 9; ball.vx = Math.abs(ball.vx); }
      if (ball.x > W - 9) { ball.x = W - 9; ball.vx = -Math.abs(ball.vx); }
      if (ball.y < 9) { ball.y = 9; ball.vy = Math.abs(ball.vy); }
      var pyTop = H - 26;
      if (ball.vy > 0 && ball.y >= pyTop - 9 && ball.y <= pyTop + 16 && ball.x > paddleX - 9 && ball.x < paddleX + 96 + 9) {
        var rel = (ball.x - (paddleX + 48)) / 48;
        ball.vx = rel * 4.6;
        ball.vy = -Math.sqrt(Math.max(6, 20 - rel * rel * 8));
        ball.y = pyTop - 9;
        api.beep(520, 0.06);
      }
      for (var i = 0; i < bricks.length; i++) {
        var b = bricks[i];
        if (b.alive && ball.x > b.x - 8 && ball.x < b.x + BW + 8 && ball.y > b.y - 8 && ball.y < b.y + BH + 8) {
          b.alive = false;
          score += 10;
          api.setScore(score);
          api.beep(760, 0.05);
          ball.vy = -ball.vy;
          break;
        }
      }
      if (!bricks.some(function (b) { return b.alive; })) {
        newBricks();
        ball.vx *= 1.12; ball.vy *= 1.12;
        api.msg('Level cleared! Bricks rebuilt, ball is faster.');
        api.beep(880, 0.14);
      }
      if (ball.y > H + 14) {
        lives--;
        if (lives <= 0) {
          over = true;
          api.over('Out of lives — you scored ' + score + '.', score);
        } else {
          launched = false;
          api.sess.data.launched = false;
          glueBall();
          api.msg('Ball lost — ' + lives + ' lives left. Click to launch.');
        }
      }
    };
    api.sess.draw = function () {
      ctx.fillStyle = '#050508'; ctx.fillRect(0, 0, W, H);
      bricks.forEach(function (b) {
        if (!b.alive) return;
        ctx.fillStyle = b.color;
        ctx.beginPath(); ctx.roundRect(b.x, b.y, BW, BH, 5); ctx.fill();
      });
      var pg = ctx.createLinearGradient(paddleX, 0, paddleX + 96, 0);
      pg.addColorStop(0, '#8b5cf6'); pg.addColorStop(1, '#06b6d4');
      ctx.fillStyle = pg;
      ctx.beginPath(); ctx.roundRect(paddleX, H - 26, 96, 12, 6); ctx.fill();
      ctx.beginPath(); ctx.arc(ball.x, ball.y, 8, 0, Math.PI * 2);
      ctx.fillStyle = '#fff'; ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.font = '800 15px Inter, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText('Lives ' + '●'.repeat(Math.max(0, lives)), 14, 26);
      if (!launched && !over) {
        ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,255,255,0.75)';
        ctx.fillText('Click or press Space to launch', W / 2, H - 52);
      }
    };
    reset();
  };

  /* ---- Flappy ---- */
  STARTERS.flappy = function (api) {
    var bird, pipes, frame, score, over;
    function reset() {
      bird = { y: H / 2, vy: 0, r: 14 };
      pipes = []; frame = 0; score = 0; over = false;
      api.setScore(0);
      api.msg('Click, tap or press Space to flap.');
      api.sess.data = { birdY: bird.y };
    }
    function flap() {
      if (over) return;
      bird.vy = -7.4;
      api.beep(700, 0.05, 'sine');
    }
    cv.addEventListener('pointerdown', flap, { signal: api.signal });
    api.sess.onAction = flap;
    api.sess.update = function (dt) {
      if (over) return;
      var upNow = !!(keys.ArrowUp || keys.w);
      if (upNow && !api.sess._upPrev) flap();
      api.sess._upPrev = upNow;
      var f = Math.min(2.4, dt / 16.7);
      frame++;
      bird.vy += 0.42 * f;
      bird.y += bird.vy * f;
      api.sess.data.birdY = bird.y;
      if (bird.y < bird.r) { bird.y = bird.r; bird.vy = 0; }
      if (frame % 92 === 0) {
        var gapY = 90 + Math.random() * (H - 220);
        pipes.push({ x: W + 10, gapY: gapY, passed: false });
      }
      for (var i = pipes.length - 1; i >= 0; i--) {
        var p = pipes[i];
        p.x -= 2.6 * f;
        if (!p.passed && p.x + 78 < 150) { p.passed = true; score++; api.setScore(score); api.beep(920, 0.06, 'sine'); }
        if (p.x < -90) pipes.splice(i, 1);
      }
      var bx = 150;
      var dead = bird.y > H - 18;
      for (var j = 0; j < pipes.length && !dead; j++) {
        var pp = pipes[j];
        if (bx + bird.r > pp.x && bx - bird.r < pp.x + 78) {
          if (bird.y - bird.r < pp.gapY || bird.y + bird.r > pp.gapY + 150) dead = true;
        }
      }
      if (dead) {
        over = true;
        api.beep(150, 0.25, 'sawtooth');
        api.over('You scored ' + score + '. The pipe wins this round.', score);
      }
    };
    api.sess.draw = function () {
      var sky = ctx.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, '#0b1026'); sky.addColorStop(1, '#172554');
      ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(255,255,255,0.65)';
      for (var i = 0; i < 42; i++) ctx.fillRect((i * 173) % W, (i * 97) % 180, 2, 2);
      pipes.forEach(function (p) {
        var pg = ctx.createLinearGradient(p.x, 0, p.x + 78, 0);
        pg.addColorStop(0, '#16a34a'); pg.addColorStop(1, '#4ade80');
        ctx.fillStyle = pg;
        ctx.fillRect(p.x, 0, 78, p.gapY);
        ctx.fillRect(p.x, p.gapY + 150, 78, H - p.gapY - 150);
        ctx.fillStyle = '#15803d';
        ctx.fillRect(p.x - 4, p.gapY - 22, 86, 22);
        ctx.fillRect(p.x - 4, p.gapY + 150, 86, 22);
      });
      ctx.fillStyle = '#14532d'; ctx.fillRect(0, H - 18, W, 18);
      var wing = Math.sin(frame * 0.5) * 5;
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath(); ctx.arc(150, bird.y, bird.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath(); ctx.ellipse(146, bird.y + wing, 10, 6, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#fb923c';
      ctx.beginPath(); ctx.moveTo(162, bird.y); ctx.lineTo(176, bird.y + 4); ctx.lineTo(162, bird.y + 8); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#111827';
      ctx.beginPath(); ctx.arc(156, bird.y - 4, 3, 0, Math.PI * 2); ctx.fill();
    };
    reset();
  };

  /* ---- Memory Match ---- */
  STARTERS.memory = function (api) {
    var EMOJIS = ['🐍', '🚀', '🎮', '👾', '🎲', '🏆', '💎', '🕹️'];
    var first, second, lock, matches, moves, startedAt, over;
    function shuffle(a) {
      for (var i = a.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var t = a[i]; a[i] = a[j]; a[j] = t;
      }
      return a;
    }
    function reset() {
      first = null; second = null; lock = false;
      matches = 0; moves = 0; over = false;
      startedAt = Date.now();
      api.setScore(0);
      api.sess.data = { moves: 0, matches: 0 };
      var deck = shuffle(EMOJIS.concat(EMOJIS));
      var stage = $('domStage');
      stage.innerHTML = '<div class="mem-grid"></div>';
      var grid = stage.firstChild;
      deck.forEach(function (em) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'mem-card';
        b.dataset.emoji = em;
        b.textContent = em;
        b.addEventListener('click', function () { flip(b); });
        grid.appendChild(b);
      });
      api.msg('Flip two cards — find all 8 pairs in as few moves as you can.');
    }
    function flip(btn) {
      if (lock || over || btn.classList.contains('flipped') || btn.classList.contains('matched')) return;
      btn.classList.add('flipped');
      api.beep(600, 0.05, 'sine');
      if (!first) { first = btn; return; }
      second = btn;
      moves++;
      api.setScore(moves);
      api.sess.data.moves = moves;
      if (first.dataset.emoji === second.dataset.emoji) {
        first.classList.add('matched'); second.classList.add('matched');
        matches++;
        api.sess.data.matches = matches;
        api.beep(920, 0.1, 'sine');
        first = null; second = null;
        api.msg('Match! ' + matches + ' of 8 pairs · ' + moves + ' moves.');
        if (matches === 8) {
          over = true;
          var secs = Math.round((Date.now() - startedAt) / 1000);
          api.over('All pairs matched in ' + moves + ' moves (' + secs + 's).', moves);
        }
      } else {
        lock = true;
        var a = first, b = second, sess = api.sess;
        first = null; second = null;
        setTimeout(function () {
          if (current !== sess) return;
          a.classList.remove('flipped'); b.classList.remove('flipped');
          lock = false;
        }, 620);
        api.msg('No match — ' + moves + ' moves so far.');
      }
    }
    api.sess.update = function () {
      if (over) return;
      api.sess.data.seconds = Math.floor((Date.now() - startedAt) / 1000);
    };
    reset();
  };

  /* ---- 2048 ---- */
  STARTERS.g2048 = function (api) {
    var grid, score, over, wonShown;
    function emptyCells() {
      var out = [];
      for (var i = 0; i < 16; i++) if (!grid[i]) out.push(i);
      return out;
    }
    function spawn() {
      var e = emptyCells();
      if (!e.length) return;
      var idx = e[Math.floor(Math.random() * e.length)];
      grid[idx] = Math.random() < 0.9 ? 2 : 4;
    }
    function reset() {
      grid = new Array(16).fill(0);
      score = 0; over = false; wonShown = false;
      api.setScore(0);
      spawn(); spawn();
      render();
      api.sess.data = { tiles: grid.slice() };
      api.msg('Slide with arrow keys / WASD / swipe. Merge twins to grow.');
    }
    function render() {
      var stage = $('domStage');
      if (!stage.querySelector('.t2048-grid')) {
        stage.innerHTML = '<div class="t2048-grid"></div>';
      }
      var g = stage.querySelector('.t2048-grid');
      g.innerHTML = '';
      grid.forEach(function (v) {
        var d = document.createElement('div');
        d.className = 't2048-cell' + (v ? ' v' + v : '');
        d.textContent = v || '';
        g.appendChild(d);
      });
    }
    function slideRow(row) {
      var vals = row.filter(function (v) { return v; });
      var out = [], gained = 0;
      for (var i = 0; i < vals.length; i++) {
        if (vals[i] === vals[i + 1]) { out.push(vals[i] * 2); gained += vals[i] * 2; i++; }
        else out.push(vals[i]);
      }
      while (out.length < 4) out.push(0);
      return { row: out, gained: gained };
    }
    function rotateCW(g) {
      var out = new Array(16);
      for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) out[c * 4 + (3 - r)] = g[r * 4 + c];
      return out;
    }
    function slide(dir) {
      if (over) return;
      var rotations = { left: 0, up: 3, right: 2, down: 1 };
      var g = grid.slice();
      for (var i = 0; i < rotations[dir]; i++) g = rotateCW(g);
      var gained = 0, moved = false;
      for (var r = 0; r < 4; r++) {
        var row = g.slice(r * 4, r * 4 + 4);
        var res = slideRow(row);
        gained += res.gained;
        for (var c = 0; c < 4; c++) { if (res.row[c] !== row[c]) moved = true; g[r * 4 + c] = res.row[c]; }
      }
      if (!moved) return;
      for (var k = 0; k < (4 - rotations[dir]) % 4; k++) g = rotateCW(g);
      grid = g;
      score += gained;
      api.setScore(score);
      if (gained > 0) api.beep(560, 0.05, 'sine');
      spawn();
      render();
      api.sess.data.tiles = grid.slice();
      if (!wonShown && grid.some(function (v) { return v >= 2048; })) {
        wonShown = true;
        api.msg('2048 reached! Keep going for a bigger score.');
        api.beep(990, 0.2, 'sine');
      }
      if (!canMove()) {
        over = true;
        api.over('No moves left — you scored ' + score + '.', score);
      }
    }
    function canMove() {
      if (emptyCells().length) return true;
      for (var r = 0; r < 4; r++) for (var c = 0; c < 4; c++) {
        var v = grid[r * 4 + c];
        if (c < 3 && grid[r * 4 + c + 1] === v) return true;
        if (r < 3 && grid[(r + 1) * 4 + c] === v) return true;
      }
      return false;
    }
    api.sess.slide = slide;
    /* swipe */
    var ts = null;
    $('domStage').addEventListener('pointerdown', function (e) { ts = [e.clientX, e.clientY]; }, { signal: api.signal });
    $('domStage').addEventListener('pointerup', function (e) {
      if (!ts) return;
      var dx = e.clientX - ts[0], dy = e.clientY - ts[1];
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
      if (Math.abs(dx) > Math.abs(dy)) slide(dx > 0 ? 'right' : 'left');
      else slide(dy > 0 ? 'down' : 'up');
      ts = null;
    }, { signal: api.signal });
    reset();
  };

  /* ---- Tetris ---- */
  STARTERS.tetris = function (api) {
    var COLS = 10, ROWS = 20, CELL = 21, OX = 150, OY = 6;
    var SHAPES = {
      I: [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]],
      O: [[1, 1], [1, 1]],
      T: [[0, 1, 0], [1, 1, 1], [0, 0, 0]],
      S: [[0, 1, 1], [1, 1, 0], [0, 0, 0]],
      Z: [[1, 1, 0], [0, 1, 1], [0, 0, 0]],
      J: [[1, 0, 0], [1, 1, 1], [0, 0, 0]],
      L: [[0, 0, 1], [1, 1, 1], [0, 0, 0]]
    };
    var COLORS = { I: '#22d3ee', O: '#fbbf24', T: '#a78bfa', S: '#34d399', Z: '#f87171', J: '#818cf8', L: '#fb923c' };
    var KEYS_LIST = Object.keys(SHAPES);
    var board, piece, nextKey, score, lines, level, dropAcc, over, moveCd, prevUp;
    function empty() { var b = []; for (var r = 0; r < ROWS; r++) b.push(new Array(COLS).fill(0)); return b; }
    function collides(mat, px, py) {
      for (var y = 0; y < mat.length; y++) for (var x = 0; x < mat[y].length; x++) {
        if (!mat[y][x]) continue;
        var bx = px + x, by = py + y;
        if (bx < 0 || bx >= COLS || by >= ROWS) return true;
        if (by >= 0 && board[by][bx]) return true;
      }
      return false;
    }
    function rotateCW(m) { return m[0].map(function (_, i) { return m.map(function (row) { return row[i]; }).reverse(); }); }
    function spawnNext() {
      var k = nextKey;
      nextKey = KEYS_LIST[Math.floor(Math.random() * KEYS_LIST.length)];
      piece = { key: k, mat: SHAPES[k].map(function (r) { return r.slice(); }), x: k === 'O' ? 4 : 3, y: k === 'I' ? -1 : 0 };
      if (collides(piece.mat, piece.x, piece.y)) {
        over = true;
        api.over('Stack topped out — you scored ' + score + ' (' + lines + ' lines).', score);
      }
      syncData();
    }
    function syncData() {
      if (piece) api.sess.data = { pieceY: piece.y, pieceX: piece.x, rot: piece.mat.map(function (r) { return r.join(''); }).join('/') };
    }
    function place() {
      for (var y = 0; y < piece.mat.length; y++) for (var x = 0; x < piece.mat[y].length; x++) {
        if (piece.mat[y][x]) {
          var by = piece.y + y;
          if (by >= 0) board[by][piece.x + x] = piece.key;
        }
      }
      var cleared = 0;
      for (var r = ROWS - 1; r >= 0; r--) {
        if (board[r].every(function (v) { return !!v; })) {
          board.splice(r, 1);
          board.unshift(new Array(COLS).fill(0));
          cleared++; r++;
        }
      }
      if (cleared) {
        score += [0, 100, 300, 500, 800][cleared] * level;
        lines += cleared;
        level = 1 + Math.floor(lines / 10);
        api.setScore(score);
        api.beep(880, 0.09, 'sine');
        api.msg(cleared + (cleared === 1 ? ' line' : ' lines') + ' cleared · Level ' + level + ' · ' + lines + ' lines total.');
      }
      spawnNext();
    }
    function tryMove(dx) {
      if (!piece || over) return;
      if (!collides(piece.mat, piece.x + dx, piece.y)) { piece.x += dx; syncData(); }
    }
    function tryRotate() {
      if (!piece || over) return;
      var rm = rotateCW(piece.mat);
      var kicks = [0, -1, 1, -2, 2];
      for (var i = 0; i < kicks.length; i++) {
        if (!collides(rm, piece.x + kicks[i], piece.y)) {
          piece.mat = rm; piece.x += kicks[i];
          api.beep(520, 0.04);
          syncData();
          return;
        }
      }
    }
    function hardDrop() {
      if (!piece || over) return;
      while (!collides(piece.mat, piece.x, piece.y + 1)) piece.y++;
      dropAcc = 0;
      place();
      api.beep(300, 0.08);
    }
    api.sess.onAction = hardDrop;
    function reset() {
      board = empty();
      score = 0; lines = 0; level = 1; dropAcc = 0; over = false; moveCd = 0; prevUp = false;
      api.setScore(0);
      nextKey = KEYS_LIST[Math.floor(Math.random() * KEYS_LIST.length)];
      spawnNext();
      api.msg('←→ move · ↑ rotate · ↓ soft drop · Space hard drop.');
    }
    api.sess.update = function (dt) {
      if (over || !piece) return;
      moveCd -= dt;
      if (keys.ArrowLeft && moveCd <= 0) { tryMove(-1); moveCd = 92; }
      else if (keys.ArrowRight && moveCd <= 0) { tryMove(1); moveCd = 92; }
      var upNow = !!(keys.ArrowUp || keys.w);
      if (upNow && !prevUp) tryRotate();
      prevUp = upNow;
      var soft = keys.ArrowDown || keys.s;
      dropAcc += dt * (soft ? 9 : 1);
      var interval = Math.max(85, 680 - (level - 1) * 52);
      while (dropAcc > interval) {
        dropAcc -= interval;
        if (!collides(piece.mat, piece.x, piece.y + 1)) { piece.y++; syncData(); }
        else { place(); break; }
      }
    };
    api.sess.draw = function () {
      ctx.fillStyle = '#050508'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#0f172a'; ctx.fillRect(OX - 6, OY - 4, COLS * CELL + 12, ROWS * CELL + 8);
      ctx.strokeStyle = 'rgba(255,255,255,0.06)';
      for (var gx = 0; gx <= COLS; gx++) { ctx.beginPath(); ctx.moveTo(OX + gx * CELL, OY); ctx.lineTo(OX + gx * CELL, OY + ROWS * CELL); ctx.stroke(); }
      function cellVal(x, y, ch, alpha) {
        ctx.globalAlpha = alpha;
        ctx.fillStyle = COLORS[ch];
        ctx.beginPath(); ctx.roundRect(OX + x * CELL + 1, OY + y * CELL + 1, CELL - 2, CELL - 2, 4); ctx.fill();
        ctx.globalAlpha = 1;
      }
      for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) if (board[r][c]) cellVal(c, r, board[r][c], 1);
      if (piece && !over) {
        var gy = piece.y;
        while (!collides(piece.mat, piece.x, gy + 1)) gy++;
        for (var y2 = 0; y2 < piece.mat.length; y2++) for (var x2 = 0; x2 < piece.mat[y2].length; x2++) {
          if (piece.mat[y2][x2] && gy + y2 >= 0) cellVal(piece.x + x2, gy + y2, piece.key, 0.22);
        }
        for (var y3 = 0; y3 < piece.mat.length; y3++) for (var x3 = 0; x3 < piece.mat[y3].length; x3++) {
          if (piece.mat[y3][x3] && piece.y + y3 >= 0) cellVal(piece.x + x3, piece.y + y3, piece.key, 1);
        }
      }
      var sx = OX + COLS * CELL + 28;
      ctx.fillStyle = '#e4e4e7'; ctx.font = '800 13px Inter, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText('NEXT', sx, OY + 22);
      ctx.fillStyle = '#0f172a'; ctx.fillRect(sx - 8, OY + 30, 92, 76);
      var nm = SHAPES[nextKey];
      nm.forEach(function (row, yy) {
        row.forEach(function (v, xx) {
          if (!v) return;
          ctx.fillStyle = COLORS[nextKey];
          ctx.fillRect(sx + xx * 17 + 6, OY + 42 + yy * 17, 15, 15);
        });
      });
      ctx.fillStyle = '#e4e4e7';
      ctx.fillText('LEVEL ' + level, sx, OY + 140);
      ctx.fillText('LINES ' + lines, sx, OY + 164);
      ctx.fillStyle = '#71717a'; ctx.font = '12px Inter, sans-serif';
      ctx.fillText('←→ move', sx, OY + 196);
      ctx.fillText('↑ rotate', sx, OY + 214);
      ctx.fillText('↓ soft drop', sx, OY + 232);
      ctx.fillText('Space: hard drop', sx, OY + 250);
    };
    reset();
  };

  /* ---- Space Invaders ---- */
  STARTERS.invaders = function (api) {
    var player, bullets, ebullets, aliens, offX, dirS, descendT, fireCd, lives, score, wave, over, invuln, booms;
    var ROWCOL = ['#f87171', '#fb923c', '#facc15', '#4ade80', '#38bdf8'];
    var ROWPTS = [30, 20, 20, 10, 10];
    function buildWave() {
      aliens = [];
      for (var r = 0; r < 5; r++) for (var c = 0; c < 9; c++) {
        aliens.push({ bx: 90 + c * 52, by: 54 + r * 34, row: r, alive: true });
      }
      offX = 0; dirS = 1;
    }
    function reset() {
      player = { x: W / 2, y: H - 44 };
      bullets = []; ebullets = []; booms = [];
      lives = 3; score = 0; wave = 1; over = false; fireCd = 0; invuln = 0;
      api.setScore(0);
      buildWave();
      api.msg('Move with ←→ or mouse · Space/click to fire. Wave 1 incoming.');
      syncData();
    }
    function syncData() {
      api.sess.data = { bullets: bullets.length, playerX: Math.round(player.x), lives: lives, wave: wave, aliensLeft: aliens.filter(function (a) { return a.alive; }).length };
    }
    function shoot() {
      if (over || fireCd > 0) return;
      bullets.push({ x: player.x, y: player.y - 20 });
      fireCd = 13;
      api.beep(900, 0.05);
    }
    api.sess.onAction = shoot;
    cv.addEventListener('pointermove', function (e) {
      var p = canvasPos(e);
      player.x = Math.max(26, Math.min(W - 26, p[0]));
    }, { signal: api.signal });
    cv.addEventListener('pointerdown', shoot, { signal: api.signal });
    api.sess.update = function (dt) {
      syncData();
      if (over) return;
      var f = Math.min(3, dt / 16.7);
      fireCd = Math.max(0, fireCd - f);
      if (keys.ArrowLeft || keys.a) player.x -= 4.6 * f;
      if (keys.ArrowRight || keys.d) player.x += 4.6 * f;
      player.x = Math.max(26, Math.min(W - 26, player.x));
      if (invuln > 0) invuln -= f;
      var speed = (0.55 + wave * 0.16) * f;
      offX += dirS * speed;
      var minX = Infinity, maxX = -Infinity;
      aliens.forEach(function (a) {
        if (!a.alive) return;
        var ax = a.bx + offX;
        if (ax < minX) minX = ax;
        if (ax > maxX) maxX = ax;
      });
      if (maxX > W - 60) dirS = -1;
      if (minX < 44) dirS = 1;
      descendT += f;
      if (descendT > 46) {
        descendT = 0;
        aliens.forEach(function (a) { a.by += 13; });
        var reached = aliens.some(function (a) { return a.alive && a.by > H - 110; });
        if (reached) { lives = 0; endGame(false); return; }
      }
      bullets = bullets.filter(function (b) {
        b.y -= 6.4 * f;
        return b.y > -12;
      });
      for (var bi = bullets.length - 1; bi >= 0; bi--) {
        var b = bullets[bi], hit = false;
        for (var ai = 0; ai < aliens.length; ai++) {
          var a = aliens[ai];
          if (!a.alive) continue;
          var ax2 = a.bx + offX;
          if (Math.abs(b.x - ax2) < 22 && Math.abs(b.y - a.by) < 17) {
            a.alive = false; hit = true;
            score += ROWPTS[a.row];
            booms.push({ x: ax2, y: a.by, t: 0 });
            api.setScore(score);
            api.beep(520, 0.07);
            break;
          }
        }
        if (hit) bullets.splice(bi, 1);
      }
      if (!aliens.some(function (a) { return a.alive; })) {
        wave++;
        api.msg('Wave cleared! Wave ' + wave + ' is faster…');
        api.beep(990, 0.16, 'sine');
        buildWave();
        return;
      }
      var shooters = aliens.filter(function (a) { return a.alive; });
      if (shooters.length && Math.random() < 0.006 + wave * 0.0016) {
        var s = shooters[Math.floor(Math.random() * shooters.length)];
        ebullets.push({ x: s.bx + offX, y: s.by + 16 });
      }
      ebullets = ebullets.filter(function (b) {
        b.y += 3.1 * f;
        if (invuln <= 0 && Math.hypot(b.x - player.x, b.y - player.y) < 20) {
          lives--;
          invuln = 95;
          booms.push({ x: player.x, y: player.y, t: 0 });
          api.beep(160, 0.2, 'sawtooth');
          if (lives <= 0) { endGame(true); return false; }
          api.msg('Hull hit! Lives left: ' + lives + '.');
          return false;
        }
        return b.y < H + 12;
      });
      booms = booms.filter(function (bm) { bm.t += f; return bm.t < 16; });
    };
    function endGame(hitByFire) {
      over = true;
      api.beep(120, 0.35, 'sawtooth');
      api.over(hitByFire ? 'Ship destroyed — final score ' + score + '.' : 'The swarm reached Earth — score ' + score + '.', score);
    }
    api.sess.draw = function () {
      ctx.fillStyle = '#050508'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      for (var i = 0; i < 42; i++) ctx.fillRect((i * 173) % W, (i * 97) % H, 1.8, 1.8);
      aliens.forEach(function (a) {
        if (!a.alive) return;
        var ax = a.bx + offX, col = ROWCOL[a.row];
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.roundRect(ax - 17, a.by - 11, 34, 22, 7); ctx.fill();
        ctx.fillRect(ax - 23, a.by + 2, 8, 8); ctx.fillRect(ax + 15, a.by + 2, 8, 8);
        ctx.fillStyle = '#050508';
        ctx.beginPath(); ctx.arc(ax - 7, a.by - 2, 3.4, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(ax + 7, a.by - 2, 3.4, 0, Math.PI * 2); ctx.fill();
      });
      ctx.fillStyle = '#fde68a';
      bullets.forEach(function (b) { ctx.fillRect(b.x - 2, b.y - 8, 4, 14); });
      ctx.fillStyle = '#f472b6';
      ebullets.forEach(function (b) { ctx.beginPath(); ctx.arc(b.x, b.y, 4, 0, Math.PI * 2); ctx.fill(); });
      booms.forEach(function (bm) {
        ctx.strokeStyle = 'rgba(251,191,36,' + Math.max(0, 1 - bm.t / 16) + ')';
        ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(bm.x, bm.y, 6 + bm.t * 2.2, 0, Math.PI * 2); ctx.stroke();
      });
      if (!(invuln > 0 && Math.floor(invuln / 5) % 2 === 0)) {
        var pg = ctx.createLinearGradient(player.x - 24, 0, player.x + 24, 0);
        pg.addColorStop(0, '#22d3ee'); pg.addColorStop(1, '#8b5cf6');
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.moveTo(player.x, player.y - 22);
        ctx.lineTo(player.x + 24, player.y + 14);
        ctx.lineTo(player.x + 8, player.y + 8);
        ctx.lineTo(player.x - 8, player.y + 8);
        ctx.lineTo(player.x - 24, player.y + 14);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.font = '800 14px Inter, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText('♥'.repeat(Math.max(0, lives)) + '  Wave ' + wave, 14, 24);
    };
    reset();
  };

  /* ---- Minesweeper ---- */
  STARTERS.minesweeper = function (api) {
    var N = 9, MINES = 10;
    var mines, revealed, flags, started, over, t0;
    function keyOf(r, c) { return r * N + c; }
    function reset() {
      mines = null;
      revealed = new Array(N * N).fill(false);
      flags = new Array(N * N).fill(false);
      started = false; over = false; t0 = 0;
      api.setScore(0);
      api.sess.data = { revealed: 0, mines: MINES, over: false, seconds: 0 };
      render();
      api.msg('9×9 field · 10 mines. Click a cell to start (first click is always safe). Right-click flags.');
    }
    function placeMines(safeR, safeC) {
      mines = new Set();
      while (mines.size < MINES) {
        var r = Math.floor(Math.random() * N), c = Math.floor(Math.random() * N);
        if (Math.abs(r - safeR) <= 1 && Math.abs(c - safeC) <= 1) continue;
        mines.add(keyOf(r, c));
      }
    }
    function neigh(r, c) {
      var out = [];
      for (var dr = -1; dr <= 1; dr++) for (var dc = -1; dc <= 1; dc++) {
        if (!dr && !dc) continue;
        var nr = r + dr, nc = c + dc;
        if (nr >= 0 && nc >= 0 && nr < N && nc < N) out.push([nr, nc]);
      }
      return out;
    }
    function adjMines(r, c) {
      return neigh(r, c).filter(function (p) { return mines.has(keyOf(p[0], p[1])); }).length;
    }
    function reveal(r, c) {
      var stack = [[r, c]];
      while (stack.length) {
        var cur = stack.pop();
        var k = keyOf(cur[0], cur[1]);
        if (revealed[k] || flags[k]) continue;
        revealed[k] = true;
        if (adjMines(cur[0], cur[1]) === 0 && !mines.has(k)) {
          neigh(cur[0], cur[1]).forEach(function (p) { if (!revealed[keyOf(p[0], p[1])]) stack.push(p); });
        }
      }
    }
    function revealedCount() { return revealed.filter(Boolean).length; }
    function render() {
      var stage = $('domStage');
      stage.innerHTML = '<div class="ms-grid"></div>';
      var g = stage.firstChild;
      for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) {
        (function (r, c) {
          var b = document.createElement('button');
          b.type = 'button';
          var k = keyOf(r, c);
          b.className = 'ms-cell';
          if (flags[k]) { b.textContent = '🚩'; b.classList.add('flagged'); }
          else if (revealed[k]) {
            b.classList.add('revealed');
            if (mines && mines.has(k)) b.textContent = '💣';
            else {
              var n = adjMines(r, c);
              b.textContent = n ? String(n) : '';
              if (n) b.classList.add('n' + n);
            }
          }
          b.addEventListener('click', function () { onCell(r, c, false); });
          b.addEventListener('contextmenu', function (e) { e.preventDefault(); onCell(r, c, true); });
          g.appendChild(b);
        })(r, c);
      }
    }
    function onCell(r, c, isFlag) {
      if (over) return;
      var k = keyOf(r, c);
      if (isFlag) {
        if (revealed[k]) return;
        flags[k] = !flags[k];
        render();
        return;
      }
      if (flags[k] || revealed[k]) return;
      if (!started) {
        placeMines(r, c);
        started = true;
        t0 = Date.now();
      }
      if (mines.has(k)) {
        over = true;
        mines.forEach(function (mk) { revealed[mk] = true; });
        render();
        api.beep(120, 0.3, 'sawtooth');
        api.msg('Boom! You hit a mine. Restart to try again.');
        api.sess.data = { revealed: revealedCount(), mines: MINES, over: true, seconds: Math.floor((Date.now() - t0) / 1000) };
        return;
      }
      reveal(r, c);
      api.beep(700, 0.04, 'sine');
      render();
      var secs = Math.floor((Date.now() - t0) / 1000);
      api.setScore(started ? secs : 0);
      api.sess.data = { revealed: revealedCount(), mines: MINES, over: false, seconds: secs };
      if (revealedCount() === N * N - MINES) {
        over = true;
        api.over('Field cleared in ' + secs + 's — clean sweep!', secs);
      } else {
        api.msg(revealedCount() + ' / ' + (N * N - MINES) + ' safe cells revealed · ' + secs + 's');
      }
    }
    api.sess.update = function () {
      if (!started || over) return;
      var secs = Math.floor((Date.now() - t0) / 1000);
      if (api.sess.data.seconds !== secs) {
        api.sess.data.seconds = secs;
        api.setScore(secs);
      }
    };
    reset();
  };

  /* ---- Tic-Tac-Toe ---- */
  STARTERS.tictactoe = function (api) {
    var LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
    var board, wins, draws, lock;
    function winner(b) {
      for (var i = 0; i < LINES.length; i++) {
        var L = LINES[i];
        if (b[L[0]] && b[L[0]] === b[L[1]] && b[L[1]] === b[L[2]]) return b[L[0]];
      }
      return b.every(function (v) { return !!v; }) ? 'draw' : null;
    }
    function minimax(b, isMax, depth) {
      var w = winner(b);
      if (w === 'O') return 10 - depth;
      if (w === 'X') return depth - 10;
      if (w === 'draw') return 0;
      var best = isMax ? -Infinity : Infinity;
      for (var i = 0; i < 9; i++) {
        if (b[i]) continue;
        b[i] = isMax ? 'O' : 'X';
        var s = minimax(b, !isMax, depth + 1);
        b[i] = '';
        best = isMax ? Math.max(best, s) : Math.min(best, s);
      }
      return best;
    }
    function aiMove() {
      var empties = [];
      board.forEach(function (v, i) { if (!v) empties.push(i); });
      if (!empties.length) return;
      var pick;
      if (Math.random() < 0.18) {
        pick = empties[Math.floor(Math.random() * empties.length)];
      } else {
        var bestScore = -Infinity, cands = [];
        empties.forEach(function (i) {
          board[i] = 'O';
          var s = minimax(board, false, 0);
          board[i] = '';
          if (s > bestScore) { bestScore = s; cands = [i]; }
          else if (s === bestScore) cands.push(i);
        });
        pick = cands[Math.floor(Math.random() * cands.length)];
      }
      board[pick] = 'O';
    }
    function render() {
      var stage = $('domStage');
      if (!stage.querySelector('.ttt-grid')) stage.innerHTML = '<div class="ttt-grid"></div>';
      var g = stage.querySelector('.ttt-grid');
      g.innerHTML = '';
      board.forEach(function (v, i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'ttt-cell' + (v ? ' ttt-' + v.toLowerCase() : '');
        b.textContent = v;
        b.disabled = !!v || lock;
        b.addEventListener('click', function () { play(i); });
        g.appendChild(b);
      });
    }
    function syncData() { api.sess.data = { wins: wins, draws: draws, board: board.join(','), turn: 'X' }; }
    function newRound() {
      board = new Array(9).fill('');
      lock = false;
      render();
      syncData();
      api.msg('Your turn (X). Wins ' + wins + ' · Draws ' + draws + '.');
    }
    function endRound(result) {
      lock = true;
      render();
      var sess = api.sess;
      if (result === 'X') {
        wins++;
        api.setScore(wins);
        api.over('You win the round! Total wins: ' + wins + '.', wins);
        api.beep(880, 0.12, 'sine');
      } else if (result === 'O') {
        api.msg('AI takes the round. Wins ' + wins + ' · Draws ' + draws + '.');
        api.beep(200, 0.15, 'sawtooth');
      } else {
        draws++;
        api.msg('Draw — honours even. Wins ' + wins + ' · Draws ' + draws + '.');
      }
      syncData();
      setTimeout(function () { if (current === sess) newRound(); }, 1300);
    }
    function play(i) {
      if (lock || board[i]) return;
      board[i] = 'X';
      api.beep(620, 0.05, 'sine');
      var w = winner(board);
      render();
      if (w) { endRound(w); return; }
      lock = true;
      render();
      var sess = api.sess;
      setTimeout(function () {
        if (current !== sess) return;
        aiMove();
        api.beep(440, 0.05, 'sine');
        lock = false;
        var w2 = winner(board);
        render();
        syncData();
        if (w2) endRound(w2);
        else api.msg('Your turn (X). Wins ' + wins + ' · Draws ' + draws + '.');
      }, 380);
    }
    function reset() {
      wins = 0; draws = 0; lock = false;
      api.setScore(0);
      board = new Array(9).fill('');
      render();
      syncData();
      api.msg('Your turn (X) — the AI rarely loses. Draw it if you can.');
    }
    reset();
  };

  /* ---- Hangman ---- */
  STARTERS.hangman = function (api) {
    var WORDS = ['JAVASCRIPT', 'CODEKHAZANA', 'KEYBOARD', 'DEVELOPER', 'TREASURE', 'BROWSER', 'ALGORITHM', 'NETWORK', 'GALAXY', 'PIXEL', 'CIPHER', 'ARCADE'];
    var word, guessed, wrong, wins, over;
    function drawGallows() {
      var c2 = document.getElementById('hangCv');
      if (!c2) return;
      var g = c2.getContext('2d');
      g.clearRect(0, 0, 280, 210);
      g.strokeStyle = '#a8a29e'; g.lineWidth = 5; g.lineCap = 'round';
      g.beginPath();
      g.moveTo(18, 198); g.lineTo(262, 198);
      g.moveTo(48, 198); g.lineTo(48, 22);
      g.moveTo(48, 22); g.lineTo(150, 22);
      g.moveTo(150, 22); g.lineTo(150, 44);
      g.stroke();
      g.strokeStyle = '#f4f4f5'; g.lineWidth = 4;
      var parts = [
        function () { g.beginPath(); g.arc(150, 62, 18, 0, Math.PI * 2); g.stroke(); },
        function () { g.beginPath(); g.moveTo(150, 80); g.lineTo(150, 128); g.stroke(); },
        function () { g.beginPath(); g.moveTo(150, 94); g.lineTo(122, 112); g.stroke(); },
        function () { g.beginPath(); g.moveTo(150, 94); g.lineTo(178, 112); g.stroke(); },
        function () { g.beginPath(); g.moveTo(150, 128); g.lineTo(128, 162); g.stroke(); },
        function () { g.beginPath(); g.moveTo(150, 128); g.lineTo(172, 162); g.stroke(); }
      ];
      for (var i = 0; i < Math.min(wrong, 6); i++) parts[i]();
    }
    function render() {
      var stage = $('domStage');
      stage.innerHTML = '<div class="hang-wrap"><canvas id="hangCv" width="280" height="210"></canvas><div class="hang-side"><div class="hang-word"></div><div class="hang-keys"></div></div></div>';
      var wordEl = stage.querySelector('.hang-word');
      word.split('').forEach(function (ch) {
        var sp = document.createElement('span');
        sp.className = 'hang-slot';
        sp.textContent = guessed.has(ch) ? ch : '_';
        wordEl.appendChild(sp);
      });
      var keysEl = stage.querySelector('.hang-keys');
      'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach(function (L) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'hang-key';
        b.textContent = L;
        b.disabled = guessed.has(L);
        if (guessed.has(L)) b.classList.add(word.indexOf(L) >= 0 ? 'good' : 'bad');
        b.addEventListener('click', function () { guess(L); });
        keysEl.appendChild(b);
      });
      drawGallows();
    }
    function syncData() { api.sess.data = { word: word, wrong: wrong, guessed: Array.from(guessed) }; }
    function guess(L) {
      if (over || guessed.has(L)) return;
      guessed.add(L);
      if (word.indexOf(L) >= 0) {
        api.beep(760, 0.06, 'sine');
        render(); syncData();
        var solved = word.split('').every(function (ch) { return guessed.has(ch); });
        if (solved) {
          wins++;
          api.setScore(wins);
          api.over('Solved it: ' + word + '! Total wins: ' + wins + '.', wins);
          over = true;
          var sess = api.sess;
          setTimeout(function () { if (current === sess) newWord(); }, 1600);
        } else {
          api.msg(word.replace(/./g, function (ch) { return guessed.has(ch) ? ch : '_'; }).split('').join(' ') + ' — keep going.');
        }
      } else {
        wrong++;
        api.beep(180, 0.12, 'sawtooth');
        render(); syncData();
        if (wrong >= 6) {
          over = true;
          api.msg('Out of guesses — the word was ' + word + '.');
          var sess2 = api.sess;
          setTimeout(function () { if (current === sess2) newWord(); }, 1800);
        } else {
          api.msg('Wrong — ' + wrong + ' of 6 mistakes.');
        }
      }
    }
    function newWord() {
      var next = word;
      while (next === word) next = WORDS[Math.floor(Math.random() * WORDS.length)];
      word = next;
      guessed = new Set(); wrong = 0; over = false;
      render(); syncData();
      api.msg('New word — ' + word.length + ' letters. Wins: ' + wins + '.');
    }
    function reset() {
      wins = 0; over = false;
      api.setScore(0);
      word = WORDS[Math.floor(Math.random() * WORDS.length)];
      guessed = new Set(); wrong = 0;
      render(); syncData();
      api.msg('Guess the word letter by letter — 6 mistakes and it is over.');
    }
    reset();
  };

  /* ---- Simon ---- */
  STARTERS.simon = function (api) {
    var COLORS = ['#22c55e', '#ef4444', '#3b82f6', '#f59e0b'];
    var FREQS = [392, 440, 523.25, 659.25];
    var seq, pos, phase, completed;
    function syncData() { api.sess.data = { level: seq ? seq.length : 0, phase: phase, seq: seq ? seq.slice() : [], inputPos: pos }; }
    function flash(idx, dur) {
      var pads = $('domStage').querySelectorAll('.simon-pad');
      var pad = pads[idx];
      if (!pad) return;
      pad.classList.add('lit');
      api.beep(FREQS[idx], 0.18, 'sine');
      setTimeout(function () { pad.classList.remove('lit'); }, dur || 340);
    }
    function playSequence() {
      phase = 'show'; pos = 0;
      syncData();
      api.msg('Watch… (' + seq.length + ' lights)');
      var sess = api.sess;
      seq.forEach(function (padIdx, i) {
        setTimeout(function () { if (current === sess) flash(padIdx); }, 650 + i * 520);
      });
      setTimeout(function () {
        if (current !== sess) return;
        phase = 'input'; pos = 0;
        syncData();
        api.msg('Your turn — repeat ' + seq.length + ' light' + (seq.length === 1 ? '' : 's') + '.');
      }, 650 + seq.length * 520);
    }
    function nextRound() {
      seq.push(Math.floor(Math.random() * 4));
      playSequence();
    }
    function padPress(idx) {
      if (phase !== 'input') return;
      flash(idx, 220);
      if (idx === seq[pos]) {
        pos++;
        syncData();
        if (pos >= seq.length) {
          completed = seq.length;
          api.setScore(completed);
          phase = 'show';
          api.msg('Level ' + completed + ' complete! Next sequence…');
          var sess = api.sess;
          setTimeout(function () { if (current === sess) nextRound(); }, 850);
        }
      } else {
        phase = 'over';
        syncData();
        api.over('Wrong pad at level ' + seq.length + '. You completed ' + completed + ' round' + (completed === 1 ? '' : 's') + '.', completed);
      }
    }
    function reset() {
      seq = []; pos = 0; phase = 'show'; completed = 0;
      api.setScore(0);
      var stage = $('domStage');
      stage.innerHTML = '<div class="simon-grid"></div>';
      var g = stage.firstChild;
      COLORS.forEach(function (col, i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'simon-pad';
        b.style.background = col;
        b.setAttribute('aria-label', 'Pad ' + (i + 1));
        b.addEventListener('click', function () { padPress(i); });
        g.appendChild(b);
      });
      syncData();
      api.msg('Simon is thinking…');
      var sess = api.sess;
      setTimeout(function () { if (current === sess) nextRound(); }, 600);
    }
    reset();
  };

  /* ---- Aim Trainer ---- */
  STARTERS.aim = function (api) {
    var targets, score, streak, timeLeft, spawnT, over, mouse;
    function spawnTarget() {
      var r = 14 + Math.random() * 18;
      targets.push({ x: r + 8 + Math.random() * (W - 2 * r - 16), y: r + 8 + Math.random() * (H - 2 * r - 16), r: r, born: performance.now() });
    }
    function reset() {
      targets = []; score = 0; streak = 0; timeLeft = 30; spawnT = 0; over = false;
      mouse = { x: W / 2, y: H / 2 };
      api.setScore(0);
      spawnTarget(); spawnTarget();
      api.msg('30 seconds — smaller targets pay more. Streaks add bonus points.');
      syncData();
    }
    function syncData() {
      api.sess.data = { targets: targets.length, target: targets[0] ? { x: Math.round(targets[0].x), y: Math.round(targets[0].y), r: Math.round(targets[0].r) } : null, timeLeft: Math.ceil(timeLeft), score: score };
    }
    cv.addEventListener('pointermove', function (e) { mouse = canvasPos(e); }, { signal: api.signal });
    cv.addEventListener('pointerdown', function (e) {
      if (over) return;
      var p = canvasPos(e);
      mouse = p;
      var hitIdx = -1;
      for (var i = targets.length - 1; i >= 0; i--) {
        var t2 = targets[i];
        if (Math.hypot(p[0] - t2.x, p[1] - t2.y) <= t2.r) { hitIdx = i; break; }
      }
      if (hitIdx >= 0) {
        var t3 = targets.splice(hitIdx, 1)[0];
        streak++;
        var pts = Math.max(10, Math.round(800 / t3.r)) + (streak >= 3 ? 15 : 0);
        score += pts;
        api.setScore(score);
        api.beep(600 + streak * 60, 0.06, 'sine');
        api.msg('+' + pts + (streak >= 3 ? ' (streak ×' + streak + ')' : '') + ' · ' + Math.ceil(timeLeft) + 's left');
        spawnTarget();
      } else {
        streak = 0;
      }
      syncData();
    }, { signal: api.signal });
    api.sess.update = function (dt) {
      if (over) return;
      timeLeft -= dt / 1000;
      spawnT += dt;
      if (spawnT > 720 && targets.length < 4) { spawnT = 0; spawnTarget(); }
      targets = targets.filter(function (t2) { return performance.now() - t2.born < 2600; });
      if (timeLeft <= 0) {
        over = true;
        api.over('Time! You scored ' + score + '.', score);
      }
      syncData();
    };
    api.sess.draw = function () {
      ctx.fillStyle = '#050508'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(255,255,255,0.05)';
      for (var gx = 0; gx <= W; gx += 40) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke(); }
      for (var gy = 0; gy <= H; gy += 40) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke(); }
      targets.forEach(function (t2) {
        ctx.beginPath(); ctx.arc(t2.x, t2.y, t2.r, 0, Math.PI * 2); ctx.fillStyle = '#e11d48'; ctx.fill();
        ctx.beginPath(); ctx.arc(t2.x, t2.y, t2.r * 0.62, 0, Math.PI * 2); ctx.fillStyle = '#f8fafc'; ctx.fill();
        ctx.beginPath(); ctx.arc(t2.x, t2.y, t2.r * 0.3, 0, Math.PI * 2); ctx.fillStyle = '#e11d48'; ctx.fill();
      });
      ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(mouse.x, mouse.y, 12, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(mouse.x - 17, mouse.y); ctx.lineTo(mouse.x - 6, mouse.y);
      ctx.moveTo(mouse.x + 6, mouse.y); ctx.lineTo(mouse.x + 17, mouse.y);
      ctx.moveTo(mouse.x, mouse.y - 17); ctx.lineTo(mouse.x, mouse.y - 6);
      ctx.moveTo(mouse.x, mouse.y + 6); ctx.lineTo(mouse.x, mouse.y + 17);
      ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.font = '800 22px Inter, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText(Math.max(0, Math.ceil(timeLeft)) + 's', W / 2, 32);
    };
    reset();
  };

  /* ---- Reaction Time ---- */
  STARTERS.reaction = function (api) {
    var state, t0, timerId;
    function render() {
      $('domStage').innerHTML = '<button type="button" class="react-pad react-' + state + '"></button>';
      var pad = $('domStage').firstChild;
      pad.textContent = state === 'waiting' ? 'Wait for green…' : state === 'go' ? 'TAP!' : state === 'early' ? 'Too soon!' : state === 'done' ? (api.sess.data.ms + ' ms') : '…';
      pad.addEventListener('click', onPad);
    }
    function armRound() {
      state = 'waiting';
      api.sess.data = { state: state, ms: null };
      render();
      api.msg(state === 'waiting' ? 'Wait for green, then tap the pad as fast as you can.' : '');
      var sess = api.sess;
      timerId = setTimeout(function () {
        if (current !== sess || state !== 'waiting') return;
        state = 'go';
        t0 = performance.now();
        api.sess.data.state = 'go';
        render();
        api.beep(990, 0.08, 'sine');
      }, 1200 + Math.random() * 2400);
    }
    function onPad() {
      if (state === 'waiting') {
        clearTimeout(timerId);
        state = 'early';
        api.sess.data = { state: 'early', ms: null };
        render();
        api.beep(160, 0.18, 'sawtooth');
        api.msg('Too soon — you tapped before green. Press Restart to retry.');
      } else if (state === 'go') {
        var ms = Math.round(performance.now() - t0);
        state = 'done';
        api.sess.data = { state: 'done', ms: ms };
        render();
        api.setScore(ms);
        api.over('Reaction time: ' + ms + ' ms.', ms);
      }
    }
    function reset() {
      clearTimeout(timerId);
      api.setScore(0);
      armRound();
    }
    reset();
  };

  /* ---- Fruit Ninja ---- */
  STARTERS.fruit = function (api) {
    var fruits, halves, trail, slicing, spawnT, score, lives, over, lastSliceAt, combo;
    var FCOLORS = ['#f87171', '#fb923c', '#facc15', '#4ade80', '#a78bfa'];
    function spawnFruit() {
      var bomb = Math.random() < 0.16;
      fruits.push({
        x: 50 + Math.random() * (W - 100), y: H + 20,
        vx: (Math.random() - 0.5) * 2.2, vy: -(10.5 + Math.random() * 3),
        r: bomb ? 17 : 20 + Math.random() * 8,
        bomb: bomb, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 0.08,
        color: FCOLORS[Math.floor(Math.random() * FCOLORS.length)]
      });
    }
    function reset() {
      fruits = []; halves = []; trail = [];
      slicing = false; spawnT = 0; score = 0; lives = 3; over = false;
      lastSliceAt = 0; combo = 0;
      api.setScore(0);
      api.msg('Drag through fruit to slice it. Bombs cost a life — as does letting fruit drop.');
      api.sess.data = { fruits: 0, lives: lives };
    }
    function segDist(px, py, x1, y1, x2, y2) {
      var dx = x2 - x1, dy = y2 - y1;
      var len2 = dx * dx + dy * dy || 1;
      var t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2));
      var cx = x1 + t * dx, cy = y1 + t * dy;
      return Math.hypot(px - cx, py - cy);
    }
    function sliceFruit(f) {
      var now = performance.now();
      if (now - lastSliceAt < 140) combo++; else combo = 1;
      lastSliceAt = now;
      var pts = 10 + (combo >= 3 ? 15 : 0);
      score += pts;
      api.setScore(score);
      api.beep(900, 0.06, 'sine');
      halves.push({ x: f.x, y: f.y, vx: f.vx - 1.6, vy: f.vy * 0.5, rot: f.rot, vr: f.vr * 2, r: f.r, color: f.color, side: 1, t: 0 });
      halves.push({ x: f.x, y: f.y, vx: f.vx + 1.6, vy: f.vy * 0.5, rot: f.rot + 0.8, vr: -f.vr * 2, r: f.r, color: f.color, side: -1, t: 0 });
      api.msg('Sliced! +' + pts + (combo >= 3 ? ' · combo ×' + combo : '') + ' · Score ' + score);
    }
    function hitBomb() {
      lives--;
      api.beep(140, 0.22, 'sawtooth');
      combo = 0;
      if (lives <= 0) endGame('Boom! That was the last life — score ' + score + '.');
      else api.msg('Bomb! Lives left: ' + lives + '.');
    }
    function endGame(msg) {
      over = true;
      api.over(msg, score);
    }
    cv.addEventListener('pointerdown', function (e) {
      slicing = true;
      trail = [canvasPos(e)];
    }, { signal: api.signal });
    window.addEventListener('pointerup', function () { slicing = false; trail = []; }, { signal: api.signal });
    cv.addEventListener('pointermove', function (e) {
      if (!slicing || over) return;
      var p = canvasPos(e);
      var prev = trail[trail.length - 1];
      if (prev) {
        for (var i = fruits.length - 1; i >= 0; i--) {
          var f = fruits[i];
          if (segDist(f.x, f.y, prev[0], prev[1], p[0], p[1]) < f.r + 5) {
            fruits.splice(i, 1);
            if (f.bomb) hitBomb(); else sliceFruit(f);
            if (over) break;
          }
        }
      }
      trail.push(p);
      if (trail.length > 14) trail.shift();
      api.sess.data = { fruits: fruits.length, lives: lives, score: score };
    }, { signal: api.signal });
    api.sess.update = function (dt) {
      if (over) return;
      var f = Math.min(2.4, dt / 16.7);
      spawnT += dt;
      if (spawnT > 760) { spawnT = 0; spawnFruit(); if (Math.random() < 0.4) spawnFruit(); }
      fruits = fruits.filter(function (fr) {
        fr.x += fr.vx * f; fr.y += fr.vy * f; fr.vy += 0.22 * f; fr.rot += fr.vr * f;
        if (fr.y > H + 30) {
          if (!fr.bomb) {
            lives--;
            combo = 0;
            if (lives <= 0) { endGame('Too much fruit dropped — score ' + score + '.'); return false; }
            api.msg('Splatted on the floor! Lives left: ' + lives + '.');
          }
          return false;
        }
        return true;
      });
      halves = halves.filter(function (h) {
        h.x += h.vx * f; h.y += h.vy * f; h.vy += 0.22 * f; h.rot += h.vr * f; h.t += f;
        return h.y < H + 40 && h.t < 90;
      });
      api.sess.data = { fruits: fruits.length, lives: lives, score: score };
    };
    api.sess.draw = function () {
      ctx.fillStyle = '#241207'; ctx.fillRect(0, 0, W, H);
      var g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#3b1d0a'); g.addColorStop(1, '#160b04');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#78350f'; ctx.fillRect(0, H - 26, W, 26);
      fruits.forEach(function (fr) {
        ctx.save(); ctx.translate(fr.x, fr.y); ctx.rotate(fr.rot);
        if (fr.bomb) {
          ctx.fillStyle = '#1f2937';
          ctx.beginPath(); ctx.arc(0, 0, fr.r, 0, Math.PI * 2); ctx.fill();
          ctx.font = fr.r + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.fillText('💣', 0, 1);
        } else {
          ctx.fillStyle = fr.color;
          ctx.beginPath(); ctx.arc(0, 0, fr.r, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.35)';
          ctx.beginPath(); ctx.arc(-fr.r * 0.35, -fr.r * 0.35, fr.r * 0.28, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#16a34a';
          ctx.fillRect(-2, -fr.r - 6, 4, 8);
        }
        ctx.restore();
      });
      halves.forEach(function (h) {
        ctx.save(); ctx.translate(h.x, h.y); ctx.rotate(h.rot);
        ctx.globalAlpha = Math.max(0, 1 - h.t / 90);
        ctx.fillStyle = h.color;
        ctx.beginPath();
        ctx.arc(0, 0, h.r, h.side > 0 ? -Math.PI / 2 : Math.PI / 2, h.side > 0 ? Math.PI / 2 : Math.PI * 1.5);
        ctx.closePath(); ctx.fill();
        ctx.restore();
      });
      ctx.globalAlpha = 1;
      if (trail.length > 1) {
        ctx.beginPath();
        trail.forEach(function (p, i) { if (i === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); });
        ctx.strokeStyle = 'rgba(125,211,252,0.85)'; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.stroke();
      }
      ctx.fillStyle = '#fff'; ctx.font = '800 15px Inter, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText('♥'.repeat(Math.max(0, lives)) + '  Score ' + score, 14, 26);
    };
    reset();
  };

  /* ---- Neon Dash ---- */
  STARTERS.dash = function (api) {
    var cubeY, vy, rot, obstacles, speed, score, over, distAcc, prevUp;
    var GY = H - 64, CX = 110;
    function reset() {
      cubeY = GY - 34; vy = 0; rot = 0;
      obstacles = []; speed = 3.4; score = 0; over = false; distAcc = 0; prevUp = false;
      api.setScore(0);
      api.msg('Click, tap, Space or ↑ to jump the spikes.');
      api.sess.data = { y: Math.round(cubeY), score: 0 };
    }
    function jump() {
      if (over) return;
      if (cubeY >= GY - 34) { vy = -11.5; api.beep(700, 0.06, 'sine'); }
    }
    cv.addEventListener('pointerdown', jump, { signal: api.signal });
    api.sess.onAction = jump;
    api.sess.update = function (dt) {
      if (over) return;
      var f = Math.min(2.6, dt / 16.7);
      var upNow = !!(keys.ArrowUp || keys.w);
      if (upNow && !prevUp) jump();
      prevUp = upNow;
      vy += 0.62 * f;
      cubeY += vy * f;
      if (cubeY >= GY - 34) {
        if (vy > 8) api.beep(340, 0.05);
        cubeY = GY - 34; vy = 0; rot = 0;
      } else {
        rot += 0.11 * f;
      }
      speed = Math.min(8.5, speed + 0.0022 * f);
      distAcc += speed * f;
      if (distAcc > 150) {
        distAcc = 0;
        score += 10;
        api.setScore(score);
        api.beep(920, 0.04, 'sine');
      }
      obstacles = obstacles.filter(function (o) { return o.x > -50; });
      obstacles.forEach(function (o) { o.x -= speed * f; });
      var lastX = obstacles.length ? obstacles[obstacles.length - 1].x : -999;
      if (W - lastX > 240 && Math.random() < 0.012 * f) {
        var h = 34 + (Math.random() < 0.3 ? 18 : 0);
        obstacles.push({ x: W + 30, h: h, w: 26 });
      }
      for (var i = 0; i < obstacles.length; i++) {
        var o = obstacles[i];
        var shrink = 7;
        if (CX + 17 - shrink > o.x && CX - 17 + shrink < o.x + o.w && cubeY + 34 - shrink > GY - o.h) {
          over = true;
          api.beep(150, 0.25, 'sawtooth');
          api.over('Crashed into the spikes — score ' + score + '.', score);
          break;
        }
      }
      api.sess.data = { y: Math.round(cubeY), score: score, speed: Math.round(speed * 10) / 10, rot: Math.round(rot * 10) / 10 };
    };
    api.sess.draw = function () {
      ctx.fillStyle = '#050508'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(56,189,248,0.14)';
      for (var i = 0; i < 40; i++) ctx.fillRect((i * 173 + 60) % W, (i * 97) % 150, 2, 2);
      ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, GY + 2); ctx.lineTo(W, GY + 2); ctx.stroke();
      ctx.strokeStyle = 'rgba(34,211,238,0.25)'; ctx.lineWidth = 1.5;
      for (var gx = 0; gx < W; gx += 44) {
        var off = (gx + (performance.now() / 12 * speed)) % 44;
        ctx.beginPath(); ctx.moveTo(gx + off - 22, GY + 2); ctx.lineTo(gx + off - 34, GY + 26); ctx.stroke();
      }
      obstacles.forEach(function (o) {
        ctx.fillStyle = '#f43f5e';
        ctx.beginPath();
        ctx.moveTo(o.x, GY + 2); ctx.lineTo(o.x + o.w / 2, GY + 2 - o.h); ctx.lineTo(o.x + o.w, GY + 2);
        ctx.closePath(); ctx.fill();
      });
      ctx.save();
      ctx.translate(CX, cubeY + 17);
      ctx.rotate(rot);
      var pg = ctx.createLinearGradient(-17, -17, 17, 17);
      pg.addColorStop(0, '#8b5cf6'); pg.addColorStop(1, '#22d3ee');
      ctx.fillStyle = pg;
      ctx.beginPath(); ctx.roundRect(-17, -17, 34, 34, 7); ctx.fill();
      ctx.fillStyle = '#050508';
      ctx.fillRect(2, -9, 6, 6);
      ctx.restore();
      ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.font = '800 14px Inter, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText('Speed ×' + (speed / 3.4).toFixed(1), 14, 26);
    };
    reset();
  };

  /* ---- Cannon Strike ---- */
  STARTERS.cannon = function (api) {
    var angle, power, proj, blocks, parts, shells, score, wave;
    function buildWave() {
      blocks = [];
      var towers = 3;
      for (var t = 0; t < towers; t++) {
        var tx = 400 + t * 78 + Math.random() * 16;
        var rows = 2 + Math.floor(Math.random() * 3) + Math.min(2, wave - 1);
        for (var r = 0; r < rows; r++) {
          blocks.push({ x: tx, y: H - 56 - (r + 1) * 30, w: 58, h: 30, hp: r === 0 ? 2 : 1 });
        }
      }
    }
    function reset() {
      angle = 42; power = 62; proj = null; parts = [];
      shells = 10; score = 0; wave = 1;
      api.setScore(0);
      buildWave();
      api.msg('↑↓ angle · ←→ power · Space fires. 10 shells — make them count.');
      syncData();
    }
    function syncData() {
      api.sess.data = { angle: Math.round(angle), power: Math.round(power), shells: shells, projectile: !!proj, blocksLeft: blocks.filter(function (b) { return b.hp > 0; }).length };
    }
    function fire() {
      if (proj || shells <= 0) return;
      var rad = angle * Math.PI / 180;
      var sp = power / 9;
      proj = { x: 78, y: H - 66, vx: Math.cos(rad) * sp, vy: -Math.sin(rad) * sp };
      shells--;
      api.beep(180, 0.18, 'sawtooth');
      syncData();
    }
    api.sess.onAction = fire;
    cv.addEventListener('pointerdown', fire, { signal: api.signal });
    api.sess.update = function (dt) {
      var f = Math.min(2.6, dt / 16.7);
      if (keys.ArrowUp) angle += 0.7 * f;
      if (keys.ArrowDown) angle -= 0.7 * f;
      if (keys.ArrowRight) power += 0.8 * f;
      if (keys.ArrowLeft) power -= 0.8 * f;
      angle = Math.max(5, Math.min(82, angle));
      power = Math.max(20, Math.min(100, power));
      parts = parts.filter(function (p) { p.x += p.vx * f; p.y += p.vy * f; p.vy += 0.16 * f; p.t += f; return p.t < 34 && p.y < H + 20; });
      if (proj) {
        proj.vy += 0.16 * f;
        proj.x += proj.vx * f;
        proj.y += proj.vy * f;
        var boom = false;
        for (var i = 0; i < blocks.length; i++) {
          var b = blocks[i];
          if (b.hp > 0 && proj.x > b.x - 8 && proj.x < b.x + b.w + 8 && proj.y > b.y - 8 && proj.y < b.y + b.h + 8) {
            b.hp--;
            boom = true;
            for (var k = 0; k < 10; k++) parts.push({ x: proj.x, y: proj.y, vx: (Math.random() - 0.5) * 5, vy: (Math.random() - 0.5) * 5, t: 0 });
            if (b.hp <= 0) { score += 100; api.setScore(score); api.msg('Tower block destroyed! +100 · Shells left ' + shells + '.'); }
            else { score += 40; api.setScore(score); api.msg('Hit! The block cracked (+40).'); }
            api.beep(240, 0.12, 'sawtooth');
            break;
          }
        }
        if (boom || proj.x > W + 20 || proj.y > H + 16) {
          proj = null;
          if (shells <= 0 && !blocks.some(function (b) { return b.hp > 0; })) { /* still finishing below */ }
          if (!blocks.some(function (b) { return b.hp > 0; })) {
            wave++;
            score += 150;
            api.setScore(score);
            api.msg('Wave ' + (wave - 1) + ' demolished! +150 bonus. Wave ' + wave + ' rising…');
            api.beep(880, 0.18, 'sine');
            buildWave();
          } else if (shells <= 0) {
            api.over('Out of shells — you scored ' + score + '.', score);
          }
        }
      }
      syncData();
    };
    api.sess.draw = function () {
      ctx.fillStyle = '#0b1026'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      for (var i = 0; i < 36; i++) ctx.fillRect((i * 173) % W, (i * 89) % 170, 2, 2);
      ctx.fillStyle = '#14532d'; ctx.fillRect(0, H - 34, W, 34);
      if (!proj) {
        var rad = angle * Math.PI / 180;
        ctx.fillStyle = 'rgba(253,224,171,0.5)';
        var px = 78, py = H - 66, vx = Math.cos(rad) * power / 9, vy = -Math.sin(rad) * power / 9;
        for (var s2 = 1; s2 <= 42; s2++) {
          var tt = s2 * 2.4;
          var dx2 = px + vx * tt, dy2 = py + vy * tt + 0.08 * tt * tt;
          if (dx2 > W || dy2 > H) break;
          ctx.beginPath(); ctx.arc(dx2, dy2, 2.2, 0, Math.PI * 2); ctx.fill();
        }
      }
      blocks.forEach(function (b) {
        if (b.hp <= 0) return;
        ctx.fillStyle = b.hp === 2 ? '#b45309' : '#92400e';
        ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 4); ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1.5;
        ctx.strokeRect(b.x + 3, b.y + 3, b.w - 6, b.h - 6);
      });
      ctx.fillStyle = '#374151';
      ctx.beginPath(); ctx.roundRect(46, H - 58, 64, 24, 8); ctx.fill();
      ctx.save(); ctx.translate(78, H - 52); ctx.rotate(-angle * Math.PI / 180);
      ctx.fillStyle = '#6b7280'; ctx.fillRect(0, -7, 46, 14);
      ctx.restore();
      ctx.beginPath(); ctx.arc(68, H - 42, 15, 0, Math.PI * 2); ctx.fillStyle = '#1f2937'; ctx.fill();
      parts.forEach(function (p) {
        ctx.fillStyle = 'rgba(251,191,36,' + Math.max(0, 1 - p.t / 34) + ')';
        ctx.beginPath(); ctx.arc(p.x, p.y, 3.4, 0, Math.PI * 2); ctx.fill();
      });
      if (proj) {
        ctx.fillStyle = '#fde68a';
        ctx.beginPath(); ctx.arc(proj.x, proj.y, 7, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#fff'; ctx.font = '800 15px Inter, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText('Angle ' + Math.round(angle) + '° · Power ' + Math.round(power) + ' · Shells ' + shells + ' · Wave ' + wave, 14, 26);
    };
    reset();
  };

  /* ---- Stack Tower ---- */
  STARTERS.stack = function (api) {
    var layers, cur, dirS, speed, over, debris;
    var BASE_W = 220, BASE_X = W / 2 - BASE_W / 2;
    function layerColor(i) { return 'hsl(' + ((i * 24 + 265) % 360) + ',75%,58%)'; }
    function reset() {
      layers = [{ x: BASE_X, w: BASE_W, y: H - 56 }];
      debris = [];
      speed = 2.2; over = false;
      spawnMoving();
      api.setScore(0);
      api.msg('Click / Space to drop the block. Center it for a perfect +bonus height.');
      syncData();
    }
    function spawnMoving() {
      var top = layers[layers.length - 1];
      cur = { x: 30, w: top.w, y: top.y - 30, dir: 1 };
    }
    function syncData() {
      api.sess.data = { height: Math.max(0, layers.length - 1), movingX: cur ? Math.round(cur.x) : 0, blockW: cur ? Math.round(cur.w) : 0, over: over };
    }
    function drop() {
      if (over || !cur) return;
      var below = layers[layers.length - 1];
      var left = Math.max(cur.x, below.x);
      var right = Math.min(cur.x + cur.w, below.x + below.w);
      var overlap = right - left;
      if (overlap <= 4) {
        debris.push({ x: cur.x, y: cur.y, w: cur.w, vy: 0, color: layerColor(layers.length) });
        over = true;
        cur = null;
        api.beep(150, 0.3, 'sawtooth');
        var h = layers.length - 1;
        api.over('The block toppled off — height ' + h + '.', h);
        syncData();
        return;
      }
      var perfect = Math.abs(cur.x - below.x) < 7 && Math.abs(cur.w - below.w) < 7;
      if (cur.x < below.x) debris.push({ x: cur.x, y: cur.y, w: below.x - cur.x, vy: 0, color: layerColor(layers.length) });
      if (cur.x + cur.w > below.x + below.w) debris.push({ x: below.x + below.w, y: cur.y, w: (cur.x + cur.w) - (below.x + below.w), vy: 0, color: layerColor(layers.length) });
      layers.push({ x: left, w: overlap, y: cur.y });
      var height = layers.length - 1;
      if (perfect) {
        api.beep(990, 0.12, 'sine');
        api.msg('Perfect drop! Height ' + height + '.');
      } else {
        api.beep(620, 0.07);
        api.msg('Height ' + height + ' — block trimmed to ' + Math.round(overlap) + 'px.');
      }
      api.setScore(height);
      speed = Math.min(7.5, speed + 0.22);
      spawnMoving();
      syncData();
    }
    cv.addEventListener('pointerdown', drop, { signal: api.signal });
    api.sess.onAction = drop;
    api.sess.update = function (dt) {
      var f = Math.min(2.6, dt / 16.7);
      debris = debris.filter(function (d) { d.vy += 0.35 * f; d.y += d.vy * f; return d.y < H + 60; });
      if (over || !cur) return;
      cur.x += cur.dir * speed * f;
      if (cur.x < 16) { cur.x = 16; cur.dir = 1; }
      if (cur.x + cur.w > W - 16) { cur.x = W - 16 - cur.w; cur.dir = -1; }
      syncData();
    };
    api.sess.draw = function () {
      ctx.fillStyle = '#0b1026'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      for (var i = 0; i < 36; i++) ctx.fillRect((i * 173) % W, (i * 89) % 220, 2, 2);
      ctx.fillStyle = '#1e293b'; ctx.fillRect(0, H - 26, W, 26);
      layers.forEach(function (L, i) {
        ctx.fillStyle = i === 0 ? '#475569' : layerColor(i);
        ctx.beginPath(); ctx.roundRect(L.x, L.y, L.w, 26, 4); ctx.fill();
      });
      debris.forEach(function (d) {
        ctx.fillStyle = d.color;
        ctx.globalAlpha = 0.85;
        ctx.fillRect(d.x, d.y, d.w, 26);
        ctx.globalAlpha = 1;
      });
      if (cur && !over) {
        ctx.fillStyle = layerColor(layers.length);
        ctx.beginPath(); ctx.roundRect(cur.x, cur.y, cur.w, 26, 4); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.setLineDash([4, 4]);
        ctx.beginPath(); ctx.moveTo(cur.x, cur.y + 30); ctx.lineTo(cur.x + cur.w, cur.y + 30); ctx.stroke();
        ctx.setLineDash([]);
      }
      ctx.fillStyle = '#fff'; ctx.font = '800 15px Inter, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText('Height ' + Math.max(0, layers.length - 1), 14, 26);
    };
    reset();
  };

  /* ---- Highway Dodge ---- */
  STARTERS.highway = function (api) {
    var playerX, enemies, lives, score, speed, nitroT, nitroCd, invuln, over, roadOff, spawnT;
    var ROAD_L = 190, ROAD_R = 450, LANE_W = (ROAD_R - ROAD_L) / 3;
    function reset() {
      playerX = W / 2;
      enemies = [];
      lives = 3; score = 0; speed = 3.2; nitroT = 0; nitroCd = 0; invuln = 0; over = false;
      roadOff = 0; spawnT = 0;
      api.setScore(0);
      api.msg('Steer with ←→ or A/D. Space = nitro boost. Passing cars scores points.');
      syncData();
    }
    function syncData() {
      api.sess.data = { playerX: Math.round(playerX), score: Math.floor(score), lives: lives, speed: Math.round(speed * 10) / 10, nitro: nitroT > 0 };
    }
    function boost() {
      if (nitroCd > 0 || over) return;
      nitroT = 75; nitroCd = 260;
      api.beep(720, 0.12, 'sawtooth');
      api.msg('Nitro! Speeding through…');
    }
    api.sess.onAction = boost;
    cv.addEventListener('pointermove', function (e) {
      var p = canvasPos(e);
      playerX = Math.max(ROAD_L + 26, Math.min(ROAD_R - 26, p[0]));
    }, { signal: api.signal });
    api.sess.update = function (dt) {
      if (over) return;
      var f = Math.min(2.6, dt / 16.7);
      if (keys.ArrowLeft || keys.a) playerX -= 4.4 * f;
      if (keys.ArrowRight || keys.d) playerX += 4.4 * f;
      playerX = Math.max(ROAD_L + 26, Math.min(ROAD_R - 26, playerX));
      if (nitroCd > 0) nitroCd -= f;
      if (nitroT > 0) nitroT -= f;
      var sp = speed * (nitroT > 0 ? 1.7 : 1);
      speed = Math.min(7.5, speed + 0.0016 * f);
      score += sp * 0.045 * f * (nitroT > 0 ? 1.6 : 1);
      api.setScore(Math.floor(score));
      roadOff = (roadOff + sp * 2.4 * f) % 64;
      spawnT += dt;
      if (spawnT > Math.max(520, 980 - speed * 55)) {
        spawnT = 0;
        var lane = Math.floor(Math.random() * 3);
        var cx = ROAD_L + LANE_W * lane + LANE_W / 2;
        var clash = enemies.some(function (en) { return Math.abs(en.x - cx) < 46 && en.y < 90; });
        if (!clash) enemies.push({ x: cx, y: -60, w: 44, h: 74, speed: 1.1 + Math.random() * 1.2, passed: false, color: ['#f87171', '#fbbf24', '#4ade80', '#a78bfa'][Math.floor(Math.random() * 4)] });
      }
      enemies = enemies.filter(function (en) {
        en.y += (sp * 0.55 + en.speed) * f;
        if (!en.passed && en.y > H - 90) {
          en.passed = true;
          score += 40;
          api.setScore(Math.floor(score));
          api.beep(860, 0.05, 'sine');
        }
        if (invuln <= 0 && Math.abs(en.x - playerX) < 40 && Math.abs(en.y - (H - 92)) < 58) {
          lives--;
          invuln = 95;
          speed = Math.max(1.8, speed * 0.45);
          api.beep(150, 0.22, 'sawtooth');
          if (lives <= 0) {
            over = true;
            api.over('Crash! You scored ' + Math.floor(score) + '.', Math.floor(score));
          } else {
            api.msg('Crash! Lives left: ' + lives + '.');
          }
          return false;
        }
        return en.y < H + 90;
      });
      syncData();
    };
    function drawCar(x, y, color, isPlayer) {
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.roundRect(x - 22, y - 37, 44, 74, 10); ctx.fill();
      ctx.fillStyle = 'rgba(15,23,42,0.85)';
      ctx.beginPath(); ctx.roundRect(x - 16, y - 18, 32, 26, 6); ctx.fill();
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(x - 17, y + (isPlayer ? -33 : 28), 10, 6);
      ctx.fillRect(x + 7, y + (isPlayer ? -33 : 28), 10, 6);
    }
    api.sess.draw = function () {
      ctx.fillStyle = '#052e16'; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#111827'; ctx.fillRect(ROAD_L - 8, 0, ROAD_R - ROAD_L + 16, H);
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(ROAD_L - 8, 0); ctx.lineTo(ROAD_L - 8, H); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ROAD_R + 8, 0); ctx.lineTo(ROAD_R + 8, H); ctx.stroke();
      ctx.strokeStyle = 'rgba(253,224,171,0.8)'; ctx.lineWidth = 4; ctx.setLineDash([26, 38]); ctx.lineDashOffset = -roadOff;
      [1, 2].forEach(function (i) {
        var lx = ROAD_L + LANE_W * i;
        ctx.beginPath(); ctx.moveTo(lx, -40); ctx.lineTo(lx, H + 40); ctx.stroke();
      });
      ctx.setLineDash([]);
      enemies.forEach(function (en) { drawCar(en.x, en.y, en.color, false); });
      if (!(invuln > 0 && Math.floor(invuln / 6) % 2 === 0)) drawCar(playerX, H - 92, nitroT > 0 ? '#f97316' : '#22d3ee', true);
      ctx.fillStyle = '#fff'; ctx.font = '800 15px Inter, sans-serif'; ctx.textAlign = 'left';
      ctx.fillText('♥'.repeat(Math.max(0, lives)) + '  ' + Math.round(speed * 22) + ' km/h' + (nitroT > 0 ? '  NITRO!' : ''), 14, 26);
    };
    reset();
  };

  /* ---- Wordle ---- */
  STARTERS.wordle = function (api) {
    var WORDS = ['APPLE', 'BRAVE', 'CRANE', 'DELTA', 'EAGLE', 'FLAME', 'GRAPE', 'HOUSE', 'INDEX', 'JUICE', 'KOALA', 'LEMON', 'MANGO', 'NINJA', 'OCEAN', 'PIANO', 'QUEEN', 'RIVER', 'SOLAR', 'TIGER', 'ULTRA', 'VIVID', 'WATER', 'XENON', 'YOUTH', 'ZEBRA', 'PIXEL', 'LASER', 'CYBER', 'QUEST', 'MAPLE', 'HONEY', 'FROST', 'GLADE'];
    var target, row, col, guesses, over, wins;
    function feedback(guess) {
      var res = new Array(5).fill('absent');
      var remain = {};
      for (var i = 0; i < 5; i++) {
        if (guess[i] === target[i]) res[i] = 'correct';
        else remain[target[i]] = (remain[target[i]] || 0) + 1;
      }
      for (var j = 0; j < 5; j++) {
        if (res[j] === 'correct') continue;
        if (remain[guess[j]] > 0) { res[j] = 'present'; remain[guess[j]]--; }
      }
      return res;
    }
    function render() {
      var stage = $('domStage');
      stage.innerHTML = '<div class="wordle-board"></div><div class="wordle-keys"></div>';
      var boardEl = stage.querySelector('.wordle-board');
      for (var r = 0; r < 6; r++) {
        var rowEl = document.createElement('div');
        rowEl.className = 'wordle-row';
        for (var c = 0; c < 5; c++) {
          var cell = document.createElement('div');
          cell.className = 'wordle-cell';
          var g = guesses[r];
          if (g) {
            cell.textContent = g[c];
            cell.classList.add('filled', feedback(g)[c]);
          } else if (r === row && c >= col) {
            cell.textContent = (guesses[row] || '')[c] || '';
            if (c === col) cell.classList.add('cursor');
          }
          rowEl.appendChild(cell);
        }
        boardEl.appendChild(rowEl);
      }
      var keysEl = stage.querySelector('.wordle-keys');
      var rowsDef = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
      rowsDef.forEach(function (rowStr, ri) {
        var kr = document.createElement('div');
        kr.className = 'wordle-krow';
        if (ri === 2) {
          var enter = document.createElement('button');
          enter.type = 'button'; enter.className = 'wordle-key wide'; enter.textContent = 'ENTER';
          enter.addEventListener('click', submitGuess);
          kr.appendChild(enter);
        }
        rowStr.split('').forEach(function (L) {
          var b = document.createElement('button');
          b.type = 'button';
          b.className = 'wordle-key';
          b.textContent = L;
          b.addEventListener('click', function () { typeLetter(L); });
          kr.appendChild(b);
        });
        if (ri === 2) {
          var back = document.createElement('button');
          back.type = 'button'; back.className = 'wordle-key wide'; back.textContent = '⌫';
          back.addEventListener('click', backspace);
          kr.appendChild(back);
        }
        keysEl.appendChild(kr);
      });
    }
    function syncData() { api.sess.data = { target: target, row: row, col: col, wins: wins, over: over }; }
    function typeLetter(L) {
      if (over) return;
      var cur = (guesses[row] || '').padEnd(5, ' ').split('');
      for (var i = 0; i < 5; i++) {
        if (cur[i] === ' ') { cur[i] = L; col = i + 1; break; }
      }
      guesses[row] = cur.join('').replace(/ /g, '');
      api.beep(600, 0.04, 'sine');
      render(); syncData();
    }
    function backspace() {
      if (over) return;
      var cur = guesses[row] || '';
      guesses[row] = cur.slice(0, -1);
      col = guesses[row].length;
      render(); syncData();
    }
    function submitGuess() {
      if (over) return;
      var g = guesses[row] || '';
      if (g.length < 5) { api.msg('Not enough letters — need 5.'); api.beep(180, 0.1, 'sawtooth'); return; }
      var fb = feedback(g);
      if (g === target) {
        wins++;
        api.setScore(wins);
        over = true;
        api.over('You got it: ' + target + '! Total wins: ' + wins + '.', wins);
        render(); syncData();
        var sess = api.sess;
        setTimeout(function () { if (current === sess) newGame(); }, 2200);
        return;
      }
      row++; col = 0;
      if (row >= 6) {
        over = true;
        api.msg('Out of guesses — the word was ' + target + '.');
        render(); syncData();
        var sess2 = api.sess;
        setTimeout(function () { if (current === sess2) newGame(); }, 2200);
        return;
      }
      api.beep(440, 0.07, 'sine');
      render(); syncData();
      api.msg('Row ' + (row + 1) + ' of 6 — keep guessing.');
    }
    function onKey(e) {
      if (current !== api.sess) return;
      if (/^[a-zA-Z]$/.test(e.key)) typeLetter(e.key.toUpperCase());
      else if (e.key === 'Enter') submitGuess();
      else if (e.key === 'Backspace') backspace();
    }
    window.addEventListener('keydown', onKey, { signal: api.signal });
    function newGame() {
      var next = target;
      while (next === target) next = WORDS[Math.floor(Math.random() * WORDS.length)];
      target = next;
      row = 0; col = 0; guesses = []; over = false;
      render(); syncData();
      api.msg('New word — 6 rows. Wins: ' + wins + '.');
    }
    function reset() {
      wins = 0;
      api.setScore(0);
      target = WORDS[Math.floor(Math.random() * WORDS.length)];
      row = 0; col = 0; guesses = []; over = false;
      render(); syncData();
      api.msg('Guess the 5-letter word in 6 tries. Type or tap keys.');
    }
    reset();
  };

  /* ---- Sudoku ---- */
  STARTERS.sudoku = function (api) {
    var PUZZLE = '530070000600195000098000060800060003400803001700020006060000280000419005000080079';
    var solution, given, cells, selected, mistakes, t0, started, over;
    function solveGrid(g) {
      var pos = g.indexOf(0);
      if (pos === -1) return true;
      var r = Math.floor(pos / 9), c = pos % 9;
      for (var v = 1; v <= 9; v++) {
        var ok = true;
        for (var k = 0; k < 9; k++) {
          if (g[r * 9 + k] === v || g[k * 9 + c] === v) { ok = false; break; }
        }
        if (ok) {
          var br = r - (r % 3), bc = c - (c % 3);
          for (var dr = 0; dr < 3 && ok; dr++) for (var dc = 0; dc < 3; dc++) {
            if (g[(br + dr) * 9 + (bc + dc)] === v) { ok = false; break; }
          }
        }
        if (!ok) continue;
        g[pos] = v;
        if (solveGrid(g)) return true;
        g[pos] = 0;
      }
      return false;
    }
    function render() {
      var stage = $('domStage');
      stage.innerHTML = '<div class="su-grid"></div><div class="su-pad"></div>';
      var grid = stage.querySelector('.su-grid');
      for (var i = 0; i < 81; i++) {
        (function (i) {
          var b = document.createElement('button');
          b.type = 'button';
          b.className = 'su-cell' + (given[i] ? ' given' : '') + (selected === i ? ' sel' : '') + (cells[i] && cells[i] !== solution[i] ? ' wrong' : '');
          if ((Math.floor(i / 9) % 3 === 2) && i < 72) b.classList.add('bb');
          if ((i % 9) % 3 === 2 && i % 9 !== 8) b.classList.add('br');
          b.textContent = cells[i] ? String(cells[i]) : '';
          b.disabled = given[i] || over;
          b.addEventListener('click', function () { selectCell(i); });
          grid.appendChild(b);
        })(i);
      }
      var pad = stage.querySelector('.su-pad');
      for (var n = 1; n <= 9; n++) {
        (function (n) {
          var b = document.createElement('button');
          b.type = 'button';
          b.className = 'su-pad-btn';
          b.textContent = String(n);
          b.addEventListener('click', function () { place(n); });
          pad.appendChild(b);
        })(n);
      }
      var clr = document.createElement('button');
      clr.type = 'button';
      clr.className = 'su-pad-btn su-clear';
      clr.textContent = '⌫';
      clr.addEventListener('click', function () { place(0); });
      pad.appendChild(clr);
    }
    function syncData() {
      api.sess.data = { mistakes: mistakes, filled: cells.filter(function (v, i) { return v && !given[i]; }).length, seconds: started ? Math.floor((Date.now() - t0) / 1000) : 0, selected: selected, over: over };
    }
    function selectCell(i) {
      if (given[i] || over) return;
      selected = i;
      api.beep(700, 0.04, 'sine');
      render(); syncData();
    }
    function place(n) {
      if (over || selected < 0 || given[selected]) return;
      if (!started) { started = true; }
      if (n === 0) { cells[selected] = 0; render(); syncData(); return; }
      if (n === solution[selected]) {
        cells[selected] = n;
        api.beep(880, 0.07, 'sine');
        var done = cells.every(function (v, i) { return v === solution[i]; });
        render(); syncData();
        if (done) {
          over = true;
          var secs = Math.max(1, Math.floor((Date.now() - t0) / 1000));
          api.over('Sudoku solved in ' + secs + 's (' + mistakes + ' mistakes).', secs);
        } else {
          api.msg('Correct! ' + cells.filter(Boolean).length + ' of 81 filled · ' + mistakes + ' mistakes.');
        }
      } else {
        mistakes++;
        api.beep(170, 0.14, 'sawtooth');
        render(); syncData();
        api.msg('That breaks the rules — mistake ' + mistakes + '. Trust the pairs.');
      }
    }
    function reset() {
      given = PUZZLE.split('').map(function (ch) { return ch !== '0'; });
      cells = PUZZLE.split('').map(function (ch) { return parseInt(ch, 10); });
      solution = cells.slice();
      solveGrid(solution);
      cells = PUZZLE.split('').map(function (ch) { return parseInt(ch, 10); });
      selected = -1; mistakes = 0; started = false; over = false; t0 = Date.now();
      api.setScore(0);
      render(); syncData();
      api.msg('Tap a blank cell, then a number. Timer starts on your first entry.');
    }
    api.sess.update = function () {
      if (!started || over) return;
      var secs = Math.floor((Date.now() - t0) / 1000);
      if (api.sess.data.seconds !== secs) {
        api.sess.data.seconds = secs;
        api.setScore(secs);
      }
    };
    reset();
  };

  /* ---- Whack-a-Mole ---- */
  STARTERS.whack = function (api) {
    var mole, nextSpawn, score, hits, over, timeLeft;
    function reset() {
      mole = null; nextSpawn = 0; score = 0; hits = 0; over = false; timeLeft = 30;
      api.setScore(0);
      var stage = $('domStage');
      stage.innerHTML = '<div class="whack-grid"></div>';
      var g = stage.firstChild;
      for (var i = 0; i < 9; i++) {
        (function (i) {
          var hole = document.createElement('button');
          hole.type = 'button';
          hole.className = 'whack-hole';
          hole.innerHTML = '<span class="whack-mole">🦔</span>';
          hole.setAttribute('aria-label', 'Hole ' + (i + 1));
          hole.addEventListener('click', function () { whack(i, hole); });
          g.appendChild(hole);
        })(i);
      }
      api.msg('30 seconds — bop the moles! Streaks pay bonuses.');
      api.sess.data = { hits: 0, mole: null, timeLeft: 30 };
    }
    function whack(i, hole) {
      if (over || !mole || mole.hole !== i) return;
      hits++;
      var pts = 100 + Math.min(50, hits * 5);
      score += pts;
      api.setScore(score);
      api.beep(950, 0.06, 'sine');
      hole.classList.add('bonked');
      setTimeout(function () { hole.classList.remove('bonked'); }, 180);
      mole = null;
      api.sess.data = { hits: hits, mole: null, timeLeft: Math.ceil(timeLeft) };
      api.msg('Bonked! +' + pts + ' · ' + hits + ' hits.');
    }
    api.sess.update = function (dt) {
      if (over) return;
      timeLeft -= dt / 1000;
      var now = performance.now();
      if (timeLeft <= 0) {
        over = true;
        mole = null;
        renderMoles();
        api.over('Time! You bonked ' + hits + ' moles for ' + score + ' points.', score);
        return;
      }
      if (!mole && now >= nextSpawn) {
        mole = { hole: Math.floor(Math.random() * 9), until: now + 780 };
        nextSpawn = now;
      }
      if (mole && now > mole.until) { mole = null; nextSpawn = now + 320; }
      renderMoles();
      api.sess.data = { hits: hits, mole: mole ? mole.hole : null, timeLeft: Math.ceil(timeLeft) };
    };
    function renderMoles() {
      var holes = $('domStage').querySelectorAll('.whack-hole');
      holes.forEach(function (h, i) {
        h.classList.toggle('up', !!mole && mole.hole === i);
      });
    }
    reset();
  };

  /* ---- Color Clash (Stroop) ---- */
  STARTERS.stroop = function (api) {
    var COLORS = [
      { name: 'RED', hex: '#ef4444' }, { name: 'BLUE', hex: '#3b82f6' },
      { name: 'GREEN', hex: '#22c55e' }, { name: 'YELLOW', hex: '#eab308' }
    ];
    var wordIdx, inkIdx, score, streak, timeLeft, over, rounds;
    function newRound() {
      inkIdx = Math.floor(Math.random() * 4);
      do { wordIdx = Math.floor(Math.random() * 4); } while (wordIdx === inkIdx);
      render();
      syncData();
    }
    function render() {
      var stage = $('domStage');
      stage.innerHTML = '<div class="stroop-word"></div><div class="stroop-opts"></div>';
      var w = stage.querySelector('.stroop-word');
      w.textContent = COLORS[wordIdx].name;
      w.style.color = COLORS[inkIdx].hex;
      var opts = stage.querySelector('.stroop-opts');
      COLORS.forEach(function (c, i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'stroop-opt';
        b.style.background = c.hex;
        b.setAttribute('aria-label', 'Ink color ' + c.name);
        b.addEventListener('click', function () { answer(i); });
        opts.appendChild(b);
      });
    }
    function syncData() { api.sess.data = { correctColor: COLORS[inkIdx].name, word: COLORS[wordIdx].name, rounds: rounds, timeLeft: Math.ceil(timeLeft) }; }
    function answer(i) {
      if (over) return;
      rounds++;
      if (i === inkIdx) {
        streak++;
        var pts = 100 + Math.min(100, streak * 15) + Math.round(timeLeft);
        score += pts;
        api.setScore(score);
        api.beep(820, 0.06, 'sine');
        api.msg('Right ink! +' + pts + ' · streak ×' + streak + '.');
      } else {
        streak = 0;
        api.beep(180, 0.12, 'sawtooth');
        api.msg('That was the word, not the ink! Streak reset.');
      }
      newRound();
    }
    function reset() {
      score = 0; streak = 0; timeLeft = 30; over = false; rounds = 0;
      api.setScore(0);
      newRound();
      api.msg('Click the INK color — ignore what the word says. 30 seconds!');
    }
    api.sess.update = function (dt) {
      if (over) return;
      timeLeft -= dt / 1000;
      if (timeLeft <= 0) {
        over = true;
        api.over('Time! You scored ' + score + ' over ' + rounds + ' rounds.', score);
      }
      syncData();
    };
    reset();
  };

  /* ---- Brain Quiz ---- */
  STARTERS.brainquiz = function (api) {
    var CAPITALS = [['France', 'Paris'], ['Japan', 'Tokyo'], ['Canada', 'Ottawa'], ['Egypt', 'Cairo'], ['India', 'New Delhi'], ['Spain', 'Madrid'], ['Italy', 'Rome'], ['Germany', 'Berlin'], ['Australia', 'Canberra'], ['Brazil', 'Brasilia']];
    var qs, idx, score, timeLeft, over, answered;
    function shuffle(a) {
      for (var i = a.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var t = a[i]; a[i] = a[j]; a[j] = t;
      }
      return a;
    }
    function genQuestion() {
      if (Math.random() < 0.55) {
        var kind = Math.floor(Math.random() * 3);
        var a, b, ans, q;
        if (kind === 0) { a = 3 + Math.floor(Math.random() * 40); b = 5 + Math.floor(Math.random() * 40); ans = a + b; q = 'What is ' + a + ' + ' + b + '?'; }
        else if (kind === 1) { a = 30 + Math.floor(Math.random() * 60); b = 3 + Math.floor(Math.random() * 25); ans = a - b; q = 'What is ' + a + ' − ' + b + '?'; }
        else { a = 3 + Math.floor(Math.random() * 11); b = 3 + Math.floor(Math.random() * 11); ans = a * b; q = 'What is ' + a + ' × ' + b + '?'; }
        var opts = [ans];
        while (opts.length < 4) {
          var fake = ans + (Math.floor(Math.random() * 21) - 10);
          if (fake >= 0 && opts.indexOf(fake) < 0) opts.push(fake);
        }
        return { q: q, options: shuffle(opts), correct: ans };
      }
      var pair = CAPITALS[Math.floor(Math.random() * CAPITALS.length)];
      var others = shuffle(CAPITALS.filter(function (p) { return p[1] !== pair[1]; })).slice(0, 3).map(function (p) { return p[1]; });
      return { q: 'What is the capital of ' + pair[0] + '?', options: shuffle([pair[1]].concat(others)), correct: pair[1] };
    }
    function render() {
      var stage = $('domStage');
      var cur = qs[idx];
      stage.innerHTML = '<div class="bq-meta"></div><p class="bq-q"></p><div class="bq-opts"></div>';
      stage.querySelector('.bq-meta').textContent = 'Question ' + (idx + 1) + ' of ' + qs.length + ' · ' + Math.ceil(timeLeft) + 's';
      stage.querySelector('.bq-q').textContent = cur ? cur.q : '';
      var box = stage.querySelector('.bq-opts');
      if (cur) cur.options.forEach(function (opt, i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'bq-opt';
        b.textContent = String(opt);
        b.addEventListener('click', function () { answer(i); });
        box.appendChild(b);
      });
      api.sess.data = { index: idx, total: qs.length, correctIndex: cur ? cur.options.indexOf(cur.correct) : -1, timeLeft: Math.ceil(timeLeft), score: score };
    }
    function answer(i) {
      if (over || answered || !qs[idx]) return;
      answered = true;
      var cur = qs[idx];
      var correct = String(cur.options[i]) === String(cur.correct);
      var btns = $('domStage').querySelectorAll('.bq-opt');
      btns.forEach(function (b, bi) {
        b.disabled = true;
        if (String(cur.options[bi]) === String(cur.correct)) b.classList.add('correct');
        else if (bi === i) b.classList.add('wrong');
      });
      if (correct) {
        var pts = 100 + Math.round(timeLeft) * 5;
        score += pts;
        api.setScore(score);
        api.beep(920, 0.09, 'sine');
        api.msg('Correct! +' + pts + ' points.');
      } else {
        api.beep(170, 0.14, 'sawtooth');
        api.msg('The answer was ' + cur.correct + '.');
      }
      var sess = api.sess;
      setTimeout(function () {
        if (current !== sess) return;
        idx++;
        if (idx >= qs.length) finish();
        else { answered = false; timeLeft = 10; render(); syncData2(); }
      }, 900);
    }
    function syncData2() { api.sess.data = { index: idx, total: qs.length, correctIndex: qs[idx] ? qs[idx].options.indexOf(qs[idx].correct) : -1, timeLeft: Math.ceil(timeLeft), score: score }; }
    function finish() {
      over = true;
      api.over('Quiz complete — you scored ' + score + '.', score);
      api.sess.data = { index: idx, total: qs.length, correctIndex: -1, timeLeft: 0, score: score };
    }
    function reset() {
      qs = [];
      var used = new Set();
      while (qs.length < 10) {
        var q = genQuestion();
        var key = String(q.correct);
        if (used.has(key)) continue;
        used.add(key);
        qs.push(q);
      }
      idx = 0; score = 0; timeLeft = 10; over = false; answered = false;
      api.setScore(0);
      render(); syncData2();
      api.msg('10 questions · 10 seconds each · faster answers pay more.');
    }
    api.sess.update = function (dt) {
      if (over || answered || !qs[idx]) return;
      timeLeft -= dt / 1000;
      if (timeLeft <= 2) {
        var meta = $('domStage').querySelector('.bq-meta');
        if (meta) meta.textContent = 'Question ' + (idx + 1) + ' of ' + qs.length + ' · ' + Math.max(0, Math.ceil(timeLeft)) + 's';
      }
      if (timeLeft <= 0) {
        answered = true;
        var cur = qs[idx];
        var sess = api.sess;
        api.beep(160, 0.15, 'sawtooth');
        api.msg('Time up! The answer was ' + cur.correct + '.');
        $('domStage').querySelectorAll('.bq-opt').forEach(function (b, bi) {
          b.disabled = true;
          if (String(cur.options[bi]) === String(cur.correct)) b.classList.add('correct');
        });
        setTimeout(function () {
          if (current !== sess) return;
          idx++;
          if (idx >= qs.length) finish();
          else { answered = false; timeLeft = 10; render(); syncData2(); }
        }, 900);
      }
    };
    reset();
  };

  /* ---------------- init + test hook ---------------- */
  renderCatChips();
  renderLobby();
  renderSoundBtn();
  var gameSearchEl = $('gameSearch');
  if (gameSearchEl) {
    gameSearchEl.addEventListener('input', function () {
      lobbyQuery = gameSearchEl.value;
      renderLobby();
    });
  }

  window.Arcade = {
    open: openGame,
    back: closeGame,
    state: function () {
      return {
        screen: current ? current.meta.id : null,
        score: currentScore,
        plays: store.plays,
        best: Object.assign({}, store.best),
        data: current ? current.data : null
      };
    }
  };
})();
