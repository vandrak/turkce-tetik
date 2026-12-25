use std::{
    env, fs,
    io::{self, Read, Write},
    path::PathBuf,
};
use turkce_tetik_rs::{Json, explain, instruction, matches, parse_json, quote, records, sade};
fn main() {
    std::process::exit(run())
}
fn run() -> i32 {
    let args: Vec<String> = env::args().skip(1).collect();
    let mut stdin = String::new();
    if io::stdin().read_to_string(&mut stdin).is_err() {
        return 0;
    }
    let mut envname = None;
    let explain_mode = args.iter().any(|a| a == "--acikla");
    let wrong_mode = args.iter().any(|a| a == "--yanlis");
    let mut free = vec![];
    let mut i = 0;
    while i < args.len() {
        if args[i] == "--ortam" {
            if i + 1 < args.len() {
                envname = Some(args[i + 1].clone());
                i += 1
            }
        } else if !args[i].starts_with("--") {
            free.push(args[i].clone())
        }
        i += 1
    }
    let valid = [
        "claude",
        "codex",
        "gemini",
        "antigravity",
        "hermes",
        "devin",
        "qwen",
        "droid",
        "metin",
    ];
    if let Some(e) = &envname {
        if !valid.contains(&e.as_str()) {
            eprintln!(
                "turkce-tetik: bilinmeyen ortam \"{}\". Seçenekler: claude, codex, gemini, devin, qwen, droid, antigravity, hermes, metin",
                e
            );
            return 2;
        }
    }
    let data = if free.is_empty() {
        parse_json(&stdin).unwrap_or(Json::Str(stdin.clone()))
    } else {
        Json::Str(free.join(" "))
    };
    let input = if let Json::Str(s) = &data {
        s.clone()
    } else {
        [
            "prompt",
            "submitted_prompt",
            "lastUserInput",
            "user_message",
        ]
        .iter()
        .find_map(|k| data.get(k).map(|x| x.string().to_owned()))
        .filter(|x| !x.is_empty())
        .or_else(|| {
            data.get("extra")
                .and_then(|x| x.get("user_message"))
                .map(|x| x.string().to_owned())
        })
        .unwrap_or_default()
    };
    let input = input.trim().to_owned();
    let home = env::var("TURKCE_TETIK_HOME")
        .or_else(|_| env::var("CLAUDE_PLUGIN_DATA"))
        .map(PathBuf::from)
        .unwrap_or_else(|_| {
            env::var("USERPROFILE")
                .map(|h| PathBuf::from(h).join(".turkce-tetik"))
                .unwrap_or_else(|_| PathBuf::from(".turkce-tetik"))
        });
    if explain_mode || wrong_mode {
        let operands: Vec<_> = args
            .iter()
            .filter(|a| !a.starts_with("--") && **a != "--ortam")
            .cloned()
            .collect();
        if wrong_mode {
            if operands.len() < 2 {
                eprintln!("kullanım: node cli.js --yanlis skill-adi \"istem\"");
                return 2;
            }
            let skill = &operands[0];
            let wrong_input = operands[1..].join(" ");
            let Ok(raw_index) = fs::read_to_string(home.join("index.json")) else {
                eprintln!("turkce-tetik: index.json okunamadı");
                return 1;
            };
            let Ok(idx) = parse_json(&raw_index) else {
                eprintln!("turkce-tetik: index.json okunamadı");
                return 1;
            };
            let stop = idx.get("durdur").map(|x| x.strings()).unwrap_or_default();
            let (_, words) = turkce_tetik_rs::input_words(&wrong_input);
            let fill = "skill agent this that with from when use using icin olan bunu simdi nasil neden nedir bugun istiyorum yap yapar misin lutfen daha gibi sonra once bana benim bir hepsini bunlari whenever should wants needs about their user";
            let mut ordered = vec![];
            for word in sade(&wrong_input)
                .split(|c: char| !c.is_ascii_alphanumeric() && c != '-' && c != '\'')
            {
                if word.len() > 2
                    && words.contains(word)
                    && !ordered.iter().any(|x| x == word)
                    && !fill.split(' ').any(|x| x == word)
                    && !stop.iter().any(|x| x == word)
                {
                    ordered.push(word.to_owned());
                }
            }
            let phrase = ordered.join(" ");
            if phrase.is_empty() {
                eprintln!("turkce-tetik: istemde kaydedilecek ayırt edici sözcük yok");
                return 1;
            }
            let negatives = fs::read_to_string(home.join("yanlis.json"))
                .ok()
                .and_then(|s| parse_json(&s).ok())
                .unwrap_or(Json::Obj(vec![]));
            let mut obj = match negatives {
                Json::Obj(v) => v,
                _ => vec![],
            };
            let entry = obj.iter_mut().find(|(k, _)| k == skill);
            if let Some((_, Json::Arr(a))) = entry {
                if !a.iter().any(|x| x.string() == phrase) {
                    a.push(Json::Str(phrase.clone()));
                }
                if a.len() > 50 {
                    a.remove(0);
                }
            } else {
                obj.push((skill.clone(), Json::Arr(vec![Json::Str(phrase.clone())])));
            }
            let _ = fs::create_dir_all(&home);
            let _ = fs::write(
                home.join("yanlis.json"),
                format!("{}\n", stringify(&Json::Obj(obj))),
            );
            println!("{} için olumsuz tetik eklendi: \"{}\"", skill, phrase);
            return 0;
        }
        if let Ok(raw) = fs::read_to_string(home.join("index.json")) {
            if let Ok(idx) = parse_json(&raw) {
                let rs = records(&idx);
                let stop = idx.get("durdur").map(|x| x.strings()).unwrap_or_default();
                let neg = fs::read_to_string(home.join("yanlis.json"))
                    .ok()
                    .and_then(|s| parse_json(&s).ok())
                    .unwrap_or(Json::Obj(vec![]));
                let threshold = threshold();
                println!("{}", explain(&input, &rs, threshold, &stop, &neg));
                return 0;
            }
        }
        return 1;
    }
    if input.is_empty()
        || input.starts_with('/')
        || input.starts_with('<')
        || (input.chars().count() > 600 && !input.contains("skill "))
    {
        return 0;
    }
    if envname.as_deref() == Some("antigravity") && !antigravity_new(&home, &data) {
        return 0;
    }
    let raw = match fs::read_to_string(home.join("index.json")) {
        Ok(s) => s,
        Err(_) => return 0,
    };
    let idx = match parse_json(&raw) {
        Ok(v) => v,
        Err(_) => return 0,
    };
    let rs = records(&idx);
    let stop = idx.get("durdur").map(|x| x.strings()).unwrap_or_default();
    let neg = fs::read_to_string(home.join("yanlis.json"))
        .ok()
        .and_then(|s| parse_json(&s).ok())
        .unwrap_or(Json::Obj(vec![]));
    let th = threshold();
    let hits = matches(&input, &rs, th, &stop, &neg);
    if hits.is_empty() {
        return 0;
    }
    let text = instruction(&rs, &hits);
    let output = match envname.as_deref().unwrap_or("metin") {
        "metin" => format!("{}\n", text),
        "hermes" => format!("{{\"context\":{}}}", quote(&text)),
        "antigravity" => format!(
            "{{\"injectSteps\":[{{\"systemMessage\":{{\"systemMessage\":{}}}}}]}}",
            quote(&text)
        ),
        e => {
            let event = if e == "gemini" {
                "BeforeAgent"
            } else {
                "UserPromptSubmit"
            };
            format!(
                "{{\"hookSpecificOutput\":{{\"hookEventName\":{},\"additionalContext\":{}}}}}",
                quote(event),
                quote(&text)
            )
        }
    };
    let _ = io::stdout().write_all(output.as_bytes());
    0
}

