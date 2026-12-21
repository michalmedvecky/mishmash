# Adaptace podle zvládnutí

Věk nevstupuje do výběru, odemykání ani stropu obtížnosti. Při stejné historii, preferencích a stejném náhodném semínku dostanou dva profily stejné možnosti. Čitelnost, zvuk, motorické nároky a rychlost animací se nastavují zvlášť. Historické věkové označení pilotu pouze popisuje původní sadu.

## Prvních šest oblastí

| Oblast | Pozorovatelný projev | Příklad změny obtížnosti |
|---|---|---|
| Plánování | Pošťák doručí zásilku přes klíč, hráč zvolí zásoby před cestou | Další závislý krok |
| Kombinatorika | Vynálezce najde další přípustnou sestavu | Další omezení rozpočtu |
| Experimentování | Let nebo Kuličková dráha po změně jediného parametru | Nová rušivá veličina |
| Prostorové vztahy | Rozložení nákladu na Voru a podpěr v Mostu | Další místo zatížení |
| Pracovní paměť | Ozvěna po skrytí ukázky | Jeden další prvek |
| Přizpůsobení pravidlu | Po změně větru hráč upraví dříve funkční plán | Jedna změna během cesty |

Přiřazení jsou hypotézy. Každá varianta má jednu hlavní oblast a explicitní důkaz. Vyřešení kombinované úlohy samo o sobě nezvyšuje všechny oblasti. Bez podpůrného měření je identifikace strategie neznámá. Sleduj zvlášť opakování, jiné zadání a jiný kontext.

## Výchozí pravidlo pro simulaci v0.5

1. Začni krátkou ukázkou a lehkou variantou s možností ihned zkusit těžší. Ulož nabídnutou obtížnost odděleně od nejvyšší doložené.
2. V oblasti počítej první hodnotitelný výsledek pro každé různé zadání při dané obtížnosti a verzi pravidel. Nápovědu, spolupráci, volné hraní, opuštění a chybu ovládání eviduj odděleně. Nejsou samostatným nezdarem.
3. Čtyři samostatné úspěchy z posledních pěti různých zadání na aktuální obtížnosti nabídnou další stupeň. Dva po sobě jdoucí samostatné nezdary na různých zadáních mají přednost a nabídnou o stupeň lehčí variantu. Po změně začni nové okno. Na okrajích nabídni jiný kontext nebo společné řešení.
4. Po opakování chyby v témže zadání okamžitě nabídni pomoc nebo jednodušší krok. Získané objevy a doložené maximum zůstávají. Při návratu hráč může zopakovat libovolnou dostupnou variantu.
5. Ulož důvod doporučení. Do pěti různých zadání ukaž „málo pozorování“. U jediného typu hry omez závěr na tuto hru. Další kontext ukaž samostatně, bez tvrzení o celkové inteligenci.

Prahy jsou laditelné hypotézy. Simulace musí zahrnout rychlé zvládnutí, přestřelení, dvojí doručení, náhodné pokusy, rozporné dovednosti a různé priority. Změna rodičovské priority ovlivní četnost nabídky, nikdy vyhodnocení ani přístup k příběhu.

## Čistý model v0.5

Pravidlo implementuje [games/adapt/skills.js](../games/adapt/skills.js) bez DOM, úložiště a hodin. Zatím ho nevolá žádná hra. Ověření `node check-skills.mjs` simuluje syntetické hráče.

- Vstupem je pozorování s runId, jednou dovedností, zadáním, stupněm, kontextem (hrou), verzí pravidel, výsledkem, pomocí a režimem. Jiné klíče model odmítne. createModel přijme jen úpravu prahů, takže věk, jméno ani jiný profil nemohou vstoupit. Stejná historie dává stejný výsledek.
- První pokus: hodnotí se jen první výsledek zadání na daném stupni a verzi pravidel. Opakování se počítá zvlášť. Druhá chyba v témže zadání vrátí doporučení help.
- Pomoc: rada a společné řešení se počítají zvlášť a nejsou nezdarem ani samostatným úspěchem. Zadání vyřešené s pomocí se později nepočítá jako samostatné. Totéž platí pro volné hraní, opuštění a chybu ovládání, ty zadání nespotřebují.
- Jiný kontext: výsledky se vedou i po hrách. S jedinou hrou má doporučení rozsah `context:hra` a text „Platí jen pro hru…“. Do pěti různých zadání nese `lowEvidence`.
- Každé doporučení nese akci (up, down, stay, help, together, other-context), stupně a důvod s kódem a seznamem zadání, která ho doložila. `explain` z něj sestaví českou větu pro rodiče.
- Dvojí doručení: už použité runId model nezmění. Pamatuje si posledních 500.
- Nabídka a doložené maximum jsou oddělené. Krok dolů maximum nesnižuje. Okno se po každé změně vyprázdní. Na nejlehčím stupni místo kroku dolů přijde together, na nejtěžším místo kroku nahoru other-context.
- Rozhodnutí nad rámec pravidla: samostatný úspěch napoprvé na hráčem zvoleném těžším stupni posune nabídku na tento stupeň. Důvod: možnost ihned zkusit těžší nemá být zahozena oknem nižšího stupně. Výsledky na nižším než nabízeném stupni okno nemění.
- Převod z kontraktu aktivity v1 (`fromActivity`): solved napoprvé bez pomoci je úspěch, solved po více pokusech znamená nezdar prvního pokusu, retry nezdar, cancelled nebo nula pokusů opuštění, unavailable nic. Kontrakt neříká, kdy pomoc přišla, proto je výsledek s pomocí vždy asistovaný.
- Rodičovská priorita mění jen váhu v `pickSkill`. Vyhodnocení ji nedostává. Váha má spodní mez 0,1, takže ani priorita 0 dovednost z nabídky nevyřadí.

Omezení: stupně 1–5 jsou abstraktní, mapování na parametry jednotlivých her chybí. Model zatím nic neukládá. Prahy jsou hypotézy ověřené jen na syntetických hráčích.
