(function () {
  "use strict";

  var ROUND = 10;
  var RECENT_KEY = "goe_recent_v1";
  var RECENT_ROUNDS = 2; // 直近2ラウンド（最大20人）はなるべく出さない

  var RANKS = [
    { min: 10, name: "閻魔大王" },
    { min: 8, name: "人相の目利き" },
    { min: 6, name: "だいたい分かる人" },
    { min: 4, name: "勘で生きてる人" },
    { min: 2, name: "だまされやすい人" },
    { min: 0, name: "詐欺師のカモ" }
  ];

  var $ = function (id) { return document.getElementById(id); };
  var el = {
    counter: $("counter"), quiz: $("quiz"), result: $("result"), photo: $("photo"),
    ask: $("ask"), answer: $("answer"), judge: $("judge"), truthLabel: $("truthLabel"),
    name: $("personName"), years: $("personYears"), episode: $("personEpisode"),
    nextBtn: $("nextBtn"), score: $("score"), rate: $("rate"), rank: $("rank"),
    review: $("review"), againBtn: $("againBtn")
  };

  var people = [];
  var deck = [];
  var idx = 0;
  var log = [];
  var answered = false;

  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  function loadRecent() {
    try { return JSON.parse(localStorage.getItem(RECENT_KEY) || "[]"); } catch (e) { return []; }
  }
  function saveRecent(ids) {
    try {
      var rounds = loadRecent();
      rounds.push(ids);
      while (rounds.length > RECENT_ROUNDS) rounds.shift();
      localStorage.setItem(RECENT_KEY, JSON.stringify(rounds));
    } catch (e) { /* 保存できなくても動作に影響なし */ }
  }

  // 善人4〜6人（悪人6〜4人）になるよう選び、直近ラウンドの人物をなるべく避ける
  function buildDeck() {
    var recent = [].concat.apply([], loadRecent());
    var pick = function (type) {
      var pool = people.filter(function (p) { return p.type === type; });
      var fresh = shuffle(pool.filter(function (p) { return recent.indexOf(p.id) < 0; }));
      var old = shuffle(pool.filter(function (p) { return recent.indexOf(p.id) >= 0; }));
      return fresh.concat(old);
    };
    var nGood = 4 + Math.floor(Math.random() * 3); // 4,5,6
    var chosen = pick("good").slice(0, nGood).concat(pick("evil").slice(0, ROUND - nGood));
    return shuffle(chosen);
  }

  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function years(p) { return p.birth + "–" + p.death; }
  function typeLabel(t) { return t === "good" ? "善人" : "悪人"; }

  function preload(p) { if (p) { var im = new Image(); im.src = p.photo; } }

  function showQuestion() {
    var p = deck[idx];
    answered = false;
    el.counter.textContent = pad(idx + 1) + " / " + pad(ROUND);
    el.photo.src = p.photo;
    el.photo.alt = "この人は善人？悪人？";
    el.ask.hidden = false;
    el.answer.hidden = true;
    el.quiz.hidden = false;
    el.result.hidden = true;
    preload(deck[idx + 1]);
    window.scrollTo(0, 0);
  }

  function answer(choice) {
    if (answered) return;
    answered = true;
    var p = deck[idx];
    var ok = choice === p.type;
    log.push({ p: p, choice: choice, ok: ok });

    el.judge.textContent = ok ? "正解" : "不正解";
    el.judge.classList.toggle("is-wrong", !ok);
    el.truthLabel.textContent = typeLabel(p.type);
    el.truthLabel.classList.toggle("is-evil", p.type === "evil");
    el.name.textContent = p.name;
    el.years.textContent = years(p) + (p.nameEn ? "　" + p.nameEn : "");
    el.episode.textContent = p.episode;
    el.nextBtn.textContent = idx === ROUND - 1 ? "結果を見る" : "次へ";

    el.ask.hidden = true;
    el.answer.hidden = false;
  }

  function rankOf(score) {
    for (var i = 0; i < RANKS.length; i++) if (score >= RANKS[i].min) return RANKS[i].name;
    return RANKS[RANKS.length - 1].name;
  }

  function showResult() {
    var score = log.filter(function (r) { return r.ok; }).length;
    el.counter.textContent = pad(ROUND) + " / " + pad(ROUND);
    el.score.innerHTML = score + ' <span>/ ' + ROUND + "</span>";
    el.rate.textContent = "正答率 " + Math.round(score / ROUND * 100) + "%";
    el.rank.textContent = rankOf(score);

    el.review.innerHTML = "";
    log.forEach(function (r) {
      var li = document.createElement("li");
      var img = document.createElement("img");
      img.src = r.p.photo; img.alt = r.p.name; img.width = 44; img.height = 55; img.loading = "lazy";
      var nm = document.createElement("span");
      nm.className = "r-name";
      nm.textContent = r.p.name;
      var yr = document.createElement("span");
      yr.className = "r-years";
      yr.textContent = years(r.p);
      nm.appendChild(yr);
      var ty = document.createElement("span");
      ty.className = "r-type" + (r.p.type === "evil" ? " is-evil" : "");
      ty.textContent = typeLabel(r.p.type);
      var jd = document.createElement("span");
      jd.className = "r-judge" + (r.ok ? "" : " is-wrong");
      jd.textContent = r.ok ? "正解" : "不正解";
      li.appendChild(img); li.appendChild(nm); li.appendChild(ty); li.appendChild(jd);
      el.review.appendChild(li);
    });

    el.quiz.hidden = true;
    el.result.hidden = false;
    window.scrollTo(0, 0);
  }

  function startRound() {
    deck = buildDeck();
    saveRecent(deck.map(function (p) { return p.id; }));
    idx = 0; log = [];
    showQuestion();
  }

  Array.prototype.forEach.call(document.querySelectorAll(".btn-choice"), function (b) {
    b.addEventListener("click", function () { answer(b.getAttribute("data-answer")); });
  });
  el.nextBtn.addEventListener("click", function () {
    if (!answered) return;
    if (idx === ROUND - 1) { showResult(); return; }
    idx++;
    showQuestion();
  });
  el.againBtn.addEventListener("click", startRound);

  fetch("./data/people.json")
    .then(function (r) { if (!r.ok) throw new Error("people.json " + r.status); return r.json(); })
    .then(function (data) {
      people = data;
      startRound();
    })
    .catch(function (e) {
      el.question = document.querySelector(".question");
      if (el.question) el.question.textContent = "データを読み込めませんでした。";
      console.error(e);
    });
})();
