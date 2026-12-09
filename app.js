
const decks = {
  A: { audio: new Audio(), gain: null, filters: [], cue: 0 },
  B: { audio: new Audio(), gain: null, filters: [], cue: 0 }
};

let audioContext;
let masterGain;
let crossfader = 0.5;

function initAudio() {
  if (audioContext) {
    if (audioContext.state === "suspended") {
      audioContext.resume();
    }
    return;
  }

  audioContext = new (window.AudioContext || window.webkitAudioContext)();

  masterGain = audioContext.createGain();
  masterGain.gain.value = 0.8;
  masterGain.connect(audioContext.destination);

  Object.keys(decks).forEach(id => {
    const d = decks[id];

    d.source = audioContext.createMediaElementSource(d.audio);

    d.filters = [
      audioContext.createBiquadFilter(),
      audioContext.createBiquadFilter(),
      audioContext.createBiquadFilter()
    ];

    d.filters[0].type = "lowshelf";
    d.filters[0].frequency.value = 250;

    d.filters[1].type = "peaking";
    d.filters[1].frequency.value = 1000;

    d.filters[2].type = "highshelf";
    d.filters[2].frequency.value = 4000;

    d.gain = audioContext.createGain();

    d.source.connect(d.filters[0]);
    d.filters[0].connect(d.filters[1]);
    d.filters[1].connect(d.filters[2]);
    d.filters[2].connect(d.gain);
    d.gain.connect(masterGain);
  });

  updateCrossfader();
}

function updateCrossfader() {
  if (!audioContext) return;

  const angle = crossfader * Math.PI / 2;

  decks.A.gain.gain.value = Math.cos(angle);
  decks.B.gain.gain.value = Math.sin(angle);
}

function playDeck(id) {
  initAudio();
  const d = decks[id];

  if (!d.audio.src) {
    alert("Load a music track first!");
    return;
  }

  d.audio.play().catch(() => {
    alert("Unable to play this track.");
  });
}

function pauseDeck(id) {
  decks[id].audio.pause();
}

function stopDeck(id) {
  const d = decks[id];
  d.audio.pause();
  d.audio.currentTime = 0;
  updateDisplay(id);
}

function cueDeck(id) {
  const d = decks[id];
  if (!d.audio.src) return;

  if (!d.audio.paused) {
    d.cue = d.audio.currentTime;
    d.audio.pause();
  } else {
    d.audio.currentTime = d.cue;
    playDeck(id);
  }
}

function updateDisplay(id) {
  const d = decks[id];
  const current = d.audio.currentTime || 0;
  const duration = d.audio.duration || 0;

  const format = s => {
    if (!Number.isFinite(s)) s = 0;
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return String(m).padStart(2, "0") + ":" +
      String(sec).padStart(2, "0");
  };

  document.getElementById("elapsed" + id).textContent = format(current);
  document.getElementById("time" + id).textContent =
    format(current) + " / " + format(duration);
}

["A", "B"].forEach(id => {
  const d = decks[id];

  document.getElementById("file" + id).addEventListener("change", e => {
    const file = e.target.files[0];
    if (!file) return;

    d.audio.pause();
    if (d.audio.src.startsWith("blob:")) {
      URL.revokeObjectURL(d.audio.src);
    }

    d.audio.src = URL.createObjectURL(file);
    d.audio.load();

    document.getElementById("title" + id).textContent = file.name;
    d.cue = 0;
  });

  d.audio.addEventListener("loadedmetadata", () => updateDisplay(id));
  d.audio.addEventListener("timeupdate", () => updateDisplay(id));

  document.getElementById("volume" + id).addEventListener("input", e => {
    initAudio();
    const volume = Number(e.target.value) / 100;
    d.gain.gain.value = volume;
  });

  document.getElementById("pitch" + id).addEventListener("input", e => {
    const pitch = Number(e.target.value);
    d.audio.playbackRate = 1 + pitch / 100;
    document.getElementById("pitchVal" + id).textContent =
      pitch + "%";
  });

  ["bass", "mid", "high"].forEach((name, index) => {
    document.getElementById(name + id).addEventListener("input", e => {
      initAudio();
      d.filters[index].gain.value = Number(e.target.value);
    });
  });
});

document.getElementById("masterVolume").addEventListener("input", e => {
  initAudio();
  masterGain.gain.value = Number(e.target.value) / 100;
});

document.getElementById("crossfader").addEventListener("input", e => {
  initAudio();
  crossfader = Number(e.target.value) / 100;
  updateCrossfader();
});

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./service-worker.js")
      .catch(error => console.error("Service Worker:", error));
  });
}
