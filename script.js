const boardEl = document.getElementById('board');
const diffBtns = document.querySelectorAll('.diff-btn');
const newGameBtn = document.getElementById('btn-new-game');
const hintBtn = document.getElementById('btn-hint');
const solveBtn = document.getElementById('btn-solve');
const numBtns = document.querySelectorAll('.num-btn');
const mistakeCounterEl = document.getElementById('mistake-counter');
const timerEl = document.getElementById('timer');
const gameOverOverlay = document.getElementById('game-over-overlay');
const gameOverTitle = document.getElementById('game-over-title');
const gameOverMsg = document.getElementById('game-over-message');
const restartOverlayBtn = document.getElementById('btn-restart-overlay');

let solvedBoard = [];
let puzzleBoard = [];
let userBoard = [];
let selectedCellIndex = null;
let mistakes = 0;
const MAX_MISTAKES = 3;
let difficulty = 'easy'; // easy, medium, hard
let timerInterval = null;
let secondsElapsed = 0;
let isGameOver = false;

// --- Initialization ---

function init() {
    setupEventListeners();
    startNewGame();
}

function setupEventListeners() {
    diffBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            diffBtns.forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            difficulty = e.target.getAttribute('data-diff');
            startNewGame();
        });
    });

    newGameBtn.addEventListener('click', startNewGame);
    restartOverlayBtn.addEventListener('click', startNewGame);
    
    hintBtn.addEventListener('click', useHint);
    solveBtn.addEventListener('click', solveGame);

    numBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            if (isGameOver) return;
            if (e.target.classList.contains('erase-btn')) {
                handleInput(0); // 0 means erase
            } else {
                handleInput(parseInt(e.target.textContent));
            }
        });
    });

    document.addEventListener('keydown', (e) => {
        if (isGameOver) return;
        if (e.key >= '1' && e.key <= '9') {
            handleInput(parseInt(e.key));
        } else if (e.key === 'Backspace' || e.key === 'Delete') {
            handleInput(0);
        } else if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
            navigateBoard(e.key);
        }
    });
}

function startNewGame() {
    isGameOver = false;
    mistakes = 0;
    updateMistakesUI();
    resetTimer();
    gameOverOverlay.classList.add('hidden');
    selectedCellIndex = null;
    
    generateSudoku();
    renderBoard();
    startTimer();
}

// --- Sudoku Generation Logic ---

function generateSudoku() {
    solvedBoard = Array(81).fill(0);
    fillDiagonalBoxes(solvedBoard);
    solveSudoku(solvedBoard);
    
    puzzleBoard = [...solvedBoard];
    userBoard = [...solvedBoard];
    
    let cellsToRemove = 40; // easy
    if (difficulty === 'medium') cellsToRemove = 50;
    if (difficulty === 'hard') cellsToRemove = 60;
    
    let removed = 0;
    while (removed < cellsToRemove) {
        let index = Math.floor(Math.random() * 81);
        if (puzzleBoard[index] !== 0) {
            puzzleBoard[index] = 0;
            userBoard[index] = 0;
            removed++;
        }
    }
}

function fillDiagonalBoxes(board) {
    for (let i = 0; i < 9; i += 3) {
        fillBox(board, i, i);
    }
}

function fillBox(board, rowStart, colStart) {
    let num;
    for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) {
            do {
                num = Math.floor(Math.random() * 9) + 1;
            } while (!isSafeInBox(board, rowStart, colStart, num));
            board[(rowStart + i) * 9 + (colStart + j)] = num;
        }
    }
}

function isSafeInBox(board, rowStart, colStart, num) {
    for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) {
            if (board[(rowStart + i) * 9 + (colStart + j)] === num) {
                return false;
            }
        }
    }
    return true;
}

function solveSudoku(board) {
    let row = -1;
    let col = -1;
    let isEmpty = false;
    
    for (let i = 0; i < 81; i++) {
        if (board[i] === 0) {
            row = Math.floor(i / 9);
            col = i % 9;
            isEmpty = true;
            break;
        }
    }
    
    if (!isEmpty) return true; // solved
    
    for (let num = 1; num <= 9; num++) {
        if (isSafe(board, row, col, num)) {
            board[row * 9 + col] = num;
            if (solveSudoku(board)) return true;
            board[row * 9 + col] = 0; // backtrack
        }
    }
    return false;
}

function isSafe(board, row, col, num) {
    // Check row
    for (let d = 0; d < 9; d++) {
        if (board[row * 9 + d] === num) return false;
    }
    // Check col
    for (let r = 0; r < 9; r++) {
        if (board[r * 9 + col] === num) return false;
    }
    // Check box
    let boxRowStart = row - row % 3;
    let boxColStart = col - col % 3;
    for (let r = 0; r < 3; r++) {
        for (let d = 0; d < 3; d++) {
            if (board[(r + boxRowStart) * 9 + (d + boxColStart)] === num) return false;
        }
    }
    return true;
}

// --- UI Rendering ---

function renderBoard() {
    boardEl.innerHTML = '';
    for (let i = 0; i < 81; i++) {
        const cell = document.createElement('div');
        cell.classList.add('cell');
        cell.setAttribute('data-index', i);
        
        if (puzzleBoard[i] !== 0) {
            cell.textContent = puzzleBoard[i];
            cell.classList.add('fixed');
        } else if (userBoard[i] !== 0) {
            cell.textContent = userBoard[i];
            cell.classList.add('user-input');
        }
        
        cell.addEventListener('click', () => selectCell(i));
        boardEl.appendChild(cell);
    }
}

function selectCell(index) {
    if (isGameOver) return;
    selectedCellIndex = index;
    updateHighlights();
}

