(() => {
  "use strict";

  /* ------------------------------------------------------------------------
     1. SCROLL REVEAL ANIMATIONS (IntersectionObserver)
     ------------------------------------------------------------------------ */
  const revealEls = document.querySelectorAll(".reveal");

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -24px 0px" }
    );

    revealEls.forEach((el) => observer.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add("is-visible"));
  }

  /* ------------------------------------------------------------------------
     2. LIVE COUNTDOWN TIMER
     ------------------------------------------------------------------------ */
  const timerEl = document.getElementById("countdownTimer");
  const daysEl = document.getElementById("cdDays");
  const hoursEl = document.getElementById("cdHours");
  const minsEl = document.getElementById("cdMins");
  const secsEl = document.getElementById("cdSecs");
  const statusEl = document.getElementById("countdownStatus");

  if (timerEl && daysEl && hoursEl && minsEl && secsEl) {
    const targetTime = new Date(timerEl.dataset.target).getTime();

    const pad = (num, size = 2) => String(Math.max(0, num)).padStart(size, "0");

    const updateCountdown = () => {
      const now = Date.now();
      const diff = targetTime - now;

      if (diff <= 0) {
        daysEl.textContent = "000";
        hoursEl.textContent = "00";
        minsEl.textContent = "00";
        secsEl.textContent = "00";
        if (statusEl) {
          statusEl.textContent = "Barakallahu Lakuma — The Valima day is here!";
        }
        return false;
      }

      const totalSeconds = Math.floor(diff / 1000);
      const days = Math.floor(totalSeconds / 86400);
      const hours = Math.floor((totalSeconds % 86400) / 3600);
      const mins = Math.floor((totalSeconds % 3600) / 60);
      const secs = totalSeconds % 60;

      daysEl.textContent = pad(days, days >= 100 ? 3 : 2);
      hoursEl.textContent = pad(hours);
      minsEl.textContent = pad(mins);
      secsEl.textContent = pad(secs);
      return true;
    };

    if (updateCountdown()) {
      const intervalId = setInterval(() => {
        if (!updateCountdown()) {
          clearInterval(intervalId);
        }
      }, 1000);
    }
  }

  /* ------------------------------------------------------------------------
     3. BACKGROUND MUSIC TOGGLE (MP3 + Gentle Web Audio Harp Fallback)
     ------------------------------------------------------------------------ */
  const musicBtn = document.getElementById("musicToggle");
  const musicLabel = document.getElementById("musicLabel");
  const bgAudio = document.getElementById("bgAudio");

  let isPlaying = false;
  let audioCtx = null;
  let synthTimer = null;
  let masterGain = null;

  // Soft D-major pentatonic / warm ambient wedding harp sequence
  const melodyNotes = [
    293.66, 369.99, 440.0, 587.33, 554.37, 440.0,
    369.99, 440.0, 493.88, 587.33, 440.0, 369.99,
    246.94, 369.99, 440.0, 493.88, 440.0, 329.63,
    293.66, 369.99, 440.0, 587.33, 493.88, 440.0,
  ];
  let noteStep = 0;

  const playPluckedNote = (freq) => {
    if (!audioCtx || !masterGain || !isPlaying) return;
    const now = audioCtx.currentTime;

    const osc = audioCtx.createOscillator();
    const subOsc = audioCtx.createOscillator();
    const noteGain = audioCtx.createGain();
    const filter = audioCtx.createBiquadFilter();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now);

    subOsc.type = "sine";
    subOsc.frequency.setValueAtTime(freq * 2, now);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1600, now);
    filter.frequency.exponentialRampToValueAtTime(520, now + 1.4);

    noteGain.gain.setValueAtTime(0.0001, now);
    noteGain.gain.linearRampToValueAtTime(0.16, now + 0.04);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, now + 1.8);

    const subGain = audioCtx.createGain();
    subGain.gain.value = 0.18;

    osc.connect(filter);
    subOsc.connect(subGain);
    subGain.connect(filter);
    filter.connect(noteGain);
    noteGain.connect(masterGain);

    osc.start(now);
    subOsc.start(now);
    osc.stop(now + 1.9);
    subOsc.stop(now + 1.9);
  };

  const startSynthMusic = () => {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    if (!audioCtx) {
      audioCtx = new AudioContextClass();
      masterGain = audioCtx.createGain();
      masterGain.gain.value = 0.55;
      masterGain.connect(audioCtx.destination);
    }

    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }

    playPluckedNote(melodyNotes[noteStep % melodyNotes.length]);
    noteStep += 1;

    synthTimer = setInterval(() => {
      playPluckedNote(melodyNotes[noteStep % melodyNotes.length]);
      noteStep += 1;
    }, 620);
  };

  const stopSynthMusic = () => {
    if (synthTimer) {
      clearInterval(synthTimer);
      synthTimer = null;
    }
    if (audioCtx && audioCtx.state === "running") {
      audioCtx.suspend();
    }
  };

  const setMusicUI = (playing) => {
    isPlaying = playing;
    if (!musicBtn) return;
    musicBtn.classList.toggle("is-playing", playing);
    musicBtn.setAttribute("aria-pressed", String(playing));
    musicBtn.setAttribute(
      "aria-label",
      playing ? "Pause wedding background music" : "Play wedding background music"
    );
    if (musicLabel) {
      musicLabel.textContent = playing ? "Playing Music \u266B" : "Click Music \u266B";
    }
  };

  if (musicBtn) {
    musicBtn.addEventListener("click", async () => {
      if (isPlaying) {
        if (bgAudio && !bgAudio.paused) {
          bgAudio.pause();
        }
        stopSynthMusic();
        setMusicUI(false);
        return;
      }

      setMusicUI(true);

      // Try custom assets/music.mp3 first; fall back to built-in ambient harp
      if (bgAudio) {
        try {
          await bgAudio.play();
          return;
        } catch {
          // No external assets/music.mp3 present or blocked; use Web Audio synth
        }
      }
      startSynthMusic();
    });
  }
})();
