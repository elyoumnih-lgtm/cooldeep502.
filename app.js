
const tracks = [
  {name:"KICK", steps:[0,4,8,12], freq:55},
  {name:"SNARE", steps:[4,12], freq:180},
  {name:"HI-HAT", steps:[2,6,10,14], freq:7000},
  {name:"CLAP", steps:[4,12], freq:1200}
];

let bpm = 120;
let step = 0;
let playing = false;
let timer = null;
let audio = null;
let master = null;

function initAudio(){
  if(!audio){
    audio = new (window.AudioContext || window.webkitAudioContext)();
    master = audio.createGain();
    master.gain.value = 0.8;
    master.connect(audio.destination);
  }
  if(audio.state === "suspended") audio.resume();
}

function sound(type){
  initAudio();

  const osc = audio.createOscillator();
  const gain = audio.createGain();

  if(type === "KICK"){
    osc.type = "sine";
    osc.frequency.setValueAtTime(150,audio.currentTime);
    osc.frequency.exponentialRampToValueAtTime(40,audio.currentTime+0.15);
  }else{
    osc.type = "triangle";
    osc.frequency.value = tracks.find(t=>t.name===type).freq;
  }

  gain.gain.setValueAtTime(0.5,audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001,audio.currentTime+0.2);

  osc.connect(gain);
  gain.connect(master);
  osc.start();
  osc.stop(audio.currentTime+0.21);
}

function createTracks(){
  const area = document.getElementById("tracks");
  area.innerHTML = "";

  tracks.forEach(track=>{
    const row = document.createElement("div");
    row.innerHTML = "<p>"+track.name+"</p>";

    for(let i=0;i<16;i++){
      const btn = document.createElement("button");
      btn.textContent = i+1;

      if(track.steps.includes(i)){
        btn.classList.add("active");
      }

      btn.onclick = ()=>{
        if(track.steps.includes(i)){
          track.steps = track.steps.filter(x=>x!==i);
          btn.classList.remove("active");
        }else{
          track.steps.push(i);
          btn.classList.add("active");
          sound(track.name);
        }
      };

      row.appendChild(btn);
    }

    area.appendChild(row);
  });
}

function playBeat(){
  if(!playing) return;

  tracks.forEach(track=>{
    if(track.steps.includes(step)){
      sound(track.name);
    }
  });

  step = (step+1)%16;

  const speed = 60000 / bpm / 4;
  timer = setTimeout(playBeat,speed);
}

document.getElementById("play").onclick = ()=>{
  initAudio();

  if(playing) return;

  playing = true;
  step = 0;
  playBeat();

  document.getElementById("play").textContent = "Ⅱ PAUSE";
};

document.getElementById("stop").onclick = ()=>{
  playing = false;
  clearTimeout(timer);
  step = 0;

  document.getElementById("play").textContent = "▶ PLAY";
};

document.getElementById("tempo").oninput = e=>{
  bpm = Number(e.target.value);
  document.getElementById("bpm").textContent = bpm;
};

document.getElementById("volume").oninput = e=>{
  if(master){
    master.gain.value = Number(e.target.value)/100;
  }
};

const notes = [
  ["C",261.63],["D",293.66],
  ["E",329.63],["F",349.23],
  ["G",392],["A",440],
  ["B",493.88],["C2",523.25]
];

function createKeys(){
  const area = document.getElementById("keys");

  notes.forEach(note=>{
    const btn = document.createElement("button");
    btn.textContent = note[0];

    btn.onpointerdown = e=>{
      e.preventDefault();
      initAudio();

      const osc = audio.createOscillator();
      const gain = audio.createGain();

      osc.type = "triangle";
      osc.frequency.value = note[1];

      gain.gain.setValueAtTime(0.3,audio.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001,audio.currentTime+0.5);

      osc.connect(gain);
      gain.connect(master);

      osc.start();
      osc.stop(audio.currentTime+0.51);
    };

    area.appendChild(btn);
  });
}

createTracks();
createKeys();

if("serviceWorker" in navigator){
  navigator.serviceWorker.register("./sw.js");
}
 