function updateHighlights() {
    const cells = document.querySelectorAll('.cell');
    cells.forEach(c => c.classList.remove('selected', 'highlighted', 'same-number'));
    
    if (selectedCellIndex === null) return;
    
    const sRow = Math.floor(selectedCellIndex / 9);
    const sCol = selectedCellIndex % 9;
    const sBoxRow = Math.floor(sRow / 3);
    const sBoxCol = Math.floor(sCol / 3);
    const selectedNum = userBoard[selectedCellIndex];
    
    cells.forEach((cell, i) => {
        const row = Math.floor(i / 9);
        const col = i % 9;
        const boxRow = Math.floor(row / 3);
        const boxCol = Math.floor(col / 3);
        
        // Highlight row, col, box
        if (row === sRow || col === sCol || (boxRow === sBoxRow && boxCol === sBoxCol)) {
            cell.classList.add('highlighted');
        }
        
        // Highlight same numbers
        if (selectedNum !== 0 && userBoard[i] === selectedNum) {
            cell.classList.add('same-number');
        }
    });
    
    cells[selectedCellIndex].classList.add('selected');
}

// --- Interaction & Game Logic ---

function handleInput(num) {
    if (selectedCellIndex === null) return;
    if (puzzleBoard[selectedCellIndex] !== 0) return; // Cannot edit fixed cells
    
    const cellEl = document.querySelector(`.cell[data-index="${selectedCellIndex}"]`);
    
    if (num === 0) {
        userBoard[selectedCellIndex] = 0;
        cellEl.textContent = '';
        cellEl.classList.remove('user-input', 'error', 'hinted');
        updateHighlights();
        return;
    }
    
    // Check if correct against solved board
    if (solvedBoard[selectedCellIndex] === num) {
        userBoard[selectedCellIndex] = num;
        cellEl.textContent = num;
        cellEl.classList.remove('error');
        cellEl.classList.add('user-input');
        
        updateHighlights();
        checkWinCondition();
    } else {
        // Mistake made
        mistakes++;
        updateMistakesUI();
        
        // Temporarily show the wrong number with error animation
        cellEl.textContent = num;
        cellEl.classList.add('error');
        
        setTimeout(() => {
            if (userBoard[selectedCellIndex] === 0) {
                cellEl.textContent = '';
            } else {
                cellEl.textContent = userBoard[selectedCellIndex];
            }
            cellEl.classList.remove('error');
        }, 500);
        
        if (mistakes >= MAX_MISTAKES) {
            handleGameOver(false);
        }
    }
}

function useHint() {
    if (selectedCellIndex === null || isGameOver) return;
    if (userBoard[selectedCellIndex] !== 0) return; // Already filled
    
    const correctNum = solvedBoard[selectedCellIndex];
    userBoard[selectedCellIndex] = correctNum;
    
    const cellEl = document.querySelector(`.cell[data-index="${selectedCellIndex}"]`);
    cellEl.textContent = correctNum;
    cellEl.classList.add('hinted');
    
    updateHighlights();
    checkWinCondition();
}

function solveGame() {
    if (isGameOver) return;
    for (let i = 0; i < 81; i++) {
        if (puzzleBoard[i] === 0 && userBoard[i] === 0) {
            userBoard[i] = solvedBoard[i];
            const cellEl = document.querySelector(`.cell[data-index="${i}"]`);
            cellEl.textContent = solvedBoard[i];
            cellEl.classList.add('hinted');
        }
    }
    handleGameOver(true);
}

function checkWinCondition() {
    for (let i = 0; i < 81; i++) {
        if (userBoard[i] !== solvedBoard[i]) return; // Not fully solved yet
    }
    handleGameOver(true);
}

function handleGameOver(isWin) {
    isGameOver = true;
    clearInterval(timerInterval);
    
    gameOverOverlay.classList.remove('hidden');
    if (isWin) {
        gameOverTitle.textContent = 'Puzzle Solved!';
        gameOverTitle.style.color = '#0ff';
        gameOverTitle.style.textShadow = '0 0 10px #0ff';
        gameOverMsg.textContent = `Time: ${formatTime(secondsElapsed)} | Mistakes: ${mistakes}/${MAX_MISTAKES}`;
    } else {
        gameOverTitle.textContent = 'Game Over!';
        gameOverTitle.style.color = '#ff3333';
        gameOverTitle.style.textShadow = '0 0 10px #ff3333';
        gameOverMsg.textContent = 'You made too many mistakes.';
    }
}

function updateMistakesUI() {
    mistakeCounterEl.textContent = `${mistakes}/${MAX_MISTAKES}`;
    if (mistakes > 0) {
        mistakeCounterEl.style.color = '#ff3333';
        mistakeCounterEl.style.textShadow = '0 0 5px #ff3333';
    } else {
        mistakeCounterEl.style.color = '#f0f';
        mistakeCounterEl.style.textShadow = '0 0 5px #f0f';
    }
}

// --- Timer & Navigation ---

function startTimer() {
    timerInterval = setInterval(() => {
        secondsElapsed++;
        timerEl.textContent = formatTime(secondsElapsed);
    }, 1000);
}

function resetTimer() {
    clearInterval(timerInterval);
    secondsElapsed = 0;
    timerEl.textContent = '00:00';
}

function formatTime(seconds) {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
}

function navigateBoard(key) {
    if (selectedCellIndex === null) {
        selectCell(0);
        return;
    }
    
    let row = Math.floor(selectedCellIndex / 9);
    let col = selectedCellIndex % 9;
    
    if (key === 'ArrowUp') row = (row - 1 + 9) % 9;
    if (key === 'ArrowDown') row = (row + 1) % 9;
    if (key === 'ArrowLeft') col = (col - 1 + 9) % 9;
    if (key === 'ArrowRight') col = (col + 1) % 9;
    
    selectCell(row * 9 + col);
}

// Start app
init();
