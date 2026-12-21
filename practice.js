(() => {
    'use strict';

    // Only instantiate the pure modules of the local Web Mobile build. No app bootstrap or gateway.
    const { PlaySpaceSession } = System.load('PlaySpaceSession');
    const { TempleOfLightGame } = System.load('TempleOfLightGame');
    const { TEMPLE_OF_LIGHT_STAGE_BLUEPRINTS: rooms } = System.load('TempleOfLightStageBlueprints');
    const { TempleStage } = System.load('TempleStage');
    const { describeTemple } = System.load('TempleBriefing');
    const { PlaySpaceAudioEngine } = System.load('PlaySpaceAudioEngine');
    const { voicePath, VOICES, CAPTIONS } = System.load('TempleNarration');
    const assets = './';
    const query = id => document.getElementById(id);
    const board = query('tiles');
    const context = board.getContext('2d', { alpha: false });
    const room = query('room'), layout = query('layout'), players = query('players');
    const action = query('action'), pause = query('pause'), sound = query('sound');
    for (const [id, level] of Object.entries(rooms)) room.add(new Option(String(room.options.length + 1).padStart(2, '0') + '　' + level.title.split('・')[0], id));
    for (let i = 1; i <= 8; i++) players.add(new Option(i + ' 人', i));

    const audio = new PlaySpaceAudioEngine();
    const voice = new Audio();
    let enabled = false, lines = [], queuedMusic = '', queuedVoice = '';
    const shared = new Set(['bgm-start', 'score-gained', 'victory-all-levels', 'countdown', 'start', 'game-start', 'go', 'flow-audio-stop']);
    const unduck = () => {
        lines = [];
        if (enabled) audio.play('bgm-duck-off');
        if (view && ended()) stage.render(view);
    };
    // A skip, pause or transition can reject the previous play() after the new line starts.
    let voiceRequest = 0;
    function playVoice() {
        const request = ++voiceRequest;
        voice.play().catch(() => { if (request === voiceRequest) unduck(); });
    }
    voice.onended = () => {
        if (!voice.ended) return;
        unduck();
    };
    voice.onerror = () => { if (voice.error) unduck(); };
    function effect(name) {
        if (name.startsWith('preload-') || shared.has(name)) return;
        if (name === 'temple-voice-stop') {
            queuedVoice = '';
            voiceRequest++;
            voice.pause();
            unduck();
        } else if (name === 'temple-voice-pause') {
            voiceRequest++;
            voice.pause();
        } else if (name === 'temple-voice-resume') {
            if (lines.length) playVoice();
        } else if (Object.hasOwn(VOICES, name)) {
            if (!enabled) { queuedVoice = name; return; }
            const clip = VOICES[name];
            voice.src = assets + 'audio/temple-of-light/' + voicePath(clip) + '.mp3';
            lines = CAPTIONS[clip];
            audio.play('bgm-duck-on');
            playVoice();
        } else if (enabled) audio.play(name);
        else if (name.startsWith('bgm-')) queuedMusic = name;
    }
    function unlock() {
        if (enabled) return;
        enabled = true;
        audio.unlock();
        if (queuedMusic) effect(queuedMusic);
        if (queuedVoice) effect(queuedVoice);
        queuedMusic = queuedVoice = '';
        sound.textContent = '關閉聲音';
        sound.setAttribute('aria-pressed', 'true');
    }
    sound.onclick = () => {
        if (!enabled) return unlock();
        voice.muted = !voice.muted;
        audio.setMuted(voice.muted);
        sound.setAttribute('aria-pressed', String(!voice.muted));
        sound.textContent = voice.muted ? '開啟聲音' : '關閉聲音';
    };

    const stage = new TempleStage({
        ready: () => enabled && audio.ready, mute: state => audio.setMuted(state),
        subtitle: () => {
            for (let i = lines.length - 1; i >= 0; --i) if (voice.currentTime >= lines[i][0]) return lines[i][1];
            return '';
        },
    });
    query('display').replaceChildren(stage.host);
    const embedded = document.createElement('style');
    embedded.textContent = ':host { position:relative; z-index:0; width:100% } main { width:100% } aside { display:none }';
    stage.host.shadowRoot.appendChild(embedded);
    ['atrium', 'vault', 'core'].forEach((name, i) => stage.setArt(assets + 'images/temple-' + name + '.jpg', i + 1));
    stage.setVisible(true);

    const options = new URLSearchParams(location.search);
    for (const selector of [room, layout, players]) {
        const requested = options.get(selector.id);
        if (Array.from(selector.options).some(o => o.value === requested)) selector.value = requested;
    }

    let game, session, depth, view, seed, lastTime, paused = false, pinned = false;
    let lastCells, lastFocus, feedback = false;
    let focus = { row: 15, column: 0 };
    const pointers = new Map(), holds = new Map();
    const ended = () => view.status === 'won' || view.status === 'lost';
    const find = (row, column) => view.cells.find(c => c.row === row && c.column === column);
    const point = (x, y) => {
        const rect = board.getBoundingClientRect();
        const col = Math.floor((x - rect.left) / rect.width * 16);
        const line = Math.floor((y - rect.top) / rect.height * (depth + 10));
        if (line === 9) return;
        return find(col, depth + (line < 9 ? 8 : 9) - line);
    };
    function send(tile, state) {
        if (tile && !paused && !ended()) {
            session.contact({ tileId: tile.tileId, row: tile.row, column: tile.column, state });
        }
    }
    function move(pointer, tile) {
        const old = pointers.get(pointer);
        if (old?.tileId === tile?.tileId) return;
        pointers.delete(pointer);
        const occupied = id => holds.has(id) || Array.from(pointers.values()).some(c => c.tileId === id);
        if (old && !occupied(old.tileId)) send(old, 'up');
        if (tile) {
            if (!occupied(tile.tileId)) send(tile, 'down');
            pointers.set(pointer, tile);
        }
        lastCells = null;
    }
    function pin(tile) {
        if (paused || ended() || !tile) return;
        // A fixed floor contact represents a foot. A blue seal is a single hand tap.
        if (room.value === 'tol-02' && tile.role === 'wall-hit' && tile.label === '印') {
            send(tile, 'down');
            send(tile, 'up');
            lastCells = null;
            return;
        }
        const release = holds.delete(tile.tileId);
        if (!release) holds.set(tile.tileId, tile);
        if (!Array.from(pointers.values()).some(c => c.tileId === tile.tileId)) send(tile, release ? 'up' : 'down');
        lastCells = null;
    }
    function clear() {
        drags.clear();
        for (const key of Array.from(pointers.keys())) move(key);
        for (const tile of holds.values()) send(tile, 'up');
        holds.clear();
        lastCells = null;
    }
    const drags = new Set();
    board.onpointerdown = e => {
        if (e.button !== 0 || paused || ended()) return;
        unlock();
        const tile = point(e.clientX, e.clientY);
        if (pinned || e.shiftKey || holds.has(tile?.tileId)) pin(tile);
        else {
            drags.add(e.pointerId);
            board.setPointerCapture(e.pointerId);
            move(e.pointerId, tile);
        }
        render();
    };
    board.onpointermove = e => {
        if (drags.has(e.pointerId) && board.hasPointerCapture(e.pointerId)) move(e.pointerId, point(e.clientX, e.clientY));
    };
    board.onlostpointercapture = board.onpointerup = board.onpointercancel = e => { drags.delete(e.pointerId); move(e.pointerId); };
    board.oncontextmenu = e => e.preventDefault();
    board.onkeydown = e => {
        if (!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' ','Enter'].includes(e.key) || paused || ended()) return;
        e.preventDefault();
        if (e.repeat && (e.key === ' ' || e.key === 'Enter')) return;
        unlock();
        const row = focus.row + Number(e.key === 'ArrowRight') - Number(e.key === 'ArrowLeft');
        const col = focus.column + Number(e.key === 'ArrowUp') - Number(e.key === 'ArrowDown');
        focus = { row: Math.min(15, Math.max(0, row)), column: Math.min(depth + 8, Math.max(0, col)) };
        const tile = find(focus.row, focus.column);
        if (e.key === 'Enter') pin(tile);
        if (e.key === ' ' || pointers.has('keyboard')) move('keyboard', tile);
        render();
    };
    board.onkeyup = e => { if (e.key === ' ') move('keyboard'); };
    board.onblur = () => move('keyboard');
    query('lock').onclick = () => {
        pinned = !pinned;
        query('lock').setAttribute('aria-pressed', String(pinned));
    };
    query('clear').onclick = clear;

    // Fixed per LED and channel. Repainting a paused frame must never change the sample.
    const drift = query('drift');
    drift.checked = options.get('drift') === '1';
    drift.onchange = () => {
        lastCells = null;
        paint();
    };
    function sampleChannel(id, value) {
        const hash = Math.imul(id ^ 0x9e37, 0x45d9f3b);
        const gain = 0.85 + (hash >>> 16) * (0.30 / 65535);
        const offset = (hash & 65535) * (16 / 65535) - 8;
        return Math.max(0, Math.min(255, Math.round(value * gain + offset)));
    }

    const unit = 40;
    const puzzleRooms = new Set(['tol-03', 'tol-04', 'tol-echo', 'tol-06', 'tol-08', 'tol-10', 'tol-12']);
    function paint() {
        const cursor = board.matches(':focus-visible') ? focus : null;
        if (lastCells === view.cells && lastFocus === cursor) return;
        lastCells = view.cells;
        lastFocus = cursor;
        const marks = new Set(holds.keys());
        for (const tile of pointers.values()) marks.add(tile.tileId);
        query('count').textContent = '按住 ' + marks.size + ' 格';
        query('clear').disabled = marks.size === 0;
        context.fillStyle = '#030d11';
        context.fillRect(0, 0, board.width, board.height);
        context.fillStyle = '#162d32';
        context.fillRect(0, 9 * unit, board.width, unit);
        context.font = '21px system-ui';
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillStyle = '#a6d4ce';
        context.fillText('▲　燈牆　　　　地板　▼', 320, 9.5 * unit);
        const live = !paused && view.status === 'running';
        const pad = !paused && (live && room.value === 'tol-02' && view.cells.find(c => c.role === 'wall-hit' && c.label === '印')
            || view.cells.find(c => c.role === 'wall-hit' && (live || c.label === '結算')));
        setText(query('wall-action'), puzzleRooms.has(room.value) ? '' : live && room.value === 'tol-05' ? '紅光同步' : !pad ? '看提示'
            : room.value === 'tol-02' && pad.label === '印' ? '拍藍印，白區變黃' : room.value === 'tol-01' ? '拍亮起的藍印' : pad.label === '結算' ? '拍紫印帶分離場' : pad.label === '解' ? '拍中央白格解毒' : '拍白框內亮格');
        const simulate = drift.checked;
        for (const c of view.cells) {
            const x = c.row * unit;
            const y = (depth + (c.column >= depth ? 8 : 9) - c.column) * unit;
            let [r, g, b] = c.color;
            if (simulate && r + g + b) {
                const id = c.tileId * 3;
                r = sampleChannel(id, r);
                g = sampleChannel(id + 1, g);
                b = sampleChannel(id + 2, b);
            }
            context.fillStyle = r + g + b ? `rgb(${r},${g},${b})` : '#102126';
            context.fillRect(x + 2, y + 2, 36, 36);
            if (live && room.value === 'tol-03' && c.column < depth && (c.role === 'powered' || c.role === 'station' || c.role === 'target')) {
                context.fillStyle = 0.299 * r + 0.587 * g + 0.114 * b > 128 ? '#101b28' : '#ffffff';
                context.fillText(c.label, x + 20, y + 21, 32);
            }
            if (pad && c.role === 'wall-hit') {
                context.strokeStyle = '#fff8dd';
                context.lineWidth = 3;
                context.strokeRect(x + 4, y + 4, 32, 32);
                if (!['tol-03', 'tol-serpent'].includes(room.value) && ['結算', '解', '查'].includes(c.label)) {
                    context.fillStyle = '#131731';
                    context.fillText(c.label, x + 20, y + 21);
                }
            }
            if (marks.has(c.tileId)) {
                context.beginPath();
                context.arc(x + 20, y + 20, 10, 0, 2 * Math.PI);
                context.fillStyle = '#071417';
                context.fill();
                context.lineWidth = 4;
                context.strokeStyle = '#fff';
                context.stroke();
            }
            if (cursor?.row === c.row && cursor.column === c.column) {
                context.strokeStyle = '#fff';
                context.lineWidth = 4;
                context.strokeRect(x + 1, y + 1, 38, 38);
                const label = c.column >= depth ? '牆面第 ' + (c.column - depth + 1) + ' 層' : '地板第 ' + (c.column + 1) + ' 排';
                const status = label + '，左起第 ' + (c.row + 1) + ' 格。' + (c.label || '無標記');
                if (query('cursor').textContent !== status) query('cursor').textContent = status;
            }
        }
    }

    let cachedMode = '';
    const setText = (node, text) => { if (node.textContent !== text) node.textContent = text; };
    function render() {
        view = game.viewModel();
        const t = view.temple;
        if (cachedMode === 'ready' && t.countdown !== null) clear();
        if (cachedMode === 'trial' && t.occupiedPads) clear();
        if (room.value !== game.currentStageId) {
            room.value = game.currentStageId;
            clear();
        }
        stage.render(view);
        paint();
        const mode = paused ? 'pause' : ended() ? 'end' : t.intermission ? 'altar'
            : t.countdown !== null ? 'countdown' : view.status === 'ready' ? 'ready' : 'trial';
        if (mode !== cachedMode) {
            cachedMode = mode;
            feedback = false;
            setText(action, { ready: '全員就位', altar: '結束休息', countdown: '開始',
                trial: '看機關回饋', end: '重新出發', pause: '繼續試玩' }[mode]);
            action.disabled = mode === 'countdown';
            pause.disabled = mode === 'end';
            setText(pause, paused ? '繼續' : '暫停');
        }
        const cue = describeTemple(view);
        let text = feedback ? view.message : cue.heading + '　' + cue.instruction;
        if (mode === 'ready' && !view.metrics.some(m => m.label === '重新集合' && m.value === '是')) text = '一人一區，同時站穩。用「固定踩點」逐區測試，或按「全員就位」。';
        else if (mode === 'countdown') text = t.stage === 1 ? '全員就位，燈牆倒數結束後出發。' : '全員就位，開始！';
        else if (!feedback && pinned && mode === 'trial') text = '固定踩點中。點一下保持踩住，再點一次鬆開。';
        setText(query('tip'), text);
    }
    function togglePause() {
        if (ended()) return;
        if (!paused) {
            clear();
            session.pause();
        } else session.resume();
        paused = !paused;
        lastTime = performance.now();
        render();
    }
    pause.onclick = togglePause;
    document.addEventListener('visibilitychange', () => {
        if (document.hidden && !paused && !ended()) togglePause();
    });
    action.onclick = () => {
        unlock();
        if (paused) return togglePause();
        if (ended()) return start();
        if (view.status === 'running') {
            feedback = !feedback;
            setText(action, feedback ? '看任務提示' : '看機關回饋');
            render();
            return;
        }
        const pads = view.cells.filter(c => c.role === 'ready-pad');
        const starts = pads.filter(c => !pads.includes(find(c.row - 1, c.column))
            && !pads.includes(find(c.row, c.column - 1)));
        for (const tile of view.temple.intermission ? starts.slice(0, 1) : starts) {
            const group = pads.filter(c => c.row >= tile.row && c.row <= tile.row + 1
                && c.column >= tile.column && c.column <= tile.column + 1);
            if (!group.some(c => c.isDown || holds.has(c.tileId))) pin(tile);
        }
        render();
    };
    function start(repeat = false) {
        if (session) {
            clear();
            session.stop();
            effect('temple-voice-stop');
            audio.stopBgm();
        }
        if (!repeat) seed = 'practice-' + Date.now();
        cachedMode = '';
        pinned = false;
        query('lock').setAttribute('aria-pressed', 'false');
        depth = Number(layout.value);
        board.height = (depth + 10) * unit;
        board.parentElement.style.setProperty('--ratio', String(16 / (depth + 10)));
        query('geometry').textContent = '16 × ' + depth;
        focus = { row: 15, column: 0 };
        game = new TempleOfLightGame();
        game.configureFloor(templeFloorSnapshot(depth));
        session = new PlaySpaceSession(game, { publish() {}, setFloor() {} }, seed, undefined, undefined, effect);
        session.configureFloor(16, depth + 9);
        session.start({ deferRoundStarted: true });
        session.command({ name: 'game.start', payload: { levelId: room.value, options: { playerCount: Number(players.value) } } });
        paused = false;
        lastTime = performance.now();
        render();
    }
    for (const selector of [room, players, layout]) selector.onchange = () => { unlock(); start(); };
    query('reset').onclick = () => { unlock(); start(true); };
    query('fresh').onclick = () => { unlock(); start(); };
    function frame(now) {
        if (!paused && !ended()) {
            session.tick(Math.max(0, Math.min(0.5, (now - lastTime) / 1000)));
            lastTime = now;
        }
        if (!paused && !ended()) render();
        else if (ended() && lines.length) stage.render(view);
        requestAnimationFrame(frame);
    }
    start();
    requestAnimationFrame(frame);
})();
