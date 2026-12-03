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
function field(kind, id, label, value, multiline, onInput) {
  var input = multiline
    ? el('textarea', { id: id, rows: '3' })
    : el('input', { id: id, type: 'text' });
  input.value = value;
  input.addEventListener('input', function () { onInput(input.value); refresh(); });
  return el('div', { className: 'block ' + kind }, [el('label', { 'for': id, text: label }), input]);
}

function button(label, cls, handler) {
  var b = el('button', { type: 'button', className: cls || 'small', text: label });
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
      group.appendChild(field('example', 'example-' + i + '-' + j,
        NAME.reason + ' ' + (i + 1) + '의 ' + NAME.example + (r.examples.length > 1 ? ' ' + (j + 1) : ''),
        ex, true, function (v) { r.examples[j] = v; }));
      if (r.examples.length > 1) {
        group.appendChild(button(NAME.example + ' ' + (j + 1) + ' 지우기', 'small', function () {
          r.examples.splice(j, 1); buildForm(); refresh();
        }));
      }
    });

    if (r.examples.length < MAX_EXAMPLES) {
      group.appendChild(button(NAME.example + ' 더하기', 'small', function () {
        r.examples.push(''); buildForm(); refresh();
      }));
    }
    if (state.reasons.length > MIN_REASONS) {
      group.appendChild(button(NAME.reason + ' ' + (i + 1) + ' 지우기', 'small', function () {
        state.reasons.splice(i, 1); buildForm(); refresh();
      }));
    }
    form.appendChild(group);
  });

  if (state.reasons.length < MAX_REASONS) {
    form.appendChild(button(NAME.reason + ' 더하기', 'small', function () {
      state.reasons.push({ text: '', examples: [''] }); buildForm(); refresh();
    }));
  }

  // 반론과 답 (선택)
  form.appendChild(el('h3', { className: 'optional', text: NAME.rebuttal + '과 ' + NAME.answer + ' (선택)' }));
  state.rebuttals.forEach(function (rb, i) {
    var group = el('div', { className: 'reason-group' });
    group.appendChild(field('rebuttal', 'rebuttal-' + i, NAME.rebuttal + ' ' + (i + 1), rb.text, true, function (v) { rb.text = v; }));
    group.appendChild(field('answer', 'answer-' + i, NAME.rebuttal + ' ' + (i + 1) + '에 대한 ' + NAME.answer, rb.answer, true, function (v) { rb.answer = v; }));
    group.appendChild(button(NAME.rebuttal + ' ' + (i + 1) + ' 지우기', 'small', function () {
      state.rebuttals.splice(i, 1); buildForm(); refresh();
    }));
    form.appendChild(group);
  });
  if (state.rebuttals.length < MAX_REBUTTALS) {
    form.appendChild(button(NAME.rebuttal + '과 ' + NAME.answer + ' 더하기', 'small', function () {
      state.rebuttals.push({ text: '', answer: '' }); buildForm(); refresh();
    }));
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
  if (gaps.length === 0) {
    box.className = 'checks ok';
    box.appendChild(el('strong', { text: '빈 블록이 없어요. 인쇄할 수 있어요.' }));
  } else {
    box.className = 'checks warn';
    box.appendChild(el('strong', { text: '채울 곳이 ' + gaps.length + '군데 있어요.' }));
    var ul = el('ul');
    gaps.forEach(function (g) { ul.appendChild(el('li', { text: g })); });
    box.appendChild(ul);
  }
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
      p.appendChild(previewBlock('example',
        NAME.example + (r.examples.length > 1 ? ' ' + (i + 1) + '-' + (j + 1) : ' ' + (i + 1)), e));
    });
  });
  state.rebuttals.forEach(function (rb, i) {
    p.appendChild(previewBlock('rebuttal', NAME.rebuttal + ' ' + (i + 1), rb.text));
    p.appendChild(previewBlock('answer', NAME.answer + ' ' + (i + 1), rb.answer));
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
