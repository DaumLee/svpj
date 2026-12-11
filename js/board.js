(function (global) {
  'use strict';

  var OUTER_STEP = 124;
  var MIN_COORD = 90;
  var MAX_COORD = 710;
  var CENTER = 400;
  var DIAG_STEP = (MAX_COORD - CENTER) / 3;

  function round2(val) {
    return Math.round(val * 100) / 100;
  }

  var NODES = [
    // 0: Bottom-Right (Start / Finish)
    { id: 0, x: MAX_COORD, y: MAX_COORD, special: true, label: '출발·도착' },
    // 1..4: Right edge going up
    { id: 1, x: MAX_COORD, y: MAX_COORD - OUTER_STEP * 1, special: false, label: '우측 1' },
    { id: 2, x: MAX_COORD, y: MAX_COORD - OUTER_STEP * 2, special: false, label: '우측 2' },
    { id: 3, x: MAX_COORD, y: MAX_COORD - OUTER_STEP * 3, special: false, label: '우측 3' },
    { id: 4, x: MAX_COORD, y: MAX_COORD - OUTER_STEP * 4, special: false, label: '우측 4' },
    // 5: Top-Right corner
    { id: 5, x: MAX_COORD, y: MIN_COORD, special: true, label: '우상단 모서리' },
    // 6..9: Top edge going left
    { id: 6, x: MAX_COORD - OUTER_STEP * 1, y: MIN_COORD, special: false, label: '상단 1' },
    { id: 7, x: MAX_COORD - OUTER_STEP * 2, y: MIN_COORD, special: false, label: '상단 2' },
    { id: 8, x: MAX_COORD - OUTER_STEP * 3, y: MIN_COORD, special: false, label: '상단 3' },
    { id: 9, x: MAX_COORD - OUTER_STEP * 4, y: MIN_COORD, special: false, label: '상단 4' },
    // 10: Top-Left corner
    { id: 10, x: MIN_COORD, y: MIN_COORD, special: true, label: '좌상단 모서리' },
    // 11..14: Left edge going down
    { id: 11, x: MIN_COORD, y: MIN_COORD + OUTER_STEP * 1, special: false, label: '좌측 1' },
    { id: 12, x: MIN_COORD, y: MIN_COORD + OUTER_STEP * 2, special: false, label: '좌측 2' },
    { id: 13, x: MIN_COORD, y: MIN_COORD + OUTER_STEP * 3, special: false, label: '좌측 3' },
    { id: 14, x: MIN_COORD, y: MIN_COORD + OUTER_STEP * 4, special: false, label: '좌측 4' },
    // 15: Bottom-Left corner
    { id: 15, x: MIN_COORD, y: MAX_COORD, special: true, label: '좌하단 모서리' },
    // 16..19: Bottom edge going right
    { id: 16, x: MIN_COORD + OUTER_STEP * 1, y: MAX_COORD, special: false, label: '하단 1' },
    { id: 17, x: MIN_COORD + OUTER_STEP * 2, y: MAX_COORD, special: false, label: '하단 2' },
    { id: 18, x: MIN_COORD + OUTER_STEP * 3, y: MAX_COORD, special: false, label: '하단 3' },
    { id: 19, x: MIN_COORD + OUTER_STEP * 4, y: MAX_COORD, special: false, label: '하단 4' },
    // 20..21: Diagonal 5 -> 22
    { id: 20, x: round2(MAX_COORD - DIAG_STEP * 1), y: round2(MIN_COORD + DIAG_STEP * 1), special: false, label: '우상 대각 1' },
    { id: 21, x: round2(MAX_COORD - DIAG_STEP * 2), y: round2(MIN_COORD + DIAG_STEP * 2), special: false, label: '우상 대각 2' },
    // 22: Center
    { id: 22, x: CENTER, y: CENTER, special: true, label: '중앙' },
    // 23..24: Diagonal 22 -> 15
    { id: 23, x: round2(CENTER - DIAG_STEP * 1), y: round2(CENTER + DIAG_STEP * 1), special: false, label: '좌하 대각 1' },
    { id: 24, x: round2(CENTER - DIAG_STEP * 2), y: round2(CENTER + DIAG_STEP * 2), special: false, label: '좌하 대각 2' },
    // 25..26: Diagonal 10 -> 22
    { id: 25, x: round2(MIN_COORD + DIAG_STEP * 1), y: round2(MIN_COORD + DIAG_STEP * 1), special: false, label: '좌상 대각 1' },
    { id: 26, x: round2(MIN_COORD + DIAG_STEP * 2), y: round2(MIN_COORD + DIAG_STEP * 2), special: false, label: '좌상 대각 2' },
    // 27..28: Diagonal 22 -> 0
    { id: 27, x: round2(CENTER + DIAG_STEP * 1), y: round2(CENTER + DIAG_STEP * 1), special: false, label: '우하 대각 1' },
    { id: 28, x: round2(CENTER + DIAG_STEP * 2), y: round2(CENTER + DIAG_STEP * 2), special: false, label: '우하 대각 2' }
  ];

  // Linear sequence lookup tables for each starting context
  var OUTER_ROUTE = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 0];
  var DIAG_FROM_5_ROUTE = [20, 21, 22, 23, 24, 15, 16, 17, 18, 19, 0];
  var DIAG_FROM_10_ROUTE = [25, 26, 22, 27, 28, 0];
  var DIAG_FROM_22_ROUTE = [27, 28, 0];

  var BACK_MAP = {
    1: 0, 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 7: 6, 8: 7, 9: 8, 10: 9,
    11: 10, 12: 11, 13: 12, 14: 13, 16: 15, 17: 16, 18: 17, 19: 18,
    20: 5, 21: 20, 23: 22, 24: 23, 25: 10, 26: 25, 27: 22, 28: 27
  };

  function getNode(id) {
    return NODES[id] || null;
  }

  function getNodeLabel(id) {
    if (id === 'reserve') return '예비칸';
    if (id === 'FINISH') return '도착(완주)';
    var node = getNode(id);
    return node ? node.label : String(id);
  }

  /**
   * Computes exact Yutnori movement path, destination, and arrivalPrevNode.
   * @param {'reserve'|number} fromNode
   * @param {number} steps -1 (백도) or 1..5
   * @param {number|null} [prevNode] Previous node before arriving at fromNode (used for 백도 at junctions 0, 15, 22)
   * @returns {{ path: number[], destination: number | 'FINISH', arrivalPrevNode: number | null } | null}
   */
  function computeMove(fromNode, steps, prevNode) {
    if (steps === -1) {
      if (fromNode === 'reserve') return null;

      var backNode;
      if (fromNode === 22) {
        backNode = prevNode === 26 ? 26 : 21;
      } else if (fromNode === 15) {
        backNode = prevNode === 24 ? 24 : 14;
      } else if (fromNode === 0) {
        backNode = prevNode === 28 ? 28 : 19;
      } else {
        backNode = BACK_MAP[fromNode];
      }

      if (backNode === undefined) return null;

      var nextPrev;
      if (backNode === 22) {
        nextPrev = fromNode === 27 ? 26 : 21;
      } else if (backNode === 15) {
        nextPrev = 14;
      } else if (backNode === 0) {
        nextPrev = 19;
      } else {
        nextPrev = BACK_MAP[backNode] !== undefined ? BACK_MAP[backNode] : 0;
      }

      return {
        path: [backNode],
        destination: backNode,
        arrivalPrevNode: nextPrev
      };
    }

    if (fromNode === 0) {
      return { path: [], destination: 'FINISH', arrivalPrevNode: null };
    }

    var route;
    var startIndex;

    if (fromNode === 'reserve') {
      route = OUTER_ROUTE;
      startIndex = -1;
    } else if (fromNode === 5) {
      route = DIAG_FROM_5_ROUTE;
      startIndex = -1;
    } else if (fromNode === 10) {
      route = DIAG_FROM_10_ROUTE;
      startIndex = -1;
    } else if (fromNode === 22) {
      route = DIAG_FROM_22_ROUTE;
      startIndex = -1;
    } else if (fromNode === 20 || fromNode === 21 || fromNode === 23 || fromNode === 24) {
      route = DIAG_FROM_5_ROUTE;
      startIndex = route.indexOf(fromNode);
    } else if (fromNode === 25 || fromNode === 26) {
      route = DIAG_FROM_10_ROUTE;
      startIndex = route.indexOf(fromNode);
    } else if (fromNode === 27 || fromNode === 28) {
      route = DIAG_FROM_22_ROUTE;
      startIndex = route.indexOf(fromNode);
    } else {
      route = OUTER_ROUTE;
      startIndex = route.indexOf(fromNode);
    }

    if (startIndex === -1 && fromNode !== 'reserve' && fromNode !== 5 && fromNode !== 10 && fromNode !== 22) {
      throw new Error('Invalid starting node: ' + fromNode);
    }

    var targetIndex = startIndex + steps;
    if (targetIndex >= route.length) {
      var pathToFinish = route.slice(startIndex + 1);
      return { path: pathToFinish, destination: 'FINISH', arrivalPrevNode: null };
    }

    var path = route.slice(startIndex + 1, targetIndex + 1);
    var arrivalPrevNode = path.length >= 2
      ? path[path.length - 2]
      : (fromNode === 'reserve' ? 0 : fromNode);

    return {
      path: path,
      destination: route[targetIndex],
      arrivalPrevNode: arrivalPrevNode
    };
  }

  global.YutBoard = {
    NODES: NODES,
    getNode: getNode,
    getNodeLabel: getNodeLabel,
    computeMove: computeMove
  };
})(typeof window !== 'undefined' ? window : globalThis);
