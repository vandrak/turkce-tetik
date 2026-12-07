"use strict";
// Türkçe karaktersiz yazım da eşleşsin diye iki taraf aynı biçime indirilir.
const HARF = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", â: "a", î: "i", û: "u" };
const sade = (metin) => metin.toLocaleLowerCase("tr").replace(/[çğıöşüâîû]/g, (h) => HARF[h]);
module.exports = { sade };
