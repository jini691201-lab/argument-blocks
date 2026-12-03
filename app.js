// 논증 블록 쌓기 - 첫 기능 (저장 없음, 화면에서만 동작)

// 블록 이름표와 개수 한도는 common.js에 있다.

var state = {
  nickname: '',
  topic: '',
  claim: '',
  reasons: [
    { text: '', examples: [''] },
    { text: '', examples: [''] }
  ],
  // 반박은 선택 사항이라 처음에는 비어 있다. 한 쌍 = { text: 반론, answer: 답 }
  rebuttals: []
};

function el(tag, props, kids) {
  var node = document.createElement(tag);
  Object.keys(props || {}).forEach(function (k) {
    if (k === 'className') node.className = props[k];
    else if (k === 'text') node.textContent = props[k];
    else node.setAttribute(k, props[k]);
  });
  (kids || []).forEach(function (c) { node.appendChild(c); });
  return node;
}

function isBlank(s) { return s.trim() === ''; }

// 숫자 뒤 조사: 1(일) 3(삼) 은 '이', 2(이) 는 '가'. 1~3까지만 쓴다.
function subject(n) { return n === 2 ? '가' : '이'; }

// ---- 입력 화면 ----
// 칸마다 쓰는 법을 한 줄로 알려 주는 흐린 글씨(placeholder)
var HINT = {
  topic: '찬성이나 반대를 말할 수 있는 한 문장',
  claim: '내가 말하고 싶은 것을 한 문장으로',
  reason: '주장이 맞다고 말하는 까닭',
  example: '그 까닭을 보여 주는 사례나 경험',
  rebuttal: '내 주장에 대해 나올 수 있는 반대 의견',
  answer: '그 반대 의견에 대한 나의 대답'
};

function field(kind, id, label, value, multiline, onInput) {
  var input = multiline
    ? el('textarea', { id: id, rows: '3' })
    : el('input', { id: id, type: 'text' });
  if (HINT[kind]) input.setAttribute('placeholder', HINT[kind]);
  input.value = value;
  input.addEventListener('input', function () { onInput(input.value); refresh(); });
  return el('div', { className: 'block ' + kind }, [el('label', { 'for': id, text: label }), input]);
}

// 블록 이름표: 쓰는 칸과 완성 모양(compare.js도 같은 이름)이 같은 말을 쓰도록 한 곳에서 만든다.
function exampleName(i, j, count) {
  return NAME.reason + ' ' + (i + 1) + '의 ' + NAME.example + (count > 1 ? ' ' + (j + 1) : '');
}
function answerName(i) { return NAME.rebuttal + ' ' + (i + 1) + '에 대한 ' + NAME.answer; }

// 글이 있는 칸을 지울 때만 한 번 묻는다. 빈 칸은 바로 지운다.
function confirmDelete(message) { return window.confirm(message + ' 지울까요?'); }

function wa(n) { return n === 2 ? '와' : '과'; }

// 화면을 다시 그린 뒤 키보드 위치를 알맞은 칸으로 옮긴다.
function rebuild(focusId) {
  buildForm(); refresh();
  var n = focusId ? document.getElementById(focusId) : null;
  if (n) n.focus();
}

function row(cls, kids) { return el('div', { className: cls }, kids); }

function button(label, cls, handler) {
  // 더하기 단추는 점선, 지우기 단추는 붉은 글씨로 구분한다(style.css의 add, danger).
  var kind = label.indexOf('지우기') >= 0 ? ' danger' : (label.indexOf('더하기') >= 0 ? ' add' : '');
  var b = el('button', { type: 'button', className: (cls || 'small') + kind, text: label });
  b.addEventListener('click', handler);
  return b;
}

