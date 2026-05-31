const COLORS = ['red', 'green', 'yellow', 'blue'];

// Grid path coordinates [col, row] 1-indexed for CSS Grid
const MAIN_PATH = [
    [2,7], [3,7], [4,7], [5,7], [6,7], // 0-4
    [7,6], [7,5], [7,4], [7,3], [7,2], [7,1], // 5-10
    [8,1], [9,1], // 11-12
    [9,2], [9,3], [9,4], [9,5], [9,6], // 13-17 (13 is Green start)
    [10,7], [11,7], [12,7], [13,7], [14,7], [15,7], // 18-23
    [15,8], [15,9], // 24-25
    [14,9], [13,9], [12,9], [11,9], [10,9], // 26-30 (26 is Yellow start)
    [9,10], [9,11], [9,12], [9,13], [9,14], [9,15], // 31-36
    [8,15], [7,15], // 37-38
    [7,14], [7,13], [7,12], [7,11], [7,10], // 39-43 (39 is Blue start)
    [6,9], [5,9], [4,9], [3,9], [2,9], [1,9], // 44-49
    [1,8], [1,7] // 50-51
];

const HOME_PATHS = {
    'red': [[2,8], [3,8], [4,8], [5,8], [6,8]],
    'blue': [[8,2], [8,3], [8,4], [8,5], [8,6]],
    'yellow': [[14,8], [13,8], [12,8], [11,8], [10,8]],
    'green': [[8,14], [8,13], [8,12], [8,11], [8,10]]
};

const START_POSITIONS = { 'red': 0, 'blue': 13, 'yellow': 26, 'green': 39 };
const SAFE_POSITIONS = [0, 9, 13, 22, 26, 35, 39, 48];

// Base offsets for placing 4 pieces in the base
const BASE_OFFSETS = [
    {col: 2, row: 2}, {col: 4, row: 2},
    {col: 2, row: 4}, {col: 4, row: 4}
];

const BASE_CELLS = {
    'red': { baseCol: 1, baseRow: 1 },
    'blue': { baseCol: 10, baseRow: 1 },
    'yellow': { baseCol: 10, baseRow: 10 },
    'green': { baseCol: 1, baseRow: 10 }
};

let gameState = {
    pieces: {
        'red': [-1, -1, -1, -1],   // -1 means in base, 0-50 means on MAIN_PATH relative to START_POSITIONS, 51-55 means HOME_PATHS, 56 means finished
        'green': [-1, -1, -1, -1],
        'yellow': [-1, -1, -1, -1],
        'blue': [-1, -1, -1, -1]
    },
    turn: 'red',
    diceValue: 1,
    diceRolled: false,
    activePlayers: ['red', 'green', 'yellow', 'blue'],
    winner: null
};

let myPlayerColor = null;
let currentRoomId = null;

// Firebase references (injected from index.html)
const { firebaseDb, firebaseRef, firebaseSet, firebaseOnValue, firebaseUpdate, firebaseGet } = window;

// DOM Elements
const boardEl = document.getElementById('ludo-board');
const startScreen = document.getElementById('start-screen');
const gameScreen = document.getElementById('game-screen');
const btnCreateGame = document.getElementById('btn-create-game');
const createOptions = document.getElementById('create-options');
const btnStartNew = document.getElementById('btn-start-new');
const btnJoinGame = document.getElementById('btn-join-game');
const roomCodeInput = document.getElementById('room-code-input');
const displayRoomCode = document.getElementById('display-room-code');
const currentTurnColor = document.getElementById('current-turn-color');
const myPlayerColorSpan = document.getElementById('my-player-color');
const gameStatus = document.getElementById('game-status');
const errorMessage = document.getElementById('error-message');

