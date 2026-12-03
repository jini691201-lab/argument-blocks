// 공통 코드: 블록 이름, 개수 한도, 뼈대 파일 검사. index.html과 compare.html이 함께 쓴다.

// 블록 이름표. 교과서 용어가 다르면 여기만 고친다.
var NAME = { topic: '논제', claim: '주장', reason: '근거', example: '예시', rebuttal: '반론', answer: '답' };

var MIN_REASONS = 2, MAX_REASONS = 3, MAX_EXAMPLES = 3, MAX_REBUTTALS = 2;

// 뼈대 파일 형식
var FILE_FORMAT = '논증블록', FILE_VERSION = 1;
var MAX_FILE_BYTES = 200 * 1024;
var MAX_NICK = 20;

function asText(v) { return typeof v === 'string' ? v : ''; }

// 파일 글자를 검사해 뼈대로 바꾼다. 성공하면 { data }, 실패하면 { error }.
// 칸 수가 한도를 넘으면 한도까지만 쓰고 warn에 알린다. 글자는 손대지 않는다.
function parseSkeleton(text) {
  var obj;
  try { obj = JSON.parse(text); } catch (e) { return { error: '글자를 읽을 수 없는 파일이에요.' }; }
  if (!obj || typeof obj !== 'object' || obj.format !== FILE_FORMAT) return { error: '논증 블록 파일이 아니에요.' };
  if (obj.version !== FILE_VERSION) return { error: '지원하지 않는 파일 버전이에요.' };
  if (!Array.isArray(obj.reasons)) return { error: '근거 목록이 없는 파일이에요.' };

  var cut = false;
  if (obj.reasons.length > MAX_REASONS) cut = true;
  var reasons = obj.reasons.slice(0, MAX_REASONS).map(function (r) {
    var ex = Array.isArray(r && r.examples) ? r.examples : [];
    if (ex.length > MAX_EXAMPLES) cut = true;
    var examples = ex.slice(0, MAX_EXAMPLES).map(asText);
    if (examples.length === 0) examples.push('');
    return { text: asText(r && r.text), examples: examples };
  });
  while (reasons.length < MIN_REASONS) reasons.push({ text: '', examples: [''] });

  var rb = Array.isArray(obj.rebuttals) ? obj.rebuttals : [];
  if (rb.length > MAX_REBUTTALS) cut = true;
  var rebuttals = rb.slice(0, MAX_REBUTTALS).map(function (b) {
    return { text: asText(b && b.text), answer: asText(b && b.answer) };
  });

  return {
    data: {
      nickname: asText(obj.nickname).slice(0, MAX_NICK),
      topic: asText(obj.topic),
      claim: asText(obj.claim),
      reasons: reasons,
      rebuttals: rebuttals
    },
    warn: cut ? '칸이 너무 많아서 한도까지만 가져왔어요.' : ''
  };
}
