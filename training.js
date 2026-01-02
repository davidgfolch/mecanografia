const levels = [
    {
        name: "Fila Central",
        keyboardRows: [2],
        sequence: () => "asdfg ñlkjh",
        reps: 5
    },
    {
        name: "Fila Central-Superior (Pares)",
        keyboardRows: [1, 2],
        sequence: () => "aq sw de fr gt ñp lo ki ju hy",
        reps: 5
    },
    {
        name: "Fila Central + Superior",
        keyboardRows: [1, 2],
        sequence: () => "aqswdefrgt ñplokijuhy",
        reps: 5
    },
    {
        name: "Fila Central-Inferior (Pares)",
        keyboardRows: [2, 3],
        sequence: () => "az sx dc fv gb ñ- l. k, jm hn",
        reps: 5
    },
    {
        name: "Fila Central + Inferior",
        keyboardRows: [2, 3],
        sequence: () => "azsxdcfvgb ñ-l.k,jmhn",
        reps: 5
    },
    {
        name: "Mayúsculas y Minúsculas central",
        keyboardRows: [2],
        sequence: () => randomizeCase("asdfg ñlkjh"),
        reps: 3
    },
    {
        name: "Mayúsculas y Minúsculas central-superior",
        keyboardRows: [1,2],
        sequence: () => randomizeCase("aqswdefrgt ñplokijuhy"),
        reps: 3
    },
    {
        name: "Mayúsculas y Minúsculas central-inferior",
        keyboardRows: [2,3],
        sequence: () => randomizeCase("azsxdcfvgb ñ-l.k,jmhn"),
        reps: 3
    },
    {
        name: "Fila de Números",
        keyboardRows: [0, 2],
        sequence: () => "a1s2d3f4g5 ñ0l9k8j7h6",
        reps: 5
    },
    {
        name: "Símbolos y Números",
        keyboardRows: [0],
        sequence: () => 'a!s"d·f$g% ñ=l)k(j/h&',
        reps: 5
    },
    {
        name: "Dictado",
        keyboardRows: [0, 1, 2, 3, 4],
        sequence: () => {
            const texts = [
                "El veloz murciélago hindú comía feliz cardillo y escabeche. La cigüeña tocaba el saxofón detrás del palenque de paja.",
                "En un lugar de la Mancha, de cuyo nombre no quiero acordarme, no ha mucho tiempo que vivía un hidalgo de los de lanza en astillero.",
                "La educación es el arma más poderosa que puedes usar para cambiar el mundo. Nelson Mandela creyó en el poder del aprendizaje.",
                "Había una vez una pequeña estrella que brillaba con mucha intensidad en el cielo nocturno. Los niños la miraban antes de dormir.",
                "El éxito no es el final, el fracaso no es fatal: lo que cuenta es el valor para continuar. Winston Churchill nos dejó esta lección.",
                "Caminante, no hay camino, se hace camino al andar. Al andar se hace el camino, y al volver la vista atrás se ve la senda que nunca se ha de volver a pisar.",
                "La vida es aquello que te va sucediendo mientras te empeñas en hacer otros planes. John Lennon compuso canciones que cambiaron el rumbo de la música."
            ].map(t => t.normalize('NFC'));
            return texts[Math.floor(Math.random() * texts.length)];
        },
        reps: 3
    }
];

const keyboardLayout = [
    ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"],
    ["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P"],
    ["A", "S", "D", "F", "G", "H", "J", "K", "L", "Ñ"],
    ["Z", "X", "C", "V", "B", "N", "M", ",", ".", "-"],
    [" "]
];

const urlParams = new URLSearchParams(window.location.search);
let currentLevelIdx = parseInt(urlParams.get('level')) || 0;
let currentRep = 0;
let currentCharIdx = 0;
let streak = 0;
let currentText = "";
let isErrorState = false;
let totalCorrect = 0;
let totalErrors = 0;
let startTime = null;
let pendingDeadKey = null; // Para manejar teclas muertas (acentos)

function updateStatsDisplay() {
    document.getElementById('aciertos-val').innerText = totalCorrect;
    document.getElementById('errores-val').innerText = totalErrors;
    
    if (startTime) {
        const now = Date.now();
        const minutes = (now - startTime) / 60000;
        const ppm = minutes > 0 ? Math.round((totalCorrect + totalErrors) / minutes) : 0;
        document.getElementById('ppm-val').innerText = ppm;
    } else {
        document.getElementById('ppm-val').innerText = "0";
    }
}