function buildForm() {
  var form = document.getElementById('form');
  form.textContent = '';

  // 논제 후보 고르기 (topics.js). 고르면 논제칸만 채우고, 그 뒤에도 직접 고칠 수 있다.
  if (typeof TOPICS !== 'undefined' && TOPICS.length > 0) {
    var pick = el('select', { id: 'topicPick' });
    pick.appendChild(el('option', { value: '', text: '직접 쓰기' }));
    TOPICS.forEach(function (t, i) { pick.appendChild(el('option', { value: String(i), text: t })); });
    pick.addEventListener('change', function () {
      if (pick.value === '') return;
      state.topic = TOPICS[Number(pick.value)];
      document.getElementById('topic').value = state.topic;
      refresh();
    });
    form.appendChild(el('div', { className: 'pick' }, [el('label', { 'for': 'topicPick', text: '논제 후보에서 고르기' }), pick]));
  }

  form.appendChild(field('topic', 'topic', NAME.topic, state.topic, false, function (v) { state.topic = v; }));
  form.appendChild(field('claim', 'claim', NAME.claim, state.claim, true, function (v) { state.claim = v; }));

  state.reasons.forEach(function (r, i) {
    var group = el('div', { className: 'reason-group' });
    group.appendChild(field('reason', 'reason-' + i, NAME.reason + ' ' + (i + 1), r.text, true, function (v) { r.text = v; }));

    r.examples.forEach(function (ex, j) {
      group.appendChild(field('example', 'example-' + i + '-' + j, exampleName(i, j, r.examples.length),
        ex, true, function (v) { r.examples[j] = v; }));
      if (r.examples.length > 1) {
        group.appendChild(row('btnrow ex', [button(NAME.reason + ' ' + (i + 1) + '의 ' + NAME.example + ' ' + (j + 1) + ' 지우기', 'small', function () {
          if (!isBlank(r.examples[j]) && !confirmDelete(exampleName(i, j, r.examples.length) + subject(j + 1) + ' 지워져요.')) return;
          r.examples.splice(j, 1); rebuild('reason-' + i);
        })]));
      }
    });

    // 예시 단추는 예시 칸과 같은 들여쓰기로, 근거를 지우는 단추는 따로 한 줄에 둔다(실수로 누르지 않게).
    if (r.examples.length < MAX_EXAMPLES) {
      group.appendChild(row('btnrow ex', [button(NAME.example + ' 더하기', 'small', function () {
        r.examples.push(''); rebuild('example-' + i + '-' + (r.examples.length - 1));
      })]));
    } else {
      group.appendChild(row('btnrow ex', [el('p', { className: 'hint', text: NAME.example + '는 ' + MAX_EXAMPLES + '개까지예요.' })]));
    }
    if (state.reasons.length > MIN_REASONS) {
      group.appendChild(row('btnrow danger-row', [button(NAME.reason + ' ' + (i + 1) + ' 지우기', 'small', function () {
        var hasText = !isBlank(r.text) || r.examples.some(function (e) { return !isBlank(e); });
        if (hasText && !confirmDelete(NAME.reason + ' ' + (i + 1) + wa(i + 1) + ' 그 ' + NAME.example + '가 지워져요.')) return;
        state.reasons.splice(i, 1); rebuild('claim');
      })]));
    }
    form.appendChild(group);
  });

  if (state.reasons.length < MAX_REASONS) {
    form.appendChild(button(NAME.reason + ' 더하기', 'small', function () {
      state.reasons.push({ text: '', examples: [''] }); rebuild('reason-' + (state.reasons.length - 1));
    }));
  } else {
    form.appendChild(el('p', { className: 'hint', text: NAME.reason + '는 ' + MAX_REASONS + '개까지예요.' }));
  }

  // 반론과 답 (선택)
  form.appendChild(el('h3', { className: 'optional', text: NAME.rebuttal + '과 ' + NAME.answer + ' (선택)' }));
  state.rebuttals.forEach(function (rb, i) {
    var group = el('div', { className: 'reason-group' });
    group.appendChild(field('rebuttal', 'rebuttal-' + i, NAME.rebuttal + ' ' + (i + 1), rb.text, true, function (v) { rb.text = v; }));
    group.appendChild(field('answer', 'answer-' + i, answerName(i), rb.answer, true, function (v) { rb.answer = v; }));
    group.appendChild(row('btnrow danger-row', [button(NAME.rebuttal + ' ' + (i + 1) + ' 지우기', 'small', function () {
      var hasText = !isBlank(rb.text) || !isBlank(rb.answer);
      if (hasText && !confirmDelete(NAME.rebuttal + ' ' + (i + 1) + wa(i + 1) + ' 그 ' + NAME.answer + '이 지워져요.')) return;
      state.rebuttals.splice(i, 1); rebuild('claim');
    })]));
    form.appendChild(group);
  });
  if (state.rebuttals.length < MAX_REBUTTALS) {
    form.appendChild(button(NAME.rebuttal + '과 ' + NAME.answer + ' 더하기', 'small', function () {
      state.rebuttals.push({ text: '', answer: '' }); rebuild('rebuttal-' + (state.rebuttals.length - 1));
    }));
  } else {
    form.appendChild(el('p', { className: 'hint', text: NAME.rebuttal + '과 ' + NAME.answer + '은 ' + MAX_REBUTTALS + '쌍까지예요.' }));
  }
}

