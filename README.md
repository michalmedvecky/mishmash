# MishMash – Létající dílna

Otevři index.html v prohlížeči. Hra funguje offline bez instalace, externích služeb a měření návštěvnosti. Pro ukládání deníku, aktuální výzvy, režimu a polohy jablka ve volném letu používá localStorage, pokud je dostupné. Na souborových URL závisí trvalost úložiště na prohlížeči.

Vyber až tři díly, spusť let a sleduj tečkovanou stopu. Ve čtvrté výzvě musí Mimo nést kámen. V nabídce ? lze kdykoli přepnout do volného letu. Deník obnoví vybavení klepnutím na pokus.

## Ověření

Spusť `node check.cjs` s Node 20+. Test prověří všech 42 výběrů v každé výzvě, první neúspěch a průchod až do volného letu pomocí náhradního DOM. Kontroluje i přetažení dílů, obnovení volného letu a načtení staršího deníku. Nenahrazuje test na dotykovém zařízení.

## První zkouška s dětmi

Nech dítě chvíli hrát bez rad. Sleduj, co udělá po prvním neúspěchu. Po prvním úspěchu nabídni možnost skončit. Pokud pokračuje, zeptej se, co se podle něj změní výměnou jednoho dílu. Zaznamenej si, jestli samo zkusí jinou sestavu i po úspěchu.

## Hosting

Stačí vystavit index.html jako statický soubor. Volitelný Dockerfile používá neprivilegovaný nginx na portu 8080. Nevyžaduje serverové úložiště.
