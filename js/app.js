(function () {
  'use strict';

  var Board = window.YutBoard;
  var Game = window.YutGame;
  var Renderer = window.YutRenderer;

  var game = Game.createGame();

  // Setup & Playing UI state
  var setupState = {
    teamCount: 2,
    piecesPerTeam: 4,
    mode: 'classic'
  };
  var activeNeoTool = 'angel';
  var selectedTargetNode = null;
  var selectedCandidateIdx = 0;
  var unreachableNode = null;
  var lastMoveNode = null;
  var lastMoveTeamId = null;
  var toastTimer = null;
  var currentTheme = 'light';

  // DOM References
  var themeToggleBtn = document.getElementById('theme-toggle-btn');
  var themeColorMeta = document.querySelector('meta[name="theme-color"]');
  var setupOverlay = document.getElementById('setup-overlay');
  var setupTeamCount = document.getElementById('setup-team-count');
  var setupPieceCount = document.getElementById('setup-piece-count');
  var setupMode = document.getElementById('setup-mode');
  var setupTeamPreview = document.getElementById('setup-team-preview');
  var setupStartBtn = document.getElementById('setup-start-btn');

  var neoSetupPanel = document.getElementById('neo-setup-panel');
  var playingPanels = document.getElementById('playing-panels');
  var toolAngelBtn = document.getElementById('tool-angel-btn');
  var toolDevilBtn = document.getElementById('tool-devil-btn');
  var angelPosLabel = document.getElementById('angel-pos-label');
  var devilPosLabel = document.getElementById('devil-pos-label');
  var neoBackBtn = document.getElementById('neo-back-btn');
  var neoStartBtn = document.getElementById('neo-start-btn');

  var reserveListEl = document.getElementById('reserve-list');
  var teamSelectorEl = document.getElementById('team-selector');
  var yutButtonsEl = document.getElementById('yut-buttons');
  var clearRollsBtn = document.getElementById('clear-rolls-btn');
  var queuedRollsListEl = document.getElementById('queued-rolls-list');
  var targetConfirmBodyEl = document.getElementById('target-confirm-body');
  var undoBtn = document.getElementById('undo-btn');

  var boardSvg = document.getElementById('yut-board-svg');
  var boardToastEl = document.getElementById('board-toast');

  var scoreboardOverlay = document.getElementById('scoreboard-overlay');
  var scoreboardListEl = document.getElementById('scoreboard-list');
  var replayNewBtn = document.getElementById('replay-new-btn');

  var forceEndBtn = document.getElementById('force-end-btn');
  var forceEndOverlay = document.getElementById('force-end-overlay');
  var forceEndNoBtn = document.getElementById('force-end-no-btn');
  var forceEndYesBtn = document.getElementById('force-end-yes-btn');

  var STORAGE_KEY = 'yutnori_board_state_v1';
  var THEME_STORAGE_KEY = 'yutnori_theme_v1';

  function applyTheme(theme) {
    currentTheme = theme === 'dark' ? 'dark' : 'light';
    if (currentTheme === 'dark') {
      document.documentElement.setAttribute('data-theme', 'dark');
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
    if (themeToggleBtn) {
      themeToggleBtn.setAttribute('aria-pressed', String(currentTheme === 'dark'));
    }
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', currentTheme === 'dark' ? '#090908' : '#111110');
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, currentTheme);
    } catch (err) {
      // Ignore storage errors
    }
  }

  function loadTheme() {
    try {
      var saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      applyTheme(saved === 'dark' ? 'dark' : 'light');
    } catch (err) {
      applyTheme('light');
    }
  }

  function saveState() {
    try {
      var payload = {
        version: 1,
        setupState: setupState,
        activeNeoTool: activeNeoTool,
        gameState: game.exportState()
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (err) {
      // Ignore storage quota or private mode errors
    }
  }

  function clearSavedState() {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch (err) {
      // Ignore storage errors
    }
  }

  function loadState() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      var parsed = JSON.parse(raw);
      if (!parsed || parsed.version !== 1 || !parsed.gameState) return false;
      if (parsed.setupState && typeof parsed.setupState === 'object') {
        if (parsed.setupState.teamCount >= 2 && parsed.setupState.teamCount <= 4) {
          setupState.teamCount = Number(parsed.setupState.teamCount);
        }
        if (parsed.setupState.piecesPerTeam >= 1 && parsed.setupState.piecesPerTeam <= 6) {
          setupState.piecesPerTeam = Number(parsed.setupState.piecesPerTeam);
        }
        if (parsed.setupState.mode === 'classic' || parsed.setupState.mode === 'neo') {
          setupState.mode = parsed.setupState.mode;
        }
      }
      if (parsed.activeNeoTool === 'angel' || parsed.activeNeoTool === 'devil') {
        activeNeoTool = parsed.activeNeoTool;
      }
      return game.importState(parsed.gameState);
    } catch (err) {
      return false;
    }
  }

  function syncSetupControlsUI() {
    var teamPills = setupTeamCount.querySelectorAll('.option-pill');
    for (var i = 0; i < teamPills.length; i++) {
      teamPills[i].classList.toggle('active', Number(teamPills[i].getAttribute('data-value')) === setupState.teamCount);
    }
    var piecePills = setupPieceCount.querySelectorAll('.option-pill');
    for (var j = 0; j < piecePills.length; j++) {
      piecePills[j].classList.toggle('active', Number(piecePills[j].getAttribute('data-value')) === setupState.piecesPerTeam);
    }
    var modeCards = setupMode.querySelectorAll('.mode-card');
    for (var k = 0; k < modeCards.length; k++) {
      modeCards[k].classList.toggle('active', modeCards[k].getAttribute('data-value') === setupState.mode);
    }
  }

  function openForceEndModal() {
    forceEndOverlay.classList.remove('hidden');
  }

  function closeForceEndModal() {
    forceEndOverlay.classList.add('hidden');
  }

  function resetGameCompletely() {
    closeForceEndModal();
    clearTargetSelection();
    activeNeoTool = 'angel';
    game.resetToSetup();
    clearSavedState();
    syncSetupControlsUI();
    renderAll();
  }

  function clearTargetSelection() {
    selectedTargetNode = null;
    selectedCandidateIdx = 0;
    unreachableNode = null;
  }

  var renderer = Renderer.createRenderer(boardSvg, {
    onNodeClick: function (nodeId) {
      if (game.state.phase === 'neo-setup') {
        var ok = game.setNeoMarker(activeNeoTool, nodeId);
        if (ok) {
          if (activeNeoTool === 'angel' && game.state.config.devilNode === null) {
            activeNeoTool = 'devil';
          } else if (activeNeoTool === 'devil' && game.state.config.angelNode === null) {
            activeNeoTool = 'angel';
          }
          renderAll();
        }
        return;
      }

      if (game.state.phase !== 'playing') return;

      if (!game.hasUnusedRolls()) {
        clearTargetSelection();
        showToast('먼저 도·개·걸·윷·모·백도를 눌러 행동을 쌓으세요.');
        renderAll();
        return;
      }

      var candidates = game.getActionsForTarget(game.state.selectedTeamId, nodeId);
      if (candidates.length > 0) {
        selectedTargetNode = nodeId;
        selectedCandidateIdx = 0;
        unreachableNode = null;
      } else {
        selectedTargetNode = null;
        selectedCandidateIdx = 0;
        unreachableNode = nodeId;
      }
      renderAll();
    }
  });

  function showToast(message) {
    if (!message) return;
    boardToastEl.textContent = message;
    boardToastEl.classList.add('visible');
    if (toastTimer) {
      clearTimeout(toastTimer);
    }
    toastTimer = setTimeout(function () {
      boardToastEl.classList.remove('visible');
    }, 2200);
  }

  function performAction(action) {
    var event = game.executeAction(action);
    if (!event) return;
    clearTargetSelection();
    lastMoveNode = event.nodeId !== undefined ? event.nodeId : null;
    lastMoveTeamId = event.teamId !== undefined ? event.teamId : null;
    if (event.message) {
      showToast(event.message);
    }
    renderAll();
  }

  function applyTeamCSSVariables(teamId) {
    var theme = game.getTeamTheme(teamId);
    var isDark = currentTheme === 'dark';
    var root = document.documentElement;
    root.style.setProperty('--team-main', theme.main);
    root.style.setProperty('--team-soft', isDark ? theme.darkSoft : theme.soft);
    root.style.setProperty('--team-border', theme.border);
    root.style.setProperty('--team-text', isDark ? theme.darkText : theme.text);
    root.style.setProperty('--team-solid-text', theme.solidText);
  }

  function handleSelectTeam(teamId) {
    var prevTeam = game.state.selectedTeamId;
    if (game.selectTeam(teamId)) {
      if (prevTeam !== teamId) {
        clearTargetSelection();
      }
      renderAll();
    }
  }

  function renderSetupPreview() {
    while (setupTeamPreview.firstChild) {
      setupTeamPreview.removeChild(setupTeamPreview.firstChild);
    }
    for (var i = 0; i < setupState.teamCount; i++) {
      var theme = Game.TEAM_THEMES[i];
      var chip = document.createElement('span');
      chip.className = 'preview-chip';
      chip.appendChild(Renderer.createReserveCylinderSVG(theme));
      var label = document.createElement('span');
      label.textContent = theme.name + ' · ' + theme.colorName;
      chip.appendChild(label);
      setupTeamPreview.appendChild(chip);
    }
    setupStartBtn.textContent = setupState.mode === 'neo' ? '천사·악마 칸 설정' : '게임 시작';
  }

  function renderNeoSetupPanel() {
    var cfg = game.state.config;
    toolAngelBtn.classList.toggle('active', activeNeoTool === 'angel');
    toolDevilBtn.classList.toggle('active', activeNeoTool === 'devil');

    if (cfg.angelNode !== null) {
      angelPosLabel.textContent = Board.getNodeLabel(cfg.angelNode) + ' (도달 시 즉시 완주)';
    } else {
      angelPosLabel.textContent = '미지정 (도달 시 즉시 완주)';
    }

    if (cfg.devilNode !== null) {
      devilPosLabel.textContent = Board.getNodeLabel(cfg.devilNode) + ' (도달 시 사망·예비칸 복귀)';
    } else {
      devilPosLabel.textContent = '미지정 (도달 시 사망·예비칸 복귀)';
    }

    neoStartBtn.disabled = !(cfg.angelNode !== null && cfg.devilNode !== null);
  }

  function renderReservePanel() {
    while (reserveListEl.firstChild) {
      reserveListEl.removeChild(reserveListEl.firstChild);
    }

    var teams = game.state.teams;
    for (var i = 0; i < teams.length; i++) {
      (function (team) {
        var theme = game.getTeamTheme(team.id);
        var isActive = team.id === game.state.selectedTeamId && team.rank === null;

        var row = document.createElement('div');
        row.className = 'reserve-row' + (isActive ? ' active' : '') + (team.rank !== null ? ' finished' : '');
        row.style.setProperty('--row-main', theme.main);
        row.style.setProperty('--row-soft', currentTheme === 'dark' ? theme.darkSoft : theme.soft);
        row.style.setProperty('--row-border', theme.border);
        row.style.setProperty('--row-solid-text', theme.solidText);

        var info = document.createElement('div');
        info.className = 'reserve-team-info';

        var dot = document.createElement('span');
        dot.className = 'team-dot';
        dot.style.backgroundColor = theme.main;

        var name = document.createElement('span');
        name.className = 'reserve-team-name';
        name.textContent = team.name;

        info.appendChild(dot);
        info.appendChild(name);

        var piecesBox = document.createElement('div');
        piecesBox.className = 'reserve-pieces';

        if (team.rank !== null) {
          var rankBadge = document.createElement('span');
          rankBadge.className = 'reserve-rank-badge';
          rankBadge.textContent = team.rank + '위 완주';
          piecesBox.appendChild(rankBadge);
        } else if (team.reserve === 0) {
          var emptyTxt = document.createElement('span');
          emptyTxt.className = 'reserve-empty-text';
          emptyTxt.textContent = '모두 출발';
          piecesBox.appendChild(emptyTxt);
        } else {
          for (var c = 0; c < team.reserve; c++) {
            piecesBox.appendChild(Renderer.createReserveCylinderSVG(theme));
          }
        }

        row.appendChild(info);
        row.appendChild(piecesBox);

        if (team.rank === null) {
          row.addEventListener('click', function () {
            handleSelectTeam(team.id);
          });
        }

        reserveListEl.appendChild(row);
      })(teams[i]);
    }
  }

  function renderTeamSelector() {
    while (teamSelectorEl.firstChild) {
      teamSelectorEl.removeChild(teamSelectorEl.firstChild);
    }

    var teams = game.state.teams;
    for (var i = 0; i < teams.length; i++) {
      (function (team) {
        var theme = game.getTeamTheme(team.id);
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'team-pill' + (team.id === game.state.selectedTeamId && team.rank === null ? ' active' : '');
        btn.style.setProperty('--pill-main', theme.main);
        btn.style.setProperty('--pill-soft', currentTheme === 'dark' ? theme.darkSoft : theme.soft);
        btn.style.setProperty('--pill-border', theme.border);
        btn.style.setProperty('--pill-text', currentTheme === 'dark' ? theme.darkText : theme.text);
        btn.style.setProperty('--pill-solid-text', theme.solidText);
        btn.disabled = team.rank !== null;
        btn.textContent = team.rank !== null ? team.name + ' (' + team.rank + '위)' : team.name;

        btn.addEventListener('click', function () {
          handleSelectTeam(team.id);
        });

        teamSelectorEl.appendChild(btn);
      })(teams[i]);
    }
  }

  function createCheckmarkSVG() {
    var ns = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 16 16');
    svg.setAttribute('aria-hidden', 'true');
    var path = document.createElementNS(ns, 'path');
    path.setAttribute('d', 'M3.5 8.5L6.5 11.5L12.5 4.5');
    path.setAttribute('fill', 'none');
    path.setAttribute('stroke', 'currentColor');
    path.setAttribute('stroke-width', '2.5');
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');
    svg.appendChild(path);
    return svg;
  }

  function renderQueuedRolls() {
    while (queuedRollsListEl.firstChild) {
      queuedRollsListEl.removeChild(queuedRollsListEl.firstChild);
    }

    var pending = game.state.pendingRolls;
    clearRollsBtn.classList.toggle('hidden', !game.hasUnusedRolls());

    if (pending.length === 0) {
      return;
    }

    for (var i = 0; i < pending.length; i++) {
      (function (entry) {
        var chip = document.createElement('span');
        chip.className = 'queued-roll-chip' + (entry.used ? ' is-used' : '');

        var txt = document.createElement('span');
        txt.textContent = Game.ROLL_NAMES[entry.roll];
        chip.appendChild(txt);

        if (entry.used) {
          var checkBadge = document.createElement('span');
          checkBadge.className = 'queued-roll-check';
          checkBadge.setAttribute('aria-label', '사용 완료');
          checkBadge.appendChild(createCheckmarkSVG());
          chip.appendChild(checkBadge);
        } else {
          var removeBtn = document.createElement('button');
          removeBtn.type = 'button';
          removeBtn.className = 'queued-roll-remove';
          removeBtn.setAttribute('aria-label', Game.ROLL_NAMES[entry.roll] + ' 삭제');
          removeBtn.textContent = '×';
          removeBtn.addEventListener('click', function () {
            game.removeRoll(entry.id);
            if (selectedTargetNode !== null) {
              var remainingCandidates = game.getActionsForTarget(game.state.selectedTeamId, selectedTargetNode);
              if (remainingCandidates.length === 0) {
                clearTargetSelection();
              } else if (selectedCandidateIdx >= remainingCandidates.length) {
                selectedCandidateIdx = 0;
              }
            }
            renderAll();
          });
          chip.appendChild(removeBtn);
        }

        queuedRollsListEl.appendChild(chip);
      })(pending[i]);
    }
  }

  function createBadgesElement(action) {
    var badges = document.createElement('div');
    badges.className = 'action-badges';

    function addBadge(text, extraClass) {
      var b = document.createElement('span');
      b.className = 'action-badge' + (extraClass ? ' ' + extraClass : '');
      b.textContent = text;
      badges.appendChild(b);
    }

    if (action.isAngel) {
      addBadge('천사 완주!', 'badge-angel');
    } else if (action.isDevil) {
      addBadge('악마 사망', 'badge-devil');
    } else if (action.isFinish) {
      addBadge('완주!', 'badge-finish');
    } else {
      if (action.capture) {
        var enemyTheme = game.getTeamTheme(action.capture.teamId);
        addBadge(enemyTheme.name + ' ' + action.capture.count + '개 잡기!', 'badge-capture');
      }
      if (action.isStack) {
        addBadge('업기');
      }
      if (!action.capture && !action.isStack) {
        addBadge(action.kind === 'spawn' ? '출발' : '이동');
      }
    }

    return badges;
  }

  function renderTargetConfirm(candidates) {
    while (targetConfirmBodyEl.firstChild) {
      targetConfirmBodyEl.removeChild(targetConfirmBodyEl.firstChild);
    }

    if (!game.hasUnusedRolls()) {
      var emptyMsg = document.createElement('div');
      emptyMsg.className = 'actions-empty';
      emptyMsg.textContent = '이동할 칸을 클릭하세요.';
      targetConfirmBodyEl.appendChild(emptyMsg);
      return;
    }

    if (unreachableNode !== null) {
      var warnMsg = document.createElement('div');
      warnMsg.className = 'actions-empty is-unreachable';
      warnMsg.textContent = Board.getNodeLabel(unreachableNode) + ' — 쌓인 행동으로 이동할 수 없는 칸입니다.';
      targetConfirmBodyEl.appendChild(warnMsg);
      return;
    }

    if (selectedTargetNode === null || candidates.length === 0) {
      var promptMsg = document.createElement('div');
      promptMsg.className = 'actions-empty';
      promptMsg.textContent = '이동할 칸을 클릭하세요.';
      targetConfirmBodyEl.appendChild(promptMsg);
      return;
    }

    if (selectedCandidateIdx >= candidates.length) {
      selectedCandidateIdx = 0;
    }
    var activeCandidate = candidates[selectedCandidateIdx];

    var topStack = document.createElement('div');
    topStack.style.display = 'flex';
    topStack.style.flexDirection = 'column';
    topStack.style.gap = '7px';

    // Destination Summary Card
    var card = document.createElement('div');
    card.className = 'target-summary-card';

    var summaryTop = document.createElement('div');
    summaryTop.className = 'target-summary-top';

    var title = document.createElement('span');
    title.className = 'target-summary-title';
    var fromLabel = activeCandidate.kind === 'spawn'
      ? '새 말 출발'
      : Board.getNodeLabel(activeCandidate.fromNode) + (activeCandidate.movingCount > 1 ? ' (' + activeCandidate.movingCount + '개 업힘)' : '');
    var destLabel = activeCandidate.isFinish ? '도착(완주)' : Board.getNodeLabel(activeCandidate.destination);
    title.textContent = fromLabel + ' → ' + destLabel;

    summaryTop.appendChild(title);
    summaryTop.appendChild(createBadgesElement(activeCandidate));

    var sub = document.createElement('div');
    sub.className = 'target-summary-sub';
    sub.textContent = Game.ROLL_NAMES[activeCandidate.roll] + ' 소모';

    card.appendChild(summaryTop);
    card.appendChild(sub);
    topStack.appendChild(card);

    // Candidate selector when 2+ ways can reach the clicked node
    if (candidates.length > 1) {
      var candGroup = document.createElement('div');
      candGroup.className = 'candidate-group';

      var candLabel = document.createElement('span');
      candLabel.className = 'candidate-label';
      candLabel.textContent = '이동 방법 선택 (' + candidates.length + '가지)';
      candGroup.appendChild(candLabel);

      var candList = document.createElement('div');
      candList.className = 'candidate-list';

      for (var i = 0; i < candidates.length; i++) {
        (function (idx, cand) {
          var pill = document.createElement('button');
          pill.type = 'button';
          pill.className = 'candidate-pill' + (idx === selectedCandidateIdx ? ' active' : '');
          var srcText = cand.kind === 'spawn' ? '새 말' : Board.getNodeLabel(cand.fromNode);
          pill.textContent = srcText + ' · ' + Game.ROLL_NAMES[cand.roll];
          pill.addEventListener('click', function () {
            selectedCandidateIdx = idx;
            renderAll();
          });
          candList.appendChild(pill);
        })(i, candidates[i]);
      }

      candGroup.appendChild(candList);
      topStack.appendChild(candGroup);
    }

    targetConfirmBodyEl.appendChild(topStack);

    // Explicit Commit Button
    var commitBtn = document.createElement('button');
    commitBtn.type = 'button';
    commitBtn.id = 'confirm-move-btn';
    commitBtn.className = 'btn-commit';
    commitBtn.textContent = '여기로 말을 이동';
    commitBtn.addEventListener('click', function () {
      performAction(activeCandidate);
    });
    targetConfirmBodyEl.appendChild(commitBtn);
  }

  function renderScoreboard() {
    while (scoreboardListEl.firstChild) {
      scoreboardListEl.removeChild(scoreboardListEl.firstChild);
    }

    var sorted = game.getScoreboard();
    for (var i = 0; i < sorted.length; i++) {
      var team = sorted[i];
      var theme = game.getTeamTheme(team.id);

      var row = document.createElement('div');
      row.className = 'scoreboard-row';
      row.style.setProperty('--row-soft', currentTheme === 'dark' ? theme.darkSoft : theme.soft);
      row.style.setProperty('--row-border', theme.border);
      row.style.setProperty('--row-text', currentTheme === 'dark' ? theme.darkText : theme.text);

      var left = document.createElement('div');
      left.className = 'scoreboard-left';

      var rankEl = document.createElement('span');
      rankEl.className = 'scoreboard-rank';
      rankEl.textContent = team.rank + '위';

      var cylIcon = Renderer.createReserveCylinderSVG(theme);

      var nameEl = document.createElement('span');
      nameEl.className = 'scoreboard-team';
      nameEl.textContent = team.name + ' (' + theme.colorName + ')';

      left.appendChild(rankEl);
      left.appendChild(cylIcon);
      left.appendChild(nameEl);

      var statusEl = document.createElement('span');
      statusEl.className = 'scoreboard-status';
      if (team.finished >= game.state.config.piecesPerTeam) {
        statusEl.textContent = '완주 (' + team.finished + '/' + game.state.config.piecesPerTeam + ')';
      } else {
        statusEl.textContent = '미완주 (' + team.finished + '/' + game.state.config.piecesPerTeam + ')';
      }

      row.appendChild(left);
      row.appendChild(statusEl);
      scoreboardListEl.appendChild(row);
    }
  }

  function renderAll() {
    var phase = game.state.phase;

    setupOverlay.classList.toggle('hidden', phase !== 'setup');
    neoSetupPanel.classList.toggle('hidden', phase !== 'neo-setup');
    playingPanels.classList.toggle('hidden', phase === 'neo-setup');
    scoreboardOverlay.classList.toggle('hidden', phase !== 'gameover');
    forceEndBtn.classList.toggle('hidden', phase !== 'playing');

    applyTeamCSSVariables(game.state.selectedTeamId);

    var reachableNodes = {};
    var targetCandidates = [];
    var selectedAction = null;

    if (phase === 'playing') {
      reachableNodes = game.getReachableTargetNodes(game.state.selectedTeamId);
      if (selectedTargetNode !== null) {
        targetCandidates = game.getActionsForTarget(game.state.selectedTeamId, selectedTargetNode);
        if (targetCandidates.length === 0) {
          selectedTargetNode = null;
          selectedCandidateIdx = 0;
        } else {
          if (selectedCandidateIdx >= targetCandidates.length) {
            selectedCandidateIdx = 0;
          }
          selectedAction = targetCandidates[selectedCandidateIdx];
        }
      }
    }

    renderer.renderBoard(game.state, {
      reachableNodes: reachableNodes,
      selectedTargetNode: selectedTargetNode,
      selectedAction: selectedAction,
      lastMoveNode: lastMoveNode,
      lastMoveTeamId: lastMoveTeamId,
      isDark: currentTheme === 'dark'
    });
    lastMoveNode = null;
    lastMoveTeamId = null;

    if (phase === 'setup') {
      renderSetupPreview();
    } else if (phase === 'neo-setup') {
      renderNeoSetupPanel();
      saveState();
    } else {
      renderReservePanel();
      renderTeamSelector();
      renderQueuedRolls();
      renderTargetConfirm(targetCandidates);
      undoBtn.disabled = !game.canUndo();
      if (phase === 'gameover') {
        renderScoreboard();
      }
      saveState();
    }
  }

  // Wire Setup Controls
  setupTeamCount.addEventListener('click', function (e) {
    var btn = e.target.closest('.option-pill');
    if (!btn) return;
    setupState.teamCount = Number(btn.getAttribute('data-value'));
    var pills = setupTeamCount.querySelectorAll('.option-pill');
    for (var i = 0; i < pills.length; i++) {
      pills[i].classList.toggle('active', pills[i] === btn);
    }
    renderSetupPreview();
  });

  setupPieceCount.addEventListener('click', function (e) {
    var btn = e.target.closest('.option-pill');
    if (!btn) return;
    setupState.piecesPerTeam = Number(btn.getAttribute('data-value'));
    var pills = setupPieceCount.querySelectorAll('.option-pill');
    for (var i = 0; i < pills.length; i++) {
      pills[i].classList.toggle('active', pills[i] === btn);
    }
  });

  setupMode.addEventListener('click', function (e) {
    var card = e.target.closest('.mode-card');
    if (!card) return;
    setupState.mode = card.getAttribute('data-value');
    var cards = setupMode.querySelectorAll('.mode-card');
    for (var i = 0; i < cards.length; i++) {
      cards[i].classList.toggle('active', cards[i] === card);
    }
    setupStartBtn.textContent = setupState.mode === 'neo' ? '천사·악마 칸 설정' : '게임 시작';
  });

  setupStartBtn.addEventListener('click', function () {
    clearTargetSelection();
    activeNeoTool = 'angel';
    game.configure(setupState);
    renderAll();
  });

  // Wire Neo Setup Controls
  toolAngelBtn.addEventListener('click', function () {
    activeNeoTool = 'angel';
    renderNeoSetupPanel();
    saveState();
  });

  toolDevilBtn.addEventListener('click', function () {
    activeNeoTool = 'devil';
    renderNeoSetupPanel();
    saveState();
  });

  neoBackBtn.addEventListener('click', function () {
    resetGameCompletely();
  });

  neoStartBtn.addEventListener('click', function () {
    if (game.startNeoGame()) {
      clearTargetSelection();
      renderAll();
    }
  });

  // Wire Playing Controls
  yutButtonsEl.addEventListener('click', function (e) {
    var btn = e.target.closest('.yut-btn');
    if (!btn) return;
    var roll = Number(btn.getAttribute('data-roll'));
    if (game.addRoll(roll)) {
      unreachableNode = null;
      renderAll();
    }
  });

  clearRollsBtn.addEventListener('click', function () {
    game.clearRolls();
    clearTargetSelection();
    renderAll();
  });

  undoBtn.addEventListener('click', function () {
    if (game.undo()) {
      clearTargetSelection();
      showToast('이전 상태로 되돌렸습니다.');
      renderAll();
    }
  });

  forceEndBtn.addEventListener('click', function () {
    openForceEndModal();
  });

  forceEndNoBtn.addEventListener('click', function () {
    closeForceEndModal();
  });

  forceEndOverlay.addEventListener('click', function (e) {
    if (e.target === forceEndOverlay) {
      closeForceEndModal();
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !forceEndOverlay.classList.contains('hidden')) {
      closeForceEndModal();
    }
  });

  forceEndYesBtn.addEventListener('click', function () {
    resetGameCompletely();
  });

  // Wire Scoreboard Controls
  replayNewBtn.addEventListener('click', function () {
    resetGameCompletely();
  });

  // Wire Theme Toggle
  themeToggleBtn.addEventListener('click', function () {
    applyTheme(currentTheme === 'dark' ? 'light' : 'dark');
    renderAll();
  });

  // Restore theme, saved game state (if any), and initial render
  loadTheme();
  loadState();
  syncSetupControlsUI();
  renderAll();
})();
