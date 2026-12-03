// 뼈대 파일 여러 개를 나란히 보여 준다. 읽기만 하며, 앱이 평가하거나 순위를 매기지 않는다.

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

function block(kind, tag, value) {
  var body = isBlank(value)
    ? el('div', { className: 'text empty', text: '(비어 있음)' })
    : el('div', { className: 'text', text: value });
  return el('div', { className: 'block ' + kind }, [el('span', { className: 'tag', text: tag }), body]);
}

function column(d, fileName) {
  var col = el('section', { className: 'col preview' });
  col.appendChild(el('h3', { text: d.nickname === '' ? '닉네임 없음' : d.nickname }));
  col.appendChild(el('p', { className: 'fname', text: fileName }));
  col.appendChild(block('topic', NAME.topic, d.topic));
  col.appendChild(block('claim', NAME.claim, d.claim));
  d.reasons.forEach(function (r, i) {
    col.appendChild(block('reason', NAME.reason + ' ' + (i + 1), r.text));
    r.examples.forEach(function (e, j) {
      // 이름은 쓰기 화면의 완성 모양과 같다(app.js exampleName)
      col.appendChild(block('example',
        NAME.reason + ' ' + (i + 1) + '의 ' + NAME.example + (r.examples.length > 1 ? ' ' + (j + 1) : ''), e));
    });
  });
  d.rebuttals.forEach(function (rb, i) {
    col.appendChild(block('rebuttal', NAME.rebuttal + ' ' + (i + 1), rb.text));
    col.appendChild(block('answer', NAME.rebuttal + ' ' + (i + 1) + '에 대한 ' + NAME.answer, rb.answer));
  });
  return col;
}

function readText(file) {
  return new Promise(function (resolve, reject) {
    var reader = new FileReader();
    reader.onload = function () { resolve(String(reader.result)); };
    reader.onerror = function () { reject(new Error('파일을 읽지 못했어요.')); };
    reader.readAsText(file);
  });
}

document.getElementById('files').addEventListener('change', function (e) {
  var input = e.target;
  var files = Array.prototype.slice.call(input.files || []);
  var cols = document.getElementById('cols');
  var msg = document.getElementById('msg');
  cols.textContent = '';
  msg.textContent = '';
  msg.className = 'share-msg';
  if (files.length === 0) return;

  var problems = [];
  var shown = 0;
  var chain = Promise.resolve();
  // 고른 순서대로 한 파일씩 읽어 보여 준다. 잘못된 파일은 건너뛰고 이유를 알린다.
  files.forEach(function (file) {
    chain = chain.then(function () {
      if (file.size > MAX_FILE_BYTES) { problems.push(file.name + ': 파일이 너무 커요.'); return; }
      return readText(file).then(function (text) {
        var result = parseSkeleton(text);
        if (result.error) { problems.push(file.name + ': ' + result.error); return; }
        if (result.warn) problems.push(file.name + ': ' + result.warn);
        cols.appendChild(column(result.data, file.name));
        shown++;
      }, function (err) { problems.push(file.name + ': ' + err.message); });
    });
  });
  chain.then(function () {
    var text = shown === 0 ? '보여 줄 수 있는 파일이 없어요.' : shown + '개 파일을 보여 줘요.';
    if (shown === 0) cols.appendChild(el('p', { className: 'empty-guide', text: '파일을 다시 골라 주세요.' }));
    if (problems.length > 0) {
      msg.className = 'share-msg over';
      text += ' 확인할 것: ' + problems.join(' / ');
    }
    msg.textContent = text;
    input.value = '';
  });
});