function initBoard() {
    boardEl.innerHTML = '';
    // Generate 225 grid cells
    for (let i = 0; i < 225; i++) {
        const cell = document.createElement('div');
        cell.classList.add('cell');
        boardEl.appendChild(cell);
    }

    // Add Bases
    Object.keys(BASE_CELLS).forEach(color => {
        const base = document.createElement('div');
        base.className = `base base-${color} ${color}`;
        
        const inner = document.createElement('div');
        inner.className = 'base-inner';
        for(let i=0; i<4; i++) {
            const spot = document.createElement('div');
            spot.className = `base-spot bg-${color}`;
            inner.appendChild(spot);
        }
        base.appendChild(inner);
        boardEl.appendChild(base);
    });

    // Color paths
    MAIN_PATH.forEach((pos, idx) => {
        // Start squares
        if (idx === 0) addClassToCell(pos, 'bg-red');
        if (idx === 13) addClassToCell(pos, 'bg-blue');
        if (idx === 26) addClassToCell(pos, 'bg-yellow');
        if (idx === 39) addClassToCell(pos, 'bg-green');
        
        // Intermediate safe squares touching the quadrants
        if (idx === 9) addClassToCell(pos, 'bg-red');
        if (idx === 22) addClassToCell(pos, 'bg-blue');
        if (idx === 35) addClassToCell(pos, 'bg-yellow');
        if (idx === 48) addClassToCell(pos, 'bg-green');
        
        if (SAFE_POSITIONS.includes(idx)) {
            let glowClass = '';
            if ([0, 9].includes(idx)) glowClass = 'glow-red';
            else if ([13, 22].includes(idx)) glowClass = 'glow-blue';
            else if ([26, 35].includes(idx)) glowClass = 'glow-yellow';
            else if ([39, 48].includes(idx)) glowClass = 'glow-green';
            
            addClassToCell(pos, 'safe-zone', `<span class="star ${glowClass}">★</span>`);
        }
    });

    Object.entries(HOME_PATHS).forEach(([color, path]) => {
        path.forEach(pos => {
            addClassToCell(pos, `bg-${color}`);
        });
    });

    const centerHome = document.createElement('div');
    centerHome.className = 'center-home';
    
    const diceContainer = document.createElement('div');
    diceContainer.className = 'dice-container center-dice';
    const diceEl = document.createElement('div');
    diceEl.id = 'dice';
    diceEl.className = 'dice';
    diceEl.dataset.value = '1';
    for(let i=1; i<=6; i++) {
        const dot = document.createElement('div');
        dot.className = `dot dot-${i}`;
        diceEl.appendChild(dot);
    }
    diceEl.addEventListener('click', rollDice);
    diceContainer.appendChild(diceEl);
    centerHome.appendChild(diceContainer);

    boardEl.appendChild(centerHome);

    renderPieces();
}

function getCellIndex(col, row) {
    return (row - 1) * 15 + (col - 1);
}

function addClassToCell([col, row], className, content = null) {
    const cells = boardEl.querySelectorAll('.cell');
    const index = getCellIndex(col, row);
    if(cells[index]) {
        cells[index].classList.add(className);
        if(content) cells[index].innerHTML = content;
    }
}

function getAbsolutePosition(color, relativePos) {
    if (relativePos === -1) {
        // Base
        return null;
    }
    if (relativePos >= 0 && relativePos <= 50) {
        // Main path
        const startPos = START_POSITIONS[color];
        const absPos = (startPos + relativePos) % 52;
        return MAIN_PATH[absPos];
    }
    if (relativePos >= 51 && relativePos <= 55) {
        // Home stretch
        const homeIdx = relativePos - 51;
        return HOME_PATHS[color][homeIdx];
    }
    if (relativePos === 56) {
        // Finished - inside home
        return [8, 8];
    }
    return null;
}

function renderPieces() {
    // Remove old pieces
    document.querySelectorAll('.piece').forEach(p => p.remove());

    Object.entries(gameState.pieces).forEach(([color, positions]) => {
        if (!gameState.activePlayers.includes(color)) return;

        positions.forEach((pos, idx) => {
            if (pos === 56) return; // Don't render finished pieces (or render them small in center)

            const piece = document.createElement('div');
            piece.className = `piece ${color}`;
            piece.dataset.color = color;
            piece.dataset.index = idx;
            
            let gridCol, gridRow;

            if (pos === -1) {
                // In Base
                const baseInfo = BASE_CELLS[color];
                const offset = BASE_OFFSETS[idx];
                gridCol = baseInfo.baseCol + offset.col;
                gridRow = baseInfo.baseRow + offset.row;
            } else {
                const absPos = getAbsolutePosition(color, pos);
                gridCol = absPos[0];
                gridRow = absPos[1];
            }

            // Smooth sliding animation using transform
            piece.style.transform = `translate(calc(var(--cell-size) * ${gridCol - 1}), calc(var(--cell-size) * ${gridRow - 1}))`;

            // Click listener
            piece.addEventListener('click', () => handlePieceClick(color, idx));

            boardEl.appendChild(piece);
        });
    });
    
    updateUI();
}