// ---- 빈 곳 확인: 비어 있는 곳만 알린다. 내용이 좋은지는 말하지 않는다. ----
function findGaps() {
  var gaps = [];
  if (isBlank(state.topic)) gaps.push(NAME.topic + '를 아직 쓰지 않았어요.');
  if (isBlank(state.claim)) gaps.push(NAME.claim + '을 아직 쓰지 않았어요.');
  state.reasons.forEach(function (r, i) {
    var n = NAME.reason + ' ' + (i + 1);
    if (isBlank(r.text)) gaps.push(n + subject(i + 1) + ' 비어 있어요.');
    var filled = r.examples.filter(function (e) { return !isBlank(e); });
    if (filled.length === 0) {
      gaps.push(n + '에 ' + NAME.example + '가 없어요.');
    } else {
      r.examples.forEach(function (e, j) {
        if (isBlank(e)) gaps.push(n + '의 ' + NAME.example + ' ' + (j + 1) + subject(j + 1) + ' 비어 있어요.');
      });
    }
  });
  // 반박은 선택 사항: 둘 다 비어 있으면 안내하지 않고, 한쪽만 썼을 때 비어 있는 쪽을 알린다.
  state.rebuttals.forEach(function (rb, i) {
    var hasText = !isBlank(rb.text), hasAnswer = !isBlank(rb.answer);
    var n = NAME.rebuttal + ' ' + (i + 1);
    if (hasText && !hasAnswer) gaps.push(n + '에 ' + NAME.answer + '이 없어요.');
    if (!hasText && hasAnswer) gaps.push(n + subject(i + 1) + ' 비어 있어요.');
  });
  return gaps;
}

function updateChecks() {
  var box = document.getElementById('checks');
  var gaps = findGaps();
  box.textContent = '';
  // 아무것도 쓰지 않은 처음에는 꾸짖는 느낌의 경고 대신 부드러운 안내를 보여 준다.
  var untouched = !hasAnyContent();
  if (untouched) {
    box.className = 'checks neutral';
    box.appendChild(el('strong', { text: '블록을 채워 보세요.' }));
    box.appendChild(el('div', { text: '쓰는 대로 빈 곳을 알려 드릴게요.' }));
  } else if (gaps.length === 0) {
    box.className = 'checks ok';
    box.appendChild(el('strong', { text: '빈 블록이 없어요. 인쇄할 수 있어요.' }));
  } else {
    box.className = 'checks warn';
    box.appendChild(el('strong', { text: '채울 곳이 ' + gaps.length + '군데 있어요.' }));
    var ul = el('ul');
    gaps.forEach(function (g) { ul.appendChild(el('li', { text: g })); });
    box.appendChild(ul);
  }
  // 휴대폰에서 입력하는 동안에도 보이는 한 줄 요약(화면이 좁을 때만 보인다)
  var sum = document.getElementById('gapSum');
  sum.className = 'gap-sum ' + (untouched ? 'neutral' : (gaps.length === 0 ? 'ok' : 'warn'));
  sum.textContent = untouched ? '블록을 채워 보세요'
    : (gaps.length === 0 ? '빈 블록이 없어요 · 인쇄할 수 있어요' : '채울 곳 ' + gaps.length + '군데 ▸ 눌러서 보기');
}

// ---- 완성 모양: 입력한 글을 한 글자도 바꾸지 않고 보여 준다. ----
function previewBlock(kind, tag, value) {
  var body = isBlank(value)
    ? el('div', { className: 'text empty', text: '(비어 있음)' })
    : el('div', { className: 'text', text: value });
  return el('div', { className: 'block ' + kind }, [el('span', { className: 'tag', text: tag }), body]);
}

function updatePreview() {
  var p = document.getElementById('preview');
  p.textContent = '';
  p.appendChild(previewBlock('topic', NAME.topic, state.topic));
  p.appendChild(previewBlock('claim', NAME.claim, state.claim));
  state.reasons.forEach(function (r, i) {
    p.appendChild(previewBlock('reason', NAME.reason + ' ' + (i + 1), r.text));
    r.examples.forEach(function (e, j) {
      p.appendChild(previewBlock('example', exampleName(i, j, r.examples.length), e));
    });
  });
  state.rebuttals.forEach(function (rb, i) {
    p.appendChild(previewBlock('rebuttal', NAME.rebuttal + ' ' + (i + 1), rb.text));
    p.appendChild(previewBlock('answer', answerName(i), rb.answer));
  });
}

// ---- 인쇄 한 장 맞추기 ----
// A4 안쪽 폭 180mm(약 680px), 높이는 제목 자리를 뺀 약 930px로 본다.
// 글자를 16px부터 12px까지 한 단계씩 줄여 가며 한 장에 들어가는 가장 큰 크기를 고른다.
var PRINT_WIDTH_PX = 680, PRINT_HEIGHT_PX = 930;
var PRINT_SIZES = [16, 15, 14, 13, 12];