function resetStats() {
    totalCorrect = 0;
    totalErrors = 0;
    startTime = null;
    updateStatsDisplay();
}

function randomizeCase(text) {
    return Array.from(text).map(char => {
        if (/[a-zA-ZñÑáéíóúÁÉÍÓÚüÜ]/.test(char)) {
            return Math.random() < 0.5 ? char.toLowerCase() : char.toUpperCase();
        }
        return char;
    }).join("");
}

function populateLevelSelect() {
    const select = document.getElementById('level-select');
    if (!select) return;
    select.innerHTML = "";
    levels.forEach((level, index) => {
        const option = document.createElement('option');
        option.value = index;
        option.text = `${index + 1}. ${level.name}`;
        option.selected = index === currentLevelIdx;
        select.appendChild(option);
    });
}

function changeLevel(index) {
    currentLevelIdx = parseInt(index);
    currentRep = 0;
    currentCharIdx = 0;
    streak = 0;
    pendingDeadKey = null;
    const streakVal = document.getElementById('streak-val');
    if (streakVal) streakVal.innerText = streak;
    initLevel();
}

function initLevel() {
    const level = levels[currentLevelIdx];
    if (!level) {
        alert("¡Felicidades! Has completado el entrenamiento.");
        location.href = 'index.html';
        return;
    }
    populateLevelSelect();
    currentText = level.sequence().normalize('NFC');
    currentCharIdx = 0;
    isErrorState = false;
    pendingDeadKey = null;
    renderTarget();
    renderKeyboard();
    updateProgress();
}

function renderTarget() {
    const container = document.getElementById('target-container');
    if (!container) return;
    container.innerHTML = "";
    const chars = Array.from(currentText);
    chars.forEach((char, i) => {
        const span = document.createElement('span');
        span.innerText = char === " " ? "␣" : char;
        span.className = 'char-target';
        if (i === currentCharIdx) span.classList.add('char-current');
        if (i < currentCharIdx) span.classList.add('char-done');
        container.appendChild(span);
    });
    highlightNextKey();
}

function renderKeyboard() {
    const container = document.getElementById('keyboard');
    const activeRows = levels[currentLevelIdx].keyboardRows;
    container.innerHTML = "";
    keyboardLayout.forEach((row, rowIdx) => {
        const rowEl = document.createElement('div');
        rowEl.className = 'key-row';
        row.forEach(key => {
            const keyEl = document.createElement('div');
            keyEl.className = 'key';
            if (key === " ") {
                keyEl.classList.add('space-key');
                keyEl.id = 'key-space';
                keyEl.innerText = 'ESPACIO';
            } else {
                keyEl.innerText = key;
                keyEl.id = `key-${key.toLowerCase()}`;
            }
            if (activeRows.includes(rowIdx)) {
                keyEl.classList.add('highlight');
            }
            rowEl.appendChild(keyEl);
        });
        container.appendChild(rowEl);
    });
}

