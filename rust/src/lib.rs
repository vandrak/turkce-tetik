use std::collections::BTreeSet;

#[derive(Clone, Debug, PartialEq)]
pub enum Json {
    Null,
    Bool(bool),
    Num(f64),
    Str(String),
    Arr(Vec<Json>),
    Obj(Vec<(String, Json)>),
}
impl Json {
    pub fn get(&self, k: &str) -> Option<&Json> {
        if let Json::Obj(v) = self {
            v.iter().find(|(n, _)| n == k).map(|x| &x.1)
        } else {
            None
        }
    }
    pub fn string(&self) -> &str {
        if let Json::Str(s) = self { s } else { "" }
    }
    pub fn strings(&self) -> Vec<String> {
        if let Json::Arr(a) = self {
            a.iter()
                .filter_map(|x| {
                    if let Json::Str(s) = x {
                        Some(s.clone())
                    } else {
                        None
                    }
                })
                .collect()
        } else {
            vec![]
        }
    }
}
pub fn parse_json(s: &str) -> Result<Json, String> {
    let mut p = Parser { s, i: 0 };
    let v = p.value()?;
    p.ws();
    if p.i != s.len() {
        return Err("trailing JSON".into());
    }
    Ok(v)
}
struct Parser<'a> {
    s: &'a str,
    i: usize,
}
impl<'a> Parser<'a> {
    fn ws(&mut self) {
        while self.i < self.s.len() && self.s.as_bytes()[self.i].is_ascii_whitespace() {
            self.i += 1
        }
    }
    fn value(&mut self) -> Result<Json, String> {
        self.ws();
        let b = *self.s.as_bytes().get(self.i).ok_or("unexpected EOF")?;
        match b {
            b'n' => {
                self.lit("null")?;
                Ok(Json::Null)
            }
            b't' => {
                self.lit("true")?;
                Ok(Json::Bool(true))
            }
            b'f' => {
                self.lit("false")?;
                Ok(Json::Bool(false))
            }
            b'"' => Ok(Json::Str(self.string()?)),
            b'[' => self.array(),
            b'{' => self.object(),
            _ => self.number(),
        }
    }
    fn lit(&mut self, x: &str) -> Result<(), String> {
        if self.s[self.i..].starts_with(x) {
            self.i += x.len();
            Ok(())
        } else {
            Err("invalid literal".into())
        }
    }
    fn string(&mut self) -> Result<String, String> {
        self.i += 1;
        let mut out = String::new();
        while self.i < self.s.len() {
            let c = self.s[self.i..].chars().next().unwrap();
            self.i += c.len_utf8();
            match c {
                '"' => return Ok(out),
                '\\' => {
                    let e = self.s[self.i..].chars().next().ok_or("escape EOF")?;
                    self.i += e.len_utf8();
                    match e {
                        '"' => out.push('"'),
                        '\\' => out.push('\\'),
                        '/' => out.push('/'),
                        'n' => out.push('\n'),
                        'r' => out.push('\r'),
                        't' => out.push('\t'),
                        'b' => out.push('\u{8}'),
                        'f' => out.push('\u{c}'),
                        'u' => {
                            let h = self.s.get(self.i..self.i + 4).ok_or("unicode escape")?;
                            self.i += 4;
                            let n = u16::from_str_radix(h, 16).map_err(|_| "unicode escape")?;
                            out.push(char::from_u32(n as u32).ok_or("unicode scalar")?)
                        }
                        _ => return Err("bad escape".into()),
                    }
                }
                _ => out.push(c),
            }
        }
        Err("unterminated string".into())
    }
    fn array(&mut self) -> Result<Json, String> {
        self.i += 1;
        let mut a = vec![];
        loop {
            self.ws();
            if self.s.as_bytes().get(self.i) == Some(&b']') {
                self.i += 1;
                break;
            }
            if !a.is_empty() {
                if self.s.as_bytes().get(self.i) != Some(&b',') {
                    return Err("array comma".into());
                }
                self.i += 1
            }
            a.push(self.value()?)
        }
        Ok(Json::Arr(a))
    }
    fn object(&mut self) -> Result<Json, String> {
        self.i += 1;
        let mut a = vec![];
        loop {
            self.ws();
            if self.s.as_bytes().get(self.i) == Some(&b'}') {
                self.i += 1;
                break;
            }
            if !a.is_empty() {
                if self.s.as_bytes().get(self.i) != Some(&b',') {
                    return Err("object comma".into());
                }
                self.i += 1;
                self.ws()
            }
            if self.s.as_bytes().get(self.i) != Some(&b'"') {
                return Err("object key".into());
            }
            let k = self.string()?;
            self.ws();
            if self.s.as_bytes().get(self.i) != Some(&b':') {
                return Err("object colon".into());
            }
            self.i += 1;
            a.push((k, self.value()?))
        }
        Ok(Json::Obj(a))
    }
    fn number(&mut self) -> Result<Json, String> {
        let st = self.i;
        while self.i < self.s.len() && b"-+0123456789.eE".contains(&self.s.as_bytes()[self.i]) {
            self.i += 1
        }
        Ok(Json::Num(self.s[st..self.i].parse().map_err(|_| "number")?))
    }
}
pub fn quote(s: &str) -> String {
    let mut o = String::from("\"");
    for c in s.chars() {
        match c {
            '"' => o.push_str("\\\""),
            '\\' => o.push_str("\\\\"),
            '\n' => o.push_str("\\n"),
            '\r' => o.push_str("\\r"),
            '\t' => o.push_str("\\t"),
            c if c < ' ' => o.push_str(&format!("\\u{:04x}", c as u32)),
            c => o.push(c),
        }
    }
    o.push('"');
    o
}
pub fn sade(s: &str) -> String {
    s.chars()
        .flat_map(|c| match c {
            'İ' | 'I' | 'ı' | 'i' => vec!['i'],
            'Ç' | 'ç' => vec!['c'],
            'Ğ' | 'ğ' => vec!['g'],
            'Ö' | 'ö' => vec!['o'],
            'Ş' | 'ş' => vec!['s'],
            'Ü' | 'ü' => vec!['u'],
            'Â' | 'â' => vec!['a'],
            'Î' | 'î' => vec!['i'],
            'Û' | 'û' => vec!['u'],
            _ => c.to_lowercase().collect(),
        })
        .collect()
}
const EK: &[&str] = &[
    "lar", "ler", "i", "u", "yi", "yu", "si", "su", "ni", "nu", "a", "e", "ya", "ye", "na", "ne",
    "da", "de", "ta", "te", "nda", "nde", "dan", "den", "tan", "ten", "ndan", "nden", "in", "un",
    "nin", "nun", "la", "le", "yla", "yle", "im", "um", "imiz", "umuz", "iniz", "unuz", "miz",
    "muz", "niz", "nuz", "lik", "luk", "li", "lu", "siz", "suz", "mak", "mek", "ma", "me", "dir",
    "dur", "tir", "tur", "il", "ul", "ir", "ur", "ar", "er", "iyor", "uyor", "yor", "acak", "ecek",
    "yacak", "yecek", "mis", "mus", "di", "du", "ti", "tu", "sin", "sun", "siniz", "sunuz", "mali",
    "meli", "inca", "ince", "unca", "unce", "arak", "erek", "yarak", "yerek", "ip", "up", "yip",
    "yup", "ici", "ucu", "r", "yin", "abil", "ebil", "yabil", "yebil",
];
fn uyum(g: &str, e: &str) -> bool {
    let v = e.chars().find(|c| *c == 'a' || *c == 'e');
    let son = g.chars().rev().find(|c| "aeiou".contains(*c));
    !matches!((v, son), (Some('a'), Some('e')) | (Some('e'), Some('a')))
}
pub fn govdeler(w: &str) -> BTreeSet<String> {
    let mut set = BTreeSet::from([w.to_owned()]);
    let mut q = vec![w.to_owned()];
    while let Some(s) = q.pop() {
        for e in EK {
            if !s.ends_with(e) {
                continue;
            }
            let n = s.len() - e.len();
            if n < if e.len() == 1 { 4 } else { 3 } {
                continue;
            }
            let g = &s[..n];
            if uyum(g, e) && set.insert(g.to_owned()) {
                q.push(g.to_owned())
            }
        }
    }
    set
}
pub fn ekli(w: &str, t: &str) -> bool {
    if w == t {
        return true;
    }
    let targets = govdeler(t);
    govdeler(w).iter().any(|g| {
        if g.chars().count() < 3 {
            return false;
        }
        if targets.contains(g) {
            return true;
        }
        if g != w {
            if let Some(c) = g.chars().last() {
                let to = match c {
                    'b' => 'p',
                    'd' => 't',
                    'g' => 'k',
                    _ => return false,
                };
                let mut z = g[..g.len() - c.len_utf8()].to_owned();
                z.push(to);
                return targets.contains(&z);
            }
        }
        false
    })
}
#[derive(Clone, Debug)]
pub struct Record {
    pub name: String,
    pub description: String,
    pub path: String,
    pub triggers: Vec<String>,
    pub olumsuz: Vec<String>,
    pub nasil: String,
}
pub fn records(v: &Json) -> Vec<Record> {
    let a = match v {
        Json::Arr(x) => x,
        Json::Obj(_) => match v.get("kayitlar") {
            Some(Json::Arr(x)) => x,
            _ => return vec![],
        },
        _ => return vec![],
    };
    a.iter()
        .map(|r| Record {
            name: r.get("name").map(|x| x.string()).unwrap_or("").into(),
            description: r
                .get("description")
                .map(|x| x.string())
                .unwrap_or("")
                .into(),
            path: r.get("path").map(|x| x.string()).unwrap_or("").into(),
            triggers: r.get("triggers").map(|x| x.strings()).unwrap_or_default(),
            olumsuz: r.get("olumsuz").map(|x| x.strings()).unwrap_or_default(),
            nasil: r.get("nasil").map(|x| x.string()).unwrap_or("").into(),
        })
        .collect()
}
fn words(s: &str) -> (String, BTreeSet<String>) {
    let n = sade(s);
    let clean: String = n
        .chars()
        .map(|c| {
            if c.is_ascii_alphanumeric() || c == '-' || c == '\'' {
                c
            } else {
                ' '
            }
        })
        .collect();
    let d = format!(
        " {} ",
        clean.split_whitespace().collect::<Vec<_>>().join(" ")
    );
    let set = d
        .split(' ')
        .filter(|s| s.len() > 2)
        .map(str::to_owned)
        .collect();
    (d, set)
}
pub fn input_words(s: &str) -> (String, BTreeSet<String>) {
    words(s)
}
fn phrase(s: &str) -> Vec<String> {
    sade(s)
        .chars()
        .map(|c| {
            if c.is_ascii_alphanumeric() || c == '-' || c == '\'' {
                c
            } else {
                ' '
            }
        })
        .collect::<String>()
        .split_whitespace()
        .filter(|x| x.len() > 2)
        .map(str::to_owned)
        .collect()
}
fn phrase_in(p: &str, set: &BTreeSet<String>) -> bool {
    let ps = phrase(p);
    !ps.is_empty() && ps.iter().all(|t| set.iter().any(|s| ekli(s, t)))
}
const STOP: &str = "skill agent this that with from when use using icin olan bunu simdi nasil neden nedir bugun istiyorum yap yapar misin lutfen daha gibi sonra once bana benim bir hepsini bunlari whenever should wants needs about their user";
fn score(i: &str, r: &Record, dur: &[String]) -> i32 {
    let (d, set) = words(i);
    let stop: BTreeSet<_> = dur.iter().cloned().collect();
    let name = sade(&r.name);
    let mut n = 0;
    if name.len() > 3 && d.contains(&format!(" {} ", name)) {
        n += 8
    }
    for p in name.split(['-', '_', ' ']) {
        if p.len() > 2 && !STOP.split(' ').any(|x| x == p) && set.contains(p) {
            n += 2
        }
    }
    let mut desc = BTreeSet::new();
    for p in sade(&r.description).split(|c: char| !c.is_ascii_alphanumeric() && c != '-') {
        if p.len() > 4 && !STOP.split(' ').any(|x| x == p) {
            desc.insert(p.to_owned());
        }
    }
    for p in desc {
        if set.contains(&p) {
            n += 1
        }
    }
    let ekvar = |p: &str| {
        let k = p.len().saturating_sub(3).max(4).min(p.len());
        set.iter().any(|s| ekli(s, p))
            || (p.len() >= 7 && set.iter().any(|s| s.starts_with(&p[..k])))
    };
    for t in &r.triggers {
        let clean = sade(t)
            .chars()
            .map(|c| {
                if c.is_ascii_alphanumeric() || c == '-' {
                    c
                } else {
                    ' '
                }
            })
            .collect::<String>();
        let clean = clean.trim();
        if clean.is_empty() {
            continue;
        }
        if d.contains(&format!(" {}", clean)) {
            n += 7;
            continue;
        }
        let ps: Vec<_> = clean
            .split_whitespace()
            .filter(|p| p.len() > 2 && !STOP.split(' ').any(|x| x == *p) && !stop.contains(*p))
            .collect();
        if ps.len() == 1 {
            let p = ps[0];
            if set.contains(p) {
                n += if p.len() >= 5 { 4 } else { 2 }
            } else if p.len() >= 4 && ekvar(p) {
                n += 3
            }
        } else if ps.len() >= 2 {
            let got = ps.iter().filter(|p| ekvar(p)).count();
            if got == ps.len() {
                n += 7
            } else if got >= 2 && got * 3 >= ps.len() * 2 {
                n += 4
            }
        }
    }
    n
}
pub fn matches(
    input: &str,
    rs: &[Record],
    threshold: f64,
    dur: &[String],
    negative: &Json,
) -> Vec<(usize, i32)> {
    let (_, set) = words(input);
    let forced = phrase(input);
    let force = forced
        .windows(2)
        .position(|w| w[0] == "skill")
        .and_then(|p| forced.get(p + 1))
        .cloned();
    let mut out = vec![];
    for (idx, r) in rs.iter().enumerate() {
        let extra = negative
            .get(&r.name)
            .map(|v| v.strings())
            .unwrap_or_default();
        if r.olumsuz
            .iter()
            .chain(extra.iter())
            .any(|p| phrase_in(p, &set))
        {
            continue;
        }
        let mut p = score(input, r, dur);
        if force.as_deref() == Some(sade(&r.name).as_str()) {
            p += 100
        }
        if (p as f64) >= threshold {
            out.push((idx, p))
        }
    }
    out.sort_by(|a, b| b.1.cmp(&a.1));
    if let Some(max) = out.first().map(|x| x.1) {
        out.retain(|x| x.1 as f64 >= max as f64 / 2.0)
    }
    out.truncate(3);
    out
}
pub fn explain(
    input: &str,
    rs: &[Record],
    threshold: f64,
    dur: &[String],
    negative: &Json,
) -> String {
    let (_, set) = words(input);
    let mut rows: Vec<(&Record, i32, bool)> = rs
        .iter()
        .map(|r| {
            let extra = negative
                .get(&r.name)
                .map(|v| v.strings())
                .unwrap_or_default();
            let blocked = r
                .olumsuz
                .iter()
                .chain(extra.iter())
                .any(|p| phrase_in(p, &set));
            (r, score(input, r, dur), blocked)
        })
        .filter(|(_, p, blocked)| *p > 0 || *blocked)
        .collect();
    rows.sort_by(|a, b| b.1.cmp(&a.1));
    rows.truncate(5);
    let mut out = format!("Eşik: {}", threshold);
    if rows.is_empty() {
        out.push_str("\nHiçbir skill'den puan gelmedi.");
    }
    for (r, p, blocked) in rows {
        let state = if blocked {
            "olumsuz tetik tuttu, önerilmez"
        } else if (p as f64) >= threshold {
            return_explain_row(&mut out, r, p, "", true);
            continue;
        } else {
            "eşik altında, önerilmez"
        };
        out.push_str(&format!("\n{}: {} puan ({})", r.name, p, state));
        explain_details(&mut out, input, r, dur);
    }
    out
}
fn return_explain_row(out: &mut String, r: &Record, p: i32, _: &str, recommended: bool) {
    out.push_str(&format!(
        "\n{}: {} puan (önerilir, güven {})",
        r.name,
        p,
        confidence(p)
    ));
    let _ = recommended;
}
fn explain_details(out: &mut String, input: &str, r: &Record, dur: &[String]) {
    let (d, set) = words(input);
    let stop: BTreeSet<_> = dur.iter().cloned().collect();
    let mut details: Vec<(i32, String)> = vec![];
    let name = sade(&r.name);
    if name.len() > 3 && d.contains(&format!(" {} ", name)) {
        details.push((8, format!("skill adı istemde geçiyor: {}", r.name)));
    }
    for part in name.split(['-', '_', ' ']) {
        if part.len() > 2 && !STOP.split(' ').any(|x| x == part) && set.contains(part) {
            details.push((2, format!("ad parçası: {}", part)));
        }
    }
    for part in sade(&r.description).split(|c: char| !c.is_ascii_alphanumeric() && c != '-') {
        if part.len() > 4 && !STOP.split(' ').any(|x| x == part) && set.contains(part) {
            details.push((1, format!("açıklamada ortak sözcük: {}", part)));
        }
    }
    let ekvar = |p: &str| {
        set.iter().any(|s| ekli(s, p))
            || (p.len() >= 7
                && set
                    .iter()
                    .any(|s| s.starts_with(&p[..p.len().saturating_sub(3).max(4).min(p.len())])))
    };
    for trigger in &r.triggers {
        let clean = sade(trigger)
            .chars()
            .map(|c| {
                if c.is_ascii_alphanumeric() || c == '-' || c == '\'' {
                    c
                } else {
                    ' '
                }
            })
            .collect::<String>()
            .trim()
            .to_owned();
        if clean.is_empty() {
            continue;
        }
        if d.contains(&format!(" {}", clean)) {
            details.push((7, format!("tetik ifadesi tam geçiyor: \"{}\"", trigger)));
            continue;
        }
        let parts: Vec<_> = clean
            .split_whitespace()
            .filter(|p| p.len() > 2 && !STOP.split(' ').any(|x| x == *p) && !stop.contains(*p))
            .collect();
        if parts.len() == 1 {
            let p = parts[0];
            if set.contains(p) {
                details.push((
                    if p.len() >= 5 { 4 } else { 2 },
                    format!("tek sözcüklü tetik: \"{}\"", trigger),
                ))
            } else if p.len() >= 4 && ekvar(p) {
                details.push((3, format!("tek sözcüklü tetik, ekli hâl: \"{}\"", trigger)))
            }
        } else if parts.len() >= 2 {
            let got = parts.iter().filter(|p| ekvar(p)).count();
            if got == parts.len() {
                details.push((7, format!("tetik sözcüklerinin hepsi var: \"{}\"", trigger)))
            } else if got >= 2 && got * 3 >= parts.len() * 2 {
                details.push((
                    4,
                    format!(
                        "tetik sözcüklerinin {}/{} kadarı var: \"{}\"",
                        got,
                        parts.len(),
                        trigger
                    ),
                ))
            }
        }
    }
    for (n, why) in details {
        out.push_str(&format!("\n  +{} {}", n, why));
    }
}
pub fn confidence(p: i32) -> &'static str {
    if p >= 15 {
        "yüksek"
    } else if p >= 10 {
        "orta"
    } else {
        "düşük"
    }
}
pub fn instruction(rs: &[Record], hits: &[(usize, i32)]) -> String {
    let mut s = String::from(
        "Türkçe tetik eşleşmesi. İstek bu işe uyuyorsa ilgili skill'i kullan: ortamın skill aracıyla çağır ya da SKILL.md dosyasını okuyup talimatını uygula. Uymuyorsa yok say.\n",
    );
    for (i, (ix, p)) in hits.iter().enumerate() {
        if i > 0 {
            s.push('\n')
        }
        let r = &rs[*ix];
        s.push_str(&format!(
            "- {} → {} [güven: {}]",
            r.name,
            r.path,
            confidence(*p)
        ));
        if !r.nasil.is_empty() {
            s.push_str(&format!(" ({})", r.nasil))
        }
    }
    s
}
pub fn json_obj(k: &str, v: &str) -> String {
    format!("{{{}:{}}}", quote(k), quote(v))
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn turkish_fold() {
        assert_eq!(sade("İ ı I i ÇĞÖŞÜ"), "i i i i cgosu")
    }
    #[test]
    fn suffixes() {
        assert!(ekli("kitabi", "kitap"));
        assert!(ekli("kalemler", "kalem"));
        assert!(!ekli("kalemlar", "kalem"));
        assert!(!ekli("kod", "kot"))
    }
    #[test]
    fn json_parser() {
        assert_eq!(
            parse_json(r#"{"x":["a",1]}"#)
                .unwrap()
                .get("x")
                .unwrap()
                .strings(),
            vec!["a"]
        )
    }
}