function measurePreviewHeight(sizePx) {
  var clone = document.getElementById('preview').cloneNode(true);
  clone.removeAttribute('id');
  clone.style.cssText = 'position:absolute;left:-9999px;top:0;width:' + PRINT_WIDTH_PX + 'px;font-size:' + sizePx + 'px';
  document.body.appendChild(clone);
  var h = clone.getBoundingClientRect().height;
  document.body.removeChild(clone);
  return h;
}

function fitPrint() {
  var chosen = PRINT_SIZES[PRINT_SIZES.length - 1], fits = false;
  for (var i = 0; i < PRINT_SIZES.length; i++) {
    if (measurePreviewHeight(PRINT_SIZES[i]) <= PRINT_HEIGHT_PX) { chosen = PRINT_SIZES[i]; fits = true; break; }
  }
  document.documentElement.style.setProperty('--print-fs', chosen + 'px');
  var note = document.getElementById('printNote');
  if (!fits) {
    note.className = 'print-note over';
    note.textContent = '글이 길어서 A4 한 장을 넘어요. 글자를 가장 작게(' + chosen + 'px) 줄여도 들어가지 않으니 글을 조금 줄여 주세요.';
  } else if (chosen < PRINT_SIZES[0]) {
    note.className = 'print-note';
    note.textContent = '글이 길어서 인쇄할 때 글자를 ' + chosen + 'px로 줄여요.';
  } else {
    note.className = 'print-note';
    note.textContent = '';
  }
}

function refresh() { updateChecks(); updatePreview(); fitPrint(); }

window.addEventListener('beforeprint', fitPrint);
document.getElementById('printBtn').addEventListener('click', function () { fitPrint(); window.print(); });

// ---- 파일로 주고받기 (서버 없이 내 컴퓨터의 파일로만) ----
function shareMessage(text, isError) {
  var m = document.getElementById('shareMsg');
  m.textContent = text;
  m.className = 'share-msg' + (isError ? ' over' : '');
}

function buildExport() {
  return JSON.stringify({
    format: FILE_FORMAT,
    version: FILE_VERSION,
    nickname: state.nickname,
    topic: state.topic,
    claim: state.claim,
    reasons: state.reasons,
    rebuttals: state.rebuttals
  }, null, 2);
}

function exportFileName() {
  // 파일 이름에 쓸 수 없는 글자와 공백을 정리한다. 비면 '무명'.
  var safe = state.nickname.replace(/[\\\/:*?"<>|\s]+/g, '_').replace(/^_+|_+$/g, '');
  return '논증뼈대_' + (safe || '무명') + '.json';
}

function hasAnyContent() {
  if (!isBlank(state.topic) || !isBlank(state.claim)) return true;
  var anyReason = state.reasons.some(function (r) {
    return !isBlank(r.text) || r.examples.some(function (e) { return !isBlank(e); });
  });
  var anyRebuttal = state.rebuttals.some(function (b) { return !isBlank(b.text) || !isBlank(b.answer); });
  return anyReason || anyRebuttal;
}

document.getElementById('nickname').addEventListener('input', function (e) { state.nickname = e.target.value; });

document.getElementById('exportBtn').addEventListener('click', function () {
  var blob = new Blob([buildExport()], { type: 'application/json' });
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = exportFileName();
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  shareMessage('"' + exportFileName() + '" 파일을 내려받았어요.', false);
});

document.getElementById('importFile').addEventListener('change', function (e) {
  var input = e.target;
  var file = input.files && input.files[0];
  if (!file) return;
  if (file.size > MAX_FILE_BYTES) {
    shareMessage('파일이 너무 커요. 논증 블록 파일이 맞는지 확인해 주세요.', true);
    input.value = '';
    return;
  }
  var reader = new FileReader();
  reader.onload = function () {
    var result = parseSkeleton(String(reader.result));
    if (result.error) {
      shareMessage(result.error + ' 지금 쓴 내용은 그대로예요.', true);
    } else if (hasAnyContent() && !window.confirm('지금 쓴 내용이 사라지고 파일 내용으로 바뀌어요. 불러올까요?')) {
      shareMessage('불러오지 않았어요. 지금 쓴 내용은 그대로예요.', false);
    } else {
      var d = result.data;
      state.nickname = d.nickname; state.topic = d.topic; state.claim = d.claim;
      state.reasons = d.reasons; state.rebuttals = d.rebuttals;
      document.getElementById('nickname').value = d.nickname;
      buildForm(); refresh();
      shareMessage('"' + file.name + '" 파일을 불러왔어요.' + (result.warn ? ' ' + result.warn : ''), !!result.warn);
    }
    input.value = '';
  };
  reader.onerror = function () { shareMessage('파일을 읽지 못했어요.', true); input.value = ''; };
  reader.readAsText(file);
});

buildForm();
refresh();
