(function (global) {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var Board = global.YutBoard;
  var Game = global.YutGame;
  var INK = '#1A1714';

  function el(tag, attrs, children) {
    var node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      var keys = Object.keys(attrs);
      for (var i = 0; i < keys.length; i++) {
        node.setAttribute(keys[i], String(attrs[keys[i]]));
      }
    }
    if (children) {
      for (var j = 0; j < children.length; j++) {
        node.appendChild(children[j]);
      }
    }
    return node;
  }

  /**
   * Draws a small cylindrical piece centered at (cx, cy).
   * Black outline (#1A1714), solid side wall, top face, and crisp sheen arc.
   */
  function createCylinderShape(cx, cy, theme, rx, ry, height) {
    var rX = rx || 12;
    var rY = ry || 5;
    var h = height || 11;
    var topY = cy - h / 2;
    var botY = cy + h / 2;

    var sidePath = [
      'M', cx - rX, topY,
      'L', cx - rX, botY,
      'A', rX, rY, 0, 0, 0, cx + rX, botY,
      'L', cx + rX, topY,
      'Z'
    ].join(' ');

    var g = el('g');
    g.appendChild(el('path', {
      d: sidePath,
      fill: theme.side,
      stroke: INK,
      'stroke-width': 2.1,
      'stroke-linejoin': 'round'
    }));
    g.appendChild(el('ellipse', {
      cx: cx,
      cy: topY,
      rx: rX,
      ry: rY,
      fill: theme.top,
      stroke: INK,
      'stroke-width': 2.1
    }));
    g.appendChild(el('path', {
      d: 'M ' + (cx - rX * 0.62) + ' ' + (topY - rY * 0.2) + ' A ' + (rX * 0.65) + ' ' + (rY * 0.65) + ' 0 0 1 ' + (cx + rX * 0.55) + ' ' + (topY - rY * 0.35),
      fill: 'none',
      stroke: 'rgba(255, 255, 255, 0.45)',
      'stroke-width': 1.2,
      'stroke-linecap': 'round'
    }));
    return g;
  }

  /**
   * Returns a standalone tiny inline SVG cylinder icon for Reserve / Preview / Scoreboard.
   */
  function createReserveCylinderSVG(theme) {
    var svg = el('svg', {
      width: 23,
      height: 21,
      viewBox: '0 0 28 26',
      'aria-hidden': 'true'
    });
    svg.appendChild(createCylinderShape(14, 14, theme, 9.5, 4.1, 9.5));
    return svg;
  }

  function drawAngelMarker(layer, node) {
    var g = el('g', { class: 'neo-marker-angel', 'pointer-events': 'none' });
    g.appendChild(el('circle', {
      cx: node.x,
      cy: node.y,
      r: 33,
      fill: 'rgba(217, 119, 6, 0.14)',
      stroke: '#D97706',
      'stroke-width': 2.2,
      'stroke-dasharray': '4 3'
    }));

    g.appendChild(el('ellipse', {
      cx: node.x,
      cy: node.y - 26,
      rx: 12.5,
      ry: 4.2,
      fill: '#FEF3C7',
      stroke: '#B45309',
      'stroke-width': 1.8
    }));

    g.appendChild(el('path', {
      d: 'M ' + (node.x - 18) + ' ' + (node.y - 18) + ' Q ' + (node.x - 31) + ' ' + (node.y - 28) + ' ' + (node.x - 25) + ' ' + (node.y - 9) + ' Z',
      fill: '#FFFBEB',
      stroke: '#B45309',
      'stroke-width': 1.5,
      'stroke-linejoin': 'round'
    }));
    g.appendChild(el('path', {
      d: 'M ' + (node.x + 18) + ' ' + (node.y - 18) + ' Q ' + (node.x + 31) + ' ' + (node.y - 28) + ' ' + (node.x + 25) + ' ' + (node.y - 9) + ' Z',
      fill: '#FFFBEB',
      stroke: '#B45309',
      'stroke-width': 1.5,
      'stroke-linejoin': 'round'
    }));

    g.appendChild(el('rect', {
      x: node.x - 16,
      y: node.y + 22,
      width: 32,
      height: 16,
      rx: 8,
      fill: '#FEF3C7',
      stroke: '#B45309',
      'stroke-width': 1.3
    }));
    var labelTxt = el('text', {
      x: node.x,
      y: node.y + 33.5,
      'text-anchor': 'middle',
      'font-size': 10.5,
      'font-weight': 700,
      fill: '#78350F'
    });
    labelTxt.textContent = '천사';
    g.appendChild(labelTxt);
    layer.appendChild(g);
  }

  function drawDevilMarker(layer, node) {
    // Obsidian Crimson palette (zero violet/purple)
    var g = el('g', { class: 'neo-marker-devil', 'pointer-events': 'none' });
    g.appendChild(el('circle', {
      cx: node.x,
      cy: node.y,
      r: 33,
      fill: 'rgba(185, 28, 28, 0.14)',
      stroke: '#B91C1C',
      'stroke-width': 2.2,
      'stroke-dasharray': '4 3'
    }));

    g.appendChild(el('path', {
      d: 'M ' + (node.x - 13) + ' ' + (node.y - 18) + ' Q ' + (node.x - 19) + ' ' + (node.y - 34) + ' ' + (node.x - 5) + ' ' + (node.y - 23) + ' Z',
      fill: '#B91C1C',
      stroke: INK,
      'stroke-width': 1.8,
      'stroke-linejoin': 'round'
    }));
    g.appendChild(el('path', {
      d: 'M ' + (node.x + 13) + ' ' + (node.y - 18) + ' Q ' + (node.x + 19) + ' ' + (node.y - 34) + ' ' + (node.x + 5) + ' ' + (node.y - 23) + ' Z',
      fill: '#B91C1C',
      stroke: INK,
      'stroke-width': 1.8,
      'stroke-linejoin': 'round'
    }));

    g.appendChild(el('rect', {
      x: node.x - 16,
      y: node.y + 22,
      width: 32,
      height: 16,
      rx: 8,
      fill: '#FEE2E2',
      stroke: INK,
      'stroke-width': 1.3
    }));
    var labelTxt = el('text', {
      x: node.x,
      y: node.y + 33.5,
      'text-anchor': 'middle',
      'font-size': 10.5,
      'font-weight': 700,
      fill: '#7F1D1D'
    });
    labelTxt.textContent = '악마';
    g.appendChild(labelTxt);
    layer.appendChild(g);
  }

  function createRenderer(svgEl, handlers) {
    var previewLayer = null;

    function renderBoard(gameState, options) {
      options = options || {};
      var reachableNodes = options.reachableNodes || {};
      var selectedTargetNode = options.selectedTargetNode !== undefined ? options.selectedTargetNode : null;
      var selectedAction = options.selectedAction || null;
      var lastMoveNode = options.lastMoveNode !== undefined ? options.lastMoveNode : null;
      var lastMoveTeamId = options.lastMoveTeamId !== undefined ? options.lastMoveTeamId : null;
      var activeTheme = Game.TEAM_THEMES[gameState.selectedTeamId] || Game.TEAM_THEMES[0];

      var interactiveNeo = gameState.phase === 'neo-setup';
      var interactivePlay = gameState.phase === 'playing';

      while (svgEl.firstChild) {
        svgEl.removeChild(svgEl.firstChild);
      }

      // Matte Hanji / Birch board ground
      svgEl.appendChild(el('rect', {
        x: 0,
        y: 0,
        width: 800,
        height: 800,
        rx: 20,
        fill: '#EFE4CF'
      }));

      // Engraved inner hairline border
      svgEl.appendChild(el('rect', {
        x: 24,
        y: 24,
        width: 752,
        height: 752,
        rx: 12,
        fill: 'none',
        stroke: 'rgba(26, 23, 20, 0.14)',
        'stroke-width': 1.5
      }));

      // Board tracks (Dark Walnut)
      var linesLayer = el('g', { class: 'board-lines', 'pointer-events': 'none' });
      var trackColor = '#2F241B';

      linesLayer.appendChild(el('rect', {
        x: 90,
        y: 90,
        width: 620,
        height: 620,
        stroke: trackColor,
        'stroke-width': 5,
        fill: 'none'
      }));

      linesLayer.appendChild(el('line', {
        x1: 90, y1: 90, x2: 710, y2: 710,
        stroke: trackColor, 'stroke-width': 4.5, 'stroke-linecap': 'round'
      }));
      linesLayer.appendChild(el('line', {
        x1: 710, y1: 90, x2: 90, y2: 710,
        stroke: trackColor, 'stroke-width': 4.5, 'stroke-linecap': 'round'
      }));

      // Subtle directional arrow near 0 -> 1 (counter-clockwise)
      linesLayer.appendChild(el('path', {
        d: 'M 744 674 L 744 628 M 738 638 L 744 627 L 750 638',
        stroke: '#7A6855',
        'stroke-width': 2.5,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        fill: 'none'
      }));
      svgEl.appendChild(linesLayer);

      // Nodes base layer (visual circles)
      var nodesLayer = el('g', { class: 'board-nodes', 'pointer-events': 'none' });
      for (var i = 0; i < Board.NODES.length; i++) {
        var node = Board.NODES[i];
        if (node.special) {
          nodesLayer.appendChild(el('circle', {
            cx: node.x,
            cy: node.y,
            r: 29,
            fill: '#FAF6EE',
            stroke: trackColor,
            'stroke-width': 3.5
          }));
          nodesLayer.appendChild(el('circle', {
            cx: node.x,
            cy: node.y,
            r: 20,
            fill: node.id === 0 ? '#FDE68A' : '#EADCC3',
            stroke: '#6B563F',
            'stroke-width': 1.8
          }));
          if (node.id === 22) {
            nodesLayer.appendChild(el('polygon', {
              points: node.x + ',' + (node.y - 7) + ' ' + (node.x + 7) + ',' + node.y + ' ' + node.x + ',' + (node.y + 7) + ' ' + (node.x - 7) + ',' + node.y,
              fill: 'none',
              stroke: '#8B7355',
              'stroke-width': 1.4
            }));
          }
        } else {
          nodesLayer.appendChild(el('circle', {
            cx: node.x,
            cy: node.y,
            r: 18,
            fill: '#FAF6EE',
            stroke: trackColor,
            'stroke-width': 3.2
          }));
        }

        if (node.id === 0) {
          var startTxt = el('text', {
            x: node.x,
            y: node.y + 4.5,
            'text-anchor': 'middle',
            'font-size': 12.5,
            'font-weight': 700,
            fill: INK
          });
          startTxt.textContent = '출발';
          nodesLayer.appendChild(startTxt);
        }
      }
      svgEl.appendChild(nodesLayer);

      // Reachable destination rings (for queued pendingRolls in playing phase)
      var reachableLayer = el('g', { class: 'reachable-layer', 'pointer-events': 'none' });
      if (interactivePlay) {
        var reachKeys = Object.keys(reachableNodes);
        for (var r = 0; r < reachKeys.length; r++) {
          var rNodeId = Number(reachKeys[r]);
          var rNode = Board.getNode(rNodeId);
          if (!rNode) continue;

          reachableLayer.appendChild(el('circle', {
            cx: rNode.x,
            cy: rNode.y,
            r: rNode.special ? 34 : 24,
            fill: activeTheme.soft,
            'fill-opacity': 0.5,
            stroke: activeTheme.main,
            'stroke-width': 2.6,
            'stroke-dasharray': '5 3'
          }));

          if (rNodeId === 0 && reachableNodes[0].hasFinish && selectedTargetNode !== 0) {
            reachableLayer.appendChild(el('rect', {
              x: rNode.x - 30,
              y: rNode.y - 54,
              width: 60,
              height: 20,
              rx: 10,
              fill: activeTheme.main,
              stroke: INK,
              'stroke-width': 1.5
            }));
            var finishHint = el('text', {
              x: rNode.x,
              y: rNode.y - 40.5,
              'text-anchor': 'middle',
              'font-size': 11,
              'font-weight': 700,
              fill: activeTheme.solidText
            });
            finishHint.textContent = '완주 가능';
            reachableLayer.appendChild(finishHint);
          }
        }
      }
      svgEl.appendChild(reachableLayer);

      // Neo markers layer (Angel & Devil)
      var neoLayer = el('g', { class: 'neo-markers-layer', 'pointer-events': 'none' });
      if (gameState.config.mode === 'neo') {
        if (gameState.config.angelNode !== null) {
          drawAngelMarker(neoLayer, Board.getNode(gameState.config.angelNode));
        }
        if (gameState.config.devilNode !== null) {
          drawDevilMarker(neoLayer, Board.getNode(gameState.config.devilNode));
        }
      }
      svgEl.appendChild(neoLayer);

      // One-shot arrival ripple when a piece lands
      if (lastMoveNode !== null) {
        var rippleTarget = lastMoveNode === 'FINISH' ? Board.getNode(0) : Board.getNode(lastMoveNode);
        if (rippleTarget) {
          var rippleColor = lastMoveTeamId !== null && Game.TEAM_THEMES[lastMoveTeamId]
            ? Game.TEAM_THEMES[lastMoveTeamId].main
            : INK;
          svgEl.appendChild(el('circle', {
            cx: rippleTarget.x,
            cy: rippleTarget.y,
            r: 28,
            fill: 'none',
            stroke: rippleColor,
            'stroke-width': 3.5,
            class: 'arrival-ripple',
            'pointer-events': 'none'
          }));
        }
      }

      // Preview layer (selected candidate trajectory & destination highlight)
      previewLayer = el('g', { class: 'preview-layer', 'pointer-events': 'none' });
      svgEl.appendChild(previewLayer);

      // Pieces layer (pointer-events: none so clicking any square with pieces hits the destination square!)
      var piecesLayer = el('g', { class: 'pieces-layer', 'pointer-events': 'none' });
      var occupiedKeys = Object.keys(gameState.boardPieces);

      for (var p = 0; p < occupiedKeys.length; p++) {
        var nodeId = Number(occupiedKeys[p]);
        var stack = gameState.boardPieces[nodeId];
        var pNode = Board.getNode(nodeId);
        if (!stack || !pNode) continue;

        var theme = Game.TEAM_THEMES[stack.teamId];
        var pieceGroup = el('g', {
          class: 'piece-group',
          'data-node-id': nodeId
        });

        pieceGroup.appendChild(el('ellipse', {
          cx: pNode.x,
          cy: pNode.y + 8,
          rx: 13.5,
          ry: 5.5,
          fill: 'rgba(26, 23, 20, 0.2)'
        }));

        for (var c = 0; c < stack.count; c++) {
          var offsetY = -c * 7;
          pieceGroup.appendChild(createCylinderShape(pNode.x, pNode.y + offsetY, theme, 12, 5, 11));
        }

        if (stack.count > 1) {
          var badgeX = pNode.x + 17;
          var badgeY = pNode.y - (stack.count - 1) * 7 - 6;
          pieceGroup.appendChild(el('circle', {
            cx: badgeX,
            cy: badgeY,
            r: 10,
            fill: INK,
            stroke: '#FAF8F4',
            'stroke-width': 1.5
          }));
          var countTxt = el('text', {
            x: badgeX,
            y: badgeY + 3.6,
            'text-anchor': 'middle',
            'font-size': 10.5,
            'font-weight': 700,
            fill: '#FAF8F4'
          });
          countTxt.textContent = '×' + stack.count;
          pieceGroup.appendChild(countTxt);
        }

        piecesLayer.appendChild(pieceGroup);
      }
      svgEl.appendChild(piecesLayer);

      // Top Hit-Target Layer ABOVE pieces (Rule #3: clicking a node ALWAYS selects that node as destination)
      if (interactiveNeo || interactivePlay) {
        var hitLayer = el('g', { class: 'nodes-hit-layer' });
        for (var h = 0; h < Board.NODES.length; h++) {
          (function (hNode) {
            if (interactiveNeo && hNode.id === 0) return;

            var isReachable = interactivePlay && Boolean(reachableNodes[hNode.id]);
            var isSelected = interactivePlay && selectedTargetNode === hNode.id;

            var hitGroup = el('g', {
              class: 'board-node-hit interactive' + (isReachable ? ' reachable' : '') + (isSelected ? ' selected' : ''),
              'data-node-id': hNode.id
            });

            hitGroup.appendChild(el('circle', {
              cx: hNode.x,
              cy: hNode.y,
              r: hNode.special ? 35 : 26,
              fill: 'transparent',
              stroke: interactiveNeo ? INK : activeTheme.main,
              'stroke-width': 2.6,
              opacity: 0,
              class: 'node-hover-ring'
            }));

            // Large invisible hit area covering both the node and any stacked pieces above it
            hitGroup.appendChild(el('circle', {
              cx: hNode.x,
              cy: hNode.y - 4,
              r: hNode.special ? 36 : 28,
              fill: 'transparent'
            }));

            hitGroup.addEventListener('click', function () {
              if (handlers && handlers.onNodeClick) {
                handlers.onNodeClick(hNode.id);
              }
            });

            hitLayer.appendChild(hitGroup);
          })(Board.NODES[h]);
        }
        svgEl.appendChild(hitLayer);
      }

      renderPreview(selectedAction);
    }

    function renderPreview(action) {
      if (!previewLayer) return;
      while (previewLayer.firstChild) {
        previewLayer.removeChild(previewLayer.firstChild);
      }
      if (!action) return;

      var theme = Game.TEAM_THEMES[action.teamId];
      var points = [];

      if (action.fromNode === 'reserve') {
        points.push('752,660');
      } else {
        var startNode = Board.getNode(action.fromNode);
        if (startNode) {
          points.push(startNode.x + ',' + startNode.y);
          previewLayer.appendChild(el('circle', {
            cx: startNode.x,
            cy: startNode.y,
            r: 25,
            fill: 'none',
            stroke: theme.main,
            'stroke-width': 3,
            opacity: 0.9
          }));
        }
      }

      for (var i = 0; i < action.path.length; i++) {
        var stepNode = Board.getNode(action.path[i]);
        if (stepNode) {
          points.push(stepNode.x + ',' + stepNode.y);
        }
      }

      if (points.length >= 2) {
        previewLayer.appendChild(el('polyline', {
          points: points.join(' '),
          fill: 'none',
          stroke: theme.main,
          'stroke-width': 5,
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
          'stroke-dasharray': '8 7',
          opacity: 0.9
        }));
      }

      for (var s = 0; s < action.path.length - 1; s++) {
        var midNode = Board.getNode(action.path[s]);
        if (midNode) {
          previewLayer.appendChild(el('circle', {
            cx: midNode.x,
            cy: midNode.y,
            r: 5,
            fill: theme.main,
            stroke: '#FAF8F4',
            'stroke-width': 1.5
          }));
        }
      }

      if (action.destination === 'FINISH') {
        var finishNode = Board.getNode(0);
        previewLayer.appendChild(el('circle', {
          cx: finishNode.x,
          cy: finishNode.y,
          r: 35,
          fill: 'rgba(217, 119, 6, 0.22)',
          stroke: '#D97706',
          'stroke-width': 3.5
        }));
        previewLayer.appendChild(el('rect', {
          x: finishNode.x - 27,
          y: finishNode.y - 55,
          width: 54,
          height: 22,
          rx: 11,
          fill: theme.main,
          stroke: INK,
          'stroke-width': 1.6
        }));
        var txt = el('text', {
          x: finishNode.x,
          y: finishNode.y - 40,
          'text-anchor': 'middle',
          'font-size': 12,
          'font-weight': 700,
          fill: theme.solidText
        });
        txt.textContent = '완주!';
        previewLayer.appendChild(txt);
      } else {
        var destNode = Board.getNode(action.destination);
        if (destNode) {
          previewLayer.appendChild(el('circle', {
            cx: destNode.x,
            cy: destNode.y,
            r: 28,
            fill: theme.soft,
            'fill-opacity': 0.6,
            stroke: theme.main,
            'stroke-width': 3.8
          }));
          previewLayer.appendChild(el('circle', {
            cx: destNode.x,
            cy: destNode.y,
            r: 22,
            fill: 'none',
            stroke: INK,
            'stroke-width': 1.6
          }));
        }
      }
    }

    return {
      renderBoard: renderBoard,
      renderPreview: renderPreview
    };
  }

  global.YutRenderer = {
    createRenderer: createRenderer,
    createReserveCylinderSVG: createReserveCylinderSVG
  };
})(typeof window !== 'undefined' ? window : globalThis);