fn threshold() -> f64 {
    env::var("TURKCE_TETIK_ESIK")
        .ok()
        .and_then(|s| s.parse::<f64>().ok())
        .filter(|x| x.is_finite() && *x > 0.0)
        .unwrap_or(7.0)
}
fn stringify(v: &Json) -> String {
    match v {
        Json::Null => "null".into(),
        Json::Bool(b) => b.to_string(),
        Json::Num(n) => n.to_string(),
        Json::Str(s) => quote(s),
        Json::Arr(a) => format!(
            "[{}]",
            a.iter().map(stringify).collect::<Vec<_>>().join(",")
        ),
        Json::Obj(o) => format!(
            "{{{}}}",
            o.iter()
                .map(|(k, v)| format!("{}:{}", quote(k), stringify(v)))
                .collect::<Vec<_>>()
                .join(",")
        ),
    }
}
fn antigravity_new(home: &std::path::Path, data: &Json) -> bool {
    let key: String = data
        .get("conversationId")
        .map(|x| {
            if x.string().is_empty() {
                String::from("-")
            } else {
                x.string().to_owned()
            }
        })
        .unwrap_or_else(|| String::from("-"));
    let prompt = data.get("lastUserInput").map(|x| x.string()).unwrap_or("");
    let path = home.join("antigravity-son.json");
    let old = fs::read_to_string(&path)
        .ok()
        .and_then(|s| parse_json(&s).ok())
        .unwrap_or(Json::Obj(vec![]));
    if old.get(&key).map(|x| x.string()) == Some(prompt) {
        return false;
    }
    let mut obj = match old {
        Json::Obj(v) => v,
        _ => vec![],
    };
    obj.retain(|(k, _)| k != &key);
    obj.push((key, Json::Str(prompt.into())));
    if obj.len() > 50 {
        obj.drain(0..obj.len() - 50);
    }
    let _ = fs::create_dir_all(home);
    let _ = fs::write(path, stringify(&Json::Obj(obj)));
    true
}
