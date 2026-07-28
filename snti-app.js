(function () {
  'use strict';

  var DIM_ORDER = ['E', 'B', 'S', 'P'];
  var TIE_PREF = { E: 4, B: 3, S: 2, P: 1 };

  function sortDimsDesc(scores) {
    return DIM_ORDER.map(function (d) {
      return { d: d, v: scores[d] };
    }).sort(function (a, b) {
      if (b.v !== a.v) return b.v - a.v;
      return TIE_PREF[b.d] - TIE_PREF[a.d];
    });
  }

  /** 仅当某维「严格唯一」为全场最低分时成立（用于作死判定，避免并列最低误算成 S） */
  function isUniqueMinDim(scores, dim) {
    var m = Math.min.apply(null, DIM_ORDER.map(function (d) { return scores[d]; }));
    var cand = DIM_ORDER.filter(function (d) { return scores[d] === m; });
    return cand.length === 1 && cand[0] === dim;
  }

  /**
   * 四维总分各 0–24；先判「佛系」低方差，再按主维+次高分到 12 人格（可运营改规则）。
   * 作死：须 S 为严格唯一最低维且 E 比 S 至少高 2 分，略压低误触率。
   */
  function computeCaptainId(scores) {
    var vals = DIM_ORDER.map(function (d) { return scores[d]; });
    var maxV = Math.max.apply(null, vals);
    var minV = Math.min.apply(null, vals);
    if (maxV - minV <= 2) return 'c05_chill';

    var sorted = sortDimsDesc(scores);
    var primary = sorted[0].d;
    var second = sorted[1].d;

    if (primary === 'E') {
      if (isUniqueMinDim(scores, 'S') && scores.E - scores.S >= 2) return 'c08_thrill';
      if (second === 'P') return 'c06_collector';
      return 'c01_abyss';
    }
    if (primary === 'B') {
      if (second === 'P') return 'c02_blueprint';
      if (second === 'S') return 'c10_hoarder';
      return 'c03_architect';
    }
    if (primary === 'S') {
      if (second === 'B') return 'c04_survival';
      if (second === 'E') return 'c09_lost';
      if (second === 'P') return 'c12_navigator';
      return 'c04_survival';
    }
    if (primary === 'P') {
      if (second === 'E') return 'c11_meme';
      if (second === 'B') return 'c02_blueprint';
      if (second === 'S') return 'c07_story';
      return 'c12_navigator';
    }
    return 'c05_chill';
  }

  function scoreFromAnswers(answers) {
    var scores = { E: 0, B: 0, S: 0, P: 0 };
    SNTI_QUESTIONS.forEach(function (q) {
      var idx = answers[q.id];
      if (idx === undefined || idx === null) return;
      var opt = q.options[idx];
      if (opt && opt.dim) scores[opt.dim]++;
    });
    return scores;
  }

  function setPosterImage(img, posterBox, captainId) {
    var base = './assets/captains/' + captainId;
    var step = 0;
    function fail() {
      img.removeAttribute('src');
      img.alt = '';
      posterBox.classList.add('no-image');
    }
    img.onload = function () {
      posterBox.classList.remove('no-image');
      img.alt = SNTI_CAPTAINS[captainId] ? SNTI_CAPTAINS[captainId].title : '';
    };
    img.onerror = function () {
      step++;
      if (step === 1) {
        img.src = base + '.webp';
        return;
      }
      fail();
    };
    posterBox.classList.add('no-image');
    img.src = base + '.png';
  }

  function tryBlzxLogo(img, basePath) {
    if (!img) return;
    var step = 0;
    img.onload = function () { img.classList.add('visible'); };
    img.onerror = function () {
      step++;
      if (step === 1) {
        img.src = basePath + '.webp';
        return;
      }
      img.removeAttribute('src');
    };
    img.src = basePath + '.png';
  }

  function tryBlzxAssets() {
    tryBlzxLogo(document.getElementById('blzxLogo'), './assets/blzx/logo');
    tryBlzxLogo(document.getElementById('blzxSubLogo'), './assets/blzx/sub-logo');

    var bgLayer = document.querySelector('.bg-layer');
    if (!bgLayer) return;
    var candidates = [
      './assets/blzx/hero-bg.jpg',
      './assets/blzx/hero-bg.png',
      './assets/blzx/hero-bg.webp'
    ];
    var ci = 0;
    function tryNextBg() {
      if (ci >= candidates.length) return;
      var src = candidates[ci++];
      var img = new Image();
      img.onload = function () {
        document.body.classList.add('has-hero-bg');
        bgLayer.style.setProperty('--hero-bg', 'url("' + src + '")');
      };
      img.onerror = function () { tryNextBg(); };
      img.src = src;
    }
    tryNextBg();
  }

  /** 对 [0,1,2] 洗牌，用于每题选项展示顺序（计分仍用原始下标对应题库 dim） */
  function shuffleIndices3() {
    var arr = [0, 1, 2];
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = arr[i];
      arr[i] = arr[j];
      arr[j] = t;
    }
    return arr;
  }

  var state = {
    index: 0,
    answers: {},
    /** 每题 qid -> [0,1,2] 的排列：展示顺序；值为原始选项下标 */
    optionOrder: {}
  };

  function $(id) { return document.getElementById(id); }

  function showScreen(name) {
    ['screen-intro', 'screen-quiz', 'screen-result'].forEach(function (id) {
      var el = $(id);
      if (el) el.classList.toggle('active', id === 'screen-' + name);
    });
    window.scrollTo(0, 0);
  }

  function renderQuiz() {
    var q = SNTI_QUESTIONS[state.index];
    var total = SNTI_QUESTIONS.length;
    $('quizSection').textContent = q.section + ' · 第 ' + (state.index + 1) + ' / ' + total + ' 题';
    $('quizQuestion').textContent = q.text;

    var done = 0;
    SNTI_QUESTIONS.forEach(function (qq) {
      if (state.answers[qq.id] !== undefined) done++;
    });
    $('quizProgress').style.width = (done / total) * 100 + '%';
    $('quizProgressText').textContent = '已答 ' + done + ' / ' + total + ' 题';

    var wrap = $('quizOptions');
    wrap.innerHTML = '';
    var order = state.optionOrder[q.id];
    if (!order || order.length !== 3) order = [0, 1, 2];
    order.forEach(function (origIdx, displayIdx) {
      var opt = q.options[origIdx];
      var codeLetter = ['A', 'B', 'C'][displayIdx];
      var lab = document.createElement('label');
      lab.className = 'opt' + (state.answers[q.id] === origIdx ? ' selected' : '');
      lab.innerHTML =
        '<input type="radio" name="' + q.id + '" value="' + origIdx + '"' +
        (state.answers[q.id] === origIdx ? ' checked' : '') + ' />' +
        '<span class="opt-code">' + codeLetter + '</span>' +
        '<span>' + opt.label + '</span>';
      var input = lab.querySelector('input');
      input.addEventListener('change', function () {
        state.answers[q.id] = origIdx;
        renderQuiz();
        if (state.index < total - 1) {
          setTimeout(function () {
            state.index++;
            renderQuiz();
          }, 180);
        }
      });
      wrap.appendChild(lab);
    });

    $('btnPrev').disabled = state.index === 0;
    var last = state.index === total - 1;
    $('btnNext').textContent = last ? '查看结果' : '下一题';
    $('btnNext').disabled = state.answers[q.id] === undefined;
  }

  function renderResult() {
    var scores = scoreFromAnswers(state.answers);
    var id = computeCaptainId(scores);
    var cap = SNTI_CAPTAINS[id];

    $('resultKicker').textContent = '你的船长人格';
    $('resultTitle').textContent = cap.title;
    $('resultTags').textContent = cap.tags;
    $('resultQuote').textContent = '「' + cap.quote + '」';
    $('resultDesc').textContent = cap.desc;

    var maxScore = Math.max.apply(null, DIM_ORDER.map(function (d) { return scores[d]; }));
    var dimRows = $('dimRows');
    dimRows.innerHTML = '';
    DIM_ORDER.forEach(function (d) {
      var v = scores[d];
      var intro = (typeof SNTI_DIM_INTRO !== 'undefined' && SNTI_DIM_INTRO[d]) ? SNTI_DIM_INTRO[d] : '';
      var card = document.createElement('div');
      card.className = 'dim-card';
      card.innerHTML =
        '<div class="dim-card-head">' +
        '<span class="dim-name">' + SNTI_DIM_LABELS[d] + '</span>' +
        '<span class="dim-score">' + v + ' 分</span>' +
        '</div>' +
        '<div class="bar"><span style="width:' + (maxScore ? (v / maxScore) * 100 : 0) + '%"></span></div>' +
        '<p class="dim-intro">' + intro + '</p>';
      dimRows.appendChild(card);
    });

    setPosterImage($('posterImage'), $('posterBox'), id);
    showScreen('result');
  }

  function copySummary() {
    var scores = scoreFromAnswers(state.answers);
    var id = computeCaptainId(scores);
    var cap = SNTI_CAPTAINS[id];
    var lines = [
      '【SNTI 深海船长人格检定】',
      cap.title,
      cap.tags,
      cap.quote,
      '四维：E' + scores.E + ' B' + scores.B + ' S' + scores.S + ' P' + scores.P,
      '作者 @Dee · 协作 @雷顿 · V1.0'
    ];
    var text = lines.join('\n');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(showToast).catch(fallbackCopy);
    } else {
      fallbackCopy();
    }

    function fallbackCopy() {
      var ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        showToast();
      } catch (e) {}
      document.body.removeChild(ta);
    }

    function showToast() {
      var t = $('copyToast');
      t.classList.add('show');
      setTimeout(function () { t.classList.remove('show'); }, 2000);
    }
  }

  function startQuiz() {
    state.index = 0;
    state.answers = {};
    state.optionOrder = {};
    SNTI_QUESTIONS.forEach(function (qq) {
      state.optionOrder[qq.id] = shuffleIndices3();
    });
    showScreen('quiz');
    renderQuiz();
  }

  $('btnStart').addEventListener('click', startQuiz);
  $('btnPrev').addEventListener('click', function () {
    if (state.index > 0) {
      state.index--;
      renderQuiz();
    }
  });
  $('btnNext').addEventListener('click', function () {
    var q = SNTI_QUESTIONS[state.index];
    if (state.answers[q.id] === undefined) return;
    if (state.index < SNTI_QUESTIONS.length - 1) {
      state.index++;
      renderQuiz();
    } else {
      renderResult();
    }
  });
  $('btnAgain').addEventListener('click', startQuiz);
  $('btnHome').addEventListener('click', function () {
    showScreen('intro');
  });
  $('btnCopy').addEventListener('click', copySummary);

  tryBlzxAssets();
})();
