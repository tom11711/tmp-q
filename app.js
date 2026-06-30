(function () {
  "use strict";

  var DATA = (window.QUIZ_DATA && window.QUIZ_DATA.categories) || [];
  var state = { tab: DATA.length ? DATA[0].id : null, query: "" };

  var ICONS = {
    ceiling: '<svg class="tab-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 5h18M3 5l3 4M21 5l-3 4M6 9h12M6 9v0M9 9l-2 4M15 9l2 4M12 9v4"/></svg>',
    floor: '<svg class="tab-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7h18v10H3zM3 12h18M9 7v10M15 7v10"/></svg>',
    raised: '<svg class="tab-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8h18M3 8l0 4M21 8v4M3 12h18M7 12v5M12 12v5M17 12v5"/></svg>'
  };

  var elTabs = document.getElementById("tabs");
  var elContent = document.getElementById("content");
  var elStats = document.getElementById("stats");
  var elSearch = document.getElementById("search");
  var elClear = document.getElementById("clearSearch");
  var elToTop = document.getElementById("toTop");
  var elThemeToggle = document.getElementById("themeToggle");

  function totalCount() {
    return DATA.reduce(function (s, c) { return s + c.items.length; }, 0);
  }

  function escapeHtml(str) {
    return str.replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function escapeRegExp(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  function highlight(text, query) {
    var safe = escapeHtml(text);
    if (!query) return safe;
    var re = new RegExp("(" + escapeRegExp(escapeHtml(query)) + ")", "gi");
    return safe.replace(re, "<mark>$1</mark>");
  }

  function matches(item, q) {
    if (!q) return true;
    var hay = (item.q + " " + item.a).toLowerCase();
    return hay.indexOf(q) !== -1;
  }

  function renderStats() {
    var q = state.query.trim().toLowerCase();
    if (q) {
      var found = 0;
      DATA.forEach(function (c) {
        c.items.forEach(function (it) { if (matches(it, q)) found++; });
      });
      elStats.innerHTML =
        '<span>Найдено: <b>' + found + '</b> из ' + totalCount() + "</span>";
    } else {
      var parts = DATA.map(function (c) {
        return "<span>" + c.title + ": <b>" + c.items.length + "</b></span>";
      });
      parts.unshift("<span>Всего вопросов: <b>" + totalCount() + "</b></span>");
      elStats.innerHTML = parts.join("");
    }
  }

  function renderTabs() {
    elTabs.innerHTML = "";
    DATA.forEach(function (c) {
      var btn = document.createElement("button");
      btn.className = "tab" + (c.id === state.tab && !state.query ? " active" : "");
      btn.type = "button";
      btn.innerHTML =
        (ICONS[c.icon] || "") +
        "<span>" + escapeHtml(c.title) + "</span>" +
        '<span class="tab-count">' + c.items.length + "</span>";
      btn.addEventListener("click", function () {
        state.tab = c.id;
        if (state.query) {
          state.query = "";
          elSearch.value = "";
          elClear.hidden = true;
        }
        render();
        window.scrollTo({ top: elTabs.offsetTop - 6, behavior: "smooth" });
      });
      elTabs.appendChild(btn);
    });
  }

  function buildQA(item, index, query) {
    var qa = document.createElement("div");
    qa.className = "qa";

    var head = document.createElement("button");
    head.className = "qa-head";
    head.type = "button";
    head.innerHTML =
      '<span class="qa-num">' + (index + 1) + "</span>" +
      '<span class="qa-q">' + highlight(item.q, query) + "</span>" +
      '<svg class="qa-chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';

    var body = document.createElement("div");
    body.className = "qa-body";
    var inner = document.createElement("div");
    inner.className = "qa-body-inner";
    var ans = document.createElement("div");
    ans.className = "qa-answer";
    ans.innerHTML = highlight(item.a, query);
    inner.appendChild(ans);
    body.appendChild(inner);

    head.addEventListener("click", function () {
      qa.classList.toggle("open");
    });

    qa.appendChild(head);
    qa.appendChild(body);
    return qa;
  }

  function renderContent() {
    elContent.innerHTML = "";
    var q = state.query.trim().toLowerCase();

    if (q) {
      var anyResults = false;
      DATA.forEach(function (c) {
        var filtered = c.items
          .map(function (it, i) { return { it: it, i: i }; })
          .filter(function (x) { return matches(x.it, q); });
        if (!filtered.length) return;
        anyResults = true;

        var head = document.createElement("div");
        head.className = "section-head";
        head.innerHTML =
          "<h2>" + escapeHtml(c.title) + "</h2>" +
          "<p>Совпадений: " + filtered.length + "</p>";
        elContent.appendChild(head);

        var list = document.createElement("div");
        list.className = "qlist";
        filtered.forEach(function (x) {
          var qa = buildQA(x.it, x.i, state.query.trim());
          qa.classList.add("open");
          list.appendChild(qa);
        });
        elContent.appendChild(list);
      });

      if (!anyResults) {
        elContent.innerHTML =
          '<div class="empty"><div class="big">🔍</div>' +
          "<p>Ничего не найдено по запросу «" + escapeHtml(state.query.trim()) + "».<br>Попробуйте другие ключевые слова.</p></div>";
      }
      return;
    }

    var cat = DATA.filter(function (c) { return c.id === state.tab; })[0] || DATA[0];
    if (!cat) return;

    var sh = document.createElement("div");
    sh.className = "section-head";
    sh.innerHTML =
      "<h2>" + escapeHtml(cat.title) + "</h2>" +
      "<p>" + escapeHtml(cat.subtitle || "") + "</p>";
    elContent.appendChild(sh);

    var list = document.createElement("div");
    list.className = "qlist";
    cat.items.forEach(function (it, i) {
      list.appendChild(buildQA(it, i, ""));
    });
    elContent.appendChild(list);
  }

  function render() {
    renderTabs();
    renderStats();
    renderContent();
  }

  // Search
  var searchTimer = null;
  elSearch.addEventListener("input", function () {
    elClear.hidden = !elSearch.value;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(function () {
      state.query = elSearch.value;
      render();
    }, 120);
  });
  elClear.addEventListener("click", function () {
    elSearch.value = "";
    state.query = "";
    elClear.hidden = true;
    elSearch.focus();
    render();
  });

  // To-top
  window.addEventListener("scroll", function () {
    elToTop.hidden = window.scrollY < 400;
  });
  elToTop.addEventListener("click", function () {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  // Theme
  function applyTheme(t) {
    document.documentElement.setAttribute("data-theme", t);
    var ic = elThemeToggle.querySelector(".theme-icon");
    if (ic) ic.textContent = t === "dark" ? "☀️" : "🌙";
    try { localStorage.setItem("kr-theme", t); } catch (e) {}
  }
  var saved = null;
  try { saved = localStorage.getItem("kr-theme"); } catch (e) {}
  if (!saved) {
    saved = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  applyTheme(saved);
  elThemeToggle.addEventListener("click", function () {
    var cur = document.documentElement.getAttribute("data-theme");
    applyTheme(cur === "dark" ? "light" : "dark");
  });

  // ===================== Режим теста =====================
  var elModeBrowse = document.getElementById("modeBrowse");
  var elModeQuiz = document.getElementById("modeQuiz");
  var elModeOnboard = document.getElementById("modeOnboard");
  var elBrowseView = document.getElementById("browseView");
  var elQuizView = document.getElementById("quizView");
  var elOnboardView = document.getElementById("onboardView");
  var elSearchWrap = document.querySelector(".search-wrap");
  var ONB = (window.QUIZ_DATA && window.QUIZ_DATA.onboarding) || [];

  var LETTERS = ["А", "Б", "В", "Г", "Д"];
  var quiz = {
    catId: "all",
    count: 10,
    questions: [],
    idx: 0,
    answered: false,
    score: 0,
    wrong: []
  };

  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function poolFor(catId) {
    var pool = [];
    DATA.forEach(function (c) {
      if (catId !== "all" && c.id !== catId) return;
      c.items.forEach(function (it) {
        if (!it.correct) return;
        pool.push({ q: it.q, a: it.a, correct: it.correct, distractors: it.distractors, cat: c.title });
      });
    });
    return pool;
  }

  function setMode(mode) {
    elModeOnboard.classList.toggle("active", mode === "onboard");
    elModeBrowse.classList.toggle("active", mode === "browse");
    elModeQuiz.classList.toggle("active", mode === "quiz");
    elOnboardView.hidden = mode !== "onboard";
    elBrowseView.hidden = mode !== "browse";
    elQuizView.hidden = mode !== "quiz";
    if (elSearchWrap) elSearchWrap.style.display = mode === "browse" ? "" : "none";
    if (mode === "quiz") renderQuizSetup();
    if (mode === "onboard") renderOnboardHome();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function renderQuizSetup() {
    var cats = [{ id: "all", title: "Все разделы" }].concat(
      DATA.map(function (c) { return { id: c.id, title: c.title, n: c.items.length }; })
    );
    var maxAll = poolFor("all").length;
    var counts = [5, 10, 20, 30, 50];

    var catChips = cats.map(function (c) {
      var n = c.id === "all" ? maxAll : c.n;
      return '<button class="chip' + (c.id === quiz.catId ? " active" : "") +
        '" data-cat="' + c.id + '">' + escapeHtml(c.title) +
        ' <span style="opacity:.7">(' + n + ")</span></button>";
    }).join("");

    var countChips = counts.map(function (n) {
      return '<button class="chip' + (n === quiz.count ? " active" : "") +
        '" data-count="' + n + '">' + n + "</button>";
    }).join("") +
      '<button class="chip' + (quiz.count === "max" ? " active" : "") +
      '" data-count="max">Все</button>';

    elQuizView.innerHTML =
      '<div class="quiz-card quiz-setup">' +
        "<h2>Тестирование</h2>" +
        "<p>Выберите раздел и количество вопросов. Вопросы и варианты ответов перемешиваются случайно.</p>" +
        '<div class="setup-group"><span class="setup-label">Раздел</span><div class="chip-row" id="catChips">' + catChips + "</div></div>" +
        '<div class="setup-group"><span class="setup-label">Количество вопросов</span><div class="chip-row" id="countChips">' + countChips + "</div></div>" +
        '<button class="btn-primary" id="startQuiz">Начать тест →</button>' +
      "</div>";

    document.getElementById("catChips").addEventListener("click", function (e) {
      var b = e.target.closest(".chip"); if (!b) return;
      quiz.catId = b.getAttribute("data-cat");
      renderQuizSetup();
    });
    document.getElementById("countChips").addEventListener("click", function (e) {
      var b = e.target.closest(".chip"); if (!b) return;
      var v = b.getAttribute("data-count");
      quiz.count = v === "max" ? "max" : parseInt(v, 10);
      renderQuizSetup();
    });
    document.getElementById("startQuiz").addEventListener("click", startQuiz);
  }

  function startQuiz() {
    var pool = shuffle(poolFor(quiz.catId));
    var n = quiz.count === "max" ? pool.length : Math.min(quiz.count, pool.length);
    quiz.questions = pool.slice(0, n).map(function (item) {
      var opts = shuffle([{ text: item.correct, correct: true }].concat(
        item.distractors.map(function (d) { return { text: d, correct: false }; })
      ));
      return { q: item.q, a: item.a, cat: item.cat, options: opts, picked: null };
    });
    quiz.idx = 0;
    quiz.score = 0;
    quiz.answered = false;
    quiz.wrong = [];
    renderQuizQuestion();
  }

  function renderQuizQuestion() {
    var total = quiz.questions.length;
    var cur = quiz.questions[quiz.idx];
    var pct = Math.round((quiz.idx / total) * 100);

    var optsHtml = cur.options.map(function (o, i) {
      return '<button class="option" data-i="' + i + '">' +
        '<span class="opt-key">' + LETTERS[i] + "</span>" +
        '<span class="opt-text">' + escapeHtml(o.text) + "</span>" +
        '<span class="opt-mark"></span></button>';
    }).join("");

    elQuizView.innerHTML =
      '<div class="quiz-card">' +
        '<div class="quiz-top">' +
          '<span class="quiz-meta">Вопрос <b>' + (quiz.idx + 1) + "</b> из <b>" + total + "</b></span>" +
          '<span class="quiz-score">Верно: <span class="ok">' + quiz.score + "</span> · Ошибок: <span class=\"bad\">" + (quiz.idx - quiz.score) + "</span></span>" +
        "</div>" +
        '<div class="progress"><span style="width:' + pct + '%"></span></div>' +
        '<span class="quiz-cat-tag">' + escapeHtml(cur.cat) + "</span>" +
        '<p class="quiz-question">' + escapeHtml(cur.q) + "</p>" +
        '<div class="options" id="options">' + optsHtml + "</div>" +
        '<div id="explainSlot"></div>' +
        '<div class="quiz-actions" id="quizActions">' +
          '<button class="btn-ghost" id="quitQuiz">Завершить</button>' +
        "</div>" +
      "</div>";

    document.getElementById("options").addEventListener("click", function (e) {
      var b = e.target.closest(".option"); if (!b || quiz.answered) return;
      selectOption(parseInt(b.getAttribute("data-i"), 10));
    });
    document.getElementById("quitQuiz").addEventListener("click", function () {
      renderResults(true);
    });
  }

  function selectOption(i) {
    quiz.answered = true;
    var cur = quiz.questions[quiz.idx];
    cur.picked = i;
    var isCorrect = cur.options[i].correct;
    if (isCorrect) quiz.score++;

    var btns = elQuizView.querySelectorAll(".option");
    btns.forEach(function (btn, idx) {
      btn.disabled = true;
      var mark = btn.querySelector(".opt-mark");
      if (cur.options[idx].correct) { btn.classList.add("correct"); mark.textContent = "✓"; }
      if (idx === i && !cur.options[idx].correct) { btn.classList.add("wrong"); mark.textContent = "✗"; }
    });

    if (!isCorrect) {
      quiz.wrong.push({
        q: cur.q,
        your: cur.options[i].text,
        right: cur.options.filter(function (o) { return o.correct; })[0].text,
        a: cur.a
      });
    }

    document.querySelector(".quiz-score").innerHTML =
      'Верно: <span class="ok">' + quiz.score + '</span> · Ошибок: <span class="bad">' + ((quiz.idx + 1) - quiz.score) + "</span>";

    document.getElementById("explainSlot").innerHTML =
      '<div class="explain"><b>' + (isCorrect ? "Верно. " : "Пояснение: ") + "</b>" + escapeHtml(cur.a) + "</div>";

    var last = quiz.idx === quiz.questions.length - 1;
    var nextBtn = document.createElement("button");
    nextBtn.className = "btn-primary";
    nextBtn.textContent = last ? "Показать результат" : "Следующий →";
    nextBtn.addEventListener("click", nextQuestion);
    document.getElementById("quizActions").appendChild(nextBtn);
  }

  function nextQuestion() {
    if (quiz.idx < quiz.questions.length - 1) {
      quiz.idx++;
      quiz.answered = false;
      renderQuizQuestion();
      window.scrollTo({ top: elQuizView.offsetTop - 20, behavior: "smooth" });
    } else {
      renderResults(false);
    }
  }

  function renderResults(early) {
    var answered = early ? quiz.idx + (quiz.answered ? 1 : 0) : quiz.questions.length;
    if (early && !quiz.answered) answered = quiz.idx;
    var total = quiz.questions.length;
    var score = quiz.score;
    var pct = answered ? Math.round((score / answered) * 100) : 0;

    var emoji = pct >= 90 ? "🏆" : pct >= 70 ? "🎉" : pct >= 50 ? "👍" : "📚";
    var msg = pct >= 90 ? "Отличный результат!" :
              pct >= 70 ? "Хороший результат!" :
              pct >= 50 ? "Неплохо, есть куда расти." : "Стоит повторить материал.";

    var reviewHtml = "";
    if (quiz.wrong.length) {
      reviewHtml = '<div class="review-title">Разбор ошибок (' + quiz.wrong.length + ")</div>" +
        quiz.wrong.map(function (w) {
          return '<div class="review-item">' +
            '<div class="review-q">' + escapeHtml(w.q) + "</div>" +
            '<div class="review-line your">Ваш ответ: ' + escapeHtml(w.your) + "</div>" +
            '<div class="review-line right">Верно: ' + escapeHtml(w.right) + "</div>" +
            '<div class="review-line" style="color:var(--text-soft);margin-top:6px">' + escapeHtml(w.a) + "</div>" +
          "</div>";
        }).join("");
    }

    elQuizView.innerHTML =
      '<div class="quiz-card">' +
        '<div class="result-head">' +
          '<div class="result-emoji">' + emoji + "</div>" +
          '<div class="result-score">' + score + " <small>/ " + (early ? answered : total) + "</small></div>" +
          '<p class="result-sub">' + msg + " (" + pct + "% правильных)</p>" +
          '<div class="progress result-bar"><span style="width:' + pct + '%"></span></div>' +
        "</div>" +
        '<div class="quiz-actions" style="justify-content:center">' +
          '<button class="btn-primary" id="restartSame">Пройти ещё раз</button>' +
          '<button class="btn-ghost" id="backSetup">Настройки теста</button>' +
        "</div>" +
        reviewHtml +
      "</div>";

    document.getElementById("restartSame").addEventListener("click", startQuiz);
    document.getElementById("backSetup").addEventListener("click", renderQuizSetup);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // ===================== Онбординг =====================
  function catById(id) {
    return DATA.filter(function (c) { return c.id === id; })[0] || null;
  }

  function renderBlock(b) {
    if (b.t === "h") return "<h4>" + escapeHtml(b.x) + "</h4>";
    if (b.t === "p") return "<p>" + escapeHtml(b.x) + "</p>";
    if (b.t === "note") return '<div class="callout">' + escapeHtml(b.x) + "</div>";
    if (b.t === "ul") {
      return "<ul>" + b.items.map(function (i) { return "<li>" + escapeHtml(i) + "</li>"; }).join("") + "</ul>";
    }
    if (b.t === "prod") {
      return '<div class="prod-grid">' + b.items.map(function (it) {
        return '<div class="prod-item"><div class="pn">' + escapeHtml(it.name) + "</div>" +
          '<div class="pm">' + escapeHtml(it.meta) + "</div>" +
          '<div class="pp">' + escapeHtml(it.price) + "</div></div>";
      }).join("") + "</div>";
    }
    return "";
  }

  function renderOnboardHome() {
    var intro =
      '<div class="onb-intro">' +
        "<h2>🎓 Онбординг по продукции K&amp;R Design</h2>" +
        "<p>Пошаговый путь обучения: сначала изучите теорию раздела, затем проверьте себя по вопросам с ответами и закрепите знания тестом.</p>" +
        '<div class="onb-steps">' +
          '<div class="onb-step"><span class="n">1</span><span>Изучаете теорию раздела</span></div>' +
          '<div class="onb-step"><span class="n">2</span><span>Читаете вопросы и ответы</span></div>' +
          '<div class="onb-step"><span class="n">3</span><span>Проходите тест по разделу</span></div>' +
        "</div>" +
      "</div>";

    var cards = ONB.map(function (m, i) {
      var cat = m.category ? catById(m.category) : null;
      var meta = cat ? (cat.items.length + " вопросов · тест") : "Теория";
      return '<button class="module-card" data-module="' + m.id + '">' +
        '<span class="module-emoji">' + (m.icon || "📘") + "</span>" +
        "<h3>" + escapeHtml(m.title) + "</h3>" +
        "<p>" + escapeHtml(m.subtitle || "") + "</p>" +
        '<div class="module-meta"><span class="module-num">' + (i + 1) + "</span>" +
        "<span>" + meta + '</span><span class="module-go">Открыть →</span></div>' +
      "</button>";
    }).join("");

    elOnboardView.innerHTML = intro + '<div class="module-grid">' + cards + "</div>";

    elOnboardView.querySelectorAll(".module-card").forEach(function (card) {
      card.addEventListener("click", function () {
        openModule(card.getAttribute("data-module"));
      });
    });
  }

  function openModule(id) {
    var m = ONB.filter(function (x) { return x.id === id; })[0];
    if (!m) return;
    var cat = m.category ? catById(m.category) : null;

    var theoryHtml = '<div class="theory">' + m.content.map(renderBlock).join("") + "</div>";

    var cta = '<div class="lesson-cta"><button class="btn-ghost" id="onbBack">← Все модули</button>';
    if (cat) {
      cta += '<button class="btn-ghost" id="goQuestions">❓ Вопросы по разделу (' + cat.items.length + ")</button>";
      cta += '<button class="btn-primary" id="goTest">✅ Пройти тест по разделу</button>';
    }
    cta += "</div>";

    elOnboardView.innerHTML =
      '<div class="lesson-top">' +
        '<h2 class="lesson-title">' + (m.icon || "📘") + " " + escapeHtml(m.title) + "</h2>" +
      "</div>" +
      '<div class="lesson-steps">' +
        '<button class="lesson-step-btn active" data-step="theory">1 · Теория</button>' +
        '<button class="lesson-step-btn" data-step="questions"' + (cat ? "" : " disabled") + ">2 · Вопросы</button>" +
        '<button class="lesson-step-btn" data-step="test"' + (cat ? "" : " disabled") + ">3 · Тест</button>" +
      "</div>" +
      '<div id="lessonBody">' + theoryHtml + cta + "</div>";

    var steps = elOnboardView.querySelectorAll(".lesson-step-btn");
    function activate(step) {
      steps.forEach(function (s) { s.classList.toggle("active", s.getAttribute("data-step") === step); });
    }

    function showTheory() {
      activate("theory");
      document.getElementById("lessonBody").innerHTML = theoryHtml + cta;
      wireCta();
    }
    function showQuestions() {
      if (!cat) return;
      activate("questions");
      var list = '<div class="lesson-section-head">Вопросы и ответы: ' + escapeHtml(m.title) + "</div>" +
        '<p class="lesson-hint">Раскройте вопросы и прочитайте ответы. Когда будете готовы — переходите к тесту.</p>' +
        '<div class="qlist" id="lessonQList"></div>' +
        '<div class="lesson-cta"><button class="btn-ghost" id="qBackTheory">← К теории</button>' +
        '<button class="btn-primary" id="qGoTest">✅ Перейти к тесту</button></div>';
      var body = document.getElementById("lessonBody");
      body.innerHTML = list;
      var ql = document.getElementById("lessonQList");
      cat.items.forEach(function (it, i) { ql.appendChild(buildQA(it, i, "")); });
      document.getElementById("qBackTheory").addEventListener("click", showTheory);
      document.getElementById("qGoTest").addEventListener("click", goTest);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    function goTest() {
      if (!cat) return;
      quiz.catId = m.category;
      setMode("quiz");
    }
    function wireCta() {
      document.getElementById("onbBack").addEventListener("click", renderOnboardHome);
      if (cat) {
        document.getElementById("goQuestions").addEventListener("click", showQuestions);
        document.getElementById("goTest").addEventListener("click", goTest);
      }
    }

    steps.forEach(function (s) {
      s.addEventListener("click", function () {
        if (s.disabled) return;
        var step = s.getAttribute("data-step");
        if (step === "theory") showTheory();
        else if (step === "questions") showQuestions();
        else if (step === "test") goTest();
      });
    });

    wireCta();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  elModeOnboard.addEventListener("click", function () { setMode("onboard"); });
  elModeBrowse.addEventListener("click", function () { setMode("browse"); });
  elModeQuiz.addEventListener("click", function () { setMode("quiz"); });

  if (!DATA.length) {
    elContent.innerHTML = '<div class="empty"><div class="big">⚠️</div><p>Данные не загрузились (data.js).</p></div>';
  } else {
    render();
    setMode("onboard");
  }
})();