function normalizeChar(char) {
    if (!char) return "";
    const lower = char.toLowerCase();
    // Preservar la ñ ya que tiene su propia tecla en nuestro layout
    if (lower === "ñ") return "ñ";
    // Eliminar tildes SOLO para el resaltado del teclado
    return lower.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function highlightNextKey() {
    // Limpiar anteriores
    document.querySelectorAll('.key').forEach(k => k.classList.remove('active', 'next-active'));
    
    // Siguiente tecla (Actual) - Color Invertido (Azul sobre Blanco)
    const nextChar = currentText[currentCharIdx];
    if (nextChar) {
        const normalized = normalizeChar(nextChar);
        const id = nextChar === " " ? "key-space" : `key-${normalized}`;
        const keyEl = document.getElementById(id);
        if (keyEl) keyEl.classList.add('active');
    }
    
    // Segunda tecla siguiente - Color Invertido (Verde sobre Blanco)
    const nextNextChar = currentText[currentCharIdx + 1];
    if (nextNextChar) {
        const normalized = normalizeChar(nextNextChar);
        const id = nextNextChar === " " ? "key-space" : `key-${normalized}`;
        const keyEl = document.getElementById(id);
        // Solo marcar si no es la misma que la actual
        if (keyEl && !keyEl.classList.contains('active')) {
            keyEl.classList.add('next-active');
        }
    }
}

function spawnConfetti() {
    const container = document.getElementById('game-container') || document.querySelector('.container');
    const colors = ['#4a90e2', '#2ea043', '#f85149', '#ffea00', '#ff00ff'];
    for (let i = 0; i < 50; i++) {
        const confetti = document.createElement('div');
        confetti.className = 'confetti';
        confetti.style.left = Math.random() * 100 + '%';
        confetti.style.top = '-10px';
        confetti.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
        confetti.style.width = Math.random() * 8 + 4 + 'px';
        confetti.style.height = confetti.style.width;
        confetti.style.animation = `confetti-fall ${Math.random() * 2 + 1}s ease-out forwards`;
        container.appendChild(confetti);
        setTimeout(() => confetti.remove(), 3000);
    }
}

function updateProgress() {
    let totalReps = 0;
    let completedReps = 0;
    
    levels.forEach((l, idx) => {
        totalReps += l.reps;
        if (idx < currentLevelIdx) {
            completedReps += l.reps;
        } else if (idx === currentLevelIdx) {
            completedReps += currentRep;
        }
    });
    const percent = Math.round((completedReps / totalReps) * 100);
    document.getElementById('progress-val').innerText = percent;
    document.getElementById('progress-fill').style.width = percent + "%";
}

window.addEventListener('keydown', (e) => {
    // 1. Ignorar teclas de control y sistema
    if (['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'Tab', 'Escape', 'AltGraph'].includes(e.key)) return;

    // 2. Manejo de Backspace
    if (e.key === 'Backspace') {
        const historyLog = document.getElementById('history-log');
        if (isErrorState) {
            isErrorState = false;
            const spans = document.querySelectorAll('.char-target');
            if (spans[currentCharIdx]) {
                spans[currentCharIdx].classList.remove('char-wrong');
            }
        } else if (currentCharIdx > 0) {
            currentCharIdx--;
            renderTarget();
        }
        if (historyLog && historyLog.lastChild) {
            historyLog.removeChild(historyLog.lastChild);
        }
        pendingDeadKey = null;
        return;
    }

    // 3. Detectar teclas muertas (acentos y diéresis)
    // Incluyendo variantes de diéresis: ¨ (U+00A8) y ̈  (U+0308)
    if (e.key === 'Dead' || /^[\u00b4\u0060\u005e\u007e\u00a8\u0308\"]$/.test(e.key) || e.key === '¨') {
        pendingDeadKey = e.key === '"' ? '¨' : e.key; // Normalizar " a ¨
        return; // No procesar aún, esperar la vocal
    }

    // 4. Ignorar teclas de función largas
    if (e.key.length > 1 && e.key !== 'Enter' && e.key !== ' ' && e.key !== 'Process') return;

    // Iniciar cronómetro
    if (!startTime) {
        startTime = Date.now();
    }

    const chars = Array.from(currentText);
    const targetChar = chars[currentCharIdx].normalize('NFC');
    const historyLog = document.getElementById('history-log');

    let pressedKey = e.key;

    // 5. Si hay una tecla muerta pendiente y ahora llega una vocal, componerla
    if (pendingDeadKey && /^[aeiouAEIOUnN]$/.test(e.key)) {
        // Mapeo de tecla muerta + vocal = carácter acentuado
        const accentMap = {
            'Dead': { // Acento agudo ´ (por defecto en teclado español)
                'a': 'á', 'e': 'é', 'i': 'í', 'o': 'ó', 'u': 'ú',
                'A': 'Á', 'E': 'É', 'I': 'Í', 'O': 'Ó', 'U': 'Ú'
            },
            '´': {
                'a': 'á', 'e': 'é', 'i': 'í', 'o': 'ó', 'u': 'ú',
                'A': 'Á', 'E': 'É', 'I': 'Í', 'O': 'Ó', 'U': 'Ú'
            },
            '`': { // Acento grave
                'a': 'à', 'e': 'è', 'i': 'ì', 'o': 'ò', 'u': 'ù',
                'A': 'À', 'E': 'È', 'I': 'Ì', 'O': 'Ò', 'U': 'Ù'
            },
            '^': { // Circunflejo
                'a': 'â', 'e': 'ê', 'i': 'î', 'o': 'ô', 'u': 'û',
                'A': 'Â', 'E': 'Ê', 'I': 'Î', 'O': 'Ô', 'U': 'Û'
            },
            '~': { // Tilde
                'a': 'ã', 'n': 'ñ', 'o': 'õ',
                'A': 'Ã', 'N': 'Ñ', 'O': 'Õ'
            },
            '¨': { // Diéresis
                'u': 'ü', 'e': 'ë', 'i': 'ï', 'o': 'ö', 'a': 'ä',
                'U': 'Ü', 'E': 'Ë', 'I': 'Ï', 'O': 'Ö', 'A': 'Ä'
            },
            '\u0308': { // Diéresis combinada
                'u': 'ü', 'e': 'ë', 'i': 'ï', 'o': 'ö', 'a': 'ä',
                'U': 'Ü', 'E': 'Ë', 'I': 'Ï', 'O': 'Ö', 'A': 'Ä'
            }
        };

        const accentType = accentMap[pendingDeadKey];
        if (accentType && accentType[e.key]) {
            pressedKey = accentType[e.key];
        }
        pendingDeadKey = null;
    } else {
        pendingDeadKey = null;
    }

    // Normalizar a NFC
    pressedKey = pressedKey.normalize('NFC');

    // Registro en el historial
    const historyChar = document.createElement('span');
    historyChar.innerText = pressedKey === " " ? "␣" : pressedKey;

    // 6. Comparación directa
    const isMatch = (pressedKey === targetChar);

    if (isMatch) {
        isErrorState = false;
        totalCorrect++;
        updateStatsDisplay();
        historyChar.className = 'char-history-correct';
        currentCharIdx++;
        streak++;
        const streakVal = document.getElementById('streak-val');
        if (streakVal) streakVal.innerText = streak;
        
        if (currentCharIdx >= chars.length) {
            const container = document.getElementById('target-container');
            if (container) container.classList.add('success-anim');
            spawnConfetti();
            
            setTimeout(() => {
                if (container) container.classList.remove('success-anim');
                currentRep++;
                if (currentRep >= levels[currentLevelIdx].reps) {
                    currentLevelIdx++;
                    currentRep = 0;
                }
                initLevel();
            }, 600);
        } else {
            renderTarget();
        }
    } else {
        totalErrors++;
        updateStatsDisplay();
        isErrorState = true;
        historyChar.className = 'char-history-error';
        streak = 0;
        const streakVal = document.getElementById('streak-val');
        if (streakVal) streakVal.innerText = streak;
        
        const flash = document.createElement('div');
        flash.className = 'screen-flash-error';
        document.body.appendChild(flash);
        setTimeout(() => flash.remove(), 300);

        const spans = document.querySelectorAll('.char-target');
        if (spans[currentCharIdx]) {
            spans[currentCharIdx].classList.add('char-wrong');
        }
    }

    if (historyLog) {
        historyLog.appendChild(historyChar);
        historyLog.scrollTop = historyLog.scrollHeight;
    }
});

// Evento adicional para capturar caracteres compuestos que algunos navegadores manejan diferente
window.addEventListener('beforeinput', (e) => {
    // Este evento captura el carácter final después de la composición de teclas muertas
    // Solo lo usamos como fallback si keydown no lo capturó correctamente
    if (e.data && e.data.length === 1 && /[áéíóúÁÉÍÓÚüÜ]/.test(e.data)) {
        e.preventDefault(); // Prevenir que se escriba en un input si lo hubiera
        // El evento keydown ya debería haberlo manejado, pero esto es por seguridad
    }
});

function toggleHistory() {
    const log = document.getElementById('history-log');
    const icon = document.getElementById('history-toggle-icon');
    if (log.classList.contains('history-collapsed')) {
        log.classList.replace('history-collapsed', 'history-expanded');
        icon.innerText = '▲';
    } else {
        log.classList.replace('history-expanded', 'history-collapsed');
        icon.innerText = '▼';
    }
}

initLevel();