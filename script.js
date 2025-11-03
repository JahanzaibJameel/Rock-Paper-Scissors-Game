// IIFE to avoid polluting global scope
(function () {
  // Game state
  const state = {
    playerScore: 0,
    computerScore: 0,
    bestOf: 3,
    rounds: [],
    totalGames: 0,
    stats: {
      wins: 0,
      losses: 0,
      draws: 0,
    },
    preferences: {
      rock: 0,
      paper: 0,
      scissors: 0,
    },
    difficulty: "medium",
    theme: "dark",
    // Add debouncing for keyboard controls
    lastKeyPress: 0,
    keyDebounceDelay: 300,
  };

  // DOM Elements
  const playerScoreEl = document.getElementById("playerScore");
  const computerScoreEl = document.getElementById("computerScore");
  const roundResultEl = document.getElementById("roundResult");
  const historyListEl = document.getElementById("historyList");
  const statWinsEl = document.getElementById("statWins");
  const statLossesEl = document.getElementById("statLosses");
  const statDrawsEl = document.getElementById("statDraws");
  const totalGamesEl = document.getElementById("totalGames");
  const winRateEl = document.getElementById("winRate");
  const winRateBarEl = document.getElementById("winRateBar");
  const gamesPlayedBarEl = document.getElementById("gamesPlayedBar");
  const rockPreferenceEl = document.getElementById("rockPreference");
  const paperPreferenceEl = document.getElementById("paperPreference");
  const scissorsPreferenceEl = document.getElementById("scissorsPreference");
  const rockPercentEl = document.getElementById("rockPercent");
  const paperPercentEl = document.getElementById("paperPercent");
  const scissorsPercentEl = document.getElementById("scissorsPercent");
  const aiAnalysisEl = document.getElementById("aiAnalysis");
  const currentTimeEl = document.getElementById("currentTime");

  const choices = Array.from(document.querySelectorAll(".choice"));
  const playBtn = document.getElementById("playBtn");
  const undoBtn = document.getElementById("undoBtn");
  const hintBtn = document.getElementById("hintBtn");
  const resetBtn = document.getElementById("resetBtn");
  const bestOfSelect = document.getElementById("bestOf");
  const difficultySelect = document.getElementById("difficulty");
  const soundToggle = document.getElementById("soundToggle");
  const confettiToggle = document.getElementById("confettiToggle");
  const vibrateToggle = document.getElementById("vibrateToggle");
  const themeOptions = Array.from(document.querySelectorAll(".theme-option"));

  // Game constants
  const MOVES = ["rock", "paper", "scissors"];
  const BEATS = {
    rock: "scissors",
    paper: "rock",
    scissors: "paper",
  };
  const MOVE_NAMES = {
    rock: "Rock",
    paper: "Paper",
    scissors: "Scissors",
  };
  const RESULT_NAMES = {
    win: "Win",
    lose: "Lose",
    draw: "Draw",
  };

  // LocalStorage key
  const STORAGE_KEY = "rps_professional_v3";

  // Utility functions
  const random = (min, max) =>
    Math.floor(Math.random() * (max - min + 1)) + min;
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  // Debounced key press handler
  function isKeyDebounced() {
    const now = Date.now();
    if (now - state.lastKeyPress < state.keyDebounceDelay) {
      return true;
    }
    state.lastKeyPress = now;
    return false;
  }

  // Update current time
  function updateCurrentTime() {
    const now = new Date();
    currentTimeEl.textContent = now.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  }
  setInterval(updateCurrentTime, 1000);
  updateCurrentTime();

  // Save and load game state
  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      console.error("Failed to save game state:", e);
    }
  }

  function loadState() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        Object.assign(state, parsed);
      }
    } catch (e) {
      console.error("Failed to load game state:", e);
    }
  }

  // Initialize game
  function initGame() {
    loadState();
    updateUI();
    applyTheme(state.theme);

    // Set active theme option
    themeOptions.forEach((option) => {
      if (option.dataset.theme === state.theme) {
        option.classList.add("active");
      } else {
        option.classList.remove("active");
      }
    });

    // Set select values
    bestOfSelect.value = state.bestOf;
    difficultySelect.value = state.difficulty;

    // Update preferences display
    updatePreferences();

    // Add initial history entry if empty
    if (state.rounds.length === 0) {
      addHistoryEntry("Game started", "info");
    }
  }

  // Update all UI elements
  function updateUI() {
    playerScoreEl.textContent = state.playerScore;
    computerScoreEl.textContent = state.computerScore;

    statWinsEl.textContent = state.stats.wins;
    statLossesEl.textContent = state.stats.losses;
    statDrawsEl.textContent = state.stats.draws;

    totalGamesEl.textContent = state.totalGames;

    // Calculate win rate
    const totalRounds =
      state.stats.wins + state.stats.losses + state.stats.draws;
    const winRate =
      totalRounds > 0 ? Math.round((state.stats.wins / totalRounds) * 100) : 0;
    winRateEl.textContent = `${winRate}%`;
    winRateBarEl.style.width = `${winRate}%`;

    // Update games played progress (capped at 100 games for visualization)
    const gamesProgress = Math.min(100, state.totalGames);
    gamesPlayedBarEl.style.width = `${gamesProgress}%`;

    // Check for match completion
    checkMatchCompletion();

    saveState();
  }

  // Update player preferences display
  function updatePreferences() {
    const total =
      state.preferences.rock +
      state.preferences.paper +
      state.preferences.scissors;

    if (total > 0) {
      const rockPercent = Math.round((state.preferences.rock / total) * 100);
      const paperPercent = Math.round((state.preferences.paper / total) * 100);
      const scissorsPercent = Math.round(
        (state.preferences.scissors / total) * 100
      );

      rockPreferenceEl.style.width = `${rockPercent}%`;
      paperPreferenceEl.style.width = `${paperPercent}%`;
      scissorsPreferenceEl.style.width = `${scissorsPercent}%`;

      rockPercentEl.textContent = `${rockPercent}%`;
      paperPercentEl.textContent = `${paperPercent}%`;
      scissorsPercentEl.textContent = `${scissorsPercent}%`;

      // Update AI analysis
      updateAIAnalysis();
    }
  }

  // Update AI analysis text
  function updateAIAnalysis() {
    const total =
      state.preferences.rock +
      state.preferences.paper +
      state.preferences.scissors;

    if (total < 5) {
      aiAnalysisEl.textContent = "AI is analyzing your play pattern...";
      return;
    }

    const maxMove = Object.keys(state.preferences).reduce((a, b) =>
      state.preferences[a] > state.preferences[b] ? a : b
    );

    const counterMove = BEATS[BEATS[maxMove]]; // The move that beats the move that beats the most common move

    aiAnalysisEl.textContent = `AI Suggestion: Try using ${MOVE_NAMES[counterMove]} more often`;
  }

  // Add entry to history
  function addHistoryEntry(text, type = "info") {
    const entry = document.createElement("div");
    entry.className = `history-item ${type} slide-in`;

    const now = new Date();
    const time = now.toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

    if (type === "info") {
      entry.innerHTML = `<span>${text}</span> <span class="history-time">${time}</span>`;
    } else {
      const [moveText, resultText] = text.split(" → ");
      entry.innerHTML = `
                        <span class="history-move">${moveText}</span>
                        <span class="history-result ${type}">${resultText}</span>
                        <span class="history-time">${time}</span>
                    `;
    }

    historyListEl.prepend(entry);

    // Limit history to 50 entries
    if (historyListEl.children.length > 50) {
      historyListEl.removeChild(historyListEl.lastChild);
    }

    // Scroll to top
    historyListEl.scrollTop = 0;
  }

  // Evaluate round result
  function evaluateRound(playerMove, computerMove) {
    if (playerMove === computerMove) return "draw";
    if (BEATS[playerMove] === computerMove) return "win";
    return "lose";
  }

  // AI move selection based on difficulty
  function getAIMove() {
    const total =
      state.preferences.rock +
      state.preferences.paper +
      state.preferences.scissors;

    // Easy AI - random moves
    if (state.difficulty === "easy") {
      return MOVES[random(0, 2)];
    }

    // Medium AI - sometimes counters player's most common move
    if (state.difficulty === "medium") {
      if (total < 3 || Math.random() < 0.3) {
        return MOVES[random(0, 2)];
      }

      const maxMove = Object.keys(state.preferences).reduce((a, b) =>
        state.preferences[a] > state.preferences[b] ? a : b
      );

      return BEATS[maxMove];
    }

    // Hard AI - usually counters player's most common move
    if (state.difficulty === "hard") {
      if (total < 2 || Math.random() < 0.1) {
        return MOVES[random(0, 2)];
      }

      const maxMove = Object.keys(state.preferences).reduce((a, b) =>
        state.preferences[a] > state.preferences[b] ? a : b
      );

      // Sometimes use second most common move pattern
      if (Math.random() < 0.2 && total >= 5) {
        const moves = Object.keys(state.preferences).sort(
          (a, b) => state.preferences[b] - state.preferences[a]
        );

        if (moves.length > 1) {
          return BEATS[moves[1]];
        }
      }

      return BEATS[maxMove];
    }

    // Adaptive AI - adjusts based on player's recent moves
    if (state.difficulty === "adaptive") {
      if (state.rounds.length < 3) {
        return MOVES[random(0, 2)];
      }

      // Analyze last 5 moves
      const recentMoves = state.rounds
        .slice(-5)
        .map((round) => round.playerMove);
      const freq = { rock: 0, paper: 0, scissors: 0 };

      recentMoves.forEach((move) => {
        freq[move]++;
      });

      const predictedMove = Object.keys(freq).reduce((a, b) =>
        freq[a] > freq[b] ? a : b
      );

      // Sometimes be unpredictable
      if (Math.random() < 0.15) {
        return MOVES[random(0, 2)];
      }

      return BEATS[predictedMove];
    }

    // Fallback
    return MOVES[random(0, 2)];
  }

  // Play a round
  async function playRound(playerMove) {
    // Reset choice selection
    choices.forEach((choice) => {
      choice.classList.remove("selected");
      choice.setAttribute("aria-checked", "false");
    });

    // Highlight player's choice
    const selectedChoice = choices.find(
      (choice) => choice.dataset.move === playerMove
    );
    selectedChoice.classList.add("selected", "pulse");
    selectedChoice.setAttribute("aria-checked", "true");

    // Update preferences
    state.preferences[playerMove]++;

    // Show "thinking" animation
    roundResultEl.textContent = "Computer is thinking...";
    roundResultEl.className = "result-display";

    // Add slight delay for realism
    await sleep(800);

    // Get AI move
    const computerMove = getAIMove();

    // Evaluate result
    const result = evaluateRound(playerMove, computerMove);

    // Update scores and stats
    if (result === "win") {
      state.playerScore++;
      state.stats.wins++;
      roundResultEl.textContent = `You win! Your ${MOVE_NAMES[playerMove]} beats Computer's ${MOVE_NAMES[computerMove]}`;
      roundResultEl.className = "result-display win pulse";
      playSound(880, 0.1);

      // Confetti for wins
      if (confettiToggle.checked) {
        triggerConfetti();
      }
    } else if (result === "lose") {
      state.computerScore++;
      state.stats.losses++;
      roundResultEl.textContent = `You lose! Computer's ${MOVE_NAMES[computerMove]} beats your ${MOVE_NAMES[playerMove]}`;
      roundResultEl.className = "result-display lose";
      playSound(220, 0.15);
    } else {
      state.stats.draws++;
      roundResultEl.textContent = `It's a draw! Both chose ${MOVE_NAMES[playerMove]}`;
      roundResultEl.className = "result-display draw";
      playSound(440, 0.08);
    }

    // Add to history
    addHistoryEntry(
      `You: ${MOVE_NAMES[playerMove]} → Computer: ${MOVE_NAMES[computerMove]} → ${RESULT_NAMES[result]}`,
      result
    );

    // Add to rounds history
    state.rounds.push({
      playerMove,
      computerMove,
      result,
      timestamp: Date.now(),
    });

    // Update UI
    updateUI();
    updatePreferences();

    // Haptic feedback on mobile
    if (vibrateToggle.checked && navigator.vibrate) {
      navigator.vibrate(50);
    }

    // Remove pulse animation after a delay
    setTimeout(() => {
      selectedChoice.classList.remove("pulse");
    }, 500);
  }

  // Check if match is completed
  function checkMatchCompletion() {
    const needed = Math.ceil(state.bestOf / 2);

    if (state.playerScore >= needed || state.computerScore >= needed) {
      state.totalGames++;

      // Determine winner
      let message;
      if (state.playerScore > state.computerScore) {
        message = `Congratulations! You won the match ${state.playerScore}-${state.computerScore}!`;

        // Celebration for match win
        if (confettiToggle.checked) {
          triggerConfetti();
        }

        playSound(880, 0.2);
      } else {
        message = `Computer won the match ${state.computerScore}-${state.playerScore}!`;
        playSound(220, 0.2);
      }

      addHistoryEntry(message, "info");

      // Reset scores for next match
      setTimeout(() => {
        state.playerScore = 0;
        state.computerScore = 0;
        updateUI();
        roundResultEl.textContent = "Start a new match";
        roundResultEl.className = "result-display";
      }, 3000);
    }
  }

  // Undo last round
  function undoLastRound() {
    if (state.rounds.length === 0) {
      addHistoryEntry("No moves to undo", "info");
      return;
    }

    const lastRound = state.rounds.pop();

    // Reverse score changes
    if (lastRound.result === "win") {
      state.playerScore = Math.max(0, state.playerScore - 1);
      state.stats.wins = Math.max(0, state.stats.wins - 1);
    } else if (lastRound.result === "lose") {
      state.computerScore = Math.max(0, state.computerScore - 1);
      state.stats.losses = Math.max(0, state.stats.losses - 1);
    } else {
      state.stats.draws = Math.max(0, state.stats.draws - 1);
    }

    // Reverse preferences
    state.preferences[lastRound.playerMove] = Math.max(
      0,
      state.preferences[lastRound.playerMove] - 1
    );

    // Update UI
    updateUI();
    updatePreferences();

    // Remove last history entry
    if (historyListEl.firstChild) {
      historyListEl.removeChild(historyListEl.firstChild);
    }

    addHistoryEntry("Last move undone", "info");
    roundResultEl.textContent = "Last move undone";
    roundResultEl.className = "result-display";

    // Reset choice selection
    choices.forEach((choice) => {
      choice.classList.remove("selected");
      choice.setAttribute("aria-checked", "false");
    });
  }

  // Show hint
  function showHint() {
    if (state.rounds.length < 2) {
      addHistoryEntry("Need more data for hints", "info");
      return;
    }

    // Simple hint based on player's pattern
    const recentMoves = state.rounds.slice(-3).map((round) => round.playerMove);
    const freq = { rock: 0, paper: 0, scissors: 0 };

    recentMoves.forEach((move) => {
      freq[move]++;
    });

    const mostCommon = Object.keys(freq).reduce((a, b) =>
      freq[a] > freq[b] ? a : b
    );

    const counterToMostCommon = BEATS[BEATS[mostCommon]];

    addHistoryEntry(
      `Hint: Try using ${MOVE_NAMES[counterToMostCommon]}`,
      "info"
    );
  }

  // Reset game
  function resetGame() {
    if (confirm("Are you sure you want to reset scores and history?")) {
      state.playerScore = 0;
      state.computerScore = 0;
      state.rounds = [];
      state.preferences = { rock: 0, paper: 0, scissors: 0 };

      // Clear history list
      historyListEl.innerHTML = "";
      addHistoryEntry("Game reset", "info");

      // Reset choice selection
      choices.forEach((choice) => {
        choice.classList.remove("selected");
        choice.setAttribute("aria-checked", "false");
      });

      updateUI();
      updatePreferences();

      roundResultEl.textContent = "Game reset";
      roundResultEl.className = "result-display";
    }
  }

  // Sound functions
  const audioContext = new (window.AudioContext || window.webkitAudioContext)();

  function playSound(frequency, duration) {
    if (!soundToggle.checked) return;

    try {
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();

      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);

      oscillator.frequency.value = frequency;
      oscillator.type = "sine";

      gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(
        0.001,
        audioContext.currentTime + duration
      );

      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + duration);
    } catch (e) {
      console.error("Audio error:", e);
    }
  }

  // Confetti effect
  const confettiCanvas = document.getElementById("confetti");
  const ctx = confettiCanvas.getContext("2d");
  let confettiParticles = [];

  function resizeCanvas() {
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
  }

  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();

  function triggerConfetti() {
    confettiParticles = [];
    const colors = [
      "#ef4444",
      "#f59e0b",
      "#10b981",
      "#3b82f6",
      "#7c3aed",
      "#06b6d4",
    ];

    for (let i = 0; i < 200; i++) {
      confettiParticles.push({
        x: Math.random() * confettiCanvas.width,
        y: Math.random() * -100,
        vx: (Math.random() - 0.5) * 8,
        vy: Math.random() * 5 + 2,
        size: Math.random() * 10 + 5,
        color: colors[Math.floor(Math.random() * colors.length)],
        shape: Math.random() > 0.5 ? "circle" : "square",
        rotation: Math.random() * 360,
        rotationSpeed: (Math.random() - 0.5) * 10,
        life: Math.random() * 100 + 100,
      });
    }

    // Animate confetti for 3 seconds
    setTimeout(() => {
      confettiParticles = [];
    }, 3000);
  }

  function updateConfetti() {
    ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);

    confettiParticles.forEach((p, i) => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.1; // Gravity
      p.rotation += p.rotationSpeed;
      p.life--;

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate((p.rotation * Math.PI) / 180);
      ctx.fillStyle = p.color;

      if (p.shape === "circle") {
        ctx.beginPath();
        ctx.arc(0, 0, p.size / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
      }

      ctx.restore();
    });

    confettiParticles = confettiParticles.filter(
      (p) => p.life > 0 && p.y < confettiCanvas.height
    );

    requestAnimationFrame(updateConfetti);
  }

  updateConfetti();

  // Theme functions
  function applyTheme(themeName) {
    document.documentElement.setAttribute("data-theme", themeName);
    state.theme = themeName;
    saveState();
  }

  // Event listeners
  choices.forEach((choice) => {
    choice.addEventListener("click", () => {
      const move = choice.dataset.move;
      playRound(move);
    });

    choice.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        const move = choice.dataset.move;
        playRound(move);
      }
    });
  });

  playBtn.addEventListener("click", () => {
    // If a choice is selected, play that move
    const selectedChoice = choices.find((choice) =>
      choice.classList.contains("selected")
    );
    if (selectedChoice) {
      playRound(selectedChoice.dataset.move);
    } else {
      addHistoryEntry("Please select an option first", "info");
    }
  });

  undoBtn.addEventListener("click", undoLastRound);
  hintBtn.addEventListener("click", showHint);
  resetBtn.addEventListener("click", resetGame);

  bestOfSelect.addEventListener("change", (e) => {
    state.bestOf = parseInt(e.target.value);
    addHistoryEntry(`Best of changed to ${state.bestOf}`, "info");
    saveState();
  });

  difficultySelect.addEventListener("change", (e) => {
    state.difficulty = e.target.value;
    addHistoryEntry(
      `Difficulty set to: ${e.target.options[e.target.selectedIndex].text}`,
      "info"
    );
    saveState();
  });

  themeOptions.forEach((option) => {
    option.addEventListener("click", () => {
      const theme = option.dataset.theme;
      applyTheme(theme);

      // Update active state
      themeOptions.forEach((opt) => opt.classList.remove("active"));
      option.classList.add("active");
    });
  });

  // Keyboard shortcuts with debouncing
  document.addEventListener("keydown", (e) => {
    // Ignore if user is typing in an input
    if (
      e.target.tagName === "INPUT" ||
      e.target.tagName === "SELECT" ||
      e.target.isContentEditable
    ) {
      return;
    }

    // Apply debouncing to prevent rapid key presses
    if (isKeyDebounced()) return;

    const key = e.key.toLowerCase();

    if (key === "r") {
      // Rock
      playRound("rock");
    } else if (key === "p") {
      // Paper
      playRound("paper");
    } else if (key === "s") {
      // Scissors
      playRound("scissors");
    } else if (key === "z" && e.ctrlKey) {
      // Undo (Ctrl+Z)
      e.preventDefault();
      undoLastRound();
    } else if (key === "h") {
      // Hint
      showHint();
    }
  });

  // Initialize the game
  initGame();
})();
