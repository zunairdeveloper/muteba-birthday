(() => {
  "use strict";

  const CONFIG = window.BIRTHDAY_CONFIG || {};
  const RECIPIENT = CONFIG.recipientName || "Muteba";
  const TARGET_PASSCODE = String(CONFIG.passcode || "1218");

  // ==================== STATE ====================
  const state = {
    currentScreen: 1,
    enteredCode: "",
    lockBusy: false,
    poppedCount: 0,
    candleBlown: false,
    candleTimer: null,
    micStream: null,
    micAudioCtx: null,
    micAnimFrame: null,
    micListening: false,
    bouquetTimers: [],
    photoIndex: 0,
    viewedLastPhoto: false,
    resolvedPhotos: [],
    envelopeOpened: false,
    typewriterTimer: null,
    giftTaps: 0,
    musicPlaying: false,
  };

  // ==================== DOM ELEMENTS ====================
  const screens = Array.from(document.querySelectorAll(".screen"));
  const backBtn = document.getElementById("back-btn");
  const musicBtn = document.getElementById("music-btn");
  const musicLabel = document.getElementById("music-label");
  const wishDimOverlay = document.getElementById("wish-dim-overlay");

  // Screen 1
  const padlockWrapper = document.getElementById("padlock-wrapper");
  const passcodeBoxesEl = document.getElementById("passcode-boxes");
  const codeBoxes = Array.from(document.querySelectorAll(".code-box"));
  const passcodeHintEl = document.getElementById("passcode-hint");
  const passcodeFeedbackEl = document.getElementById("passcode-feedback");
  const keypadClearBtn = document.getElementById("keypad-clear");
  const keypadBackBtn = document.getElementById("keypad-back");

  // Screen 2
  const greetingHeading = document.getElementById("greeting-heading");
  const greetingYesBtn = document.getElementById("greeting-yes-btn");

  // Screen 3
  const balloonCounterEl = document.getElementById("balloon-counter");
  const balloonStageEl = document.getElementById("balloon-stage");
  const balloonSentenceEl = document.getElementById("balloon-reveal-sentence");
  const balloonNextBtn = document.getElementById("balloon-next-btn");

  // Screen 4
  const candleHeading = document.getElementById("candle-heading");
  const candleCakeSvg = document.querySelector(".candle-cake-svg");
  const candleTapTarget = document.getElementById("candle-tap-target");
  const blowMicBtn = document.getElementById("blow-mic-btn");
  const micMeterEl = document.getElementById("mic-meter");
  const micMeterFillEl = document.getElementById("mic-meter-fill");
  const candleStatusHint = document.getElementById("candle-status-hint");
  const wishMessageEl = document.getElementById("wish-message");

  // Screen 5
  const bouquetBubblesEl = document.getElementById("bouquet-bubbles");
  const bouquetContinueBtn = document.getElementById("bouquet-continue-btn");

  // Screen 6
  const photoSubtextEl = document.getElementById("photo-subtext");
  const photoCounterEl = document.getElementById("photo-counter");
  const polaroidDeckEl = document.getElementById("polaroid-deck");
  const prevPhotoBtn = document.getElementById("prev-photo-btn");
  const nextPhotoBtn = document.getElementById("next-photo-btn");
  const photosContinueBtn = document.getElementById("photos-continue-btn");

  // Screen 7
  const envelopeBtn = document.getElementById("envelope-btn");
  const letterCardEl = document.getElementById("letter-card");
  const letterScrollArea = document.getElementById("letter-scroll-area");
  const letterTypewriterEl = document.getElementById("letter-typewriter");
  const letterNextBtn = document.getElementById("letter-next-btn");

  // Screen 8
  const giftHeading = document.getElementById("gift-heading");
  const giftSubtext = document.getElementById("gift-subtext");
  const giftStageEl = document.getElementById("gift-stage");
  const giftCounterEl = document.getElementById("gift-counter");
  const giftBoxBtn = document.getElementById("gift-box-btn");
  const finalRevealCard = document.getElementById("final-reveal-card");
  const replayBtn = document.getElementById("replay-btn");

  // ==================== WEB AUDIO MUSIC & SFX ====================
  const SoundEngine = (() => {
    let ctx = null;
    let musicLoopTimer = null;
    let customAudio = null;

    // Gentle Happy Birthday music box notes (MIDI -> Hz)
    const melody = [
      [392.0, 0.32], [392.0, 0.22], [440.0, 0.5], [392.0, 0.5], [523.25, 0.5], [493.88, 0.95],
      [392.0, 0.32], [392.0, 0.22], [440.0, 0.5], [392.0, 0.5], [587.33, 0.5], [523.25, 0.95],
      [392.0, 0.32], [392.0, 0.22], [783.99, 0.5], [659.25, 0.5], [523.25, 0.5], [493.88, 0.5], [440.0, 0.9],
      [698.46, 0.32], [698.46, 0.22], [659.25, 0.5], [523.25, 0.5], [587.33, 0.5], [523.25, 1.15],
    ];
    let noteIndex = 0;

    function ensureContext() {
      if (!ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        ctx = new AudioCtx();
      }
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }

    function playChime(freq, duration = 0.45, volume = 0.08, type = "sine") {
      const audioCtx = ensureContext();
      if (!audioCtx) return;
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume, now + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.04);
    }

    function scheduleNextNote() {
      if (!state.musicPlaying) return;
      const [freq, dur] = melody[noteIndex];
      playChime(freq, dur * 1.15, 0.065, "triangle");
      // Soft harmonic overtone
      playChime(freq * 2, dur * 0.7, 0.018, "sine");
      noteIndex = (noteIndex + 1) % melody.length;
      musicLoopTimer = window.setTimeout(scheduleNextNote, dur * 1000);
    }

    return {
      toggleMusic() {
        if (CONFIG.musicUrl) {
          if (!customAudio) {
            customAudio = new Audio(CONFIG.musicUrl);
            customAudio.loop = true;
            customAudio.volume = 0.45;
          }
          if (state.musicPlaying) {
            customAudio.pause();
            state.musicPlaying = false;
          } else {
            customAudio.play().catch(() => {});
            state.musicPlaying = true;
          }
          return state.musicPlaying;
        }

        if (state.musicPlaying) {
          state.musicPlaying = false;
          window.clearTimeout(musicLoopTimer);
        } else {
          ensureContext();
          state.musicPlaying = true;
          noteIndex = 0;
          scheduleNextNote();
        }
        return state.musicPlaying;
      },
      playKeyTap() {
        if (!ctx) return;
        playChime(660, 0.12, 0.04, "sine");
      },
      playUnlock() {
        ensureContext();
        [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
          window.setTimeout(() => playChime(f, 0.4, 0.07, "triangle"), idx * 80);
        });
      },
      playError() {
        ensureContext();
        playChime(220, 0.18, 0.06, "sawtooth");
      },
      playPop() {
        const audioCtx = ensureContext();
        if (!audioCtx) return;
        const now = audioCtx.currentTime;
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(420, now);
        osc.frequency.exponentialRampToValueAtTime(110, now + 0.11);
        gain.gain.setValueAtTime(0.14, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(now);
        osc.stop(now + 0.13);
      },
      playWishChime() {
        ensureContext();
        [587.33, 739.99, 880, 1174.66].forEach((f, idx) => {
          window.setTimeout(() => playChime(f, 0.65, 0.06, "sine"), idx * 120);
        });
      },
      playCelebration() {
        ensureContext();
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) => {
          window.setTimeout(() => playChime(f, 0.55, 0.07, "triangle"), idx * 75);
        });
      },
    };
  })();

  // ==================== FLOATING HEARTS & CONFETTI ====================
  function initFloatingHearts() {
    const container = document.getElementById("floating-hearts");
    const heartSymbols = ["♥", "💕", "♡", "💗"];
    for (let i = 0; i < 16; i += 1) {
      const span = document.createElement("span");
      span.className = "floating-heart";
      span.textContent = heartSymbols[i % heartSymbols.length];
      span.style.left = `${(i * 6.4 + Math.random() * 4) % 98}%`;
      span.style.fontSize = `${14 + Math.random() * 18}px`;
      span.style.animationDuration = `${11 + Math.random() * 10}s`;
      span.style.animationDelay = `${-Math.random() * 14}s`;
      span.style.setProperty("--drift", `${(Math.random() - 0.5) * 60}px`);
      span.style.setProperty("--rot", `${(Math.random() - 0.5) * 45}deg`);
      container.appendChild(span);
    }
  }

  const Confetti = (() => {
    const canvas = document.getElementById("confetti-canvas");
    const ctx = canvas.getContext("2d");
    const colors = ["#FF70A6", "#FFD166", "#FF9770", "#70D6FF", "#E9FF70", "#D81B60", "#FFFFFF"];
    const particles = [];
    const ambient = [];
    let rafId = null;

    function resize() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }

    function createAmbient() {
      for (let i = 0; i < 24; i += 1) {
        ambient.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          size: 3 + Math.random() * 4,
          vy: 0.35 + Math.random() * 0.65,
          vx: (Math.random() - 0.5) * 0.35,
          color: colors[i % colors.length],
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.03,
          alpha: 0.25 + Math.random() * 0.32,
        });
      }
    }

    function burst(x, y, count = 42, spread = 8) {
      for (let i = 0; i < count; i += 1) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 2 + Math.random() * spread;
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 3.2,
          size: 5 + Math.random() * 6,
          color: colors[Math.floor(Math.random() * colors.length)],
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 0.22,
          gravity: 0.18,
          life: 1,
          decay: 0.011 + Math.random() * 0.008,
          shape: Math.random() > 0.35 ? "rect" : "circle",
        });
      }
    }

    function grandBurst() {
      const w = canvas.width;
      const h = canvas.height;
      burst(w * 0.25, h * 0.36, 52, 10);
      burst(w * 0.75, h * 0.36, 52, 10);
      window.setTimeout(() => burst(w * 0.5, h * 0.28, 64, 11), 220);
    }

    function tick() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Draw gentle ambient falling confetti
      for (let i = 0; i < ambient.length; i += 1) {
        const p = ambient[i];
        p.y += p.vy;
        p.x += p.vx + Math.sin(p.y * 0.015) * 0.25;
        p.rot += p.vRot;
        if (p.y > canvas.height + 12) {
          p.y = -12;
          p.x = Math.random() * canvas.width;
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size * 0.55);
        ctx.restore();
      }

      // Draw active burst particles
      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const p = particles[i];
        p.vy += p.gravity;
        p.vx *= 0.99;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vRot;
        p.life -= p.decay;

        if (p.life <= 0 || p.y > canvas.height + 30) {
          particles.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        if (p.shape === "circle") {
          ctx.beginPath();
          ctx.arc(0, 0, p.size * 0.45, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.65);
        }
        ctx.restore();
      }

      rafId = window.requestAnimationFrame(tick);
    }

    resize();
    createAmbient();
    tick();
    window.addEventListener("resize", resize);

    return { burst, grandBurst };
  })();

  // ==================== NAVIGATION & LIFECYCLE ====================
  function cleanupCurrentScreen(screenNum) {
    if (screenNum === 4) {
      stopMicListening();
      if (state.candleTimer) {
        window.clearTimeout(state.candleTimer);
        state.candleTimer = null;
      }
      wishDimOverlay.classList.remove("is-active");
    }
    if (screenNum === 5) {
      state.bouquetTimers.forEach((t) => window.clearTimeout(t));
      state.bouquetTimers = [];
    }
    if (screenNum === 7 && state.typewriterTimer) {
      window.clearTimeout(state.typewriterTimer);
      state.typewriterTimer = null;
    }
  }

  function goToScreen(targetNum) {
    if (targetNum === state.currentScreen) return;
    cleanupCurrentScreen(state.currentScreen);

    state.currentScreen = targetNum;
    screens.forEach((sec) => {
      const num = Number(sec.dataset.screen);
      const active = num === targetNum;
      sec.classList.toggle("is-active", active);
      sec.setAttribute("aria-hidden", active ? "false" : "true");
    });

    // Back button hidden on Screen 1, visible on inner screens 2..8
    backBtn.classList.toggle("is-hidden", targetNum <= 1);
    window.scrollTo({ top: 0, behavior: "smooth" });

    // Trigger screen-specific entry hooks
    if (targetNum === 2) {
      Confetti.grandBurst();
    } else if (targetNum === 4) {
      resetCandleView();
    } else if (targetNum === 5) {
      animateBouquetBubbles();
    }
  }

  backBtn.addEventListener("click", () => {
    if (state.currentScreen > 1) {
      const prev = state.currentScreen - 1;
      if (prev === 1) {
        resetPasscode();
      }
      goToScreen(prev);
    }
  });

  musicBtn.addEventListener("click", () => {
    const playing = SoundEngine.toggleMusic();
    musicBtn.classList.toggle("is-playing", playing);
    musicBtn.setAttribute("aria-pressed", String(playing));
    musicLabel.textContent = playing ? "Music On" : "Music Off";
  });

  // ==================== SCREEN 1: PASSCODE LOCK ====================
  function updatePasscodeBoxes() {
    codeBoxes.forEach((box, idx) => {
      box.classList.toggle("is-filled", idx < state.enteredCode.length);
    });
  }

  function resetPasscode() {
    state.enteredCode = "";
    state.lockBusy = false;
    padlockWrapper.classList.remove("is-unlocked", "is-error");
    passcodeBoxesEl.classList.remove("is-error");
    passcodeFeedbackEl.textContent = "";
    updatePasscodeBoxes();
  }

  function handleDigitInput(digit) {
    if (state.currentScreen !== 1 || state.lockBusy) return;
    if (state.enteredCode.length >= 4) return;

    SoundEngine.playKeyTap();
    state.enteredCode += digit;
    passcodeFeedbackEl.textContent = "";
    updatePasscodeBoxes();

    if (state.enteredCode.length === 4) {
      state.lockBusy = true;
      if (state.enteredCode === TARGET_PASSCODE) {
        padlockWrapper.classList.add("is-unlocked");
        SoundEngine.playUnlock();
        const rect = padlockWrapper.getBoundingClientRect();
        Confetti.burst(rect.left + rect.width / 2, rect.top + rect.height / 2, 48, 8);
        window.setTimeout(() => {
          state.lockBusy = false;
          goToScreen(2);
        }, 680);
      } else {
        SoundEngine.playError();
        padlockWrapper.classList.add("is-error");
        passcodeBoxesEl.classList.add("is-error");
        passcodeFeedbackEl.textContent = `Oops! Try again, ${RECIPIENT} 💕`;
        window.setTimeout(() => {
          padlockWrapper.classList.remove("is-error");
          passcodeBoxesEl.classList.remove("is-error");
          state.enteredCode = "";
          state.lockBusy = false;
          updatePasscodeBoxes();
        }, 560);
      }
    }
  }

  function handleBackspace() {
    if (state.currentScreen !== 1 || state.lockBusy) return;
    if (state.enteredCode.length > 0) {
      state.enteredCode = state.enteredCode.slice(0, -1);
      updatePasscodeBoxes();
    }
  }

  document.querySelectorAll(".key-btn[data-digit]").forEach((btn) => {
    btn.addEventListener("click", () => handleDigitInput(btn.dataset.digit));
  });
  keypadBackBtn.addEventListener("click", handleBackspace);
  keypadClearBtn.addEventListener("click", resetPasscode);

  window.addEventListener("keydown", (e) => {
    if (state.currentScreen !== 1) return;
    if (/^[0-9]$/.test(e.key)) {
      handleDigitInput(e.key);
    } else if (e.key === "Backspace") {
      handleBackspace();
    }
  });

  // ==================== SCREEN 2: GREETING ====================
  greetingYesBtn.addEventListener("click", () => {
    goToScreen(3);
  });

  // ==================== SCREEN 3: POP 4 BALLOONS ====================
  const balloonPalettes = [
    { top: "#BCE6FF", mid: "#7CC8FA", dark: "#49A8EB" }, // Pastel Blue
    { top: "#FFD0DF", mid: "#FF94B6", dark: "#EA6290" }, // Pastel Pink
    { top: "#C5F4DF", mid: "#85DEB6", dark: "#4FBF8E" }, // Pastel Green
    { top: "#E5D0FF", mid: "#C198FF", dark: "#9764EB" }, // Pastel Purple
  ];

  function buildBalloons() {
    const words = CONFIG.balloonWords || ["You", "are", "so", "special"];
    state.poppedCount = 0;
    balloonCounterEl.textContent = `0/${words.length} popped`;
    balloonSentenceEl.classList.add("is-hidden");
    balloonNextBtn.classList.add("is-hidden");
    balloonStageEl.innerHTML = "";

    words.forEach((word, index) => {
      const palette = balloonPalettes[index % balloonPalettes.length];
      const slot = document.createElement("div");
      slot.className = "balloon-slot";

      const ring = document.createElement("span");
      ring.className = "pop-ring";

      const wordEl = document.createElement("span");
      wordEl.className = "balloon-word";
      wordEl.textContent = word;

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "balloon-btn";
      btn.setAttribute("aria-label", `Pop balloon ${index + 1}`);
      btn.innerHTML = `
        <svg class="balloon-svg" viewBox="0 0 90 185" fill="none" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <radialGradient id="bGrad${index}" cx="35%" cy="28%" r="70%">
              <stop offset="0%" stop-color="${palette.top}" />
              <stop offset="60%" stop-color="${palette.mid}" />
              <stop offset="100%" stop-color="${palette.dark}" />
            </radialGradient>
          </defs>
          <path d="M45 103C41 118 52 128 43 144C36 156 49 168 44 182" stroke="#D4AF37" stroke-width="2" stroke-linecap="round" fill="none" />
          <ellipse cx="45" cy="52" rx="36" ry="44" fill="url(#bGrad${index})" stroke="rgba(255,255,255,0.65)" stroke-width="1.5" />
          <path d="M40 96L50 96L45 103Z" fill="${palette.dark}" />
          <ellipse cx="30" cy="34" rx="8" ry="14" transform="rotate(-24 30 34)" fill="#FFFFFF" opacity="0.48" />
        </svg>
      `;

      btn.addEventListener("click", () => {
        if (btn.classList.contains("is-popped")) return;
        btn.classList.add("is-popped");
        slot.classList.add("is-revealed");
        SoundEngine.playPop();

        const rect = btn.getBoundingClientRect();
        Confetti.burst(rect.left + rect.width / 2, rect.top + rect.height * 0.35, 28, 6.5);

        state.poppedCount += 1;
        balloonCounterEl.textContent = `${state.poppedCount}/${words.length} popped`;

        if (state.poppedCount === words.length) {
          window.setTimeout(() => {
            balloonSentenceEl.classList.remove("is-hidden");
            balloonNextBtn.classList.remove("is-hidden");
            SoundEngine.playCelebration();
            Confetti.burst(window.innerWidth / 2, window.innerHeight * 0.55, 48, 8);
          }, 320);
        }
      });

      slot.appendChild(ring);
      slot.appendChild(wordEl);
      slot.appendChild(btn);
      balloonStageEl.appendChild(slot);
    });
  }

  balloonNextBtn.addEventListener("click", () => {
    goToScreen(4);
  });

  // ==================== SCREEN 4: BLOW THE CANDLE ====================
  function stopMicListening() {
    state.micListening = false;
    if (state.micAnimFrame) {
      window.cancelAnimationFrame(state.micAnimFrame);
      state.micAnimFrame = null;
    }
    if (state.micStream) {
      state.micStream.getTracks().forEach((track) => track.stop());
      state.micStream = null;
    }
    if (state.micAudioCtx) {
      state.micAudioCtx.close().catch(() => {});
      state.micAudioCtx = null;
    }
    micMeterEl.classList.add("is-hidden");
    micMeterFillEl.style.width = "0%";
  }

  function resetCandleView() {
    stopMicListening();
    if (state.candleTimer) {
      window.clearTimeout(state.candleTimer);
      state.candleTimer = null;
    }
    state.candleBlown = false;
    candleCakeSvg.classList.remove("is-blown");
    wishDimOverlay.classList.remove("is-active");
    wishMessageEl.classList.add("is-hidden");
    wishMessageEl.textContent = "";
    blowMicBtn.classList.remove("is-hidden");
    blowMicBtn.textContent = "Blow into the mic 🌬️";
    candleStatusHint.textContent = "Tap the button below or tap the candle ✨";
  }

  function extinguishCandle() {
    if (state.candleBlown) return;
    state.candleBlown = true;
    stopMicListening();

    candleCakeSvg.classList.add("is-blown");
    wishDimOverlay.classList.add("is-active");
    blowMicBtn.classList.add("is-hidden");
    candleStatusHint.textContent = "";

    wishMessageEl.textContent = `Close your eyes & make a wish, ${RECIPIENT} ✨`;
    wishMessageEl.classList.remove("is-hidden");
    SoundEngine.playWishChime();

    state.candleTimer = window.setTimeout(() => {
      wishDimOverlay.classList.remove("is-active");
      goToScreen(5);
    }, 3000);
  }

  async function startMicBlowDetection() {
    if (state.candleBlown) return;

    // Fallback: if already listening, tapping button again blows out candle
    if (state.micListening) {
      extinguishCandle();
      return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      candleStatusHint.textContent = "Mic unavailable here — tap the candle or button to blow it out! 🕯️";
      blowMicBtn.textContent = "Tap to blow out candle 🕯️";
      state.micListening = true; // Next tap blows it out
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });
      if (state.currentScreen !== 4 || state.candleBlown) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      const audioCtx = new AudioCtx();
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 512;
      source.connect(analyser);

      state.micStream = stream;
      state.micAudioCtx = audioCtx;
      state.micListening = true;

      micMeterEl.classList.remove("is-hidden");
      blowMicBtn.textContent = "Listening... Blow gently! 🌬️";
      candleStatusHint.textContent = "Blow gently toward your mic (or tap the candle)";

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      let frameCount = 0;
      let baselineSum = 0;
      let baseline = 0.03;
      let sustainedFrames = 0;

      const monitor = () => {
        if (!state.micListening || state.candleBlown || state.currentScreen !== 4) return;
        analyser.getByteFrequencyData(dataArray);

        // Compute normalized energy focusing on breath/wind low-mid frequencies
        let sum = 0;
        const binLimit = Math.min(48, dataArray.length);
        for (let i = 0; i < binLimit; i += 1) {
          sum += dataArray[i];
        }
        const level = sum / (binLimit * 255);
        frameCount += 1;

        if (frameCount <= 16) {
          baselineSum += level;
          baseline = baselineSum / frameCount;
        } else {
          const threshold = Math.max(0.14, baseline * 2.15);
          const meterPct = Math.min(100, Math.round((level / threshold) * 85));
          micMeterFillEl.style.width = `${meterPct}%`;

          if (level > threshold) {
            sustainedFrames += 1;
            if (sustainedFrames >= 7) {
              extinguishCandle();
              return;
            }
          } else {
            sustainedFrames = Math.max(0, sustainedFrames - 1);
          }
        }

        state.micAnimFrame = window.requestAnimationFrame(monitor);
      };

      monitor();
    } catch (_err) {
      candleStatusHint.textContent = "Mic permission denied — tap the candle or button to blow it out! 🕯️";
      blowMicBtn.textContent = "Tap to blow out candle 🕯️";
      state.micListening = true;
    }
  }

  blowMicBtn.addEventListener("click", startMicBlowDetection);
  candleTapTarget.addEventListener("click", extinguishCandle);

  // ==================== SCREEN 5: ROSE BOUQUET ====================
  function buildBouquetBubbles() {
    const messages = CONFIG.bouquetMessages || [
      "Forever yours 🤍",
      "You make my world beautiful",
      "You are my sunshine ☀️",
      `Happy 12th Dec, ${RECIPIENT} ❤️`,
      "I'm so lucky to have you 🥺",
      "You are my favorite person 💕",
    ];
    bouquetBubblesEl.innerHTML = "";
    messages.forEach((msg) => {
      const pill = document.createElement("div");
      pill.className = "bouquet-pill";
      pill.textContent = msg;
      bouquetBubblesEl.appendChild(pill);
    });
  }

  function animateBouquetBubbles() {
    state.bouquetTimers.forEach((t) => window.clearTimeout(t));
    state.bouquetTimers = [];

    const pills = Array.from(bouquetBubblesEl.querySelectorAll(".bouquet-pill"));
    pills.forEach((pill) => pill.classList.remove("is-visible"));

    pills.forEach((pill, index) => {
      const t = window.setTimeout(() => {
        pill.classList.add("is-visible");
      }, 260 + index * 320);
      state.bouquetTimers.push(t);
    });
  }

  bouquetContinueBtn.addEventListener("click", () => {
    goToScreen(6);
  });

  // ==================== SCREEN 6: 5-PHOTO AUTO-DETECTION & SWIPEABLE DECK ====================
  function probeImage(url) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(url);
      img.onerror = () => resolve(null);
      img.src = url;
    });
  }

  async function tryFetchImageListFromServer() {
    if (window.location.protocol === "file:") return [];

    // 1. Check optional Node server endpoint (/api/images)
    try {
      const res = await fetch("./api/images", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.images) && data.images.length > 0) {
          return data.images;
        }
      }
    } catch (_err) {
      // Ignore if running on static server
    }

    // 2. Check HTML directory listing from static servers (e.g. python http.server / serve)
    const folders = CONFIG.imageFolders || ["./images/", "./public/images/"];
    const exts = CONFIG.supportedExtensions || ["jpg", "jpeg", "png", "webp"];
    const extRegex = new RegExp(`\\.(${exts.join("|")})$`, "i");

    for (const folder of folders) {
      try {
        const res = await fetch(folder, { cache: "no-store" });
        if (!res.ok) continue;
        const contentType = res.headers.get("content-type") || "";
        if (!contentType.includes("text/html")) continue;

        const html = await res.text();
        const doc = new DOMParser().parseFromString(html, "text/html");
        const links = Array.from(doc.querySelectorAll("a[href]"))
          .map((a) => a.getAttribute("href") || "")
          .filter((href) => extRegex.test(href.split("?")[0]));

        if (links.length > 0) {
          return links
            .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
            .map((href) => {
              if (/^(https?:)?\//.test(href) || href.startsWith("./")) return href;
              return `${folder}${href}`;
            });
        }
      } catch (_err) {
        // Ignore and fall back to filename probing
      }
    }

    return [];
  }

  async function discoverPhotos() {
    const configPhotos = CONFIG.photos || [];
    const discovered = await tryFetchImageListFromServer();
    const folders = CONFIG.imageFolders || ["./images/", "./public/images/"];
    const exts = CONFIG.supportedExtensions || ["jpg", "jpeg", "png", "webp"];
    const totalSlots = Math.max(configPhotos.length, discovered.length);
    const defaultCaptions = [
      "My favorite smile ❤️",
      "Every moment with you is magic ✨",
      "A special day to remember 🎂",
      "You make my heart happiest 🥰",
      `Forever & always, ${RECIPIENT} 💕`,
      "You are my favorite memory 🌸",
      "Always & forever yours, meri jaan 💖",
    ];

    const slotList = Array.from({ length: totalSlots }, (_, idx) => {
      const base = configPhotos[idx] || {};
      return {
        id: base.id || idx + 1,
        src: base.src || "",
        caption: base.caption || defaultCaptions[idx % defaultCaptions.length],
      };
    });

    const results = await Promise.all(
      slotList.map(async (item, idx) => {
        const slotNum = idx + 1;
        // Prefer dynamically discovered files from the folder so adding/swapping images works automatically
        if (discovered[idx]) {
          const valid = await probeImage(discovered[idx]);
          if (valid) return { ...item, resolvedSrc: valid };
        }

        if (item.src) {
          const valid = await probeImage(item.src);
          if (valid) return { ...item, resolvedSrc: valid };
        }

        // Probe common photo naming patterns across configured folders & extensions
        const stems = [
          `photo${slotNum}`,
          `photo_${slotNum}`,
          `photo-${slotNum}`,
          `${slotNum}`,
          `img${slotNum}`,
          `image${slotNum}`,
          `pic${slotNum}`,
          `Photo${slotNum}`,
        ];

        for (const folder of folders) {
          for (const stem of stems) {
            for (const ext of exts) {
              const candidate = `${folder}${stem}.${ext}`;
              // eslint-disable-next-line no-await-in-loop
              const hit = await probeImage(candidate);
              if (hit) {
                return { ...item, resolvedSrc: hit };
              }
            }
          }
        }

        return { ...item, resolvedSrc: null };
      })
    );

    state.resolvedPhotos = results;
    renderPolaroidDeck();
  }

  function renderPolaroidDeck() {
    const photos = state.resolvedPhotos.length
      ? state.resolvedPhotos
      : CONFIG.photos || [];

    polaroidDeckEl.innerHTML = "";
    const total = photos.length || 7;
    if (photoSubtextEl) {
      photoSubtextEl.textContent = `(Swipe through all ${total} cards)`;
    }

    photos.forEach((photo, idx) => {
      const card = document.createElement("div");
      card.className = "polaroid-card";
      card.dataset.index = String(idx);

      const frame = document.createElement("div");
      frame.className = "polaroid-photo-frame";

      if (photo.resolvedSrc) {
        const img = document.createElement("img");
        img.src = photo.resolvedSrc;
        img.alt = photo.caption || `Sweet moment ${idx + 1}`;
        img.draggable = false;
        frame.appendChild(img);
      } else {
        frame.innerHTML = `
          <div class="polaroid-fallback">
            <span class="polaroid-fallback-icon">📸</span>
            <strong>Memory ${idx + 1}</strong>
            <span class="polaroid-fallback-note">
              Add <code>images/photo${idx + 1}.jpg</code> (or .png / .webp) to display your photo here
            </span>
          </div>
        `;
      }

      const caption = document.createElement("p");
      caption.className = "polaroid-caption";
      caption.textContent = photo.caption || "";

      card.appendChild(frame);
      card.appendChild(caption);

      attachCardSwipeHandlers(card, idx);
      polaroidDeckEl.appendChild(card);
    });

    updatePolaroidPositions(total);
  }

  function updatePolaroidPositions(total = state.resolvedPhotos.length || 5) {
    const cards = Array.from(polaroidDeckEl.querySelectorAll(".polaroid-card"));
    const cur = state.photoIndex;

    cards.forEach((card, idx) => {
      const offset = idx - cur;
      card.style.transition = "transform 0.42s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.35s ease";

      if (offset < 0) {
        // Swiped cards tucked cleanly off to the left
        card.style.zIndex = String(idx + 1);
        card.style.opacity = "0";
        card.style.pointerEvents = "none";
        card.style.transform = "translateX(-125%) rotate(-14deg) scale(0.92)";
      } else if (offset === 0) {
        card.style.zIndex = String(total + 10);
        card.style.opacity = "1";
        card.style.pointerEvents = "auto";
        card.style.transform = "translateX(0) rotate(-1deg) scale(1)";
      } else {
        const tilt = offset % 2 === 1 ? 2.8 : -2.2;
        const shiftY = Math.min(offset, 3) * 5;
        const scale = 1 - Math.min(offset, 3) * 0.035;
        card.style.zIndex = String(total + 10 - offset);
        card.style.opacity = offset > 3 ? "0" : "0.96";
        card.style.pointerEvents = "none";
        card.style.transform = `translateY(${shiftY}px) rotate(${tilt}deg) scale(${scale})`;
      }
    });

    photoCounterEl.textContent = `${cur + 1} / ${total}`;
    prevPhotoBtn.classList.toggle("is-hidden", cur === 0);
    nextPhotoBtn.classList.toggle("is-hidden", cur >= total - 1);

    if (cur >= total - 1) {
      state.viewedLastPhoto = true;
    }
    photosContinueBtn.classList.toggle("is-hidden", !state.viewedLastPhoto);
  }

  function stepPhoto(delta) {
    const total = state.resolvedPhotos.length || 5;
    const nextIdx = Math.max(0, Math.min(total - 1, state.photoIndex + delta));
    if (nextIdx !== state.photoIndex) {
      state.photoIndex = nextIdx;
      updatePolaroidPositions(total);
    }
  }

  function attachCardSwipeHandlers(card, idx) {
    let startX = 0;
    let currentX = 0;
    let dragging = false;
    let moved = false;

    card.addEventListener("pointerdown", (e) => {
      if (idx !== state.photoIndex) return;
      dragging = true;
      moved = false;
      startX = e.clientX;
      currentX = 0;
      card.style.transition = "none";
      card.setPointerCapture(e.pointerId);
    });

    card.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      currentX = e.clientX - startX;
      if (Math.abs(currentX) > 6) moved = true;
      const rotate = currentX * 0.055;
      card.style.transform = `translateX(${currentX}px) rotate(${rotate}deg)`;
    });

    const endDrag = () => {
      if (!dragging) return;
      dragging = false;
      const total = state.resolvedPhotos.length || 5;

      if (Math.abs(currentX) > 60) {
        if (currentX < 0 && state.photoIndex < total - 1) {
          stepPhoto(1);
        } else if (currentX > 0 && state.photoIndex > 0) {
          stepPhoto(-1);
        } else if (currentX > 0 && state.photoIndex < total - 1) {
          stepPhoto(1);
        } else {
          updatePolaroidPositions(total);
        }
      } else if (!moved && state.photoIndex < total - 1) {
        // Gentle tap on card advances to next photo
        stepPhoto(1);
      } else {
        updatePolaroidPositions(total);
      }
    };

    card.addEventListener("pointerup", endDrag);
    card.addEventListener("pointercancel", endDrag);
  }

  prevPhotoBtn.addEventListener("click", () => stepPhoto(-1));
  nextPhotoBtn.addEventListener("click", () => stepPhoto(1));
  photosContinueBtn.addEventListener("click", () => goToScreen(7));

  // ==================== SCREEN 7: ENVELOPE & TYPEWRITER LETTER ====================
  function openEnvelopeAndTypeLetter() {
    if (state.envelopeOpened) return;
    state.envelopeOpened = true;
    envelopeBtn.classList.add("is-opening");
    SoundEngine.playUnlock();

    window.setTimeout(() => {
      envelopeBtn.classList.add("is-hidden");
      letterCardEl.classList.remove("is-hidden");
      startTypewriter();
    }, 620);
  }

  function startTypewriter() {
    const text = CONFIG.letterText || "";
    let i = 0;
    letterTypewriterEl.textContent = "";
    letterTypewriterEl.classList.add("is-typing");
    letterNextBtn.classList.add("is-hidden");

    const typeNext = () => {
      if (state.currentScreen !== 7) return;
      if (i < text.length) {
        const ch = text[i];
        letterTypewriterEl.textContent += ch;
        i += 1;
        letterScrollArea.scrollTop = letterScrollArea.scrollHeight;
        const delay = ch === "\n" ? 110 : ch === "." || ch === "!" ? 70 : 18;
        state.typewriterTimer = window.setTimeout(typeNext, delay);
      } else {
        letterTypewriterEl.classList.remove("is-typing");
        letterNextBtn.classList.remove("is-hidden");
      }
    };

    typeNext();
  }

  function resetEnvelopeLetter() {
    if (state.typewriterTimer) {
      window.clearTimeout(state.typewriterTimer);
      state.typewriterTimer = null;
    }
    state.envelopeOpened = false;
    envelopeBtn.classList.remove("is-opening", "is-hidden");
    letterCardEl.classList.add("is-hidden");
    letterTypewriterEl.textContent = "";
    letterTypewriterEl.classList.remove("is-typing");
    letterNextBtn.classList.add("is-hidden");
  }

  envelopeBtn.addEventListener("click", openEnvelopeAndTypeLetter);
  letterNextBtn.addEventListener("click", () => goToScreen(8));

  // ==================== SCREEN 8: GIFT BOX & REPLAY ====================
  function handleGiftTap() {
    if (state.giftTaps >= 3) return;
    state.giftTaps += 1;
    giftCounterEl.textContent = `${state.giftTaps} / 3`;

    const rect = giftBoxBtn.getBoundingClientRect();
    Confetti.burst(rect.left + rect.width / 2, rect.top + rect.height / 2, 22, 6);
    SoundEngine.playPop();

    giftBoxBtn.classList.remove("tap-1", "tap-2", "tap-3");
    // Force reflow so wiggle replays cleanly
    void giftBoxBtn.offsetWidth;
    giftBoxBtn.classList.add(`tap-${state.giftTaps}`);

    if (state.giftTaps === 3) {
      SoundEngine.playCelebration();
      window.setTimeout(() => {
        Confetti.grandBurst();
        giftStageEl.classList.add("is-hidden");
        giftHeading.textContent = `Happy Birthday, ${RECIPIENT}! 🎉`;
        giftSubtext.classList.add("is-hidden");
        finalRevealCard.classList.remove("is-hidden");
        replayBtn.classList.remove("is-hidden");
      }, 480);
    }
  }

  function resetGiftScreen() {
    state.giftTaps = 0;
    giftCounterEl.textContent = "0 / 3";
    giftBoxBtn.classList.remove("tap-1", "tap-2", "tap-3");
    giftStageEl.classList.remove("is-hidden");
    giftHeading.textContent = "One Last Thing...";
    giftSubtext.classList.remove("is-hidden");
    finalRevealCard.classList.add("is-hidden");
    replayBtn.classList.add("is-hidden");
  }

  function replayAll() {
    resetPasscode();
    buildBalloons();
    resetCandleView();
    state.photoIndex = 0;
    state.viewedLastPhoto = false;
    updatePolaroidPositions();
    resetEnvelopeLetter();
    resetGiftScreen();
    goToScreen(1);
  }

  giftBoxBtn.addEventListener("click", handleGiftTap);
  replayBtn.addEventListener("click", replayAll);

  // ==================== INITIALIZATION ====================
  function init() {
    passcodeHintEl.textContent =
      CONFIG.passcodeHint ||
      `Hint: Your special day (DDMM) — Something special is waiting for you, ${RECIPIENT}`;
    greetingHeading.textContent = `Happy Birthday, ${RECIPIENT}! 🎂`;
    candleHeading.textContent = `Blow the candle, ${RECIPIENT}`;

    initFloatingHearts();
    buildBalloons();
    buildBouquetBubbles();
    discoverPhotos();
  }

  init();
})();
