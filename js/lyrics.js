// Liedtexte zum Mitsingen (seit 0.81.0, Plan docs/plan-singen.md): erste Strophe unter den Noten, nur beim Instrument „Gesang“.
//
// Nur gemeinfreie Texte: alte Volkslieder und Dichter, die seit über 70 Jahren tot sind (z. B. Hey, Falk, Hoffmann von
// Fallersleben, Claudius, Schiller, Burns, Newton, Pierpont). Keine Texte, bei denen das unklar ist.
// Schreibweise: eine Silbe je Note, durch Leerzeichen getrennt; „-“ am Ende = das Wort geht weiter, „_“ = Silbe weiter halten.
// Das Ende eines Haltebogens zählt nicht mit (die App setzt das „_“ selbst). Passt die Zahl der Silben nicht genau zu den
// Noten, zeigt die App lieber gar keinen Text (withLyrics gibt das ABC unverändert zurück).

const T = {
  'stille-nacht': `Stil- _ le Nacht, hei- li- ge Nacht! Al- les schläft, ein- sam wacht nur das trau- te hoch- hei- li- ge Paar.
    Hol- der Kna- be im lo- cki- gen Haar, schlaf in himm- li- scher Ruh, _ schlaf _ in himm- li- scher Ruh!`,
  'o-tannenbaum': `O Tan- nen- baum, o Tan- nen- baum, wie treu sind dei- ne Blät- ter! Du grünst nicht nur zur Som- mer- zeit,
    nein, auch im Win- ter, wenn es schneit. O Tan- nen- baum, o Tan- nen- baum, wie treu sind dei- ne Blät- ter!`,
  'alle-jahre-wieder': `Al- le Jah- re wie- der kommt das _ Chris- tus- kind auf die Er- de nie- der, _ wo wir _ Men- schen sind.`,
  'leise-rieselt': `Lei- se rie- selt der Schnee, still und starr ruht der See, weih- nacht- lich glän- zet der Wald: Freu- e dich, Christ- kind kommt bald!`,
  'o-du-froehliche': `O du fröh- li- che, _ o du se- li- ge, _ gna- den- brin- gen- de Weih- nachts- zeit! Welt _ ging ver- lo- _ ren,
    Christ _ ward ge- bo- _ ren: Freu- _ e, _ freu- e dich, o Chris- ten- heit!`,
  'kling-gloeckchen': `Kling, Glöck- chen, klin- ge- lin- ge- ling, kling, Glöck- chen, kling! Lasst mich ein, ihr Kin- der, ist so kalt der Win- ter,
    öff- net mir die Tü- ren, lasst mich nicht er- frie- ren! Kling, Glöck- chen, klin- ge- lin- ge- ling, kling, Glöck- chen, kling!`,
  'lasst-uns-froh': `Lasst uns froh _ und _ mun- ter sein und uns recht _ von _ Her- zen freun! Lus- tig, lus- tig, tra- la- la- la- la!
    Bald ist Nik- _ laus- _ a- bend da, bald ist Nik- _ laus- _ a- bend da!`,
  'ihr-kinderlein': `Ihr Kin- der- lein, kom- met, o kom- met doch all! Zur Krip- pe her kom- met in Beth- le- hems Stall, und
    seht, was in die- ser hoch- hei- li- gen Nacht der Va- ter im Him- mel für Freu- de uns macht!`,
  'morgen-weihnachtsmann': `Mor- gen kommt der Weih- nachts- mann, kommt mit sei- nen Ga- ben. Kin- der, Va- ter und Ma- ma, auch so- gar der Groß- pa- pa,
    al- le, al- le sind wir da, war- ten dein mit Schmer- zen.`,
  'jingle-bells': `Jin- gle bells, jin- gle bells, jin- gle all the way! Oh, what fun it is to ride in a one- horse o- pen sleigh, hey!
    Jin- gle bells, jin- gle bells, jin- gle all the way! Oh, what fun it is to ride in a one- horse o- pen sleigh!`,
  'suesser-die-glocken': `Sü- ßer die Glo- cken nie klin- _ gen als zu der Weih- _ nachts- zeit, 's~ist, als ob En- ge- lein sin- _ gen
    wie- der von Frie- den und Freud, wie sie ge- sun- gen in se- li- ger Nacht, wie sie ge- sun- gen in se- li- ger Nacht.
    Glo- cken mit hei- li- gem Klang, _ klin- get die Er- de ent- lang!`,
  'es-ist-ein-ros': `Es ist ein Ros ent- sprun- gen aus ei- ner Wur- zel zart, wie uns die Al- ten sun- gen, von Jes- se kam die Art und
    hat ein Blüm- lein bracht mit- ten im kal- ten Win- ter, wohl zu der hal- ben Nacht.`,
  'morgen-kinder': `Mor- gen, Kin- der, wird's was ge- ben, mor- gen wer- den wir uns freun! Welch ein Ju- bel, welch ein Le- ben wird in un- serm Hau- se sein!
    Ein- mal wer- den wir noch wach, hei- ßa, dann ist Weih- nachts- tag!`,
  'ode-an-die-freude': `Freu- de, schö- ner Göt- ter- fun- ken, Toch- ter aus E- ly- si- um, wir be- tre- ten feu- er- trun- ken, Himm- li- sche, dein Hei- lig- tum.
    Dei- ne Zau- ber bin- den _ wie- der, was die _ Mo- de streng ge- teilt; al- le Men- schen wer- den Brü- der, wo dein sanf- ter Flü- gel weilt.`,
  'tochter-zion': `Toch- ter _ Zi- on, freu- _ _ _ _ e dich, jauch- _ _ _ _ ze laut, Je- ru- _ sa- _ lem! Sieh, _ _ _ _ dein Kö- nig kommt _ zu _ dir,
    ja, _ _ _ _ er kommt, der Frie- _ _ de- _ fürst. Toch- ter _ Zi- on, freu- _ _ _ _ e dich, jauch- _ _ _ _ ze laut, Je- ru- _ sa- _ lem!`,
  kuckuck: `Ku- ckuck! Ku- ckuck! ruft's aus dem Wald. Las- set uns sin- gen, tan- zen und sprin- gen! Früh- ling, Früh- ling wird es nun bald.`,
  'bruder-jakob': `Bru- der Ja- kob, Bru- der Ja- kob, schläfst du noch? Schläfst du noch? Hörst du nicht die Glo- cken? Hörst du nicht die Glo- cken? Ding dang dong, ding dang dong!`,
  'alle-voegel': `Al- le Vö- gel sind schon _ da, al- le Vö- gel, al- le! Welch ein Sin- gen, Mu- si- _ ziern, Pfei- fen, Zwit- schern, Ti- ri- _ liern!
    Früh- ling will nun ein- mar- _ schiern, kommt mit Sang und Schal- le.`,
  'fuchs-gans': `Fuchs, du hast die Gans ge- stoh- len, gib sie wie- der her, gib sie wie- der her! Sonst wird dich der Jä- ger ho- len mit dem Schieß- ge- wehr, _ _
    sonst wird dich der Jä- ger ho- len mit dem Schieß- ge- wehr.`,
  'kommt-ein-vogel': `Kommt ein Vo- gel ge- flo- gen, setzt sich nie- der auf mein' Fuß, hat ein' Zet- tel im Schna- bel, von der Mut- ter ein' Gruß.`,
  'der-mond': `Der Mond ist auf- ge- gan- gen, die gold- nen Stern- lein pran- gen am Him- mel hell und klar; der Wald steht schwarz und schwei- get, und
    aus den Wie- sen stei- get der wei- ße Ne- bel wun- der- bar.`,
  'gedanken-frei': `Die Ge- dan- ken sind _ frei, wer kann sie er- ra- ten, sie flie- hen vor- _ bei wie nächt- li- che Schat- ten. Kein
    Mensch kann sie wis- sen, kein Jä- ger er- schie- ßen. Es blei- bet da- _ bei: Die Ge- dan- _ ken sind frei!`,
  'muss-i-denn': `Muss i denn, muss i denn zum _ Städ- te- le hin- aus, Städ- te- le hin- aus, und _ du, mein Schatz, bleibst hier?
    Wenn i komm, wenn i komm, wenn i wie- der- um _ komm, wie- der- um _ komm, kehr i ein, mein Schatz, bei dir. Kann i gleich net all- weil bei dir sein,
    han i doch mein Freud an _ dir; wenn i komm, wenn i komm, wenn i wie- der- um komm, wie- der- um komm, kehr i ein, mein Schatz, bei dir.`,
  'amazing-grace': `A- ma- zing _ grace, how sweet the sound that saved a _ wretch like me! I once _ was _ lost, but now am _ _ found, was blind, but _ now I see.`,
  'auld-lang-syne': `Should auld ac- quaint- ance be for- got and nev- er brought to mind? Should auld ac- quaint- ance be for- got and days of auld lang syne? For
    auld _ lang _ syne, my dear, for auld _ lang _ syne, we'll take a cup o' kind- ness yet for auld _ lang _ syne.`,
  'kuckuck-esel': `Der Ku- ckuck und der E- sel, die hat- ten ei- nen Streit, wer _ wohl am bes- ten sän- ge, wer _ wohl am bes- ten sän- ge zur
    schö- nen Mai- en- zeit, zur schö- nen Mai- _ en- _ zeit.`,
};
export const hasLyrics = (id) => !!T[id];

