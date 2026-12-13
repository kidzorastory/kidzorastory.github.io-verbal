/* Kidzora - bahasa, suara narator/Owl, dan pilihan jawaban */
let LANG="id";try{if(localStorage.getItem("kidzora-lang")==="en")LANG="en"}catch(e){}
/* Dua bahasa (Indonesia dan Inggris), suara narator dan Owl, serta suara jawaban. Hanya satu suara aktif pada satu waktu. */
(()=>{
  const byId=id=>document.getElementById(id);
  const narAudio=byId("narratorAudio");
  /* Klip audio per pembicara dan bahasa. Kunci "fox" adalah kartu Owl. */
  const CLIP={
    narrator:{id:"assets/audio/narator-id.mp3",en:""}, /* isi path file mp3 untuk narator bahasa Inggris */
    fox:{id:"assets/audio/owl-id.mp3",en:"assets/audio/owl-en.mp3"}
  };
  const narBuf={};
  let narSrc=null,narCtx=null,narToken=0,clipWho=null;
  const ckey=(w,l)=>w+"|"+l;
  const clipUrl=(w,l)=>(CLIP[w]&&CLIP[w][l])||"";
  const hasClip=(w,l)=>!!clipUrl(w,l);
  const TX={id:{hdr:"Cerita audio",kicker:"Ayo belajar bersama Fox",actTitle:"Apa yang sebaiknya Fox lakukan?",actIntro:"Dengarkan narator, simak pilihan Fox, lalu pilih tindakan yang tepat.",narHead:"Narator bercerita",narText:"Pagi yang cerah, Fox berangkat ke sekolah dengan semangat. Sesampainya Fox ke sekolah, Fox bertemu dengan Landak. Fox ingin sekali menyapanya, tetapi kira-kira apa yang harus Fox katakan kepada Landak? Yup, bantu Fox memilih perkataan yang benar.",eyebrow:"Cerita audio",remember:"Ingat, ya!",motto:"Cerita kecil, kebaikan besar.",foxHead:"Owl berbicara",foxText:"“Jika kamu menjadi Fox, maka apa yang akan kamu lakukan?”",choiceHead:"Pilih tindakan Fox:",ch1:"Meminta maaf kepada landak dan mengajaknya bermain.",ch2:"Ikut menertawakan landak.",hint:"Suara narator dan Owl diputar bergantian agar tidak bertumpuk.",reset:"↻ Ulangi",listenNar:"▶ Dengarkan narator",listenFox:"▶ Dengarkan Owl",stop:"■ Hentikan",ready:"Siap didengarkan",speaking:"Sedang berbicara…",done:"Selesai",good:"Hebat! Pilihanmu benar. Meminta maaf dan mengajak teman bermain menunjukkan kepedulian dan membuat teman merasa dihargai.",try:"Belum tepat, yuk coba pikirkan lagi. Kata-kata kasar dan tertawaan membuat teman sedih. Kita bisa menunjukkan kepedulian dengan meminta maaf dan berkata baik.",noSpeech:"Fitur suara otomatis belum didukung browser ini. Silakan coba Chrome atau Edge.",aSeek:"Posisi audio",aSkip:"Maju 5 detik",audioFail:"Audio gagal diputar. Coba buka di Chrome.",aRewind:"Mundur 5 detik",aPrev:"Cerita sebelumnya",aPlay:"Putar atau jeda",aNext:"Cerita berikutnya",aHero:"Ilustrasi Kidzora dengan rubah, landak, dan burung hantu"},en:{hdr:"Audio stories",kicker:"Let's learn together with Fox",actTitle:"What should Fox do?",actIntro:"Listen to the narrator, hear Owl's question, then choose the right action.",narHead:"The narrator tells the story",narText:"In the schoolyard, Fox and his friends are playing. The hedgehog wants to join, but Fox shouts, “You're ugly and slow! Go away!” The other friends laugh at the hedgehog. The hedgehog looks down and feels very sad.",eyebrow:"Audio story",remember:"Remember!",motto:"Small stories, big kindness.",foxHead:"Owl speaks",foxText:"“If you were a fox, what would you do?”",choiceHead:"Choose Fox's action:",ch1:"Say sorry to the hedgehog and invite him to play.",ch2:"Laugh at the hedgehog too.",hint:"The narrator and Owl voices play one at a time so they don't overlap.",reset:"↻ Try again",listenNar:"▶ Listen to the narrator",listenFox:"▶ Listen to Owl",stop:"■ Stop",ready:"Ready to listen",speaking:"Speaking…",done:"Done",good:"Great job! Your choice is correct. Saying sorry and inviting a friend to play shows we care and makes them feel valued.",try:"Not quite yet, let's think again. Harsh words and laughter make a friend feel sad. We can show we care by saying sorry and speaking kindly.",noSpeech:"Automatic voice is not supported by this browser. Please try Chrome or Edge.",aSeek:"Audio position",aSkip:"Skip forward 5 seconds",audioFail:"Audio could not be played. Try Chrome.",aRewind:"Rewind 5 seconds",aPrev:"Previous story",aPlay:"Play or pause",aNext:"Next story",aHero:"Kidzora illustration with a fox, a hedgehog and an owl"}};
  const t=k=>TX[LANG][k];
  let activeVoice=null,doneVoice=null,answer=null;

  function applyStatic(){
    document.documentElement.lang=LANG;
    document.querySelectorAll("[data-i18n]").forEach(e=>{e.textContent=t(e.dataset.i18n)});
        const h=document.querySelector(".hero");if(h)h.alt=t("aHero");
    document.querySelectorAll(".lang button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.lang===LANG)));
  }
  function renderVoices(){
    const n=activeVoice==="narrator",f=activeVoice==="fox";
    byId("playNarrator").textContent=n?t("stop"):t("listenNar");
    byId("playFox").textContent=f?t("stop"):t("listenFox");
    byId("narratorStatus").textContent=n?t("speaking"):(doneVoice==="narrator"?t("done"):t("ready"));
    byId("foxStatus").textContent=f?t("speaking"):(doneVoice==="fox"?t("done"):t("ready"));
  }
  function renderFeedback(){
    const fb=byId("choiceFeedback");
    if(!answer){fb.className="feedback";fb.textContent="";return}
    fb.className="feedback show "+(answer==="good"?"good":"try");
    fb.innerHTML='<span class="feedback-emoji">'+(answer==="good"?"😀":"😭")+'</span>'+t(answer);
  }

  function stopKidzoraVoices(){
    stopNarratorFile();
    stopSfx();
    if("speechSynthesis" in window) window.speechSynthesis.cancel();
    activeVoice=null;doneVoice=null;
    renderVoices();
  }
  window.stopKidzoraVoices=stopKidzoraVoices;

  /* Narator dan Owl memakai file audio sesuai bahasa. Kalau file suatu bahasa tidak ada, dipakai suara bawaan browser. */
  function narDone(w){if(activeVoice===w){activeVoice=null;doneVoice=w;renderVoices()}}
  function narFail(w,tok){
    if(tok!==narToken)return;
    if(activeVoice===w){activeVoice=null;renderVoices()}
    byId(w==="fox"?"foxStatus":"narratorStatus").textContent=t("audioFail");
  }
  function stopNarratorFile(){
    narToken++;clipWho=null;
    if(narAudio){narAudio.pause();try{narAudio.currentTime=0}catch(e){}}
    if(narSrc){const x=narSrc;narSrc=null;try{x.onended=null;x.stop()}catch(e){}}
  }
  const narUrlFor=(w,l)=>clipUrl(w,l);
  /* Cadangan: decode MP3 lewat Web Audio, tidak bergantung pada elemen audio */
  function playViaWebAudio(w,l,tok){
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC){narFail(w,tok);return}
    try{
      if(!narCtx)narCtx=new AC();
      if(narCtx.state==="suspended")narCtx.resume();
    }catch(e){narFail(w,tok);return}
    const k=ckey(w,l);
    const start=buf=>{
      if(tok!==narToken||activeVoice!==w)return;
      const src=narCtx.createBufferSource();
      src.buffer=buf;src.connect(narCtx.destination);
      src.onended=()=>{if(narSrc===src){narSrc=null;clipWho=null;narDone(w)}};
      narSrc=src;src.start(0);
    };
    if(narBuf[k]){start(narBuf[k]);return}
    fetch(clipUrl(w,l)).then(r=>r.arrayBuffer()).then(ab=>{
      const p=narCtx.decodeAudioData(ab,b=>{narBuf[k]=b;start(b)},()=>narFail(w,tok));
      if(p&&p.catch)p.catch(()=>{});
    }).catch(()=>narFail(w,tok));
  }
  function playClipFile(w,l){
    stopSfx();
    if("speechSynthesis" in window) window.speechSynthesis.cancel();
    stopNarratorFile();
    const tok=narToken;
    clipWho=w;activeVoice=w;doneVoice=null;
    renderVoices();
    let fell=false;
    const fallback=()=>{if(fell||tok!==narToken)return;fell=true;if(activeVoice===w)playViaWebAudio(w,l,tok)};
    try{
      const url=narUrlFor(w,l);
      if(narAudio.dataset.src!==url){narAudio.src=url;narAudio.dataset.src=url}
      narAudio.onerror=fallback;
      try{narAudio.currentTime=0}catch(e){}
      const pr=narAudio.play();
      if(pr&&pr.catch)pr.catch(e=>{if(e&&e.name==="AbortError")return;fallback()});
    }catch(e){fallback()}
  }
  if(narAudio) narAudio.addEventListener("ended",()=>{if(clipWho&&activeVoice===clipWho){const w=clipWho;clipWho=null;narDone(w)}});

  function speak(text,who){
    if(narAudio&&hasClip(who,LANG)){playClipFile(who,LANG);return}
    stopNarratorFile();
    if(!("speechSynthesis" in window)){alert(t("noSpeech"));return}
    stopSfx();
    window.speechSynthesis.cancel();
    activeVoice=who;doneVoice=null;
    renderVoices();
    const utterance=new SpeechSynthesisUtterance(text);
    utterance.lang=LANG==="en"?"en-US":"id-ID";
    utterance.rate=.9;
    utterance.pitch=who==="fox"?0.8:1;
    const voice=window.speechSynthesis.getVoices().find(v=>v.lang&&v.lang.toLowerCase().startsWith(LANG));
    if(voice) utterance.voice=voice;
    utterance.onend=()=>{if(activeVoice===who){activeVoice=null;doneVoice=who;renderVoices()}};
    utterance.onerror=()=>{if(activeVoice===who) stopKidzoraVoices()};
    window.speechSynthesis.speak(utterance);
  }

  byId("playNarrator").addEventListener("click",()=>{
    if(activeVoice==="narrator"){stopKidzoraVoices();return}
    speak(byId("narratorText").textContent.trim(),"narrator");
  });
  byId("playFox").addEventListener("click",()=>{
    if(activeVoice==="fox"){stopKidzoraVoices();return}
    speak(byId("foxText").textContent.trim(),"fox");
  });

  document.querySelectorAll(".choice-btn").forEach(button=>{
    button.addEventListener("click",()=>{
      document.querySelectorAll(".choice-btn").forEach(b=>{b.disabled=true;b.classList.remove("correct","incorrect")});
      if(button.dataset.choice==="help"){
        button.classList.add("correct");answer="good";renderFeedback();playSfx("correct");
      }else{
        button.classList.add("incorrect");answer="try";renderFeedback();playSfx("wrong");
      }
    });
  });
  byId("resetChoice").addEventListener("click",()=>{
    stopKidzoraVoices();
    document.querySelectorAll(".choice-btn").forEach(b=>{b.disabled=false;b.classList.remove("correct","incorrect")});
    answer=null;renderFeedback();
  });

  function setLang(l){
    LANG=l==="en"?"en":"id";
    try{localStorage.setItem("kidzora-lang",LANG)}catch(e){}
    applyStatic();
    stopKidzoraVoices();
    renderFeedback();
  }
  document.querySelectorAll(".lang button").forEach(b=>b.addEventListener("click",()=>setLang(b.dataset.lang)));

  /* ===== Suara jawaban dari YouTube =====
     Benar : https://youtu.be/RIvAkgIqt4g
     Salah : https://youtu.be/jV7xXzu1S48
     Kalau YouTube tidak bisa dimuat atau diblokir browser, dipakai nada pengganti sederhana. */
  const SFX={correct:{id:"RIvAkgIqt4g",player:null,ready:false,failed:false},wrong:{id:"jV7xXzu1S48",player:null,ready:false,failed:false}};
  let sfxActive=null,sfxTimer=null,sfxCheck=null,ac=null;
  function makePlayers(){
    [["correct","ytCorrect"],["wrong","ytWrong"]].forEach(([key,host])=>{
      const item=SFX[key];
      const vars={playsinline:1,controls:0,rel:0,disablekb:1,fs:0};
      if(location.protocol==="http:"||location.protocol==="https:") vars.origin=location.origin;
      item.player=new YT.Player(host,{width:"220",height:"220",videoId:item.id,playerVars:vars,events:{
        onReady:()=>{item.ready=true},
        onError:()=>{item.failed=true;if(sfxActive===key){stopSfx();fallbackSound(key)}}
      }});
    });
  }
  window.onYouTubeIframeAPIReady=makePlayers;
  (()=>{const tag=document.createElement("script");tag.src="https://www.youtube.com/iframe_api";tag.onerror=()=>{SFX.correct.failed=true;SFX.wrong.failed=true};document.head.appendChild(tag)})();

  function getAC(){
    if(!ac){const AC=window.AudioContext||window.webkitAudioContext;if(AC) ac=new AC()}
    if(ac&&ac.state==="suspended") ac.resume();
    return ac;
  }
  function tone(f,t0,d,type,vol){
    const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+t0;
    o.type=type;o.frequency.setValueAtTime(f,t);
    g.gain.setValueAtTime(0.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+0.02);g.gain.exponentialRampToValueAtTime(0.0001,t+d);
    o.connect(g);g.connect(ac.destination);o.start(t);o.stop(t+d+0.05);
  }
  function fallbackSound(key){
    if(!getAC()) return;
    if(key==="correct"){[523.25,659.25,783.99,1046.5].forEach((f,i)=>tone(f,i*0.12,0.35,"triangle",0.25))}
    else{[392,369.99,349.23,329.63].forEach((f,i)=>tone(f,i*0.28,0.4,"sawtooth",0.12))}
  }
  function stopSfx(){
    clearTimeout(sfxTimer);clearTimeout(sfxCheck);sfxTimer=null;sfxCheck=null;sfxActive=null;
    Object.values(SFX).forEach(i=>{try{if(i.player&&i.ready)i.player.stopVideo()}catch(e){}});
  }
  function playSfx(key){
    stopKidzoraVoices();
    getAC();
    const item=SFX[key];
    if(item.player&&item.ready&&!item.failed){
      try{
        sfxActive=key;
        item.player.seekTo(0,true);item.player.setVolume(100);item.player.unMute();item.player.playVideo();
        sfxTimer=setTimeout(stopSfx,20000);
        sfxCheck=setTimeout(()=>{
          if(sfxActive!==key) return;
          let st=-1;try{st=item.player.getPlayerState()}catch(e){}
          if(st!==1&&st!==3&&st!==0){stopSfx();fallbackSound(key)}
        },2500);
        return;
      }catch(e){sfxActive=null}
    }
    fallbackSound(key);
  }

  applyStatic();
  renderVoices();
})();
