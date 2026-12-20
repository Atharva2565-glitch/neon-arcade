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
        plays: (typeof p.plays === 'number') ? p.plays : 0,
        sound: p.sound !== false
      };
    } catch (e) { return { best: {}, plays: 0, sound: true }; }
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
    { id: 'g2048', title: '2048', icon: '🔢', cat: 'Puzzle', desc: 'Slide and merge tiles to build the legendary 2048 tile.', controls: 'Arrow keys / WASD / swipe', bestMode: 'max', bestLabel: 'Best score' }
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
  function renderStats() {
    $('statPlays').textContent = store.plays;
    var recs = 0;
    GAMES.forEach(function (g) { if (bestOf(g.id) !== null) recs++; });
    $('statRecords').textContent = recs;
  }
  function renderLobby() {
    var grid = $('gameGrid');
    grid.innerHTML = '';
    GAMES.forEach(function (g) {
      var card = document.createElement('article');
      card.className = 'game-card';
      card.innerHTML =
        '<div class="game-top"><div class="game-icon"></div><div><div class="game-cat"></div><h3 class="game-title"></h3></div></div>' +
        '<p class="game-desc"></p><p class="game-controls"></p>' +
        '<div class="game-foot"><span class="game-best"></span><span class="btn primary small">▶ Play</span></div>';
      card.querySelector('.game-icon').textContent = g.icon;
      card.querySelector('.game-cat').textContent = g.cat;
      card.querySelector('.game-title').textContent = g.title;
      card.querySelector('.game-desc').textContent = g.desc;
      card.querySelector('.game-controls').textContent = g.controls;
      card.querySelector('.game-best').innerHTML = '<b></b> <span></span>';
      card.querySelector('.game-best b').textContent = fmtBest(g);
      card.querySelector('.game-best span').textContent = g.bestLabel.toLowerCase();
      card.addEventListener('click', function () { openGame(g.id); });
      grid.appendChild(card);
    });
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
    var isDom = (meta.id === 'memory' || meta.id === 'g2048');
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
    if ((k === ' ' || k === 'ArrowUp') && current && current.onAction) current.onAction();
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

  /* ---------------- init + test hook ---------------- */
  renderLobby();
  renderSoundBtn();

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