// Noten einer ABC-Zeile: [{ tie }] – ohne Akkorde, Verzierungen und Felder
const bare = (line) => line.replace(/"[^"]*"/g, '').replace(/![^!]*!/g, '').replace(/\[[A-Za-z]:[^\]]*\]/g, '');
function notesOf(line) {
  const s = bare(line);
  const out = [], re = /[_^=]*[A-Ga-g][,']*[\d/]*([<>]*)(-?)/g;
  let m;
  while ((m = re.exec(s))) out.push({ tie: !!m[2] });
  return out;
}
const isMusic = (l) => l.trim() && !/^([A-Za-z]:|%)/.test(l);

// ---------- Text unter eigenen Stücken (seit 0.109.0, docs/plan-noteneditor.md) ----------
/** Eine Silbe robust lesen: 'Al-' = das Wort geht weiter, '_' = Ton weiter halten, '' = kein Text. ~ steht für ein Leerzeichen */
export function cleanSyllable(s) {
  if (typeof s !== 'string') return '';
  if (s.trim() === '_') return '_';
  const t = tidy(s);
  return LETTER.test(t) ? t : '';
}
const LETTER = /[\p{L}\p{N}]/u;
function tidy(s) {
  const t = s.replace(/[\u0000-\u001f\u007f-\u009f\u2028-\u202e]/g, ' ').trim();
  const body = t.replace(/[-_*|%\\]/g, '').replace(/&/g, '+').replace(/^[\s~]+|[\s~]+$/g, '').replace(/[\s~]+/g, '~').slice(0, 24);
  return body ? body + (/-$/.test(t) ? '-' : '') : '';
}
/** Getippter Text → Silben: Leerzeichen = nächstes Wort, - = nächste Silbe, _ = Ton weiter halten, * = Note ohne Text */
export function splitWords(text) {
  const out = [];
  for (const m of String(text).matchAll(/([^\s\-_*]+)(-?)|([_*])/g)) {
    if (m[3]) { out.push(m[3] === '_' ? '_' : ''); continue; }
    const s = tidy(m[1] + m[2]);
    if (!s) continue;
    // Einzelne Satzzeichen („ – “) bekommen keine eigene Note
    if (!LETTER.test(s)) { const k = out.length - 1; if (k >= 0 && out[k] && out[k] !== '_' && !/-$/.test(out[k])) out[k] = cleanSyllable(`${out[k]}~${s}`); continue; }
    out.push(s);
  }
  return out;
}
/** Silben → Text zum Bearbeiten */
export const joinWords = (list) => list.map((s, i) => { const t = s || '*'; return /-$/.test(t) && list[i + 1] && list[i + 1] !== '_' ? t : `${t} `; }).join('').trim();

// Silben trennen nach Regel: vor dem letzten Mitlaut, ch/sch/ck/ph/th bleiben zusammen. Trifft nicht jedes Wort,
// Vorsilben und zusammengesetzte Wörter kennt die Regel nicht – der Nutzer bessert die Striche nach.
const UNIT = /sch|ch|ck|ph|th|qu|./g, NUCLEUS = /äu|au|ei|eu|ai|ie|ee|aa|oo|ey|ay|[aeiouäöüy]/y;
const ONSET = /^(?:[bdfgkpt]r|[bfgkp]l|kn|gn|zw|sch[lmnrw])$/;
function splitWord(word) {
  const w = word.toLowerCase(), nuclei = [];
  for (let i = 0; i < w.length;) {
    NUCLEUS.lastIndex = i;
    const m = !(w[i] === 'y' && i === 0) && !(w[i] === 'u' && w[i - 1] === 'q') && NUCLEUS.exec(w);
    if (m) { nuclei.push([i, i + m[0].length]); i += m[0].length; } else i++;
  }
  const cuts = [];
  for (let k = 1; k < nuclei.length; k++) {
    const a = nuclei[k - 1][1], b = nuclei[k][0], units = w.slice(a, b).match(UNIT) || [];
    const n = units.length, two = n > 1 && ONSET.test(units[n - 2] + units[n - 1]);
    cuts.push(b - (two ? units[n - 2].length + units[n - 1].length : n ? units[n - 1].length : 0));
  }
  return [0, ...cuts].map((c, i) => word.slice(c, cuts[i])).join('-');
}
/** Alle Wörter ohne Trennstrich in Silben zerlegen */
export const hyphenate = (text) => String(text).replace(/[^\s*_]+/g, (w) => (w.includes('-') ? w : w.replace(/[\p{L}]+/gu, splitWord)));

/** Silben unter die Noten schreiben. words: je geschriebener Note eine Silbe ('' = keine), null = Pause */
export function putWords(abc, words) {
  if (!words || !words.some(Boolean)) return abc;
  let k = 0;
  const out = [];
  for (const line of abc.split('\n')) {
    out.push(line);
    if (!isMusic(line)) continue;
    const row = [];
    let rests = 0, some = false;
    for (let n = notesOf(line).length + (bare(line).match(/z/g) || []).length; n > 0; n--) {
      const w = words[k++];
      if (w === null) { rests++; continue; }
      // Achtung: abcjs gibt ein „_“ auch einer Pause. Stehen Pausen vor einer Note ohne Silbe, bekommt jede ihr eigenes
      if (!w || w === '_') for (let i = 0; i <= rests; i++) row.push('_'); else { row.push(w); some = true; }
      rests = 0;
    }
    if (some) out.push(`w: ${row.join(' ').replace(/- /g, '-').replace(/-(?=_)/g, '- ')}`);
  }
  return out.join('\n');
}
/** Verschiebung durch die eingefügten Zeilen: Stelle im ABC ohne Text → Stelle mit Text */
export function wordShift(plain, withText) {
  const add = [];   // [Stelle, Länge]
  const a = plain.split('\n'), b = withText.split('\n');
  let pos = 0, j = 0;
  a.forEach((line) => { j++; pos += line.length + 1; while (j < b.length && /^w:/.test(b[j])) { add.push([pos, b[j].length + 1]); j++; } });
  return (c) => c + add.reduce((s, [at, n]) => s + (c >= at ? n : 0), 0);
}

/** Text einer Strophe unter die Noten schreiben (w:-Zeilen). id = Lied-Id aus songs.js */
export function withLyrics(abc, id) {
  if (!T[id] || /^w:/m.test(abc)) return abc;
  const words = T[id].trim().split(/\s+/);
  // Mit Orchester stehen manche Stücke zweimal hintereinander (twice): dann kommt die Strophe auch zweimal
  let sung = 0, tied = false;
  abc.split('\n').filter(isMusic).forEach((l) => notesOf(l).forEach((n) => { if (!tied) sung++; tied = n.tie; }));
  if (!sung || sung % words.length) return abc;
  let k = 0, held = false;
  const out = [];
  for (const line of abc.split('\n')) {
    out.push(line);
    if (!isMusic(line)) continue;
    const row = notesOf(line).map((n) => { const w = held ? '_' : words[k++ % words.length]; held = n.tie; return w; });
    // abcjs trennt an „-“ und Leerzeichen; ein „-“ vor „_“ gehört noch zur Silbe davor
    if (row.length) out.push(`w: ${row.join(' ').replace(/- /g, '-').replace(/-(?=_)/g, '- ')}`);
  }
  return out.join('\n');
}
