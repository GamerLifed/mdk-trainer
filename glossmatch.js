/* Поиск терминов словаря в тексте. Общий для приложения и скриптов tools/. */
function makeGlossMatcher(entries) {
  var list = [];
  entries.forEach(function (e, idx) {
    e.s.forEach(function (stem) { list.push({ stem: stem, idx: idx }); });
  });
  // длинные основы раньше — «газовая гангрена» важнее «гангрена», «тромбофлеб» важнее «тромб»
  list.sort(function (a, b) { return b.stem.length - a.stem.length; });
  var L = 'а-яёa-z';
  var groups = list.map(function (x) {
    var words = x.stem.split(' ').map(function (w) { return w.replace(/е/g, '[её]').replace(/-/g, '\\-'); });
    return '(' + words.join('[' + L + ']*[\\s\\-]+') + '[' + L + ']*)';
  });
  var re = new RegExp('(^|[^' + L + '])(?:' + groups.join('|') + ')', 'gi');
  return function (text) {
    // → [{start, end, idx}] без пересечений
    var out = [], m;
    re.lastIndex = 0;
    while ((m = re.exec(text))) {
      for (var g = 2; g < m.length; g++) {
        if (m[g] !== undefined) {
          var start = m.index + m[1].length;
          out.push({ start: start, end: start + m[g].length, idx: list[g - 2].idx });
          break;
        }
      }
      if (re.lastIndex === m.index) re.lastIndex++;
    }
    return out;
  };
}
if (typeof module !== 'undefined') module.exports = makeGlossMatcher;
