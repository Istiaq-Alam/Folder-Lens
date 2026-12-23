/* PHP visualizer module: zero-dependency parser + Block View, Class Map, Data Flow. */
(function () {
  'use strict';
  var TONES = { blue: '#3b82f6', purple: '#a855f7', amber: '#f59e0b', green: '#22c55e', cyan: '#06b6d4', teal: '#14b8a6', red: '#ef4444', violet: '#8b5cf6', slate: '#64748b', pink: '#ec4899' };
  var ui = { tab: 'block', fileKey: '', umlAll: false, flowIndex: 0, uml: { x: 0, y: 0, k: 1, fitted: false }, flow: { x: 0, y: 0, k: 1, fitted: false } };
  var CURRENT = null, ATTACHED = false, PROJECT_CACHE = null;

  function esc(v) { return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
  function trimStr(v) { return String(v == null ? '' : v).trim(); }
  function shorten(v, n) { var s = String(v == null ? '' : v).replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; }
  function pidg(s) { return trimStr(String(s || '').replace(/\s+/g, ' ')); }
  function lineStartsOf(text) { var a = [0]; for (var i = 0; i < text.length; i++) if (text.charCodeAt(i) === 10) a.push(i + 1); return a; }
  function lineOf(starts, idx) {
    if (idx < 0) return 1;
    var lo = 0, hi = starts.length - 1;
    while (lo < hi) { var mid = (lo + hi + 1) >> 1; if (starts[mid] <= idx) lo = mid; else hi = mid - 1; }
    return lo + 1;
  }
  function splitTop(input, delim) {
    var out = [], depth = 0, quote = null, cur = '';
    for (var i = 0; i < input.length; i++) {
      var c = input.charAt(i);
      if (quote) {
        cur += c;
        if (c === '\\') { if (i + 1 < input.length) { cur += input.charAt(++i); } continue; }
        if (c === quote) quote = null;
        continue;
      }
      if (c === "'" || c === '"' || c === '`') { quote = c; cur += c; continue; }
      if (c === '(' || c === '[' || c === '{') depth++;
      else if (c === ')' || c === ']' || c === '}') depth = Math.max(0, depth - 1);
      if (c === delim && depth === 0) { out.push(cur); cur = ''; continue; }
      cur += c;
    }
    out.push(cur);
    return out;
  }
  function findMatching(masked, openIdx, openCh, closeCh, limit) {
    var lim = limit == null ? masked.length : limit, depth = 0;
    for (var i = openIdx; i < lim; i++) {
      var c = masked.charAt(i);
      if (c === openCh) depth++;
      else if (c === closeCh) { depth--; if (depth === 0) return i; }
    }
    return -1;
  }
  function findBracketEnd(masked, openIdx, limit) {
    var lim = limit == null ? masked.length : limit, depth = 0;
    for (var i = openIdx; i < lim; i++) {
      var c = masked.charAt(i);
      if (c === '[') depth++;
      else if (c === ']') { depth--; if (depth === 0) return i; }
    }
    return -1;
  }
  function findStatementEnd(masked, from, limit) {
    var round = 0, square = 0, curly = 0;
    for (var i = from; i < limit; i++) {
      var c = masked.charAt(i);
      if (c === '(') round++;
      else if (c === ')') round = Math.max(0, round - 1);
      else if (c === '[') square++;
      else if (c === ']') square = Math.max(0, square - 1);
      else if (c === '{') curly++;
      else if (c === '}') { if (round === 0 && square === 0 && curly === 0) return i; curly = Math.max(0, curly - 1); }
      else if (c === ';' && round === 0 && square === 0 && curly === 0) return i;
    }
    return limit;
  }

  // Masks comments, strings, heredoc/nowdoc and inline HTML; keeps exact length/newlines.
  function maskPhp(text) {
    var n = text.length, masked = text.split(''), clean = text.split('');
    var starts = lineStartsOf(text), htmlBlocks = [];
    function blank(arr, a, b) { for (var k = a; k < b; k++) { var c = arr[k]; if (c !== '\n' && c !== '\r') arr[k] = ' '; } }
    function both(a, b) { blank(masked, a, b); blank(clean, a, b); }
    function pushHtml(a, b) {
      var seg = text.slice(a, b);
      if (!seg.trim()) return;
      htmlBlocks.push({ startLine: lineOf(starts, a), endLine: lineOf(starts, Math.max(a, b - 1)), preview: shorten(seg, 120) });
    }
    var i = 0, state = 'html', htmlStart = 0;
    while (i < n) {
      if (state === 'html') {
        var open = text.indexOf('<?', i);
        if (open === -1) { pushHtml(htmlStart, n); both(htmlStart, n); break; }
        if (/^<\?xml/i.test(text.slice(open, open + 5))) { i = open + 2; continue; }
        if (open > i) { pushHtml(htmlStart, open); both(i, open); }
        var tagLen = /^<\?php\b/i.test(text.slice(open, open + 6)) ? 5 : text.slice(open, open + 3) === '<?=' ? 3 : 2;
        both(open, open + tagLen);
        i = open + tagLen; state = 'php'; continue;
      }
      var ch = text.charAt(i);
      if (ch === '?' && text.charAt(i + 1) === '>') { both(i, i + 2); i += 2; state = 'html'; htmlStart = i; continue; }
      if (ch === '/' && text.charAt(i + 1) === '/') { var a1 = text.indexOf('\n', i); var b1 = a1 === -1 ? n : a1; both(i, b1); i = b1; continue; }
      if (ch === '#' && text.charAt(i + 1) !== '[') { var a2 = text.indexOf('\n', i); var b2 = a2 === -1 ? n : a2; both(i, b2); i = b2; continue; }
      if (ch === '/' && text.charAt(i + 1) === '*') { var a3 = text.indexOf('*/', i + 2); var b3 = a3 === -1 ? n : a3 + 2; both(i, b3); i = b3; continue; }
      if (ch === "'" || ch === '"' || ch === '`') {
        var j = i + 1;
        while (j < n) { var sc = text.charAt(j); if (sc === '\\') { j += 2; continue; } if (sc === ch) { j++; break; } j++; }
        blank(masked, i, Math.min(j, n)); i = Math.min(j, n); continue;
      }
      if (ch === '<' && text.slice(i, i + 3) === '<<<') {
        var nl = text.indexOf('\n', i);
        var hm = /^<<<[ \t]*(['"]?)([A-Za-z_][A-Za-z0-9_]*)\1/.exec(text.slice(i, nl === -1 ? n : nl));
        if (hm) {
          var id = hm[2], pos = nl === -1 ? n : nl + 1, end = n;
          while (pos < n) {
            var le = text.indexOf('\n', pos); if (le === -1) le = n;
            if (new RegExp('^[ \\t]*' + id + '[ \\t]*[;,\\)\\]\\.]?[ \\t]*\\r?$').test(text.slice(pos, le))) { end = le; break; }
            pos = le + 1;
          }
          var hEnd = Math.min(n, end + 1); both(i, hEnd); i = hEnd; continue;
        }
      }
      i++;
    }
    return { masked: masked.join(''), clean: clean.join(''), htmlBlocks: htmlBlocks, starts: starts };
  }
  function buildDepth(masked) {
    var d = new Int32Array(masked.length + 1), cur = 0;
    for (var i = 0; i < masked.length; i++) {
      d[i] = cur;
      var c = masked.charAt(i);
      if (c === '{') cur++; else if (c === '}') cur = Math.max(0, cur - 1);
    }
    d[masked.length] = cur;
    return d;
  }

  function parseParams(paramStr) {
    var out = [];
    splitTop(String(paramStr || ''), ',').forEach(function (part) {
      var s = trimStr(part);
      if (!s) return;
      while (/^#\[/.test(s)) { var e = s.indexOf(']'); if (e === -1) break; s = trimStr(s.slice(e + 1)); }
      var depth = 0, quote = null, eq = -1;
      for (var i = 0; i < s.length; i++) {
        var c = s.charAt(i);
        if (quote) { if (c === '\\') { i++; continue; } if (c === quote) quote = null; continue; }
        if (c === "'" || c === '"' || c === '`') { quote = c; continue; }
        if ('([{'.indexOf(c) >= 0) depth++; else if (')]}'.indexOf(c) >= 0) depth = Math.max(0, depth - 1);
        else if (c === '=' && depth === 0 && s.charAt(i + 1) !== '>' && '=!<>'.indexOf(s.charAt(i - 1)) === -1) { eq = i; break; }
      }
      var left = eq >= 0 ? s.slice(0, eq) : s, def = eq >= 0 ? trimStr(s.slice(eq + 1)) : '';
      var nm = /\$(\w+)/.exec(left); if (!nm) return;
      var before = left.slice(0, nm.index), vis = /\b(public|protected|private)\b/.exec(before);
      var readability = /\breadonly\b/.test(before);
      var type = before.replace(/\b(public|protected|private|readonly|static)\b/g, ' ').replace(/[&\s]+/g, ' ').replace(/\.\.\./g, ' ').trim();
      out.push({ name: nm[1], type: type, default: shorten(def, 30), promoted: !!(vis || readability), visibility: vis ? vis[1] : 'public', readonly: readability, variadic: /\.\.\.\s*$/.test(before) });
    });
    return out;
  }
  function parseStringArray(def) { var out = [], re = /(['"])((?:\\.|(?!\1)[^\\])*?)\1/g, m; while ((m = re.exec(String(def || '')))) out.push(m[2]); return out; }
  function parseCasts(def) {
    var out = {}, re = /(['"])([\w.]+)\1\s*=>\s*(?:\\?([A-Za-z][\w\\]*)::class|(['"])([^'"]*)\4)/g, m;
    while ((m = re.exec(String(def || '')))) out[m[2]] = m[3] || m[5];
    return out;
  }
  function classifyReturn(expr) {
    var e = String(expr || '');
    if (/response\s*\(\s*\)\s*-?>\s*json/.test(e)) return 'JSON Response';
    if (/\bview\s*\(|View::make/.test(e)) return 'Blade View';
    if (/\bredirect\s*\(|Redirect::/.test(e)) return 'Redirect';
    if (/Resource|toResource|::collection/.test(e)) return 'API Resource';
    return 'Return';
  }
  function countMatchArms(masked, idx) {
    var j = idx + 5;
    while (j < masked.length && /\s/.test(masked.charAt(j))) j++;
    if (masked.charAt(j) !== '(') return 0;
    var pc = findMatching(masked, j, '(', ')'); if (pc === -1) return 0;
    j = pc + 1; while (j < masked.length && /\s/.test(masked.charAt(j))) j++;
    if (masked.charAt(j) !== '{') return 0;
    var bc = findMatching(masked, j, '{', '}'); if (bc === -1) return 0;
    var inner = masked.slice(j + 1, bc); if (!inner.trim()) return 0;
    var depth = 0, arms = 1;
    for (var k = 0; k < inner.length; k++) {
      var c = inner.charAt(k);
      if (c === '(' || c === '[' || c === '{') depth++; else if (c === ')' || c === ']' || c === '}') depth = Math.max(0, depth - 1);
      else if (c === ',' && depth === 0) arms++;
    }
    return arms;
  }
  function countComplexity(b) {
    b = String(b || '');
    var n = 1;
    function c(re) { var m = b.match(re); return m ? m.length : 0; }
    n += c(/\bif\b/g) + c(/\belseif\b/g) + c(/\bcase\b/g) + c(/\bfor\b/g) + c(/\bforeach\b/g) + c(/\bwhile\b/g) + c(/\bcatch\b/g);
    n += c(/&&|\|\|/g) + c(/\?(?![?>\-])/g);
    var re = /\bmatch\s*\(/g, m;
    while ((m = re.exec(b))) n += countMatchArms(b, m.index);
    return n;
  }
  function isAltStart(masked, idx, word, limit) {
    var j = idx + word.length; while (j < limit && /\s/.test(masked.charAt(j))) j++;
    if (masked.charAt(j) !== '(') return false;
    var pc = findMatching(masked, j, '(', ')', limit); if (pc === -1) return false;
    j = pc + 1; while (j < limit && /\s/.test(masked.charAt(j))) j++;
    return masked.charAt(j) === ':';
  }
  function findAltEnd(masked, from, opener, limit) {
    var endWord = opener === 'if' ? 'endif' : opener === 'foreach' ? 'endforeach' : opener === 'for' ? 'endfor' : opener === 'while' ? 'endwhile' : 'endswitch';
    var depth = 1, re = /\b(if|foreach|for|while|switch|endif|endforeach|endfor|endwhile|endswitch)\b/g;
    re.lastIndex = from;
    var m;
    while ((m = re.exec(masked)) && m.index < limit) {
      var w = m[1];
      if (w === endWord) { depth--; if (depth === 0) { var semi = masked.indexOf(';', m.index); var end = (semi === -1 || semi > limit) ? m.index + w.length : semi; return { bodyEnd: m.index, end: end + 1 }; } continue; }
      if (isAltStart(masked, m.index, w, limit)) depth++;
    }
    return { bodyEnd: limit, end: limit };
  }
  function parseBody(masked, from, limit, word) {
    var j = from; while (j < limit && /\s/.test(masked.charAt(j))) j++;
    var bodyStart, bodyEnd, end;
    if (masked.charAt(j) === '{') { var bc = findMatching(masked, j, '{', '}', limit); bodyStart = j + 1; bodyEnd = bc === -1 ? limit : bc; end = bc === -1 ? limit : bc + 1; }
    else if (masked.charAt(j) === ':') { var res = findAltEnd(masked, j + 1, word, limit); bodyStart = j + 1; bodyEnd = res.bodyEnd; end = res.end; }
    else { var se = findStatementEnd(masked, j, limit); bodyStart = j; bodyEnd = se; end = Math.min(limit, se + 1); }
    return { bodyStart: bodyStart, bodyEnd: bodyEnd, end: end };
  }
  function parseMatchNode(masked, clean, starts, idx, limit) {
    var j = idx + 5; while (j < limit && /\s/.test(masked.charAt(j))) j++;
    if (masked.charAt(j) !== '(') return null;
    var pc = findMatching(masked, j, '(', ')', limit); if (pc === -1) return null;
    var expr = pidg(clean.slice(j, pc + 1)); j = pc + 1; while (j < limit && /\s/.test(masked.charAt(j))) j++;
    if (masked.charAt(j) !== '{') return null;
    var bc = findMatching(masked, j, '{', '}', limit); if (bc === -1) return null;
    var body = clean.slice(j + 1, bc);
    var arms = splitTop(body, ',').map(function (arm) {
      var parts = arm.split(/=>/); if (parts.length < 2) return null;
      return { cond: shorten(pidg(parts[0]), 40), value: shorten(pidg(parts.slice(1).join('=>')), 40) };
    }).filter(Boolean);
    return { type: 'match', tone: 'amber', kind: 'MATCH', sig: 'match ' + shorten(expr, 70), arms: arms, startLine: lineOf(starts, idx), endLine: lineOf(starts, bc), _end: bc + 1 };
  }
  function parseControlBlocks(masked, clean, from, to, starts) {
    var nodes = [], i = from, re = /\b(if|elseif|else|switch|foreach|for|while|do|try|match|return|throw)\b/g;
    while (i < to) {
      re.lastIndex = i; var m = re.exec(masked);
      if (!m || m.index >= to) break;
      var kw = m[1], idx = m.index;
      if (kw === 'elseif' || kw === 'else') { i = idx + kw.length; continue; }
      if (kw === 'if') { var n = parseIfChain(masked, clean, starts, idx, to); if (n) { nodes.push(n); i = Math.max(n._end, idx + 2); continue; } i = idx + 2; continue; }
      if (kw === 'foreach' || kw === 'for' || kw === 'while') {
        var j = idx + kw.length; while (j < to && /\s/.test(masked.charAt(j))) j++;
        if (masked.charAt(j) !== '(') { i = idx + kw.length; continue; }
        var pc = findMatching(masked, j, '(', ')', to); if (pc === -1) { i = idx + kw.length; continue; }
        var cond = pidg(clean.slice(j, pc + 1));
        var b = parseBody(masked, pc + 1, to, kw);
        nodes.push({ type: 'loop', tone: 'cyan', kind: kw.toUpperCase(), sig: kw + ' ' + shorten(cond, 80), children: parseControlBlocks(masked, clean, b.bodyStart, b.bodyEnd, starts), startLine: lineOf(starts, idx), endLine: lineOf(starts, Math.max(idx, b.end - 1)), _end: b.end });
        i = Math.max(b.end, idx + kw.length); continue;
      }
      if (kw === 'do') {
        var db = parseBody(masked, idx + 2, to, 'do'), dend = db.end, dsig = 'do … while';
        var dm = /^\s*while\s*\(/.exec(masked.slice(dend, dend + 40));
        if (dm) {
          var wo = masked.indexOf('(', dend), wc = wo === -1 ? -1 : findMatching(masked, wo, '(', ')', to);
          if (wc !== -1) { dsig = 'do … while ' + shorten(pidg(clean.slice(wo, wc + 1)), 60); var ws = masked.indexOf(';', wc); dend = (ws === -1 || ws > to) ? wc + 1 : ws + 1; }
        }
        nodes.push({ type: 'loop', tone: 'cyan', kind: 'DO', sig: dsig, children: parseControlBlocks(masked, clean, db.bodyStart, db.bodyEnd, starts), startLine: lineOf(starts, idx), endLine: lineOf(starts, Math.max(idx, dend - 1)), _end: dend });
        i = Math.max(dend, idx + 2); continue;
      }
      if (kw === 'switch') {
        var sj = idx + kw.length; while (sj < to && /\s/.test(masked.charAt(sj))) sj++;
        if (masked.charAt(sj) !== '(') { i = idx + kw.length; continue; }
        var sc = findMatching(masked, sj, '(', ')', to); if (sc === -1) { i = idx + kw.length; continue; }
        var expr = pidg(clean.slice(sj, sc + 1)), sb = parseBody(masked, sc + 1, to, 'switch');
        var sbody = masked.slice(sb.bodyStart, sb.bodyEnd), lre = /\b(case\s+[^:;]+?:|default\s*:)/g, lm, labels = [];
        while ((lm = lre.exec(sbody))) labels.push({ head: shorten(pidg(lm[1]), 56), at: sb.bodyStart + lm.index, end: sb.bodyStart + lm.index + lm[0].length });
        var branches = [];
        if (labels.length) labels.forEach(function (lab, li) { branches.push({ head: lab.head, children: parseControlBlocks(masked, clean, lab.end, li + 1 < labels.length ? labels[li + 1].at : sb.bodyEnd, starts) }); });
        else branches.push({ head: 'switch body', children: parseControlBlocks(masked, clean, sb.bodyStart, sb.bodyEnd, starts) });
        nodes.push({ type: 'switch', tone: 'amber', kind: 'SWITCH', sig: 'switch ' + shorten(expr, 70), branches: branches, startLine: lineOf(starts, idx), endLine: lineOf(starts, Math.max(idx, sb.end - 1)), _end: sb.end });
        i = Math.max(sb.end, idx + kw.length); continue;
      }
      if (kw === 'try') {
        var tb = parseBody(masked, idx + 3, to, 'try');
        var branches2 = [{ head: 'try', children: parseControlBlocks(masked, clean, tb.bodyStart, tb.bodyEnd, starts) }];
        var tend = tb.end, k = tend;
        while (k < to) {
          while (k < to && /\s/.test(masked.charAt(k))) k++;
          var cm = /^(catch|finally)\b/.exec(masked.slice(k, k + 12)); if (!cm) break;
          var ckw = cm[1], cj = k + ckw.length; while (cj < to && /\s/.test(masked.charAt(cj))) cj++;
          var chead = ckw;
          if (ckw === 'catch' && masked.charAt(cj) === '(') { var cpc = findMatching(masked, cj, '(', ')', to); if (cpc !== -1) { chead = 'catch ' + shorten(pidg(clean.slice(cj, cpc + 1)), 60); cj = cpc + 1; } }
          var cb = parseBody(masked, cj, to, ckw);
          branches2.push({ head: chead, children: parseControlBlocks(masked, clean, cb.bodyStart, cb.bodyEnd, starts) });
          tend = cb.end; k = tend;
        }
        nodes.push({ type: 'try', tone: 'red', kind: 'TRY', sig: 'try / catch / finally', branches: branches2, startLine: lineOf(starts, idx), endLine: lineOf(starts, Math.max(idx, tend - 1)), _end: tend });
        i = Math.max(tend, idx + 3); continue;
      }
      if (kw === 'match') { var mn = parseMatchNode(masked, clean, starts, idx, to); if (mn) { nodes.push(mn); i = Math.max(mn._end, idx + 5); continue; } i = idx + 5; continue; }
      if (kw === 'return' || kw === 'throw') {
        var se = findStatementEnd(masked, idx, to), expr2 = pidg(clean.slice(idx + kw.length, se));
        var label = kw === 'return' ? classifyReturn(expr2) : 'Exception';
        nodes.push({ type: kw, tone: 'teal', kind: kw.toUpperCase(), sig: label, expr: shorten(expr2, 150), leaf: true, startLine: lineOf(starts, idx), endLine: lineOf(starts, Math.max(idx, se)), _end: Math.min(to, se + 1) });
        i = Math.min(to, se + 1); continue;
      }
      i = idx + kw.length;
    }
    return nodes;
  }
  function parseIfChain(masked, clean, starts, idx, limit) {
    var i = idx, branches = [], end = idx;
    while (true) {
      var km = /^(if|elseif|else)\b/.exec(masked.slice(i, i + 10)); if (!km) break;
      var kw = km[1], j = i + kw.length; while (j < limit && /\s/.test(masked.charAt(j))) j++;
      var cond = '';
      if (kw !== 'else') {
        if (masked.charAt(j) !== '(') { if (kw === 'if') return null; break; }
        var pc = findMatching(masked, j, '(', ')', limit); if (pc === -1) { if (kw === 'if') return null; break; }
        cond = pidg(clean.slice(j, pc + 1)); j = pc + 1;
      }
      var b = parseBody(masked, j, limit, 'if');
      branches.push({ head: kw === 'else' ? 'else' : kw + ' ' + shorten(cond, 84), children: parseControlBlocks(masked, clean, b.bodyStart, b.bodyEnd, starts) });
      end = b.end;
      var k = end; while (k < limit && /\s/.test(masked.charAt(k))) k++;
      if (!/^(elseif|else)\b/.test(masked.slice(k, k + 10))) break;
      i = k;
    }
    if (!branches.length) return null;
    return { type: 'if', tone: 'amber', kind: 'IF', sig: shorten(branches.map(function (br) { return br.head; }).join(' / '), 110), branches: branches, startLine: lineOf(starts, idx), endLine: lineOf(starts, Math.max(idx, end - 1)), _end: end };
  }

  function parseUseBody(body, parsed) {
    body = trimStr(body);
    if (/^(function|const)\b/.test(body)) return;
    if (body.indexOf('{') >= 0) {
      var brace = body.indexOf('{'), prefix = trimStr(body.slice(0, brace)).replace(/\\+$/, '');
      splitTop(body.slice(brace + 1).replace(/}\s*$/, ''), ',').forEach(function (part) {
        var bits = part.trim().split(/\s+as\s+/i), fq = trimStr(bits[0]);
        if (!fq) return;
        var full = prefix + '\\' + fq.replace(/^\\/, ''), alias = bits[1] ? trimStr(bits[1]) : full.split('\\').pop();
        parsed.uses.push({ fqcn: full, alias: alias, line: 1 }); parsed.aliasMap[alias.toLowerCase()] = full;
      });
      return;
    }
    splitTop(body, ',').forEach(function (part) {
      var s = trimStr(part); if (!s || /^(function|const)\b/i.test(s)) return;
      var bits = s.split(/\s+as\s+/i), fq = trimStr(bits[0]).replace(/^\\/, '');
      if (!fq) return;
      var alias = bits[1] ? trimStr(bits[1]) : fq.split('\\').pop();
      parsed.uses.push({ fqcn: fq, alias: alias, line: 1 }); parsed.aliasMap[alias.toLowerCase()] = fq;
    });
  }
  function parseMigrationColumns(bodyClean) {
    var cols = [], skip = { foreign: 1, references: 1, on: 1, primary: 1, unique: 1, index: 1, dropIfExists: 1, dropColumn: 1, renameColumn: 1, engine: 1, charset: 1, collation: 1, comment: 1, after: 1 };
    var map = { string: 'varchar', char: 'char', unsignedBigInteger: 'bigint', bigInteger: 'bigint', foreignId: 'bigint', unsignedInteger: 'int', integer: 'int', smallInteger: 'smallint', tinyInteger: 'tinyint', boolean: 'boolean', text: 'text', longText: 'longtext', json: 'json', timestamp: 'timestamp', dateTime: 'datetime', date: 'date', decimal: 'decimal', float: 'float', double: 'double', uuid: 'uuid', enum: 'enum' };
    splitTop(bodyClean, ';').forEach(function (stmt) {
      var m = /\$table\s*->\s*(\w+)\s*\(([\s\S]*)\)/.exec(trimStr(stmt)); if (!m) return;
      var t = m[1], rest = m[2], all = stmt;
      if (t === 'id') { cols.push({ name: 'id', type: 'bigint', flags: 'PK' }); return; }
      if (t === 'timestamps' || t === 'timestampsTz') { cols.push({ name: 'created_at', type: 'timestamp', flags: 'NULL' }, { name: 'updated_at', type: 'timestamp', flags: 'NULL' }); return; }
      if (t === 'softDeletes' || t === 'softDeletesTz') { cols.push({ name: 'deleted_at', type: 'timestamp', flags: 'NULL' }); return; }
      if (skip[t]) return;
      var nm = /(['"])([^'"]+)\1/.exec(rest); if (!nm) return;
      var flags = [];
      if (/->\s*unique\s*\(/.test(all)) flags.push('UNIQUE');
      if (/->\s*nullable\s*\(/.test(all)) flags.push('NULL');
      if (/->\s*primary\s*\(/.test(all)) flags.push('PK');
      var dm = /->\s*default\s*\(([^)]*)\)/.exec(all); if (dm) flags.push('DEFAULT ' + shorten(trimStr(dm[1]), 22));
      cols.push({ name: nm[2], type: map[t] || t, flags: flags.join(' ') });
    });
    return cols;
  }
  function parseSqlTables(text) {
    var out = [], re = /CREATE\s+TABLE\s+(?:IF\s+NOT\s+EXISTS\s+)?[`"\[]?(\w+)[`"\]]?\s*\(([\s\S]*?)\)\s*;/gi, m;
    while ((m = re.exec(text))) {
      var cols = [], pk = null;
      splitTop(m[2], ',').forEach(function (part) {
        var s = trimStr(part); if (!s) return;
        var pkm = /^(?:PRIMARY\s+KEY|CONSTRAINT\s+\w+\s+PRIMARY\s+KEY)\s*\(\s*[`"\[]?(\w+)[`"\]]?\s*\)/i.exec(s);
        if (pkm) { pk = pkm[1]; return; }
        if (/^(UNIQUE|KEY|INDEX|CONSTRAINT|FOREIGN)\b/i.test(s)) return;
        var cm = /^[`"\[]?(\w+)[`"\]]?\s+([A-Za-z]+)([\s\S]*)$/.exec(s); if (!cm) return;
        var flags = [];
        if (/PRIMARY\s+KEY/i.test(cm[3])) flags.push('PK');
        if (/NOT\s+NULL/i.test(cm[3])) flags.push('NOT NULL'); else if (/\bNULL\b/i.test(cm[3])) flags.push('NULL');
        if (/UNIQUE/i.test(cm[3])) flags.push('UNIQUE');
        if (/AUTO_INCREMENT/i.test(cm[3])) flags.push('AUTO');
        cols.push({ name: cm[1], type: cm[2].toLowerCase(), flags: flags.join(' ') });
      });
      if (pk) cols.forEach(function (c) { if (c.name === pk && c.flags.indexOf('PK') === -1) c.flags = trimStr('PK ' + c.flags); });
      out.push({ name: m[1], columns: cols });
    }
    return out;
  }
  function parseMethodAt(ctx, fIdx, memberStart, limit) {
    var masked = ctx.masked, clean = ctx.clean, starts = ctx.starts, k = fIdx + 8;
    while (k < limit && /\s/.test(masked.charAt(k))) k++;
    if (masked.charAt(k) === '&') k++;
    while (k < limit && /\s/.test(masked.charAt(k))) k++;
    var nm = /^([A-Za-z_]\w*)/.exec(masked.slice(k, limit)); if (!nm) return null;
    var name = nm[1]; k += name.length;
    while (k < limit && /\s/.test(masked.charAt(k))) k++;
    if (masked.charAt(k) !== '(') return null;
    var pc = findMatching(masked, k, '(', ')', limit); if (pc === -1) return null;
    var params = parseParams(clean.slice(k + 1, pc)); k = pc + 1;
    while (k < limit && /\s/.test(masked.charAt(k))) k++;
    var ret = '';
    if (masked.charAt(k) === ':') { var r = k + 1; while (r < limit && masked.charAt(r) !== '{' && masked.charAt(r) !== ';') r++; ret = trimStr(clean.slice(k + 1, r)); k = r; }
    while (k < limit && /\s/.test(masked.charAt(k))) k++;
    var method = { name: name, params: params, returnType: ret, startLine: lineOf(starts, memberStart), endLine: lineOf(starts, k), abstract: true, complexity: 1, blocks: [], relations: [] };
    if (masked.charAt(k) === '{') {
      var bc = findMatching(masked, k, '{', '}', limit), bEnd = bc === -1 ? limit : bc;
      method.abstract = false; method.bodyStart = k; method.bodyEnd = bEnd;
      method.bodyMasked = masked.slice(k, bEnd + 1); method.bodyClean = clean.slice(k, bEnd + 1);
      method.complexity = countComplexity(method.bodyMasked);
      method.blocks = parseControlBlocks(masked, clean, k + 1, bEnd, starts);
      method.endLine = lineOf(starts, bEnd); method._end = bEnd + 1;
      var rr = /\$this\s*->\s*(hasOne|hasMany|belongsTo|belongsToMany|morphOne|morphMany|morphTo)\s*\(\s*([A-Za-z_\\]\w*)\s*::class/g, rm;
      while ((rm = rr.exec(method.bodyClean))) method.relations.push({ type: rm[1], related: rm[2], method: name });
    } else { method._end = k + 1; method.endLine = lineOf(starts, k); }
    return method;
  }
  function parseClassBody(ctx, cls, from, to) {
    var masked = ctx.masked, clean = ctx.clean, starts = ctx.starts, i = from;
    var modRe = /^(public|protected|private|static|abstract|final|readonly|var)\b/;
    while (i < to) {
      while (i < to && /[\s;]/.test(masked.charAt(i))) i++;
      if (i >= to) break;
      if (masked.slice(i, i + 2) === '#[') { var ab = findBracketEnd(masked, i + 1, to); i = ab === -1 ? i + 2 : ab + 1; continue; }
      var memberStart = i, mods = [], j = i;
      while (j < to) {
        while (j < to && /\s/.test(masked.charAt(j))) j++;
        var mm = modRe.exec(masked.slice(j, j + 12)); if (!mm) break;
        if (!/[\s(]/.test(masked.charAt(j + mm[0].length))) break;
        mods.push(mm[1]); j += mm[0].length;
      }
      while (j < to && /\s/.test(masked.charAt(j))) j++;
      var wm = /^([A-Za-z_]\w*)/.exec(masked.slice(j, j + 60)), word = wm ? wm[1] : '';
      if (word === 'use') {
        var uend = j + 3, curly = false;
        while (uend < to) { var uc = masked.charAt(uend); if (uc === ';') break; if (uc === '{') { curly = true; uend = findMatching(masked, uend, '{', '}', to); if (uend === -1) uend = to; break; } uend++; }
        var namesRaw = clean.slice(j + 3, curly ? masked.indexOf('{', j + 3) : uend);
        splitTop(namesRaw, ',').forEach(function (part) {
          var t = trimStr(part); if (!t) return;
          var bits = t.split(/\s+as\s+/i); cls.traits.push({ name: trimStr(bits[0]), alias: bits[1] ? trimStr(bits[1]) : '' });
        });
        i = Math.min(to, uend + 1); continue;
      }
      if (word === 'function') {
        var method = parseMethodAt(ctx, j, memberStart, to);
        if (method) {
          method.visibility = mods.indexOf('private') !== -1 ? 'private' : mods.indexOf('protected') !== -1 ? 'protected' : 'public';
          method.static = mods.indexOf('static') !== -1;
          method.abstract = method.abstract || mods.indexOf('abstract') !== -1;
          cls.methods.push(method); i = Math.max(method._end || j + 9, j + 9); continue;
        }
        i = j + word.length; continue;
      }
      if (word === 'const') { var cend = findStatementEnd(masked, j, to); var cm = /^const\s+(\w+)/.exec(clean.slice(j, cend)); if (cm) cls.constants.push({ name: cm[1], line: lineOf(starts, j) }); i = Math.min(to, cend + 1); continue; }
      if (word === 'case' && cls.kind === 'enum') {
        var eend = findStatementEnd(masked, j, to), em = /^case\s+(\w+)(?:\s*=\s*([^;]+))?/.exec(clean.slice(j, eend));
        if (em) cls.cases.push({ name: em[1], value: em[2] ? trimStr(em[2]) : '', line: lineOf(starts, j) });
        i = Math.min(to, eend + 1); continue;
      }
      var pend = findStatementEnd(masked, j, to), decl = clean.slice(j, pend), fd = decl.indexOf('$');
      if (fd !== -1) {
        var typePart = trimStr(decl.slice(0, fd).replace(/\b(public|protected|private|static|readonly|var)\b/g, ' '));
        var eq = -1, depth = 0, quote = null;
        for (var q = fd; q < decl.length; q++) {
          var ch = decl.charAt(q);
          if (quote) { if (ch === '\\') { q++; continue; } if (ch === quote) quote = null; continue; }
          if (ch === "'" || ch === '"' || ch === '`') { quote = ch; continue; }
          if ('([{'.indexOf(ch) >= 0) depth++; else if (')]}'.indexOf(ch) >= 0) depth = Math.max(0, depth - 1);
          else if (ch === '=' && depth === 0 && decl.charAt(q + 1) !== '>' && decl.charAt(q - 1) !== '=' && decl.charAt(q - 1) !== '!') { eq = q; break; }
        }
        var left = eq >= 0 ? decl.slice(fd, eq) : decl.slice(fd), def = eq >= 0 ? trimStr(decl.slice(eq + 1)) : '';
        var pnames = [], pr = /\$(\w+)/g, pm;
        while ((pm = pr.exec(left))) pnames.push(pm[1]);
        pnames.forEach(function (pn, pi) {
          cls.properties.push({ name: pn, type: typePart, default: pi === 0 ? def : '', visibility: mods.indexOf('private') !== -1 ? 'private' : mods.indexOf('protected') !== -1 ? 'protected' : 'public', static: mods.indexOf('static') !== -1, readonly: mods.indexOf('readonly') !== -1, line: lineOf(starts, memberStart) });
        });
      }
      i = Math.min(to, Math.max(pend + 1, j + 1));
    }
  }
  function parseFile(text, path) {
    var src = String(text || ''), mk = maskPhp(src), starts = mk.starts, masked = mk.masked, clean = mk.clean, depth = buildDepth(masked);
    var parsed = { path: path, text: src, starts: starts, namespace: '', uses: [], aliasMap: {}, classes: [], functions: [], routes: [], bindings: [], tables: [], htmlBlocks: mk.htmlBlocks, topLevelBlocks: [] };
    var nsM = /\bnamespace\s+([A-Za-z_\\][\w\\]*)\s*[;{]/.exec(clean);
    if (nsM) parsed.namespace = nsM[1].replace(/^\\+/, '');
    var useRe = /\buse\s+([A-Za-z_\\][\w\\{}\s,]*?)\s*;/g, um;
    while ((um = useRe.exec(clean))) {
      if (depth[um.index] !== 0 || /\)\s*$/.test(clean.slice(Math.max(0, um.index - 6), um.index))) continue;
      parseUseBody(um[1], parsed);
      if (parsed.uses.length) parsed.uses[parsed.uses.length - 1].line = lineOf(starts, um.index);
    }
    var declRe = /\b(?:(abstract|final|readonly)\s+)?(class|interface|trait|enum)\s+([A-Za-z_]\w*)/g, dm, occupied = [];
    while ((dm = declRe.exec(masked))) {
      if (depth[dm.index] !== 0) continue;
      var before = masked.slice(Math.max(0, dm.index - 12), dm.index);
      if (/::\s*$/.test(before) || /\bnew\s+$/.test(before)) continue;
      var open = masked.indexOf('{', dm.index + dm[0].length); if (open === -1) break;
      var semi = masked.indexOf(';', dm.index + dm[0].length);
      if (semi !== -1 && semi < open) { declRe.lastIndex = semi + 1; continue; }
      var close = findMatching(masked, open, '{', '}'), bodyEnd = close === -1 ? masked.length : close;
      var header = clean.slice(dm.index, open);
      var cls = { kind: dm[2], name: dm[3], modifiers: dm[1] ? [dm[1]] : [], extends: null, implements: [], backingType: '', traits: [], properties: [], methods: [], constants: [], cases: [], relations: [], fillable: [], guarded: [], hidden: [], casts: {}, table: '', fqcn: '', startLine: lineOf(starts, dm.index), endLine: lineOf(starts, bodyEnd) };
      cls.fqcn = parsed.namespace ? parsed.namespace + '\\' + cls.name : cls.name;
      var ext = /\bextends\s+([A-Za-z_\\][\w\\]*)/.exec(header); if (ext) cls.extends = ext[1];
      var imp = /\bimplements\s+([A-Za-z_\\][\w\\\s,]*)/.exec(header); if (imp) cls.implements = imp[1].split(',').map(function (s) { return trimStr(s); }).filter(Boolean);
      if (cls.kind === 'enum') { var bk = /:\s*(int|string)\b/.exec(header); if (bk) cls.backingType = bk[1]; }
      parseClassBody({ masked: masked, clean: clean, starts: starts }, cls, open + 1, bodyEnd);
      var ctor = cls.methods.filter(function (m) { return m.name === '__construct'; })[0];
      if (ctor) ctor.params.forEach(function (p) {
        if (p.promoted && !cls.properties.some(function (pr) { return pr.name === p.name; })) cls.properties.push({ name: p.name, type: p.type, default: p.default, visibility: p.visibility, static: false, readonly: p.readonly, promoted: true, line: ctor.startLine });
      });
      cls.properties.forEach(function (pr) {
        if (pr.name === 'fillable') cls.fillable = parseStringArray(pr.default);
        else if (pr.name === 'guarded') cls.guarded = parseStringArray(pr.default);
        else if (pr.name === 'hidden') cls.hidden = parseStringArray(pr.default);
        else if (pr.name === 'casts') cls.casts = parseCasts(pr.default);
        else if (pr.name === 'table') { var tm = /(['"])([^'"]*)\1/.exec(pr.default || ''); if (tm) cls.table = tm[2]; }
      });
      cls.methods.forEach(function (m) { if (m.relations && m.relations.length) cls.relations = cls.relations.concat(m.relations); });
      parsed.classes.push(cls); occupied.push([dm.index, bodyEnd + 1]); declRe.lastIndex = bodyEnd + 1;
    }
    var fnRe = /\bfunction\s+&?\s*([A-Za-z_]\w*)\s*\(/g, fm;
    while ((fm = fnRe.exec(masked))) {
      if (depth[fm.index] !== 0) continue;
      var fn = parseMethodAt({ masked: masked, clean: clean, starts: starts }, fm.index, fm.index, masked.length);
      if (!fn) continue;
      fn.visibility = 'public'; parsed.functions.push(fn); occupied.push([fm.index, fn._end || fm.index + 1]); fnRe.lastIndex = Math.max(fm.lastIndex, fn._end || fm.lastIndex);
    }
    occupied.sort(function (a, b) { return a[0] - b[0]; });
    var cursor = 0;
    occupied.forEach(function (range) {
      if (range[0] > cursor) parsed.topLevelBlocks = parsed.topLevelBlocks.concat(parseControlBlocks(masked, clean, cursor, range[0], starts));
      cursor = Math.max(cursor, range[1]);
    });
    if (cursor < masked.length) parsed.topLevelBlocks = parsed.topLevelBlocks.concat(parseControlBlocks(masked, clean, cursor, masked.length, starts));
    var rre = /\bRoute::(get|post|put|patch|delete|any|options)\s*\(\s*(['"])([^'"]*)\2\s*,\s*(?:\[\s*([A-Za-z_\\][\w\\]*)::class\s*,\s*(['"])(\w+)\5\s*\]|(['"])([A-Za-z_\\][\w\\]*)@(\w+)\7)/g, rm2;
    while ((rm2 = rre.exec(clean))) parsed.routes.push({ method: rm2[1].toUpperCase(), uri: rm2[3], controller: rm2[4] || rm2[8], action: rm2[6] || rm2[9], line: lineOf(starts, rm2.index) });
    var bre = /->\s*(bind|singleton|scoped)\s*\(\s*([A-Za-z_\\][\w\\]*)::class\s*,\s*([A-Za-z_\\][\w\\]*)::class/g, bm;
    while ((bm = bre.exec(clean))) parsed.bindings.push({ type: bm[1], iface: bm[2], impl: bm[3], line: lineOf(starts, bm.index) });
    var sre = /Schema::(create|table)\s*\(\s*(['"])([^'"]+)\2\s*,\s*function\s*\([^)]*\)\s*(?:use\s*\([^)]*\)\s*)?\{/g, sm;
    while ((sm = sre.exec(clean))) {
      var ob = sm.index + sm[0].length - 1, cb = findMatching(masked, ob, '{', '}');
      if (cb === -1) continue;
      var cols = parseMigrationColumns(clean.slice(ob + 1, cb));
      if (cols.length) parsed.tables.push({ name: sm[3], columns: cols, file: path });
      sre.lastIndex = cb + 1;
    }
    return parsed;
  }
  function isModelClass(cls) { return !!(cls && (cls.extends === 'Model' || cls.fillable.length || cls.hidden.length || cls.relations.length || (cls.casts && Object.keys(cls.casts).length))); }
  function hasMethod(cls, name) { return !!(cls && cls.methods && cls.methods.some(function (m) { return m.name === name; })); }

  function resolveName(project, name, parsed) {
    if (!name) return null;
    name = trimStr(String(name).replace(/\?/g, '')).replace(/^\\+/, '');
    if (name.indexOf('|') !== -1) name = name.split('|')[0];
    if (name.indexOf('&') !== -1) name = name.split('&')[0];
    if (!name || /^(void|mixed|int|float|string|bool|array|callable|iterable|object|self|static|parent|true|false|null|never|Closure)$/i.test(name)) return null;
    var segs = name.split('\\'), alias = parsed && parsed.aliasMap ? parsed.aliasMap[segs[0].toLowerCase()] : '';
    var cands = [];
    if (alias) cands.push(alias + (segs.length > 1 ? '\\' + segs.slice(1).join('\\') : ''));
    cands.push(name);
    if (parsed && parsed.namespace) cands.push(parsed.namespace + '\\' + name);
    for (var i = 0; i < cands.length; i++) { var k = cands[i].toLowerCase().replace(/^\\+/, ''); if (project.byKey.has(k)) return project.byKey.get(k); }
    var short = segs[segs.length - 1].toLowerCase();
    return project.byShort.has(short) ? project.byShort.get(short)[0] : null;
  }
  function stubNode(project, name) {
    var short = String(name).split('\\').pop(), key = '~' + short.toLowerCase();
    if (!project.stubs.has(key)) project.stubs.set(key, { key: key, fqcn: short, name: short, kind: 'stub', stub: true, filePath: '', cls: null, parsed: null });
    return project.stubs.get(key);
  }
  function addEdge(project, from, to, type, label) {
    if (!from || !to || from.key === to.key) return;
    var key = from.key + '|' + to.key + '|' + type, ex = project.edgeMap.get(key);
    if (ex) { ex.count++; if (!ex.label && label) ex.label = label; return; }
    var e = { from: from.key, to: to.key, type: type, label: label || type, count: 1 };
    project.edgeMap.set(key, e); project.edges.push(e);
  }
  function buildGraph(project) {
    project.edges = []; project.edgeMap = new Map(); project.stubs = new Map();
    project.parsedFiles.forEach(function (pf) {
      var parsed = pf.parsed;
      parsed.classes.forEach(function (cls) {
        var from = project.byKey.get(cls.fqcn.toLowerCase()); if (!from) return;
        function target(name, type, label, allowStub) {
          if (!name) return;
          var t = resolveName(project, name, parsed);
          if (t) addEdge(project, from, t, type, label); else if (allowStub) addEdge(project, from, stubNode(project, name), type, label);
        }
        target(cls.extends, 'extends', 'extends', true);
        cls.implements.forEach(function (n) { target(n, 'implements', 'implements', true); });
        cls.traits.forEach(function (t) { target(t.name, 'trait', 'use ' + t.name.split('\\').pop(), true); });
        var ctor = cls.methods.filter(function (m) { return m.name === '__construct'; })[0];
        if (ctor) ctor.params.forEach(function (p) { if (p.type) { var t = resolveName(project, p.type, parsed); if (t) addEdge(project, from, t, 'injects', 'injects $' + p.name); } });
        cls.methods.forEach(function (m) {
          m.params.forEach(function (p) {
            if (!p.type) return;
            var t = resolveName(project, p.type, parsed);
            if (t && (t.name.slice(-7) === 'Request' || hasMethod(t.cls, 'rules'))) addEdge(project, t, from, 'validates', 'validates');
          });
        });
        cls.relations.forEach(function (r) { if (r.type !== 'morphTo') addEdge(project, from, resolveName(project, r.related, parsed) || stubNode(project, r.related), 'queries', r.type + '()'); });
        var pts = {}; cls.properties.forEach(function (p) { if (p.type) pts[p.name.toLowerCase()] = p.type; });
        cls.methods.forEach(function (m) {
          var body = m.bodyClean; if (!body) return;
          var mm, r1 = /\$this\s*->\s*(\w+)\s*->\s*(\w+)\s*\(/g;
          while ((mm = r1.exec(body))) { var pt = pts[mm[1].toLowerCase()]; if (!pt) continue; var t1 = resolveName(project, pt, parsed); if (t1) addEdge(project, from, t1, 'calls', '$this->' + mm[1] + '->' + mm[2] + '()'); }
          var r2 = /\b([A-Z][A-Za-z0-9_]*)\s*::\s*(\w+)\s*\(/g;
          while ((mm = r2.exec(body))) { if (/^(DB|Route|Arr|Str|Schema|Report|View)/.test(mm[1])) continue; var t2 = resolveName(project, mm[1], parsed); if (t2) addEdge(project, from, t2, 'calls', mm[1] + '::' + mm[2] + '()'); }
          var r3 = /\bnew\s+([A-Z][A-Za-z0-9_]*)\s*\(/g;
          while ((mm = r3.exec(body))) { var t3 = resolveName(project, mm[1], parsed); if (t3) addEdge(project, from, t3, 'calls', 'new ' + mm[1] + '()'); }
        });
      });
      parsed.bindings.forEach(function (b) {
        var a = resolveName(project, b.iface, parsed), c = resolveName(project, b.impl, parsed);
        if (a && c) addEdge(project, a, c, 'uses', 'container bind');
      });
    });
  }
  async function readFileText(file) { try { var fh = await file.getFile(); return await fh.text(); } catch (err) { return ''; } }
  async function buildProject(files, rootName, activeFile, activeText) {
    var activePath = activeFile ? activeFile.path : '';
    var base = PROJECT_CACHE && PROJECT_CACHE.files === files && PROJECT_CACHE.rootName === rootName ? PROJECT_CACHE : null;
    if (!base) {
      var phpFiles = (files || []).filter(function (f) { return f.ext === 'php'; }).slice(0, 140);
      var sqlFiles = (files || []).filter(function (f) { return f.ext === 'sql'; }).slice(0, 30);
      var entries = [], sqlTables = [];
      for (var i = 0; i < phpFiles.length; i++) entries.push({ path: phpFiles[i].path, parsed: parseFile(await readFileText(phpFiles[i]), phpFiles[i].path) });
      for (var s = 0; s < sqlFiles.length; s++) { var txt = await readFileText(sqlFiles[s]); parseSqlTables(txt).forEach(function (t) { t.file = sqlFiles[s].path; sqlTables.push(t); }); }
      base = { files: files, rootName: rootName, entries: entries, sqlTables: sqlTables };
      PROJECT_CACHE = base;
    }
    var currentEntries = base.entries.map(function (e) { return e.path === activePath ? { path: e.path, parsed: parseFile(activeText, e.path) } : e; });
    if (activePath && activeFile && activeFile.ext === 'php' && !currentEntries.some(function (e) { return e.path === activePath; })) currentEntries.push({ path: activePath, parsed: parseFile(activeText, activePath) });
    var project = { files: files, rootName: rootName, parsedFiles: [], byKey: new Map(), byShort: new Map(), edges: [], edgeMap: new Map(), stubs: new Map(), tables: new Map(), routes: [], bindings: [] };
    currentEntries.forEach(function (entry) {
      project.parsedFiles.push({ path: entry.path, parsed: entry.parsed });
      entry.parsed.routes.forEach(function (r) { project.routes.push({ method: r.method, uri: r.uri, controller: r.controller, action: r.action, line: r.line, file: entry.path }); });
      entry.parsed.bindings.forEach(function (b) { project.bindings.push({ type: b.type, iface: b.iface, impl: b.impl, line: b.line, file: entry.path }); });
      entry.parsed.classes.forEach(function (cls) {
        var node = { key: cls.fqcn.toLowerCase(), fqcn: cls.fqcn, name: cls.name, kind: cls.kind, filePath: entry.path, cls: cls, parsed: entry.parsed };
        project.byKey.set(node.key, node);
        var short = cls.name.toLowerCase(); if (!project.byShort.has(short)) project.byShort.set(short, []); project.byShort.get(short).push(node);
      });
    });
    base.sqlTables.forEach(function (t) { project.tables.set(t.name.toLowerCase(), { name: t.name, columns: t.columns, file: t.file }); });
    project.parsedFiles.forEach(function (pf) { pf.parsed.tables.forEach(function (t) { project.tables.set(t.name.toLowerCase(), { name: t.name, columns: t.columns, file: pf.path }); }); });
    buildGraph(project);
    project.nodes = Array.from(project.byKey.values());
    return project;
  }
  function roleOf(node) {
    if (!node.cls) return { role: 'External ref', col: 3, tone: 'slate', stereo: '«ref»' };
    var cls = node.cls;
    if (cls.kind === 'interface') return { role: 'Interface', col: 3, tone: 'cyan', stereo: '«interface»' };
    if (cls.kind === 'trait') return { role: 'Trait', col: 4, tone: 'violet', stereo: '«trait»' };
    if (cls.kind === 'enum') return { role: 'Enum', col: 4, tone: 'pink', stereo: '«enum»' };
    var name = cls.name;
    if (/Request$/.test(name) || cls.extends === 'FormRequest' || hasMethod(cls, 'rules')) return { role: 'Request / FormRequest', col: 0, tone: 'amber', stereo: '' };
    if (/Controller$/.test(name)) { var abs = cls.modifiers.indexOf('abstract') !== -1; return { role: abs ? 'abstract Controller' : 'Controller', col: 1, tone: abs ? 'slate' : 'purple', stereo: abs ? '«abstract»' : '' }; }
    if (/Service$/.test(name)) return { role: 'Service', col: 2, tone: 'green', stereo: '' };
    if (/Action$/.test(name)) return { role: 'Action', col: 2, tone: 'green', stereo: '' };
    if (/Handler$/.test(name)) return { role: 'Handler', col: 2, tone: 'green', stereo: '' };
    if (/Repository$/.test(name)) return { role: 'Repository', col: 3, tone: 'cyan', stereo: '' };
    if (/Resource$/.test(name)) return { role: 'API Resource', col: 4, tone: 'cyan', stereo: '' };
    if (isModelClass(cls)) return { role: 'Eloquent Model', col: 4, tone: 'teal', stereo: '' };
    var abs2 = cls.modifiers.indexOf('abstract') !== -1;
    return { role: abs2 ? 'abstract Class' : 'Class', col: 2, tone: 'green', stereo: abs2 ? '«abstract»' : '' };
  }

  var ATTACHED_UI = false;
  function rawButton(start, end) {
    if (!start) return '';
    return '<button type="button" class="php-blk-line" data-php-action="raw" data-start="' + start + '" data-end="' + end + '" title="Show raw PHP lines">L' + start + '-' + end + '</button>';
  }
  function blkNode(o) {
    var head = '<div class="php-blk-head" data-php-action="toggle"><span class="php-blk-caret">▾</span>' +
      (o.kind ? '<span class="php-blk-kind">' + esc(o.kind) + '</span>' : '') +
      '<span class="php-blk-sig">' + o.sigHtml + '</span>' + (o.pills || '') + (o.line ? rawButton(o.line[0], o.line[1]) : '') + '</div>';
    return '<div class="php-blk-node' + (o.collapsed ? ' is-collapsed' : '') + '" data-tone="' + o.tone + '" data-key="' + esc(o.key) + '">' + head + (o.body ? '<div class="php-blk-body">' + o.body + '</div>' : '') + '</div>';
  }
  function visSymbol(v) { return v === 'private' ? '-' : v === 'protected' ? '#' : '+'; }
  function renderControlNode(n, key) {
    if (n.leaf) return '<div class="php-blk-leaf" data-tone="' + n.tone + '"><span class="php-blk-kind">' + esc(n.kind) + '</span><span class="php-blk-sig"><b>' + esc(n.sig) + '</b> <code>' + esc(n.expr) + '</code></span>' + rawButton(n.startLine, n.endLine) + '</div>';
    var body = '';
    if (n.branches && n.branches.length) {
      n.branches.forEach(function (b, bi) {
        body += '<div class="php-blk-branch" data-tone="' + (n.tone === 'red' ? 'red' : 'amber') + '"><div class="php-blk-branch-head">' + esc(b.head) + '</div>' +
          (b.children && b.children.length ? b.children.map(function (c, ci) { return renderControlNode(c, key + '-' + bi + '-' + ci); }).join('') : '') + '</div>';
      });
    } else if (n.arms && n.arms.length) {
      body = n.arms.map(function (a) { return '<div class="php-blk-leaf"><code>' + esc(a.cond) + ' &rarr; ' + esc(a.value) + '</code></div>'; }).join('');
    } else if (n.children && n.children.length) {
      body = n.children.map(function (c, ci) { return renderControlNode(c, key + '-' + ci); }).join('');
    }
    return blkNode({ key: key, tone: n.tone, kind: n.kind, sigHtml: '<b>' + esc(n.sig) + '</b>', line: [n.startLine, n.endLine], body: body || '<div class="php-blk-list">No nested blocks</div>' });
  }
  function renderMethodBlock(m, key, isFn, isCtor) {
    var sig = '<b>' + esc(m.name) + '</b>(' + esc(m.params.map(function (p) { return (p.type ? p.type + ' ' : '') + '$' + p.name + (p.default ? ' = ' + p.default : ''); }).join(', ')) + ')' + (m.returnType ? ' : ' + esc(m.returnType) : '');
    var pill = '<span class="php-blk-pill tone-green">' + (isFn || isCtor ? 'Function' : 'Method') + ' · c=' + m.complexity + '</span>';
    var body = '', injected = m.params.filter(function (p) { return p.promoted; });
    if (injected.length) body += '<div class="php-blk-leaf"><span class="php-blk-kind">INJECT</span><code>' + esc(injected.map(function (p) { return '$' + p.name + ' = ' + (p.type || 'mixed'); }).join(', ')) + '</code></div>';
    if (m.blocks && m.blocks.length) body += m.blocks.map(function (b, bi) { return renderControlNode(b, key + '-b' + bi); }).join('');
    else body += '<div class="php-blk-list">' + (m.abstract ? 'Abstract declaration · no body in this file.' : 'Straight-line body · no nested branches, loops or exits.') + '</div>';
    if (m.relations && m.relations.length) body += '<div class="php-blk-chips">' + m.relations.map(function (r) { return '<span class="php-blk-mini"><b>' + esc(r.type) + '</b> ' + esc(r.related) + '</span>'; }).join('') + '</div>';
    return blkNode({ key: key, tone: isCtor ? 'slate' : 'green', kind: isCtor ? 'CTOR' : isFn ? 'FUNCTION' : 'METHOD', sigHtml: (isCtor ? 'function ' : m.visibility + ' function ') + sig, pills: pill, line: [m.startLine, m.endLine], body: body });
  }
  function renderClassBlock(cls, idx) {
    var role = roleOf({ cls: cls, parsed: null });
    var sigHtml = '<b>' + esc(cls.name) + '</b>' + (cls.extends ? ' <span class="php-k">extends</span> ' + esc(cls.extends) : '') + (cls.implements.length ? ' <span class="php-k">implements</span> ' + esc(cls.implements.join(', ')) : '') + (cls.backingType ? ' : ' + esc(cls.backingType) : '');
    var pills = cls.traits.map(function (t) { return '<span class="php-blk-pill tone-purple">use ' + esc(t.name.split('\\').pop()) + '</span>'; }).join('') + (cls.fillable.length ? '<span class="php-blk-pill tone-teal">$fillable ' + cls.fillable.length + '</span>' : '') + (cls.methods.length ? '<span class="php-blk-pill">' + cls.methods.length + ' methods</span>' : '');
    var body = '';
    if (cls.properties.length) {
      body += blkNode({ key: 'cls-' + idx + '-props', tone: 'slate', kind: 'PROPS', sigHtml: '<b>Properties</b>', pills: '<span class="php-blk-pill">' + cls.properties.length + '</span>', line: [cls.properties[0].line, cls.properties[cls.properties.length - 1].line + 1], collapsed: cls.properties.length > 6, body: cls.properties.map(function (p) { return '<div class="php-blk-leaf"><code>' + visSymbol(p.visibility) + ' ' + esc(p.type ? p.type + ' ' : '') + '$' + esc(p.name) + (p.readonly ? ' readonly' : '') + (p.default ? ' = ' + esc(shorten(p.default, 70)) : '') + (p.promoted ? ' · promoted' : '') + '</code></div>'; }).join('') });
    }
    if (cls.cases.length) body += '<div class="php-blk-chips">' + cls.cases.map(function (c) { return '<span class="php-blk-mini"><b>case</b> ' + esc(c.name) + (c.value ? ' = ' + esc(c.value) : '') + '</span>'; }).join('') + '</div>';
    if (cls.constants.length) body += '<div class="php-blk-chips">' + cls.constants.map(function (c) { return '<span class="php-blk-mini"><b>const</b> ' + esc(c.name) + '</span>'; }).join('') + '</div>';
    cls.methods.forEach(function (m, mi) { body += renderMethodBlock(m, 'cls-' + idx + '-m' + mi, false, m.name === '__construct'); });
    return blkNode({ key: 'cls-' + idx, tone: role.tone, kind: cls.kind.toUpperCase(), sigHtml: sigHtml, pills: pills, line: [cls.startLine, cls.endLine], body: body || '<div class="php-blk-list">No members in this declaration.</div>' });
  }
  function renderBlock(project, current) {
    var p = current.parsed, out = ['<div class="php-viz php-viz-canvas php-blk"><div class="php-blk-stack">'];
    if (p.uses.length || p.namespace) {
      var lineA = p.uses.length ? p.uses[0].line : 1, lineB = p.uses.length ? p.uses[p.uses.length - 1].line : lineA;
      out.push(blkNode({ key: 'imports', tone: 'blue', kind: 'IMPORTS', sigHtml: '<b>namespace &amp; use imports</b>' + (p.namespace ? ' <span class="php-k">· ' + esc(p.namespace) + '</span>' : ''), pills: '<span class="php-blk-pill tone-blue">' + p.uses.length + ' imports</span>', line: [lineA, Math.max(lineA, lineB)], collapsed: p.uses.length > 8, body: p.uses.map(function (u) { return '<div class="php-blk-leaf"><code>use ' + esc(u.fqcn) + (u.alias && u.alias !== u.fqcn.split('\\').pop() ? ' as ' + esc(u.alias) : '') + ';</code></div>'; }).join('') || '<div class="php-blk-list">No imports in this file.</div>' }));
    }
    p.htmlBlocks.forEach(function (h, hi) { out.push(blkNode({ key: 'html-' + hi, tone: 'html', kind: 'HTML', sigHtml: '<b>Inline HTML / Template Output</b>', pills: '<span class="php-blk-pill">' + h.startLine + '–' + h.endLine + '</span>', line: [h.startLine, h.endLine], collapsed: true, body: '<div class="php-blk-list"><code>' + esc(h.preview) + '</code></div>' })); });
    p.classes.forEach(function (cls, ci) { out.push(renderClassBlock(cls, ci)); });
    p.functions.forEach(function (fn, fi) { out.push(renderMethodBlock(fn, 'fn-' + fi, true, false)); });
    if (p.topLevelBlocks.length) out.push(blkNode({ key: 'global-flow', tone: 'slate', kind: 'FLOW', sigHtml: '<b>Global script flow</b>', pills: '<span class="php-blk-pill">' + p.topLevelBlocks.length + ' blocks</span>', body: p.topLevelBlocks.map(function (b, bi) { return renderControlNode(b, 'g-' + bi); }).join('') }));
    if (out.length === 1) out.push('<div class="php-blk-node" data-tone="slate"><div class="php-blk-head"><span class="php-blk-sig">No PHP structure found in this file.</span></div></div>');
    out.push('</div></div>');
    return out.join('');
  }

  var EDGE_STYLE = { extends: { color: '#cbd5e1', triangle: true }, implements: { color: '#22d3ee', triangle: true }, trait: { color: '#a78bfa', triangle: true }, validates: { color: '#f59e0b' }, injects: { color: '#22c55e' }, uses: { color: '#38bdf8' }, calls: { color: '#94a3b8' }, queries: { color: '#14b8a6' }, relation: { color: '#14b8a6' } };
  function edgeLabelText(e) { var l = e.label || e.type; if (e.count > 1) l += ' ×' + e.count; return shorten(l, 28); }
  function umlNodeHeight(node) {
    if (!node.cls) return 86;
    var cls = node.cls, h = 68;
    var propLines = isModelClass(cls) && cls.fillable.length ? 1 : cls.properties.length;
    h += 32 + 16 * Math.min(Math.max(1, propLines), 4);
    h += 32 + 16 * Math.min(Math.max(1, cls.methods.length), 5);
    return h;
  }
  function selectGraph(project, current) {
    var start = new Set();
    current.parsed.classes.forEach(function (c) { start.add(c.fqcn.toLowerCase()); });
    var include = new Set();
    if (ui.umlAll || !start.size || project.nodes.length <= 20) project.nodes.forEach(function (n) { include.add(n.key); });
    else {
      start.forEach(function (k) { if (project.byKey.has(k)) include.add(k); });
      project.edges.forEach(function (e) {
        if (include.has(e.from) && project.byKey.has(e.to)) include.add(e.to);
        if (include.has(e.to) && project.byKey.has(e.from)) include.add(e.from);
      });
    }
    project.edges.forEach(function (e) {
      if (include.has(e.from) && project.stubs.has(e.to)) include.add(e.to);
      if (include.has(e.to) && project.stubs.has(e.from)) include.add(e.from);
    });
    var nodes = [];
    include.forEach(function (k) { if (project.byKey.has(k)) nodes.push(project.byKey.get(k)); else if (project.stubs.has(k)) nodes.push(project.stubs.get(k)); });
    return { nodes: nodes, edges: project.edges.filter(function (e) { return include.has(e.from) && include.has(e.to); }) };
  }
  function renderUml(project, current) {
    var graph = selectGraph(project, current);
    if (!graph.nodes.length) return '<div class="php-viz php-viz-canvas"><div class="php-viz-empty">This file has no classes, interfaces, traits or enums to map. Open a PHP class file, or open the demo folder for the full Orders example.</div></div>';
    var cols = [[], [], [], [], []];
    graph.nodes.forEach(function (n) { n._role = roleOf(n); cols[n._role.col].push(n); });
    cols.forEach(function (list) { list.sort(function (a, b) { return a.fqcn.localeCompare(b.fqcn); }); });
    var pos = new Map(), maxX = 0, maxY = 0;
    cols.forEach(function (list, ci) {
      var y = 40;
      list.forEach(function (n) {
        var x = 40 + ci * 340, h = umlNodeHeight(n);
        pos.set(n.key, { x: x, y: y, w: 244, h: h, node: n });
        y += h + 34; maxX = Math.max(maxX, x + 244); maxY = Math.max(maxY, y);
      });
    });
    var gw = maxX + 50, gh = maxY + 20, svgEdges = [], usedTypes = {};
    graph.edges.forEach(function (e) {
      var a = pos.get(e.from), b = pos.get(e.to); if (!a || !b) return;
      usedTypes[e.type] = 1;
      var fwd = b.x + b.w / 2 >= a.x + a.w / 2;
      var sx = fwd ? a.x + a.w : a.x, sy = a.y + a.h / 2, ex = fwd ? b.x : b.x + b.w, ey = b.y + b.h / 2;
      var dir = fwd ? 1 : -1, c = Math.max(38, Math.abs(ex - sx) * 0.45);
      var d = 'M' + sx + ' ' + sy + ' C' + (sx + dir * c) + ' ' + sy + ' ' + (ex - dir * c) + ' ' + ey + ' ' + ex + ' ' + ey;
      var label = edgeLabelText(e), mx = (sx + ex) / 2, my = (sy + ey) / 2, lw = label.length * 5.2 + 10;
      svgEdges.push('<g class="php-uml-edgeg" data-a="' + esc(e.from) + '" data-b="' + esc(e.to) + '"><path class="php-uml-edge php-uml-e-' + esc(e.type) + '" d="' + d + '" marker-end="url(#php-m-' + esc(e.type) + ')" /><g class="php-uml-edge-label"><rect x="' + (mx - lw / 2) + '" y="' + (my - 16) + '" width="' + lw + '" height="15" /><text x="' + mx + '" y="' + (my - 5) + '" text-anchor="middle">' + esc(label) + '</text></g></g>');
    });
    var markers = Object.keys(usedTypes).map(function (type) {
      var st = EDGE_STYLE[type] || EDGE_STYLE.calls;
      if (st.triangle) return '<marker id="php-m-' + esc(type) + '" viewBox="0 0 10 10" refX="8.6" refY="5" markerWidth="10" markerHeight="10" orient="auto"><path d="M0,1 L9,5 L0,9 z" fill="#0b111b" stroke="' + st.color + '" stroke-width="1.4"/></marker>';
      return '<marker id="php-m-' + esc(type) + '" viewBox="0 0 10 10" refX="8.6" refY="5" markerWidth="8" markerHeight="8" orient="auto"><path d="M0,1 L9,5 L0,9 z" fill="' + st.color + '"/></marker>';
    }).join('');
    var nodeHtml = [];
    pos.forEach(function (p) {
      var n = p.node, r = n._role || roleOf(n), cls = n.cls, props = [], methods = [];
      if (!cls) props.push('<div>external reference</div>');
      else if (isModelClass(cls) && cls.fillable.length) props.push('<div><span class="php-uml-vis">+</span> $fillable = [' + esc(shorten(cls.fillable.join(', '), 32)) + ']</div>');
      else {
        cls.properties.slice(0, 4).forEach(function (pr) { props.push('<div><span class="php-uml-vis">' + visSymbol(pr.visibility) + '</span> $' + esc(pr.name) + (pr.type ? ' <span class="php-uml-type">' + esc(shorten(pr.type, 18)) + '</span>' : '') + '</div>'); });
        if (!props.length) props.push('<div class="php-uml-vis">—</div>');
      }
      if (cls) {
        cls.methods.slice(0, 5).forEach(function (m) { methods.push('<div><span class="php-uml-vis">' + (m.name === '__construct' ? '+' : visSymbol(m.visibility)) + '</span> <span class="php-uml-mname">' + esc(m.name) + '</span>(' + esc(shorten(m.params.map(function (x) { return (x.type ? x.type + ' ' : '') + '$' + x.name; }).join(', '), 26)) + ')</div>'); });
        if (cls.methods.length > 5) methods.push('<div class="php-uml-vis">+' + (cls.methods.length - 5) + ' more methods</div>');
        if (!methods.length) methods.push('<div class="php-uml-vis">—</div>');
      }
      var pathShort = n.stub ? 'external' : (n.filePath || '').split('/').slice(-2).join('/');
      var href = n.filePath ? ' data-file="' + esc(n.filePath) + '" title="Open ' + esc(n.filePath) + '"' : '';
      nodeHtml.push('<div class="php-uml-node' + (n.stub ? ' php-uml-stub' : '') + '" data-col="' + r.tone + '" data-node="' + esc(n.key) + '"' + href + ' style="left:' + p.x + 'px;top:' + p.y + 'px;width:' + p.w + 'px;height:' + p.h + 'px"><div class="php-uml-node-head">' + (r.stereo ? '<div class="php-uml-stereo">' + esc(r.stereo) + '</div>' : '') + '<div class="php-uml-name">' + esc(n.name) + '<span class="php-uml-role">' + esc(r.role) + '</span></div><div class="php-uml-node-path">' + esc(pathShort) + '</div></div><div class="php-uml-comp"><div class="php-uml-comp-title">Properties</div>' + props.join('') + '</div><div class="php-uml-comp"><div class="php-uml-comp-title">Methods</div>' + methods.join('') + '</div></div>');
    });
    var minis = [];
    pos.forEach(function (p) { minis.push('<rect x="' + p.x + '" y="' + p.y + '" width="' + p.w + '" height="' + p.h + '" rx="10" fill="' + (TONES[(p.node._role || roleOf(p.node)).tone] || '#64748b') + '" fill-opacity="0.55" />'); });
    return '<div class="php-viz php-viz-canvas"><div class="php-uml"><div class="php-uml-viewport" data-php-pan="uml"><div class="php-uml-stage" data-gw="' + gw + '" data-gh="' + gh + '" style="width:' + gw + 'px;height:' + gh + 'px"><svg class="php-uml-svg" width="' + gw + '" height="' + gh + '" viewBox="0 0 ' + gw + ' ' + gh + '"><defs>' + markers + '</defs>' + svgEdges.join('') + '</svg>' + nodeHtml.join('') + '</div></div>' +
      '<div class="php-uml-legend"><div class="php-uml-legend-row"><span class="php-uml-legend-swatch"></span>injects / calls / queries</div><div class="php-uml-legend-row"><span class="php-uml-legend-swatch ext"></span>extends</div><div class="php-uml-legend-row"><span class="php-uml-legend-swatch impl"></span>implements</div><div class="php-uml-legend-row"><span class="php-uml-legend-swatch trait"></span>use trait</div></div>' +
      '<div class="php-uml-minimap"><svg viewBox="0 0 ' + gw + ' ' + gh + '" preserveAspectRatio="xMidYMid meet">' + minis.join('') + '</svg></div></div></div>';
  }

  function pluralize(w) { w = String(w || '').toLowerCase(); if (/y$/.test(w) && !/[aeiou]y$/.test(w)) return w.slice(0, -1) + 'ies'; if (/(s|x|z|ch|sh)$/.test(w)) return w + 'es'; return w + 's'; }
  function inferVerb(n) { return /^(store|create|add|place)$/.test(n) ? 'POST' : /^(update|amend|edit)$/.test(n) ? 'PUT' : /^(destroy|delete|cancel|remove)$/.test(n) ? 'DELETE' : 'GET'; }
  function inferPath(clsName, method) { var base = pluralize(String(clsName || '').replace(/Controller$/, '').toLowerCase()); return method === 'index' || method === 'store' ? base : base + '/{id}'; }
  function extractKeys(body, re) { var out = [], seen = new Set(), m; while ((m = re.exec(String(body || '')))) if (!seen.has(m[2])) { seen.add(m[2]); out.push(m[2]); } return out; }
  function extractRuleFields(body) { return extractKeys(body, /(['"])([\w.*]+)\1\s*=>/g); }
  function extractArrayKeys(body) { return extractKeys(body, /(['"])([\w.]+)\1\s*=>/g); }
  function extractOnlyFields(body) { var out = [], m, re = /->\s*only\s*\(\s*\[([^\]]*)\]\s*\)/g; while ((m = re.exec(body || ''))) parseStringArray(m[1]).forEach(function (k) { if (out.indexOf(k) === -1) out.push(k); }); return out; }
  function extractMutations(body) {
    var rows = [], seen = new Set(), m;
    var re = /(\$[A-Za-z_]\w*)\s*\[\s*(['"])([^'"]+)\2\s*\]\s*=\s*([^;]+);/g;
    while ((m = re.exec(body || ''))) {
      var rhs = trimStr(m[4]), key = m[3];
      var cast = /^\((?:int|float|double|bool|string|array)\)/.test(rhs) || /\b(intval|floatval|strtolower|strtoupper|json_encode|strtotime|trim)\s*\(/.test(rhs);
      rows.push({ op: (cast || seen.has(key)) ? 'mut' : 'add', key: key, note: shorten(rhs, 24) });
      seen.add(key);
    }
    var un = /unset\s*\(\s*\$\w+\s*\[\s*(['"])([^'"]+)\1\s*\]\s*\)/g;
    while ((m = un.exec(body || ''))) rows.push({ op: 'strip', key: m[2], note: 'unset()' });
    var ex = /Arr::except\s*\(\s*\$\w+\s*,\s*\[([^\]]*)\]\s*\)/g;
    while ((m = ex.exec(body || ''))) parseStringArray(m[1]).forEach(function (k) { rows.push({ op: 'strip', key: k, note: 'Arr::except' }); });
    return rows;
  }
  function isDynamic(body) { return /->\s*all\s*\(|\$\w+\s*->\s*\$|\b__get\b|\b__call\b/.test(String(body || '')); }
  function findMethod(cls, name) { return cls ? cls.methods.filter(function (m) { return m.name === name; })[0] || null : null; }
  function findModelNode(project, parsed, body, params) {
    var cands = [], m, re = /\b([A-Z]\w+)\s*::\s*(?:create|query|find|findOrFail|where|first|all|update|insert|make)\s*\(/g;
    while ((m = re.exec(body || ''))) cands.push(m[1]);
    var re2 = /\bnew\s+([A-Z]\w+)\s*\(/g; while ((m = re2.exec(body || ''))) cands.push(m[1]);
    (params || []).forEach(function (p) { if (p.type) cands.push(p.type); });
    for (var i = 0; i < cands.length; i++) { var t = resolveName(project, cands[i], parsed); if (t && t.cls && isModelClass(t.cls)) return t; }
    return null;
  }
  function traceProcedural(parsed) {
    var fnCount = parsed.functions.length, htmlCount = parsed.htmlBlocks.length;
    return { busLabel: 'Template Output', transforms: 0, steps: [
      { label: 'HTTP Entry', title: 'CLI / PHP script', action: 'index.php', lines: ['Defines: ' + fnCount + ' function' + (fnCount === 1 ? '' : 's')], tone: 'slate', schema: [], arrowIn: '' },
      { label: 'Script flow', title: 'Top-level code', action: 'procedural', lines: ['Top-level blocks: ' + parsed.topLevelBlocks.length], tone: 'green', schema: parsed.topLevelBlocks.slice(0, 6).map(function (b) { return { op: 'keep', key: shorten(b.sig || b.kind, 30), note: b.kind }; }), arrowIn: 'runs' },
      { label: 'Output', title: 'Inline HTML / echo', action: 'template output', lines: [htmlCount + ' inline HTML block' + (htmlCount === 1 ? '' : 's')], tone: 'cyan', schema: parsed.htmlBlocks.slice(0, 4).map(function (h) { return { op: 'keep', key: 'L' + h.startLine + '-' + h.endLine, note: 'HTML' }; }), arrowIn: 'renders' }
    ] };
  }
  function traceFlow(project, current, entry) {
    var parsed = current.parsed, cls = entry.cls, method = entry.method, route = entry.route;
    if (!cls || !method) return traceProcedural(parsed);
    var steps = [], ctrlBody = method.bodyClean || '', reqNode = null, reqParam = null;
    method.params.forEach(function (p) {
      if (reqNode || !p.type) return;
      var t = resolveName(project, p.type, parsed); if (!t) return;
      if ((t.name.slice(-7) === 'Request' && t.name !== 'Request') || hasMethod(t.cls, 'rules')) { reqNode = t; reqParam = p; }
    });
    var validated = reqNode && reqNode.cls && findMethod(reqNode.cls, 'rules') ? extractRuleFields(findMethod(reqNode.cls, 'rules').bodyClean) : [];
    var onlyFields = extractOnlyFields(ctrlBody);
    onlyFields.forEach(function (k) { if (validated.indexOf(k) === -1) validated.push(k); });
    var verb = route ? route.method : inferVerb(method.name), uri = route ? route.uri : '/' + inferPath(cls.name, method.name);
    steps.push({ label: 'HTTP Entry', title: verb + ' ' + uri, action: 'incoming request', lines: ['Payload: ' + (validated.length ? validated.join(', ') : 'read from request')], tone: 'slate', schema: validated.slice(0, 10).map(function (k) { return { op: 'keep', key: k, note: 'payload' }; }), arrowIn: '' });
    if (reqNode) steps.push({ label: 'Validation', title: reqNode.name, action: 'validates & strips', lines: ['rules(): ' + validated.length + ' field' + (validated.length === 1 ? '' : 's'), '$' + (reqParam ? reqParam.name : 'request') + '->validated()'], tone: 'amber', schema: validated.slice(0, 12).map(function (k) { return { op: 'keep', key: k, note: 'validated' }; }), arrowIn: 'request payload' });
    var injected = [], propMap = {};
    cls.properties.forEach(function (p) { if (p.promoted && p.type) { injected.push('$' + p.name + ' = ' + p.type); propMap[p.name.toLowerCase()] = p.type; } });
    var ctrlMut = extractMutations(ctrlBody);
    var pstr = method.params.map(function (p) { return (p.type ? p.type + ' ' : '') + '$' + p.name; }).join(', ');
    steps.push({ label: 'Controller', title: cls.name, action: '::' + method.name + '()', lines: ['Params: ' + (pstr || 'none'), injected.length ? 'Injects: ' + injected.join(', ') : ''], tone: 'purple', schema: ctrlMut, arrowIn: reqNode ? '$request->validated()' : 'payload', dynamic: isDynamic(ctrlBody) });
    var svcNode = null, svcMethodName = '', svcMethod = null, sm, sre = /\$this\s*->\s*(\w+)\s*->\s*(\w+)\s*\(/g;
    while ((sm = sre.exec(ctrlBody))) {
      var pt = propMap[sm[1].toLowerCase()]; if (!pt) continue;
      var t = resolveName(project, pt, parsed); if (!t || !t.cls || t === reqNode || isModelClass(t.cls)) continue;
      svcNode = t; svcMethodName = sm[2]; svcMethod = findMethod(t.cls, sm[2]); break;
    }
    var svcBody = '', modelNode = null;
    if (svcNode) {
      svcBody = svcMethod ? svcMethod.bodyClean || '' : '';
      var svcMut = extractMutations(svcBody);
      modelNode = findModelNode(project, parsed, svcBody, svcMethod ? svcMethod.params : []) || findModelNode(project, parsed, ctrlBody, method.params);
      steps.push({ label: 'Service', title: svcNode.name, action: '::' + svcMethodName + '()', lines: [svcMut.length ? 'Mutates: ' + svcMut.map(function (r) { return r.key; }).slice(0, 4).join(', ') : 'No inline array changes'], tone: 'green', schema: svcMut, arrowIn: 'delegates to service', dynamic: isDynamic(svcBody) });
    } else modelNode = findModelNode(project, parsed, ctrlBody, method.params);
    var vm = /\$([A-Za-z_]\w*)\s*=\s*(?:new\s+)?(?:[A-Z]\w+::create|\$this->\w+->\w+|\$\w+->store|new\s+[A-Z]\w+)\s*\(/.exec(svcBody || ctrlBody);
    var saveVar = vm ? vm[1] : modelNode ? modelNode.name.charAt(0).toLowerCase() + modelNode.name.slice(1) : 'record';
    var saveCall = '$' + saveVar + '->save()';
    if (!/->\s*save\s*\(/.test(svcBody + ctrlBody)) {
      if (/::create\s*\(/.test(svcBody + ctrlBody)) saveCall = modelNode ? modelNode.name + '::create()' : 'INSERT';
      else if (/->\s*update\s*\(/.test(svcBody + ctrlBody)) saveCall = '$' + saveVar + '->update()';
    }
    if (modelNode) {
      var mcls = modelNode.cls, mrows = [];
      mcls.fillable.slice(0, 10).forEach(function (k) { mrows.push({ op: 'keep', key: k, note: 'fillable' }); });
      Object.keys(mcls.casts).forEach(function (k) { mrows.push({ op: 'mut', key: k, note: String(mcls.casts[k]) }); });
      mcls.hidden.forEach(function (k) { mrows.push({ op: 'strip', key: k, note: 'hidden' }); });
      steps.push({ label: 'Model', title: modelNode.name + ' Model', action: 'hydrates attrs', lines: ['$fillable: ' + mcls.fillable.length + ' · $casts: ' + Object.keys(mcls.casts).length + ' · $hidden: ' + mcls.hidden.length], tone: 'teal', schema: mrows, arrowIn: 'hydrates ' + (mcls.fillable.length ? 'fillable' : 'attributes') });
      var tableName = mcls.table || pluralize(modelNode.name), tbl = project.tables.get(tableName.toLowerCase()), dbRows = [];
      if (tbl) tbl.columns.slice(0, 16).forEach(function (c) { dbRows.push({ op: 'keep', key: c.name, note: shorten(c.flags || c.type, 20) }); });
      else { dbRows.push({ op: 'keep', key: 'id', note: 'PK' }); mcls.fillable.slice(0, 10).forEach(function (k) { dbRows.push({ op: 'keep', key: k, note: 'column' }); }); dbRows.push({ op: 'keep', key: 'created_at', note: 'timestamp' }, { op: 'keep', key: 'updated_at', note: 'timestamp' }); }
      steps.push({ label: 'Database', title: tableName + ' table', action: saveCall, lines: ['Source: ' + (tbl ? (tbl.file || 'schema') : 'fallback (no .sql or migration loaded)'), 'Columns: ' + (tbl ? tbl.columns.length : dbRows.length) + ' · ' + saveCall], tone: 'slate', schema: dbRows, arrowIn: saveCall });
      var resM = /\b([A-Z]\w*Resource)\s*(?:::\s*collection|\()/.exec(ctrlBody), resNode = resM ? resolveName(project, resM[1], parsed) : null;
      var hiddenRows = mcls.hidden.map(function (k) { return { op: 'strip', key: k, note: 'hidden' }; });
      if (resNode && resNode.cls) {
        var ta = findMethod(resNode.cls, 'toArray'), keys = ta ? extractArrayKeys(ta.bodyClean) : [], rrows = keys.slice(0, 12).map(function (k) { return { op: 'add', key: k, note: 'exposed' }; });
        hiddenRows.forEach(function (r) { if (keys.indexOf(r.key) === -1) rrows.push(r); });
        var isColl = /::\s*collection/.test(ctrlBody);
        steps.push({ label: 'Response', title: resNode.name, action: isColl ? '::collection()' : 'new ' + resNode.name + '()', lines: ['toArray(): ' + keys.length + ' keys', mcls.hidden.length ? 'Stripped: ' + mcls.hidden.join(', ') : 'Nothing hidden'], tone: 'cyan', schema: rrows, arrowIn: isColl ? 'toCollection()' : 'toResource()' });
      } else if (/response\s*\(\s*\)\s*-?>\s*json/.test(ctrlBody)) {
        var keys2 = extractArrayKeys(ctrlBody), stm = /setStatusCode\s*\(\s*(\d{3})\s*\)|->\s*json\s*\([^,]+,\s*(\d{3})\s*\)|->\s*json\s*\(\s*null\s*,\s*(\d{3})/.exec(ctrlBody);
        var status = stm ? (stm[1] || stm[2] || stm[3]) : '';
        var rrows2 = keys2.slice(0, 10).map(function (k) { return { op: 'add', key: k, note: 'json key' }; }); hiddenRows.forEach(function (r) { rrows2.push(r); });
        var jlabel = 'HTTP ' + (status || 200) + ' JSON';
        steps.push({ label: 'Response', title: 'JSON Response', action: 'response()->json()', lines: ['Return shape: ' + (keys2.length ? keys2.join(', ') : 'empty / null')], tone: 'cyan', schema: rrows2, arrowIn: jlabel });
      } else if (/\bview\s*\(|View::make/.test(ctrlBody)) {
        var vkeys = extractArrayKeys(ctrlBody);
        steps.push({ label: 'Response', title: 'Blade View', action: 'view()', lines: ['View data: ' + (vkeys.length ? vkeys.join(', ') : 'compact() / none')], tone: 'cyan', schema: vkeys.slice(0, 10).map(function (k) { return { op: 'keep', key: k, note: 'view data' }; }), arrowIn: 'Blade View' });
      } else {
        var redir = /\bredirect\s*\(/.test(ctrlBody);
        steps.push({ label: 'Response', title: redir ? 'Redirect' : 'HTTP Response', action: redir ? 'redirect()' : 'return', lines: ['Return value from ' + cls.name + '::' + method.name + '()'], tone: 'cyan', schema: [], arrowIn: redir ? 'Redirect' : 'HTTP Response' });
      }
    } else {
      var rk = extractArrayKeys(ctrlBody);
      if (/\bview\s*\(|View::make/.test(ctrlBody)) steps.push({ label: 'Response', title: 'Blade View', action: 'view()', lines: ['View data: ' + (rk.length ? rk.join(', ') : 'compact() / none')], tone: 'cyan', schema: rk.slice(0, 10).map(function (k) { return { op: 'keep', key: k, note: 'view data' }; }), arrowIn: 'Blade View' });
      else steps.push({ label: 'Response', title: 'JSON Response', action: 'response()->json()', lines: ['Return shape: ' + (rk.length ? rk.join(', ') : 'parsed from controller')], tone: 'cyan', schema: rk.slice(0, 10).map(function (k) { return { op: 'add', key: k, note: 'json key' }; }), arrowIn: 'response' });
    }
    var transforms = 0;
    steps.forEach(function (s) { (s.schema || []).forEach(function (f) { if (f.op !== 'keep') transforms++; }); });
    return { steps: steps, busLabel: (modelNode ? modelNode.name : 'Payload') + ' Data DTO', transforms: transforms };
  }
  function getFlowEntries(project, current) {
    var entries = [];
    current.parsed.classes.forEach(function (cls) {
      cls.methods.forEach(function (m) {
        if (m.visibility !== 'public' || m.name === '__construct') return;
        var route = project.routes.filter(function (r) { return r.action === m.name && (r.controller === cls.name || r.controller.split('\\').pop() === cls.name); })[0] || null;
        entries.push({ label: (route ? route.method + ' ' + route.uri + ' → ' : '') + cls.name + '@' + m.name, cls: cls, method: m, route: route });
      });
    });
    if (!entries.length && current.parsed.functions.length) current.parsed.functions.forEach(function (fn) { entries.push({ label: fn.name + '()', cls: null, method: fn, route: null }); });
    if (!entries.length) entries.push({ label: 'Global script flow', cls: null, method: null, route: null });
    return entries;
  }
  var FLOW_ICONS = { add: '+', mut: '~', strip: '−', keep: '✓' };
  function flowCardHtml(step) {
    var lines = (step.lines || []).filter(Boolean).map(function (l) { return '<div class="php-flow-line">' + esc(l) + '</div>'; }).join('');
    var schema = step.schema && step.schema.length
      ? '<div class="php-flow-schema"><div class="php-flow-schema-title">' + esc(step.label) + ' fields</div>' + step.schema.map(function (f) { return '<div class="php-flow-field ' + f.op + '"><span class="php-flow-ico">' + FLOW_ICONS[f.op] + '</span><span class="php-flow-fname">' + esc(f.key) + '</span>' + (f.note ? '<span class="php-flow-note">' + esc(f.note) + '</span>' : '') + '</div>'; }).join('') + '</div>'
      : '<div class="php-flow-schema is-empty">no field changes detected</div>';
    return '<div class="php-flow-cardwrap"><div class="php-flow-card" data-col="' + step.tone + '"><div class="php-flow-stage-label">' + esc(step.label) + '</div><div class="php-flow-title">' + esc(step.title) + '</div><div class="php-flow-action">' + esc(step.action) + '</div>' + lines + (step.dynamic ? '<div class="php-flow-dynamic">⚡ Dynamic keys</div>' : '') + '</div>' + schema + '</div>';
  }
  function flowArrowHtml(label) {
    if (!label) return '<div class="php-flow-arrow" aria-hidden="true"></div>';
    return '<div class="php-flow-arrow" aria-hidden="true"><span class="php-flow-arrow-label">' + esc(label) + '</span><span class="php-flow-arrow-glyph">→</span></div>';
  }
  function renderFlow(project, current) {
    var entries = getFlowEntries(project, current), idx = Math.min(Math.max(0, ui.flowIndex), entries.length - 1);
    var flow = traceFlow(project, current, entries[idx]), steps = flow.steps, rows = [steps.slice(0, 4)];
    if (steps.length > 4) rows.push(steps.slice(4));
    function rowHtml(list) { var h = '<div class="php-flow-row">'; list.forEach(function (st, i) { if (i > 0) h += flowArrowHtml(st.arrowIn); h += '<div class="php-flow-step">' + flowCardHtml(st) + '</div>'; }); return h + '</div>'; }
    var html = '<div class="php-viz php-viz-canvas"><div class="php-flow"><div class="php-flow-viewport" data-php-pan="flow"><div class="php-flow-stage">' + rowHtml(rows[0]);
    if (rows[1]) html += '<div class="php-flow-bus"><span class="php-flow-bus-line"></span><span class="php-flow-bus-label">' + esc(flow.busLabel) + '</span></div>' + rowHtml(rows[1]);
    html += '</div></div><div class="php-flow-legend"><span><b>+</b>added field</span><span><b>~</b>mutated field</span><span><b>−</b>stripped field</span><span><b>✓</b>kept field</span></div></div></div>';
    return html;
  }

  function blockStats(parsed) {
    var methods = [], lines = String(parsed.text || '').split('\n').length, max = 0;
    parsed.classes.forEach(function (c) { c.methods.forEach(function (m) { methods.push(m); }); });
    parsed.functions.forEach(function (f) { methods.push(f); });
    methods.forEach(function (m) { if (m.complexity > max) max = m.complexity; });
    var level = max <= 5 ? 'low' : max <= 10 ? 'low-medium' : max <= 20 ? 'medium' : 'high';
    return { lines: lines, methods: methods.length, unit: parsed.classes.length ? 'Methods' : 'Functions', complexity: level };
  }
  function umlStats(project, current) {
    var g = selectGraph(project, current), real = g.nodes.filter(function (n) { return !n.stub; }).length, edges = g.edges.length;
    return { classes: real, connections: edges, complexity: (real <= 1 && edges === 0) ? 'standalone' : edges > real * 1.6 ? 'coupled' : 'modular' };
  }
  function flowStats(project, current) {
    var entries = getFlowEntries(project, current), idx = Math.min(Math.max(0, ui.flowIndex), entries.length - 1), flow = traceFlow(project, current, entries[idx]);
    return { steps: flow.steps.length, transforms: flow.transforms || 0, complexity: 'modular' };
  }
  function chipHtml(l, v) { return '<span class="chip">' + esc(l) + ': <b>' + esc(v) + '</b></span>'; }
  function zoomControls(kind) {
    return '<button type="button" class="php-viz-btn" data-php-action="fit" data-kind="' + kind + '">Fit to screen</button>' +
      '<button type="button" class="php-viz-btn" data-php-action="zoom-out" data-kind="' + kind + '" title="Zoom out">−</button>' +
      '<span class="php-viz-btn php-viz-zoom" data-php-zoom>' + Math.round((ui[kind] && ui[kind].k ? ui[kind].k : 1) * 100) + '%</span>' +
      '<button type="button" class="php-viz-btn" data-php-action="zoom-in" data-kind="' + kind + '" title="Zoom in">+</button>';
  }
  function paint() {
    var content = document.getElementById('content');
    if (!content || !CURRENT) return;
    var project = CURRENT.project, current = CURRENT, parsed = current.parsed, tab = ui.tab;
    var entries = getFlowEntries(project, current);
    if (ui.flowIndex >= entries.length) ui.flowIndex = 0;
    var chips = '', controls = '';
    if (tab === 'block') {
      var bs = blockStats(parsed);
      chips = chipHtml('Lines', bs.lines) + chipHtml(bs.unit, bs.methods) + chipHtml('Complexity', bs.complexity);
      controls = '<button type="button" class="php-viz-btn" data-php-action="expand-all">Expand All</button><button type="button" class="php-viz-btn" data-php-action="collapse-all">Collapse All</button><button type="button" class="php-viz-btn" data-php-action="show-source">Open Raw Source</button>';
    } else if (tab === 'uml') {
      var us = umlStats(project, current);
      chips = chipHtml('Classes', us.classes) + chipHtml('Connections', us.connections) + chipHtml('Complexity', us.complexity);
      if (project.nodes.length > 20) controls += '<button type="button" class="php-viz-btn' + (!ui.umlAll ? ' is-active' : '') + '" data-php-action="uml-focus">Focused Neighborhood</button><button type="button" class="php-viz-btn' + (ui.umlAll ? ' is-active' : '') + '" data-php-action="uml-all">All Project Classes</button>';
      controls += zoomControls('uml');
    } else {
      var fs = flowStats(project, current);
      chips = chipHtml('Steps', fs.steps) + chipHtml('Transformations', fs.transforms) + chipHtml('Complexity', fs.complexity);
      if (entries.length > 1) entries.forEach(function (en, i) { controls += '<button type="button" class="php-viz-btn' + (i === ui.flowIndex ? ' is-active' : '') + '" data-php-action="flow-route" data-index="' + i + '" title="' + esc(en.label) + '">' + esc(shorten(en.label, 34)) + '</button>'; });
      controls += zoomControls('flow');
    }
    var sub = parsed.namespace ? 'namespace ' + parsed.namespace : current.file.path;
    var head = '<div class="page-head"><div><h2><span class="ext-badge php">PHP</span> ' + esc(current.file.name) + '</h2><p class="sub">' + esc(sub) + '</p></div><div class="head-chips">' + chips + '</div></div>';
    var tabs = '<div class="php-viz-tabs">' + ['block:Block View', 'uml:Class Map', 'flow:Data Flow'].map(function (pair) { var b = pair.split(':'); return '<button type="button" class="php-viz-tab' + (tab === b[0] ? ' is-active' : '') + '" data-php-action="tab" data-tab="' + b[0] + '">' + b[1] + '</button>'; }).join('') + '</div>';
    var canvasHtml = tab === 'uml' ? renderUml(project, current) : tab === 'flow' ? renderFlow(project, current) : renderBlock(project, current);
    content.innerHTML = '<div class="php-viz">' + head + '<div class="php-viz-bar">' + tabs + '<div class="php-viz-ctrls">' + controls + '</div></div>' + canvasHtml + '</div>';
    if (tab === 'uml') { bindPanZoom('uml'); bindUmlHover(); }
    else if (tab === 'flow') bindPanZoom('flow');
  }
  function applyTransform(kind) {
    var root = document.querySelector(kind === 'uml' ? '.php-uml' : '.php-flow'); if (!root) return;
    var stage = root.querySelector(kind === 'uml' ? '.php-uml-stage' : '.php-flow-stage'), st = ui[kind];
    if (!stage || !st) return;
    stage.style.transform = 'translate(' + st.x + 'px,' + st.y + 'px) scale(' + st.k + ')';
    var z = root.querySelector('[data-php-zoom]') || document.querySelector('[data-php-zoom]');
    if (z) z.textContent = Math.round(st.k * 100) + '%';
  }
  function fitViewport(kind) {
    var root = document.querySelector(kind === 'uml' ? '.php-uml' : '.php-flow'); if (!root) return;
    var viewport = root.querySelector('[data-php-pan]'), stage = root.querySelector(kind === 'uml' ? '.php-uml-stage' : '.php-flow-stage'), st = ui[kind];
    if (!viewport || !stage || !st) return;
    var gw = parseFloat(stage.getAttribute('data-gw')) || stage.offsetWidth || 1000, gh = parseFloat(stage.getAttribute('data-gh')) || stage.offsetHeight || 600;
    var vw = viewport.clientWidth || 900, vh = viewport.clientHeight || 500;
    var k = Math.max(0.25, Math.min(2.5, Math.min(1.12, (vw - 26) / gw, (vh - 26) / gh)));
    st.k = k; st.x = (vw - gw * k) / 2; st.y = (vh - gh * k) / 2;
    applyTransform(kind);
  }
  function adjustZoom(kind, factor) {
    var root = document.querySelector(kind === 'uml' ? '.php-uml' : '.php-flow'); if (!root) return;
    var viewport = root.querySelector('[data-php-pan]'), st = ui[kind]; if (!viewport || !st) return;
    var cx = viewport.clientWidth / 2, cy = viewport.clientHeight / 2, k2 = Math.max(0.2, Math.min(2.5, st.k * factor));
    st.x = cx - (cx - st.x) * (k2 / st.k); st.y = cy - (cy - st.y) * (k2 / st.k); st.k = k2;
    applyTransform(kind);
  }
  function bindPanZoom(kind) {
    var root = document.querySelector(kind === 'uml' ? '.php-uml' : '.php-flow'); if (!root) return;
    var viewport = root.querySelector('[data-php-pan]'), stage = root.querySelector(kind === 'uml' ? '.php-uml-stage' : '.php-flow-stage'), st = ui[kind];
    if (!viewport || !stage || !st) return;
    if (kind === 'flow') {
      var rows = stage.querySelectorAll('.php-flow-row'), maxCols = 1;
      Array.prototype.forEach.call(rows, function (row) { maxCols = Math.max(maxCols, row.children.length); });
      st.gw = 60 + maxCols * 224 + Math.max(0, maxCols - 1) * 66; st.gh = rows.length * 330 + (rows.length > 1 ? 50 : 0) + 30;
      stage.setAttribute('data-gw', String(st.gw)); stage.setAttribute('data-gh', String(st.gh));
    }
    var drag = null;
    viewport.addEventListener('pointerdown', function (e) {
      if (e.target.closest('.php-uml-node') || e.button !== 0) return;
      drag = { x: e.clientX, y: e.clientY, ox: st.x, oy: st.y, id: e.pointerId };
      viewport.classList.add('is-panning'); try { viewport.setPointerCapture(e.pointerId); } catch (err) { /* no-op */ }
    });
    viewport.addEventListener('pointermove', function (e) { if (!drag || e.pointerId !== drag.id) return; st.x = drag.ox + e.clientX - drag.x; st.y = drag.oy + e.clientY - drag.y; applyTransform(kind); });
    function stop() { if (!drag) return; drag = null; viewport.classList.remove('is-panning'); }
    viewport.addEventListener('pointerup', stop); viewport.addEventListener('pointercancel', stop);
    viewport.addEventListener('wheel', function (e) {
      e.preventDefault(); var r = viewport.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
      var k2 = Math.max(0.2, Math.min(2.5, st.k * (e.deltaY < 0 ? 1.12 : 0.89)));
      st.x = mx - (mx - st.x) * (k2 / st.k); st.y = my - (my - st.y) * (k2 / st.k); st.k = k2;
      applyTransform(kind);
    }, { passive: false });
    if (!st.fitted) { fitViewport(kind); st.fitted = true; } else applyTransform(kind);
  }
  function bindUmlHover() {
    var root = document.querySelector('.php-uml'); if (!root) return;
    var nodes = Array.prototype.slice.call(root.querySelectorAll('.php-uml-node')), edges = Array.prototype.slice.call(root.querySelectorAll('.php-uml-edgeg'));
    function dimConnectivity(id) {
      var connected = new Set([id]);
      edges.forEach(function (g) { if (g.getAttribute('data-a') === id) connected.add(g.getAttribute('data-b')); if (g.getAttribute('data-b') === id) connected.add(g.getAttribute('data-a')); });
      nodes.forEach(function (n) { n.classList.toggle('php-uml-dim', !connected.has(n.getAttribute('data-node'))); });
      edges.forEach(function (g) { g.classList.toggle('php-uml-dim', !(g.getAttribute('data-a') === id || g.getAttribute('data-b') === id)); });
    }
    function clearDim() { nodes.forEach(function (n) { n.classList.remove('php-uml-dim'); }); edges.forEach(function (g) { g.classList.remove('php-uml-dim'); }); }
    nodes.forEach(function (n) { if (n.classList.contains('php-uml-stub')) return; n.addEventListener('mouseenter', function () { dimConnectivity(n.getAttribute('data-node')); }); n.addEventListener('mouseleave', clearDim); });
  }
  function directChild(node, cls) { for (var i = 0; i < node.children.length; i++) if (node.children[i].classList && node.children[i].classList.contains(cls)) return node.children[i]; return null; }
  function toggleRaw(button) {
    if (!CURRENT) return;
    var holder = button.closest('.php-blk-node') || button.parentNode, raw = directChild(holder, 'php-blk-raw');
    if (raw) { raw.style.display = raw.style.display === 'none' ? 'block' : 'none'; return; }
    var start = parseInt(button.getAttribute('data-start'), 10) || 0, end = parseInt(button.getAttribute('data-end'), 10) || start;
    if (!start) return;
    var all = String(CURRENT.text || '').split('\n'), limited = end - start + 1 > 80;
    var shown = all.slice(start - 1, Math.min(end, start - 1 + 80)).join('\n');
    raw = document.createElement('div'); raw.className = 'php-blk-raw';
    raw.innerHTML = '<pre>' + esc(shown) + '</pre><div class="php-blk-raw-foot"><span>' + (limited ? '+' + (end - start + 1 - 80) + ' more lines · showing first 80' : 'Lines ' + start + '–' + end) + '</span><button type="button" class="php-viz-btn" data-php-action="show-source">Open Raw Source Code</button></div>';
    holder.insertBefore(raw, directChild(holder, 'php-blk-body') || null);
  }
  function handleAction(e) {
    var el = e.target.closest('[data-php-action]'); if (!el) return;
    var act = el.getAttribute('data-php-action');
    if (act === 'toggle') { var node = el.closest('.php-blk-node'); if (node) node.classList.toggle('is-collapsed'); return; }
    if (act === 'raw') { e.preventDefault(); toggleRaw(el); return; }
    if (act === 'expand-all' || act === 'collapse-all') {
      Array.prototype.forEach.call(document.querySelectorAll('.php-blk .php-blk-node'), function (n) { if (n.querySelector('.php-blk-body')) n.classList.toggle('is-collapsed', act === 'collapse-all'); });
      return;
    }
    if (act === 'tab') { ui.tab = el.getAttribute('data-tab'); var c = document.getElementById('content'); if (c) c.innerHTML = ''; paint(); return; }
    if (act === 'uml-all') { ui.umlAll = true; ui.uml.fitted = false; paint(); return; }
    if (act === 'uml-focus') { ui.umlAll = false; ui.uml.fitted = false; paint(); return; }
    if (act === 'fit') { fitViewport(el.getAttribute('data-kind')); return; }
    if (act === 'zoom-in') { adjustZoom(el.getAttribute('data-kind'), 1.2); return; }
    if (act === 'zoom-out') { adjustZoom(el.getAttribute('data-kind'), 0.83); return; }
    if (act === 'flow-route') { ui.flowIndex = parseInt(el.getAttribute('data-index'), 10) || 0; ui.flow.fitted = false; paint(); return; }
    if (act === 'show-source') { var b = document.querySelector('.seg-btn[data-view="source"]'); if (b && !b.disabled) b.click(); return; }
  }
  function attach() { if (ATTACHED) return; ATTACHED = true; document.addEventListener('click', handleAction); }
  async function renderPhp(text, file) {
    var b = window.FolderLensBridge;
    if (!b || !file) return;
    attach();
    var files = b.getFiles ? (b.getFiles() || []) : [], rootName = b.getRootName ? b.getRootName() : '';
    var project = await buildProject(files, rootName, file, text);
    if (b.getActivePath && b.getActivePath() !== file.path) return;
    var entry = project.parsedFiles.filter(function (pf) { return pf.path === file.path; })[0];
    var parsed = entry ? entry.parsed : parseFile(text, file.path);
    CURRENT = { file: file, text: String(text || ''), project: project, parsed: parsed };
    if (ui.fileKey !== file.path) {
      ui.fileKey = file.path; ui.tab = 'block'; ui.umlAll = false; ui.flowIndex = 0;
      ui.uml = { x: 0, y: 0, k: 1, fitted: false }; ui.flow = { x: 0, y: 0, k: 1, fitted: false };
    }
    paint();
  }
  window.FolderLensPhp = { render: renderPhp, parse: parseFile };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', attach);
  else attach();

})();
