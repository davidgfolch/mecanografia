const levels = {
    1: { name: "Iniciación", data: "asdfjklñ".split(""), speed: 1, spawnRate: 2000 },
    2: { name: "Explorador", data: ["sol", "luz", "paz", "mar", "uva", "pan", "ojo", "gas", "ala", "rio"], speed: 0.8, spawnRate: 1800 },
    3: { name: "Maestro", data: ["estrella", "planeta", "cohete", "luna", "galaxia", "cometa", "órbita", "cosmos", "nebulosa", "agujero"], speed: 0.6, spawnRate: 1500 }
};

// Obtener nivel de la URL
const urlParams = new URLSearchParams(window.location.search);
let currentLevelIndex = parseInt(urlParams.get('level')) || 1;
const config = levels[currentLevelIndex];

let score = 0;
let totalKeystrokes = 0;
let correctKeystrokes = 0;
let activeWords = [];
let gameRunning = true;
let speedMultiplier = 1;

document.getElementById('level-val').innerText = currentLevelIndex;

function spawnWord() {
    if (!gameRunning) return;

    const text = config.data[Math.floor(Math.random() * config.data.length)];
    const wordEl = document.createElement('div');
    wordEl.className = 'word';
    wordEl.innerText = text;
    // Evitar que se salgan por la derecha (800px de ancho - 100px margen)
    wordEl.style.left = Math.random() * (700) + 'px';
    wordEl.style.top = '0px';
    
    document.getElementById('game-container').appendChild(wordEl);
    activeWords.push({ el: wordEl, text: text, top: 0 });

    // Re-programar siguiente aparición con velocidad actual
    setTimeout(spawnWord, config.spawnRate / speedMultiplier);
}

function updateGame() {
    if (!gameRunning) return;

    activeWords.forEach((word, index) => {
        word.top += config.speed * speedMultiplier;
        word.el.style.top = word.top + 'px';

        if (word.top > 560) {
            gameOver();
        }
    });

    requestAnimationFrame(updateGame);
}

function gameOver() {
    gameRunning = false;
    document.getElementById('game-over').style.display = 'block';
    document.getElementById('final-score').innerText = score;
}

window.addEventListener('keydown', (e) => {
    // 1. Ignorar teclas de control y sistema
    if (['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'Tab', 'Escape', 'Process', 'AltGraph'].includes(e.key)) return;

    if (!gameRunning) return;

    // 2. Normalizar la tecla presionada (NFC)
    const pressedKey = e.key.normalize('NFC');

    // 3. Ignorar si es una tecla muerta o un modificador suelto
    if (e.key === 'Dead' || /^[\u00b4\u0060\u005e\u007e\u00a8\u0300-\u036f]$/.test(pressedKey)) return;

    // 4. Ignorar teclas de función o control con nombre largo
    if (pressedKey.length > 1 && pressedKey !== ' ') return;
    
    totalKeystrokes++;
    const inputDisplay = document.getElementById('input-display');
    let matched = false;

    // Priorizar la palabra que esté más abajo
    const sortedWords = [...activeWords].sort((a, b) => b.top - a.top);

    for (let i = 0; i < sortedWords.length; i++) {
        const wordText = sortedWords[i].text.normalize('NFC');

        // 5. Comparación Robusta (NFC y NFD)
        if (wordText.startsWith(pressedKey) || 
            wordText.normalize('NFD').startsWith(pressedKey.normalize('NFD'))) {
            correctKeystrokes++;
            
            // Actualizar la palabra original en activeWords
            const originalIndex = activeWords.findIndex(w => w === sortedWords[i]);
            activeWords[originalIndex].text = activeWords[originalIndex].text.substring(1);
            activeWords[originalIndex].el.innerText = activeWords[originalIndex].text;
            activeWords[originalIndex].el.style.color = "#4a90e2";
            activeWords[originalIndex].el.style.textShadow = "0 0 15px #fff";
            
            if (activeWords[originalIndex].text === "") {
                score += 10;
                activeWords[originalIndex].el.remove();
                activeWords.splice(originalIndex, 1);
                
                // Aumento de dificultad
                if (score % 50 === 0) speedMultiplier += 0.05;
            }
            matched = true;
            break;
        }
    }

    inputDisplay.innerText = pressedKey.toUpperCase();
    inputDisplay.className = matched ? 'correct' : 'error';
    updateStats();
});

function updateStats() {
    document.getElementById('score-val').innerText = score;
    const acc = totalKeystrokes === 0 ? 100 : Math.round((correctKeystrokes / totalKeystrokes) * 100);
    document.getElementById('accuracy-val').innerText = acc;
}

// Iniciar juego
setTimeout(spawnWord, 1000);
requestAnimationFrame(updateGame);