function updateUI() {
    currentTurnColor.textContent = gameState.turn.toUpperCase();
    currentTurnColor.className = `badge ${gameState.turn}`;
    
    myPlayerColorSpan.textContent = myPlayerColor ? myPlayerColor.toUpperCase() : 'Observer';
    myPlayerColorSpan.className = `badge ${myPlayerColor || 'none'}`;

    if (gameState.winner) {
        gameStatus.textContent = `${gameState.winner.toUpperCase()} WINS!`;
    } else {
        if (myPlayerColor === gameState.turn) {
            gameStatus.textContent = gameState.diceRolled ? "Make your move!" : "Your turn! Click the center dice to roll.";
        } else {
            gameStatus.textContent = `Waiting for ${gameState.turn}...`;
        }
    }

    const diceEl = document.getElementById('dice');
    if(diceEl && gameState.diceValue) {
        diceEl.dataset.value = gameState.diceValue;
    }
}

// Game Logic
function rollDice() {
    if (gameState.turn !== myPlayerColor || gameState.diceRolled || gameState.winner) return;

    const diceEl = document.getElementById('dice');
    if(diceEl) diceEl.classList.add('rolling');
    setTimeout(() => {
        if(diceEl) diceEl.classList.remove('rolling');
        const value = Math.floor(Math.random() * 6) + 1;
        
        let newState = { ...gameState, diceValue: value, diceRolled: true };
        
        // Check if any valid moves exist
        if (!hasValidMoves(newState.pieces[newState.turn], value)) {
            // Skip turn
            newState = nextTurn(newState);
        }

        syncState(newState);
    }, 500);
}

function hasValidMoves(pieces, diceVal) {
    return pieces.some(pos => {
        if (pos === -1 && diceVal === 6) return true; // Can unlock
        if (pos >= 0 && pos + diceVal <= 56) return true; // Can move forward
        return false;
    });
}

function handlePieceClick(color, pieceIdx) {
    if (color !== myPlayerColor || gameState.turn !== myPlayerColor || !gameState.diceRolled) return;

    const currentPos = gameState.pieces[color][pieceIdx];
    const diceVal = gameState.diceValue;
    let newPos = currentPos;

    if (currentPos === -1) {
        if (diceVal === 6) {
            newPos = 0; // Unlock
        } else {
            return; // Invalid move
        }
    } else {
        if (currentPos + diceVal <= 56) {
            newPos = currentPos + diceVal;
        } else {
            return; // Invalid move (needs exact roll to finish)
        }
    }

    let newState = JSON.parse(JSON.stringify(gameState));
    newState.pieces[color][pieceIdx] = newPos;

    // Check capture
    if (newPos >= 0 && newPos <= 50) {
        const absNewPos = getAbsolutePosition(color, newPos);
        const newPosStr = absNewPos.join(',');
        
        let captured = false;
        
        // Check if safe zone
        const globalPos = (START_POSITIONS[color] + newPos) % 52;
        const isSafe = SAFE_POSITIONS.includes(globalPos);

        if (!isSafe) {
            Object.entries(newState.pieces).forEach(([enemyColor, enemyPositions]) => {
                if (enemyColor !== color && newState.activePlayers.includes(enemyColor)) {
                    enemyPositions.forEach((enemyPos, eIdx) => {
                        if (enemyPos >= 0 && enemyPos <= 50) {
                            const absEnemyPos = getAbsolutePosition(enemyColor, enemyPos);
                            if (absEnemyPos.join(',') === newPosStr) {
                                // Capture!
                                newState.pieces[enemyColor][eIdx] = -1;
                                captured = true;
                            }
                        }
                    });
                }
            });
        }

        if (captured || diceVal === 6) {
            // Gets another turn
            newState.diceRolled = false;
        } else {
            newState = nextTurn(newState);
        }
    } else {
        // Moved into home stretch
        if (newPos === 56) {
            // Reached home
            const allFinished = newState.pieces[color].every(p => p === 56);
            if (allFinished) {
                newState.winner = color;
            } else {
                 newState.diceRolled = false; // Bonus turn for finishing a piece
            }
        } else {
             if (diceVal === 6) newState.diceRolled = false;
             else newState = nextTurn(newState);
        }
    }

    syncState(newState);
}

