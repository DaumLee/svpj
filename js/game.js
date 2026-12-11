(function (global) {
  'use strict';

  var Board = global.YutBoard;

  var TEAM_THEMES = [
    {
      id: 0,
      name: '1팀',
      colorName: '파랑',
      main: '#2563EB',
      top: '#60A5FA',
      side: '#1D4ED8',
      soft: '#EFF6FF',
      border: '#3B82F6',
      text: '#1E3A8A',
      solidText: '#FFFFFF'
    },
    {
      id: 1,
      name: '2팀',
      colorName: '빨강',
      main: '#DC2626',
      top: '#F87171',
      side: '#B91C1C',
      soft: '#FEF2F2',
      border: '#EF4444',
      text: '#991B1B',
      solidText: '#FFFFFF'
    },
    {
      id: 2,
      name: '3팀',
      colorName: '노랑',
      main: '#EAB308',
      top: '#FEF08A',
      side: '#CA8A04',
      soft: '#FEF9C3',
      border: '#CA8A04',
      text: '#713F12',
      solidText: '#422006'
    },
    {
      id: 3,
      name: '4팀',
      colorName: '초록',
      main: '#16A34A',
      top: '#4ADE80',
      side: '#15803D',
      soft: '#F0FDF4',
      border: '#22C55E',
      text: '#14532D',
      solidText: '#FFFFFF'
    }
  ];

  var ROLL_NAMES = {
    1: '도',
    2: '개',
    3: '걸',
    4: '윷',
    5: '모'
  };

  function cloneData(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function createGame() {
    var state = {
      phase: 'setup', // 'setup' | 'neo-setup' | 'playing' | 'gameover'
      config: {
        teamCount: 2,
        piecesPerTeam: 4,
        mode: 'classic', // 'classic' | 'neo'
        angelNode: null,
        devilNode: null
      },
      teams: [],
      boardPieces: {}, // { [nodeId]: { teamId: number, count: number } }
      finishOrder: [],
      selectedTeamId: 0,
      pendingRolls: [], // Array of { id: number, roll: 1..5 }
      history: []
    };
    var nextRollId = 1;

    function initTeams() {
      state.teams = [];
      for (var i = 0; i < state.config.teamCount; i++) {
        var theme = TEAM_THEMES[i];
        state.teams.push({
          id: i,
          name: theme.name,
          colorName: theme.colorName,
          reserve: state.config.piecesPerTeam,
          finished: 0,
          rank: null
        });
      }
      state.boardPieces = {};
      state.finishOrder = [];
      state.selectedTeamId = 0;
      state.pendingRolls = [];
      state.history = [];
    }

    function configure(options) {
      state.config.teamCount = Number(options.teamCount);
      state.config.piecesPerTeam = Number(options.piecesPerTeam);
      state.config.mode = options.mode === 'neo' ? 'neo' : 'classic';
      state.config.angelNode = null;
      state.config.devilNode = null;
      initTeams();

      if (state.config.mode === 'neo') {
        state.phase = 'neo-setup';
      } else {
        state.phase = 'playing';
      }
    }

    function setNeoMarker(type, nodeId) {
      if (nodeId === 0 || nodeId < 1 || nodeId > 28) return false;
      if (type === 'angel') {
        if (state.config.devilNode === nodeId) {
          state.config.devilNode = null;
        }
        state.config.angelNode = nodeId;
        return true;
      }
      if (type === 'devil') {
        if (state.config.angelNode === nodeId) {
          state.config.angelNode = null;
        }
        state.config.devilNode = nodeId;
        return true;
      }
      return false;
    }

    function startNeoGame() {
      if (state.config.mode !== 'neo') return false;
      if (state.config.angelNode === null || state.config.devilNode === null) return false;
      initTeams();
      state.phase = 'playing';
      return true;
    }

    function replaySameConfig() {
      initTeams();
      state.phase = 'playing';
    }

    function resetToSetup() {
      state.phase = 'setup';
      state.config.angelNode = null;
      state.config.devilNode = null;
      state.teams = [];
      state.boardPieces = {};
      state.finishOrder = [];
      state.selectedTeamId = 0;
      state.pendingRolls = [];
      state.history = [];
    }

    function exportState() {
      return cloneData({
        phase: state.phase,
        config: state.config,
        teams: state.teams,
        boardPieces: state.boardPieces,
        finishOrder: state.finishOrder,
        selectedTeamId: state.selectedTeamId,
        pendingRolls: state.pendingRolls,
        history: state.history,
        nextRollId: nextRollId
      });
    }

    function importState(snapshot) {
      if (!snapshot || typeof snapshot !== 'object') return false;
      var validPhases = ['setup', 'neo-setup', 'playing', 'gameover'];
      if (validPhases.indexOf(snapshot.phase) === -1) return false;

      var cfg = snapshot.config;
      if (!cfg || typeof cfg !== 'object') return false;
      var tc = Number(cfg.teamCount);
      var ppt = Number(cfg.piecesPerTeam);
      if (!Number.isInteger(tc) || tc < 1 || tc > 4) return false;
      if (!Number.isInteger(ppt) || ppt < 1 || ppt > 6) return false;
      if (cfg.mode !== 'classic' && cfg.mode !== 'neo') return false;

      if (!Array.isArray(snapshot.teams)) return false;
      if (snapshot.phase !== 'setup' && snapshot.teams.length !== tc) return false;

      if (!snapshot.boardPieces || typeof snapshot.boardPieces !== 'object' || Array.isArray(snapshot.boardPieces)) {
        return false;
      }
      if (!Array.isArray(snapshot.finishOrder) || !Array.isArray(snapshot.pendingRolls) || !Array.isArray(snapshot.history)) {
        return false;
      }

      var restored = cloneData(snapshot);
      state.phase = restored.phase;
      state.config.teamCount = tc;
      state.config.piecesPerTeam = ppt;
      state.config.mode = restored.config.mode;
      state.config.angelNode = restored.config.angelNode !== undefined ? restored.config.angelNode : null;
      state.config.devilNode = restored.config.devilNode !== undefined ? restored.config.devilNode : null;
      state.teams = restored.teams;
      state.boardPieces = restored.boardPieces;
      state.finishOrder = restored.finishOrder;
      state.selectedTeamId = Number.isInteger(restored.selectedTeamId) ? restored.selectedTeamId : 0;
      state.pendingRolls = restored.pendingRolls;
      state.history = restored.history;

      var maxId = 0;
      for (var i = 0; i < state.pendingRolls.length; i++) {
        if (state.pendingRolls[i] && Number(state.pendingRolls[i].id) > maxId) {
          maxId = Number(state.pendingRolls[i].id);
        }
      }
      for (var h = 0; h < state.history.length; h++) {
        var hRolls = state.history[h] && state.history[h].pendingRolls;
        if (Array.isArray(hRolls)) {
          for (var j = 0; j < hRolls.length; j++) {
            if (hRolls[j] && Number(hRolls[j].id) > maxId) {
              maxId = Number(hRolls[j].id);
            }
          }
        }
      }
      nextRollId = Math.max(Number(restored.nextRollId) || 1, maxId + 1);
      return true;
    }

    function selectTeam(teamId) {
      var team = state.teams[teamId];
      if (!team || team.rank !== null) return false;
      if (state.selectedTeamId !== teamId) {
        state.selectedTeamId = teamId;
        state.pendingRolls = [];
      }
      return true;
    }

    function addRoll(roll) {
      var num = Number(roll);
      if (!ROLL_NAMES[num] || state.phase !== 'playing') return null;
      var entry = { id: nextRollId++, roll: num };
      state.pendingRolls.push(entry);
      return entry;
    }

    function removeRoll(rollId) {
      for (var i = 0; i < state.pendingRolls.length; i++) {
        if (state.pendingRolls[i].id === rollId) {
          state.pendingRolls.splice(i, 1);
          return true;
        }
      }
      return false;
    }

    function clearRolls() {
      state.pendingRolls = [];
    }

    function getTeamTheme(teamId) {
      return TEAM_THEMES[teamId] || TEAM_THEMES[0];
    }

    function getAvailableActions(teamId, roll) {
      var team = state.teams[teamId];
      if (!team || team.rank !== null || !roll || state.phase !== 'playing') {
        return [];
      }

      var actions = [];
      var isNeo = state.config.mode === 'neo';

      function buildAction(kind, fromNode, movingCount) {
        var move = Board.computeMove(fromNode, roll);
        var dest = move.destination;
        var isFinish = dest === 'FINISH';
        var isAngel = isNeo && !isFinish && dest === state.config.angelNode;
        var isDevil = isNeo && !isFinish && dest === state.config.devilNode;

        var occupant = !isFinish && !isAngel && !isDevil ? state.boardPieces[dest] || null : null;
        var isStack = Boolean(occupant && occupant.teamId === teamId);
        var capture = occupant && occupant.teamId !== teamId
          ? { teamId: occupant.teamId, count: occupant.count }
          : null;

        return {
          kind: kind, // 'spawn' | 'move'
          teamId: teamId,
          roll: roll,
          fromNode: fromNode,
          movingCount: movingCount,
          path: move.path,
          destination: dest,
          isFinish: isFinish,
          isAngel: isAngel,
          isDevil: isDevil,
          isStack: isStack,
          capture: capture
        };
      }

      if (team.reserve > 0) {
        actions.push(buildAction('spawn', 'reserve', 1));
      }

      var nodeIds = Object.keys(state.boardPieces)
        .map(function (k) { return Number(k); })
        .sort(function (a, b) { return a - b; });

      for (var i = 0; i < nodeIds.length; i++) {
        var nodeId = nodeIds[i];
        var piece = state.boardPieces[nodeId];
        if (piece && piece.teamId === teamId) {
          actions.push(buildAction('move', nodeId, piece.count));
        }
      }

      return actions;
    }

    function getActionsForTarget(teamId, targetNodeId) {
      var team = state.teams[teamId];
      if (!team || team.rank !== null || state.phase !== 'playing' || state.pendingRolls.length === 0) {
        return [];
      }

      var result = [];
      var seen = {};

      for (var i = 0; i < state.pendingRolls.length; i++) {
        var entry = state.pendingRolls[i];
        var actions = getAvailableActions(teamId, entry.roll);
        for (var j = 0; j < actions.length; j++) {
          var act = actions[j];
          var matches = act.destination === targetNodeId || (targetNodeId === 0 && act.destination === 'FINISH');
          if (!matches) continue;

          var key = String(act.fromNode) + '|' + String(act.roll) + '|' + String(act.destination);
          if (seen[key]) continue;
          seen[key] = true;
          act.rollId = entry.id;
          result.push(act);
        }
      }

      return result;
    }

    function getReachableTargetNodes(teamId) {
      var reachable = {};
      var team = state.teams[teamId];
      if (!team || team.rank !== null || state.phase !== 'playing' || state.pendingRolls.length === 0) {
        return reachable;
      }

      var checkedRolls = {};
      for (var i = 0; i < state.pendingRolls.length; i++) {
        var r = state.pendingRolls[i].roll;
        if (checkedRolls[r]) continue;
        checkedRolls[r] = true;

        var actions = getAvailableActions(teamId, r);
        for (var j = 0; j < actions.length; j++) {
          var act = actions[j];
          var nodeKey = act.destination === 'FINISH' ? 0 : act.destination;
          if (!reachable[nodeKey]) {
            reachable[nodeKey] = { hasFinish: false, count: 0 };
          }
          if (act.isFinish) {
            reachable[nodeKey].hasFinish = true;
          }
          reachable[nodeKey].count += 1;
        }
      }

      return reachable;
    }

    function findNextUnfinishedTeam(excludeId) {
      for (var i = 0; i < state.teams.length; i++) {
        if (state.teams[i].id !== excludeId && state.teams[i].rank === null) {
          return state.teams[i].id;
        }
      }
      return null;
    }

    function executeAction(action) {
      if (state.phase !== 'playing' || !action) return null;
      var team = state.teams[action.teamId];
      if (!team || team.rank !== null) return null;

      // Save snapshot for Undo
      state.history.push(cloneData({
        phase: state.phase,
        teams: state.teams,
        boardPieces: state.boardPieces,
        finishOrder: state.finishOrder,
        selectedTeamId: state.selectedTeamId,
        pendingRolls: state.pendingRolls
      }));

      // Remove source piece(s)
      var movingCount;
      if (action.kind === 'spawn') {
        if (team.reserve <= 0) {
          state.history.pop();
          return null;
        }
        team.reserve -= 1;
        movingCount = 1;
      } else {
        var sourceStack = state.boardPieces[action.fromNode];
        if (!sourceStack || sourceStack.teamId !== action.teamId) {
          state.history.pop();
          return null;
        }
        movingCount = sourceStack.count;
        delete state.boardPieces[action.fromNode];
      }

      var event = {
        type: 'move',
        teamId: team.id,
        nodeId: action.destination,
        message: ''
      };

      // Resolve destination
      if (action.isFinish || action.isAngel) {
        team.finished += movingCount;
        if (action.isAngel) {
          event.type = 'angel';
          event.message = team.name + ' 천사 칸 도달! 말 ' + movingCount + '개 즉시 완주!';
        } else {
          event.type = 'finish';
          event.message = team.name + ' 말 ' + movingCount + '개 완주!';
        }
      } else if (action.isDevil) {
        team.reserve += movingCount;
        event.type = 'devil';
        event.message = team.name + ' 악마 칸 도달! 말 ' + movingCount + '개 예비칸 복귀!';
      } else {
        var destOccupant = state.boardPieces[action.destination];
        if (destOccupant && destOccupant.teamId !== team.id) {
          var enemyTeam = state.teams[destOccupant.teamId];
          enemyTeam.reserve += destOccupant.count;
          event.type = 'capture';
          event.message = team.name + '이(가) ' + enemyTeam.name + ' 말 ' + destOccupant.count + '개를 잡았습니다!';
          delete state.boardPieces[action.destination];
        } else if (destOccupant && destOccupant.teamId === team.id) {
          event.type = 'stack';
          event.message = team.name + ' 말 ' + (destOccupant.count + movingCount) + '개 업기!';
        }

        if (state.boardPieces[action.destination]) {
          state.boardPieces[action.destination].count += movingCount;
        } else {
          state.boardPieces[action.destination] = {
            teamId: team.id,
            count: movingCount
          };
        }
      }

      // Remove consumed roll from pendingRolls
      var removed = false;
      if (action.rollId !== undefined && action.rollId !== null) {
        removed = removeRoll(action.rollId);
      }
      if (!removed) {
        for (var pIdx = 0; pIdx < state.pendingRolls.length; pIdx++) {
          if (state.pendingRolls[pIdx].roll === action.roll) {
            state.pendingRolls.splice(pIdx, 1);
            break;
          }
        }
      }

      // Check team completion
      if (team.finished >= state.config.piecesPerTeam && team.rank === null) {
        state.finishOrder.push(team.id);
        team.rank = state.finishOrder.length;
        event.message = team.name + ' ' + team.rank + '위 완주 성공!';
        state.pendingRolls = [];

        var requiredFinishes = Math.max(1, state.config.teamCount - 1);
        if (state.finishOrder.length >= requiredFinishes) {
          // Assign rank to remaining unfinished team(s)
          var remaining = state.teams
            .filter(function (t) { return t.rank === null; })
            .sort(function (a, b) { return b.finished - a.finished; });

          for (var r = 0; r < remaining.length; r++) {
            remaining[r].rank = state.finishOrder.length + 1 + r;
          }
          state.phase = 'gameover';
        } else if (state.selectedTeamId === team.id) {
          var nextId = findNextUnfinishedTeam(team.id);
          if (nextId !== null) {
            state.selectedTeamId = nextId;
          }
        }
      }

      return event;
    }

    function undo() {
      if (state.history.length === 0) return false;
      var prev = state.history.pop();
      state.phase = prev.phase;
      state.teams = prev.teams;
      state.boardPieces = prev.boardPieces;
      state.finishOrder = prev.finishOrder;
      state.selectedTeamId = prev.selectedTeamId;
      state.pendingRolls = prev.pendingRolls || [];
      return true;
    }

    function getScoreboard() {
      return state.teams.slice().sort(function (a, b) {
        var ra = a.rank !== null ? a.rank : 999;
        var rb = b.rank !== null ? b.rank : 999;
        if (ra !== rb) return ra - rb;
        return b.finished - a.finished;
      });
    }

    return {
      state: state,
      configure: configure,
      setNeoMarker: setNeoMarker,
      startNeoGame: startNeoGame,
      replaySameConfig: replaySameConfig,
      resetToSetup: resetToSetup,
      selectTeam: selectTeam,
      addRoll: addRoll,
      removeRoll: removeRoll,
      clearRolls: clearRolls,
      getTeamTheme: getTeamTheme,
      getAvailableActions: getAvailableActions,
      getActionsForTarget: getActionsForTarget,
      getReachableTargetNodes: getReachableTargetNodes,
      executeAction: executeAction,
      undo: undo,
      getScoreboard: getScoreboard,
      exportState: exportState,
      importState: importState
    };
  }

  global.YutGame = {
    TEAM_THEMES: TEAM_THEMES,
    ROLL_NAMES: ROLL_NAMES,
    createGame: createGame
  };
})(typeof window !== 'undefined' ? window : globalThis);
