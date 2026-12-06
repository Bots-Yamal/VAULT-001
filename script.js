(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const STORAGE = "vault001_demo_v1";

  const worlds = [
    ["EL DESPERTAR","Introducción"],
    ["LA MENTE MATEMÁTICA","Matemáticas"],
    ["LÓGICA AVANZADA","Lógica"],
    ["EL LENGUAJE OCULTO","Lenguaje"],
    ["CULTURA GENERAL","Conocimiento"],
    ["MEMORIA HISTÓRICA","Historia"],
    ["EXPLORACIÓN MUNDIAL","Geografía"],
    ["LOS ENIGMAS","Acertijos"],
    ["LA PRUEBA DEFINITIVA","Desafíos mixtos"],
    ["LA BÓVEDA FINAL","Desafío final"]
  ];

  const questionBank = [
    {q:"¿Cuál es el resultado de 8 × 7?",a:["54","56","64","48"],correct:1,type:"choice"},
    {q:"¿Cuál es el antónimo de «oscuro»?",a:["Negro","Nublado","Claro","Gris"],correct:2,type:"choice"},
    {q:"¿Cuántos lados tiene un hexágono?",a:["5","6","7","8"],correct:1,type:"choice"},
    {q:"¿Qué planeta es conocido como el planeta rojo?",a:["Venus","Marte","Júpiter","Mercurio"],correct:1,type:"choice"},
    {q:"¿Cuánto es 144 ÷ 12?",a:["10","11","12","14"],correct:2,type:"choice"},
    {q:"¿Cuál es el océano más grande?",a:["Atlántico","Índico","Ártico","Pacífico"],correct:3,type:"choice"},
    {q:"¿En qué continente está Egipto?",a:["África","Europa","Asia","Oceanía"],correct:0,type:"choice"},
    {q:"¿Cuál de estos animales es un mamífero?",a:["Tiburón","Delfín","Trucha","Pulpo"],correct:1,type:"choice"},
    {q:"¿Cuántos minutos tiene una hora y media?",a:["60","75","90","120"],correct:2,type:"choice"},
    {q:"¿Qué instrumento mide la temperatura?",a:["Barómetro","Termómetro","Cronómetro","Brújula"],correct:1,type:"choice"},
    {q:"¿Cuál es la capital de Japón?",a:["Kioto","Seúl","Tokio","Pekín"],correct:2,type:"choice"},
    {q:"¿Qué gas absorben principalmente las plantas?",a:["Oxígeno","Dióxido de carbono","Helio","Hidrógeno"],correct:1,type:"choice"},
    {q:"¿Cuánto es 15 + 27?",a:["40","41","42","43"],correct:2,type:"choice"},
    {q:"¿Qué figura tiene tres lados?",a:["Cuadrado","Triángulo","Pentágono","Rombo"],correct:1,type:"choice"},
    {q:"¿Cuál es el idioma oficial más hablado en Brasil?",a:["Español","Francés","Portugués","Inglés"],correct:2,type:"choice"},
    {q:"¿Qué estrella está en el centro del sistema solar?",a:["Sirio","El Sol","Polaris","Vega"],correct:1,type:"choice"},
    {q:"¿Cuántos días tiene un año bisiesto?",a:["364","365","366","367"],correct:2,type:"choice"},
    {q:"¿Cuál es el resultado de 9²?",a:["18","72","81","99"],correct:2,type:"choice"},
    {q:"¿Qué órgano bombea la sangre?",a:["Pulmón","Cerebro","Corazón","Hígado"],correct:2,type:"choice"},
    {q:"¿Cuál es el continente más grande?",a:["África","Asia","Europa","América del Sur"],correct:1,type:"choice"}
  ];

  const items = [
    {name:"Marco Carmesí",desc:"Un borde rojo para tu identificación.",price:80,icon:"◉"},
    {name:"Efecto Pulso",desc:"Un brillo especial para tu perfil.",price:120,icon:"✧"},
    {name:"Insignia Operador",desc:"Insignia de edición de demostración.",price:150,icon:"⬡"},
    {name:"Impulso de XP",desc:"Objeto de demostración para colección.",price:200,icon:"↑"}
  ];

  let state = loadState();
  let authMode = "login";
  let currentRun = null;
  let timerId = null;
  let toastTimer = null;

  function defaultState(username) {
    return {
      username,
      displayName: username,
      description: "Sin descripción todavía.",
      coins: 100,
      xp: 0,
      completed: [],
      inventory: [],
      streak: 0,
      missionClaimed: false,
      settings: {
        music: false,
        sound: true,
        motion: true,
        contrast: false
      },
      created: Date.now()
    };
  }

  function loadState() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE)) || null;
    } catch {
      return null;
    }
  }

  function save() {
    localStorage.setItem(STORAGE, JSON.stringify(state));
    renderAll();
  }

  function toast(message) {
    const el = $("toast");
    el.textContent = message;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  function accountLevel() {
    let lvl = 1;
    let xp = state.xp;
    let need = 100;

    while (xp >= need) {
      xp -= need;
      lvl++;
      need = Math.round(100 + ((lvl - 1) * 35));
    }

    return {lvl, xp, need};
  }

  function authSetup() {
    document.querySelectorAll(".auth-tab").forEach(b => {
      b.addEventListener("click", () => {
        authMode = b.dataset.auth;

        document.querySelectorAll(".auth-tab").forEach(x => {
          x.classList.toggle("active", x === b);
        });

        $("auth-submit").innerHTML = authMode === "login"
          ? 'ACCEDER <span>→</span>'
          : 'CREAR CUENTA <span>→</span>';

        $("password").autocomplete = authMode === "login"
          ? "current-password"
          : "new-password";

        $("auth-note").textContent = authMode === "login"
          ? "Prototipo local · No uses una contraseña real."
          : "La cuenta se guarda solamente en este dispositivo.";
      });
    });

    $("auth-form").addEventListener("submit", e => {
      e.preventDefault();

      const username = $("username").value.trim();
      const password = $("password").value;

      if (username.length < 3 || password.length < 4) {
        toast("Usá un nombre de 3 caracteres y una clave de al menos 4.");
        return;
      }

      let users = {};

      try {
        users = JSON.parse(
          localStorage.getItem("vault001_demo_users") || "{}"
        );
      } catch {}

      const key = username.toLowerCase();

      if (authMode === "register") {
        if (users[key]) {
          toast("Ese identificador ya existe en este dispositivo.");
          return;
        }

        users[key] = {password, username};

        localStorage.setItem(
          "vault001_demo_users",
          JSON.stringify(users)
        );

        state = defaultState(username);
        save();
        enterApp();
        toast("Identidad local creada. ¡Bienvenido!");
      } else {
        if (!users[key] || users[key].password !== password) {
          toast("Identificador o clave incorrectos.");
          return;
        }

        state = loadStateFor(username) || defaultState(username);
        save();
        enterApp();
        toast("Acceso autorizado.");
      }
    });
  }

  function loadStateFor(name) {
    try {
      return JSON.parse(
        localStorage.getItem(STORAGE + "_" + name.toLowerCase())
      ) || null;
    } catch {
      return null;
    }
  }

  function persistUser() {
    if (state) {
      localStorage.setItem(
        STORAGE + "_" + state.username.toLowerCase(),
        JSON.stringify(state)
      );

      localStorage.setItem(STORAGE, JSON.stringify(state));
    }
  }

  function enterApp() {
    if (!state) return;

    $("auth-screen").classList.add("hidden");
    $("app").classList.remove("hidden");

    applySettings();
    renderAll();
    showPage("home");
  }

  function logout() {
    persistUser();
    state = null;

    $("app").classList.add("hidden");
    $("auth-screen").classList.remove("hidden");
    $("password").value = "";
    $("username").value = "";
  }

  function showPage(page) {
    document.querySelectorAll(".page").forEach(p => {
      p.classList.toggle("active", p.id === "page-" + page);
    });

    document.querySelectorAll(".nav-item").forEach(b => {
      b.classList.toggle("active", b.dataset.page === page);
    });

    window.scrollTo({top:0, behavior:"smooth"});
  }

  function bindNavigation() {
    document.querySelectorAll("[data-page]").forEach(b => {
      b.addEventListener("click", () => showPage(b.dataset.page));
    });

    $("play-btn").addEventListener("click", startNext);
    $("continue-btn").addEventListener("click", startNext);
    $("logout-btn").addEventListener("click", logout);
    $("save-profile").addEventListener("click", saveProfile);
    $("secret-check").addEventListener("click", secretCheck);

    $("close-quiz").addEventListener("click", () => {
      if (confirm("¿Salir de la operación? El nivel no se marcará como completado.")) {
        closeQuiz();
      }
    });

    $("submit-answer").addEventListener("click", submitAnswer);
    $("result-claim").addEventListener("click", claimReward);
  }

  function renderAll() {
    if (!state) return;

    const p = accountLevel();
    const done = state.completed.length;

    $("coin-count").textContent = state.coins;
    $("shop-coins").textContent = state.coins;
    $("welcome-name").textContent = (state.displayName || state.username).toUpperCase();

    $("account-level").textContent = p.lvl;
    $("xp-label").textContent = `${p.xp} / ${p.need} XP`;
    $("xp-progress").style.width = (p.xp / p.need * 100) + "%";

    $("completed-count").innerHTML = done + "<span>/100</span>";
    $("level-progress").style.width = done + "%";

    $("streak-count").innerHTML =
      (state.streak || 0) + ' <small>DÍAS</small>';

    $("next-level-title").textContent = done >= 100
      ? "BÓVEDA COMPLETADA"
      : `${worlds[Math.floor(done / 10)][0]} · NIVEL ${String(done + 1).padStart(2, "0")}`;

    $("profile-name").textContent =
      (state.displayName || state.username).toUpperCase();

    $("profile-description").textContent =
      state.description || "Sin descripción todavía.";

    $("profile-level").textContent = p.lvl;
    $("profile-completed").textContent = done;
    $("profile-xp").textContent = state.xp;
    $("profile-coins").textContent = state.coins;
    $("my-score").textContent = done * 100 + state.xp;

    $("top-avatar").textContent =
      (state.displayName || state.username).charAt(0).toUpperCase();

    $("profile-avatar").textContent =
      (state.displayName || state.username).charAt(0).toUpperCase();

    $("edit-name").value = state.displayName || state.username;
    $("edit-description").value = state.description || "";

    $("mission-status").textContent =
      state.missionClaimed ? "COMPLETADA" : "PENDIENTE";

    renderWorlds();
    renderShop();
    renderRanking();
  }

  function renderWorlds() {
    const wrap = $("world-list");
    wrap.innerHTML = "";

    worlds.forEach((w, i) => {
      const start = i * 10;
      const unlocked = state.completed.length >= start || i === 0;

      const card = document.createElement("article");
      card.className = "world-card" + (unlocked ? "" : " locked");

      const doneIn = state.completed.filter(
        n => n >= start + 1 && n <= start + 10
      ).length;

      card.innerHTML = `
        <div class="world-top">
          <span class="world-number">${String(i + 1).padStart(2, "0")}</span>
          <span class="world-lock">${unlocked ? "◈" : "🔒"}</span>
        </div>
        <h3>${w[0]}</h3>
        <p>${w[1]} · ${doneIn}/10 COMPLETADOS</p>
        <div class="level-dots"></div>
      `;

      const dots = card.querySelector(".level-dots");

      for (let n = 1; n <= 10; n++) {
        const level = start + n;
        const btn = document.createElement("button");

        btn.className = "level-dot";
        btn.textContent = String(level).padStart(2, "0");

        btn.disabled = !(
          level === 1 ||
          state.completed.includes(level - 1) ||
          state.completed.includes(level)
        );

        if (state.completed.includes(level)) {
          btn.classList.add("done");
        } else if (level === state.completed.length + 1) {
          btn.classList.add("current");
        }

        btn.addEventListener("click", () => startLevel(level));
        dots.appendChild(btn);
      }

      wrap.appendChild(card);
    });
  }

  function renderShop() {
    const wrap = $("shop-grid");
    wrap.innerHTML = "";

    items.forEach((item, i) => {
      const owned = state.inventory.includes(i);
      const el = document.createElement("article");

      el.className = "shop-item";

      el.innerHTML = `
        <div class="item-art">${item.icon}</div>
        <h3>${item.name}</h3>
        <p>${item.desc}</p>
        <div class="item-buy">
          <b>◆ ${item.price} VC</b>
          <button ${owned ? "disabled" : ""}>
            ${owned ? "OBTENIDO" : "COMPRAR"}
          </button>
        </div>
      `;

      el.querySelector("button").addEventListener("click", () => {
        if (owned) return;

        if (state.coins < item.price) {
          toast("No tenés suficientes VAULT COINS.");
          return;
        }

        state.coins -= item.price;
        state.inventory.push(i);
        save();
        toast("Objeto adquirido.");
      });

      wrap.appendChild(el);
    });
  }

  function renderRanking() {
    $("ranking-list").innerHTML = state.completed.length
      ? `<div class="ranking-row">
           <b>#01</b>
           <span>${escapeHtml(state.displayName || state.username)} <small> · TU CUENTA</small></span>
           <strong>${state.completed.length * 100 + state.xp} pts</strong>
         </div>`
      : '<div class="empty-state">Completá niveles para aparecer en tu clasificación local.</div>';
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, c => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    }[c]));
  }

  function saveProfile() {
    const name = $("edit-name").value.trim();
    const desc = $("edit-description").value.trim();

    if (name.length < 2) {
      toast("El nombre debe tener al menos 2 caracteres.");
      return;
    }

    state.displayName = name;
    state.description = desc;

    save();
    toast("Perfil actualizado.");
  }

  function startNext() {
    const next = state.completed.length + 1;

    if (next > 100) {
      toast("¡Completaste los 100 niveles!");
      return;
    }

    startLevel(next);
  }

  function startLevel(level) {
    if (
      level > 1 &&
      !state.completed.includes(level - 1) &&
      !state.completed.includes(level)
    ) {
      toast("Primero completá el nivel anterior.");
      return;
    }

    const world = Math.floor((level - 1) / 10);

    const count =
      world === 0 ? 5 :
      world < 3 ? 6 :
      world < 6 ? 7 :
      world < 8 ? 8 : 10;

    const shuffled = [...questionBank].sort(() => Math.random() - 0.5);

    currentRun = {
      level,
      world,
      questions: Array.from(
        {length:count},
        (_, i) => shuffled[i % shuffled.length]
      ),
      index: 0,
      attempts: 3,
      remaining:
        world === 0 ? 180 :
        world < 3 ? 240 :
        world < 6 ? 300 :
        world < 8 ? 330 : 420,
      claimed: false,
      failed: false
    };

    $("quiz-modal").classList.remove("hidden");
    renderQuestion();
    updateTimer();

    timerId = setInterval(() => {
      if (!currentRun) return;

      currentRun.remaining--;
      updateTimer();

      if (currentRun.remaining <= 0) {
        clearInterval(timerId);
        currentRun.attempts = 0;
        failLevel("Se agotó el tiempo de la operación.");
      }
    }, 1000);
  }

  function updateTimer() {
    if (!currentRun) return;

    const m = Math.floor(currentRun.remaining / 60);
    const s = currentRun.remaining % 60;

    $("quiz-timer").textContent =
      String(m).padStart(2, "0") + ":" +
      String(s).padStart(2, "0");
  }

  function renderQuestion() {
    const run = currentRun;
    const q = run.questions[run.index];

    $("quiz-world").textContent =
      `MUNDO ${String(run.world + 1).padStart(2, "0")} · NIVEL ${String(run.level).padStart(2, "0")}`;

    $("question-counter").textContent =
      `PREGUNTA ${run.index + 1} / ${run.questions.length}`;

    $("quiz-progress").style.width =
      (run.index / run.questions.length * 100) + "%";

    $("quiz-title").textContent = q.q;
    $("quiz-feedback").textContent = "";
    $("attempts-label").textContent = "INTENTOS: " + run.attempts;

    const area = $("answer-area");
    area.innerHTML = "";

    q.a.forEach((answer, i) => {
      const b = document.createElement("button");

      b.className = "answer-option";
      b.textContent = String.fromCharCode(65 + i) + ".  " + answer;
      b.dataset.index = i;

      b.addEventListener("click", () => {
        area.querySelectorAll("button").forEach(x => {
          x.classList.remove("selected");
        });

        b.classList.add("selected");
      });

      area.appendChild(b);
    });
  }

  function submitAnswer() {
    if (!currentRun) return;

    const selected = $("answer-area .selected");

    if (!selected) {
      $("quiz-feedback").textContent =
        "Seleccioná una respuesta para continuar.";
      return;
    }

    const q = currentRun.questions[currentRun.index];

    if (Number(selected.dataset.index) === q.correct) {
      currentRun.index++;

      if (currentRun.index >= currentRun.questions.length) {
        completeLevel();
      } else {
        renderQuestion();
      }
    } else {
      currentRun.attempts--;

      $("attempts-label").textContent =
        "INTENTOS: " + currentRun.attempts;

      $("quiz-feedback").textContent = "Respuesta incorrecta.";

      if (currentRun.attempts <= 0) {
        failLevel("Se agotaron los intentos. Podés volver a intentarlo.");
      }
    }
  }

  function failLevel(message) {
    if (!currentRun) return;

    clearInterval(timerId);

    $("quiz-modal").classList.add("hidden");
    $("result-modal").classList.remove("hidden");

    $("result-title").textContent = "OPERACIÓN FALLIDA";
    $("result-description").textContent =
      message + " El progreso anterior se conserva.";

    $("result-reward").textContent = "No se entregaron recompensas.";
    $("result-claim").textContent = "VOLVER A LA BÓVEDA";
    $("result-claim").dataset.action = "fail";
  }

  function completeLevel() {
    clearInterval(timerId);

    const level = currentRun.level;

    if (!state.completed.includes(level)) {
      state.completed.push(level);
    }

    state.completed.sort((a, b) => a - b);

    state.xp += 50;
    state.coins += 15;

    if (level % 10 === 0) {
      state.coins += 50;
    }

    state.missionClaimed = true;
    save();

    $("quiz-modal").classList.add("hidden");
    $("result-modal").classList.remove("hidden");

    $("result-title").textContent = "NIVEL COMPLETADO";

    $("result-description").textContent =
      `Superaste el nivel ${String(level).padStart(2, "0")}. La siguiente puerta está lista para desbloquearse.`;

    $("result-reward").textContent =
      level % 10 === 0 ? "+65 VC · +50 XP" : "+15 VC · +50 XP";

    $("result-claim").textContent = "RECLAMAR RECOMPENSA";
    $("result-claim").dataset.action = "claim";
    $("result-claim").disabled = false;

    currentRun.completed = true;
  }

  function claimReward() {
    const action = $("result-claim").dataset.action;

    $("result-modal").classList.add("hidden");

    if (action === "claim") {
      toast("Recompensa registrada en esta demo.");

      if (currentRun && Math.random() < 0.12) {
        toast("¡Se detectó una señal de habitación secreta!");
      }
    }

    currentRun = null;
    renderAll();
    showPage("home");
  }

  function closeQuiz() {
    clearInterval(timerId);
    currentRun = null;
    $("quiz-modal").classList.add("hidden");
  }

  function secretCheck() {
    if (Math.random() < 0.22) {
      toast("¡Se detectó una habitación secreta! Recompensa: +10 VC.");
      state.coins += 10;
      save();
    } else {
      toast("No se detectaron señales. Intentá después de otro nivel.");
    }
  }

  function applySettings() {
    const s = state.settings || {};

    $("music-toggle").checked = !!s.music;
    $("sound-toggle").checked = s.sound !== false;
    $("motion-toggle").checked = s.motion !== false;
    $("contrast-toggle").checked = !!s.contrast;

    document.body.classList.toggle(
      "reduce-motion",
      s.motion === false
    );

    document.body.classList.toggle(
      "high-contrast",
      !!s.contrast
    );
  }

  function bindSettings() {
    ["music", "sound", "motion", "contrast"].forEach(key => {
      $(key + "-toggle").addEventListener("change", e => {
        state.settings[key] = e.target.checked;
        applySettings();
        persistUser();
      });
    });

    $("language-select").addEventListener("change", e => {
      if (e.target.value === "en") {
        toast("La traducción al inglés se incorporará en otra versión.");
        e.target.value = "es";
      }
    });
  }

  function init() {
    authSetup();
    bindNavigation();
    bindSettings();

    if (state) {
      state = loadStateFor(state.username) || state;
      enterApp();
    } else {
      $("auth-screen").classList.remove("hidden");
      $("app").classList.add("hidden");
    }
  }

  init();
})();