function nextTurn(state) {
    const currentIndex = state.activePlayers.indexOf(state.turn);
    const nextIndex = (currentIndex + 1) % state.activePlayers.length;
    state.turn = state.activePlayers[nextIndex];
    state.diceRolled = false;
    return state;
}

// Firebase Sync
function syncState(state) {
    gameState = state; // update local immediately
    if (!firebaseDb) {
        myPlayerColor = gameState.turn; // In local mode, pass control to the current turn
    }
    renderPieces();
    
    if (currentRoomId && firebaseDb) {
        firebaseUpdate(firebaseRef(firebaseDb, `rooms/${currentRoomId}/state`), state);
    }
}

function generateRoomCode() {
    return Math.random().toString(36).substring(2, 8).toUpperCase();
}

async function createGame() {
    const playersCount = parseInt(document.getElementById('player-count').value);
    
    let active = ['red', 'green', 'yellow', 'blue'];
    if (playersCount === 2) active = ['red', 'yellow'];
    if (playersCount === 3) active = ['red', 'green', 'yellow'];

    gameState.activePlayers = active;
    gameState.turn = active[0];

    myPlayerColor = active[0];
    
    if (firebaseDb) {
        currentRoomId = generateRoomCode();
        displayRoomCode.textContent = currentRoomId;
        
        await firebaseSet(firebaseRef(firebaseDb, `rooms/${currentRoomId}`), {
            state: gameState,
            players: { [myPlayerColor]: true }
        });
        
        listenToRoom(currentRoomId);
    } else {
        displayRoomCode.textContent = "Local Mode";
    }

    showGameScreen();
    initBoard();
}

async function joinGame() {
    const code = roomCodeInput.value.toUpperCase();
    if (!code) {
        showError("Please enter a room code.");
        return;
    }

    if (!firebaseDb) {
        showError("Firebase not initialized. Cannot join game.");
        return;
    }

    const roomRef = firebaseRef(firebaseDb, `rooms/${code}`);
    const snapshot = await firebaseGet(roomRef);
    
    if (snapshot.exists()) {
        const data = snapshot.val();
        const state = data.state;
        const players = data.players || {};
        
        // Find an available color
        let availableColor = null;
        for (let color of state.activePlayers) {
            if (!players[color]) {
                availableColor = color;
                break;
            }
        }

        if (availableColor) {
            myPlayerColor = availableColor;
            currentRoomId = code;
            displayRoomCode.textContent = currentRoomId;
            
            // Register player
            await firebaseUpdate(firebaseRef(firebaseDb, `rooms/${code}/players`), {
                [myPlayerColor]: true
            });

            listenToRoom(code);
            showGameScreen();
            initBoard();
        } else {
            showError("Room is full!");
        }
    } else {
        showError("Room not found!");
    }
}

function listenToRoom(roomId) {
    firebaseOnValue(firebaseRef(firebaseDb, `rooms/${roomId}/state`), (snapshot) => {
        const data = snapshot.val();
        if (data) {
            gameState = data;
            renderPieces();
        }
    });
}

function showGameScreen() {
    startScreen.classList.add('hidden');
    gameScreen.classList.remove('hidden');
}

function showError(msg) {
    errorMessage.textContent = msg;
    errorMessage.classList.remove('hidden');
    setTimeout(() => errorMessage.classList.add('hidden'), 3000);
}

// Event Listeners
btnCreateGame.addEventListener('click', () => {
    createOptions.classList.toggle('hidden');
});
btnStartNew.addEventListener('click', createGame);
btnJoinGame.addEventListener('click', joinGame);

// Initialize empty board for background
initBoard();
