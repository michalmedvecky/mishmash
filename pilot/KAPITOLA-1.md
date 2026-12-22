# Pilot první kapitoly · Tři záblesky

Anonymní scénář pro ověření cíle a motivace první kapitoly (issue #11). Patří k [pravidlům měření](README.md). Výsledky pilotu do Gitu nevkládej. Sem patří jen souhrn poznatků bez údajů o jednotlivých dětech.

## Co ověřujeme

1. **Cíl.** Dítě bez vysvětlení dospělého pochopí, komu pomáhá (Pip), co veze (čočku) a kam (ke zhasnutému majáku).
2. **Volba cesty.** Dítě si samo vybere průlet Létající dílnou nebo převoz na voru. Umí říct, proč tu cestu zvolilo, nebo ji po neúspěchu samo změní.
3. **Motivace.** Dítě chce kapitolu dokončit i po neúspěšném pokusu. Po rozsvícení majáku se samo vrátí na mapu, k mapě od Pipa nebo do další hry.
4. **Bezpečný odchod.** Odchod ani přerušení dítě nevnímá jako trest. Po návratu ví, kde skončilo.

Úspěšnost úlohy ani rychlost tady nehodnotíme. Ty měří pilotní hry.

## Příprava (dospělý, bez dítěte)

- Získej souhlas zákonného zástupce. Dítě může kdykoli skončit bez udání důvodu.
- Použij zařízení, na kterém dítě obvykle hraje. Zapiš jen typ (mobil, tablet, počítač) a zda běží 3D mapa nebo ilustrovaná mapa.
- V části **Pro rodiče** začni novou sérii. Pro každé dítě založ vlastní sérii.
- Ověř, že se ukládá postup. Otevři Domov, přijmi signál a obnov stránku. Pokud se objeví hláška o nedostupném úložišti, pilot na tomto zařízení odlož. Potom začni další novou sérii, aby dítě začínalo u spícího amuletu.
- Dítě označ jen kódem (D1, D2…). Nezapisuj jméno, školu, fotografie ani nahrávky hlasu či obrazovky.

## Průběh (asi 15 minut)

Dospělý sedí vedle dítěte, do zařízení nesahá a odpovídá jen na otázky k ovládání. Nápovědu ve hře nepřipomíná.

| Krok | Úvodní věta dospělého | Co pozorujeme a zapisujeme |
|---|---|---|
| 1. Mapa | „Tohle je MishMash. Dělej, co tě baví.“ | Bez ukazování zaznamenej první samostatný dotyk (amulet, průzkum mapy, jinam) a zda dítě potřebovalo pokyn. Za jak dlouho dítě samo otevře Domov u majáku (nebo vůbec). Zda nejdřív pluje či hraje jinou hru. |
| 2. Signál | žádná | Přijme signál hned, nebo nejdřív odpluje? Přečte si Pipovy věty samo, nebo je čte dospělý? |
| 3. Volba cesty | žádná | Zvolenou cestu. Zda váhá, zda přepne na druhou. |
| 4. Aktivita | žádná | Počet pokusů do úspěchu (jen orientačně). Zda použije Nápovědu, „Spolu“, Odejít nebo jinou cestu. Slovní reakce na nezdar. |
| 5. Maják | žádná | Zda samo zasadí čočku. Reakce na rozsvícení. |
| 6. Po kapitole | „Můžeš hrát dál, nebo skončit.“ | Co udělá během dvou minut: Pipova mapa, jiná hra, volná plavba, konec. |

**Signál.** Mapa i Karty ukazují „Pip volá! Signál počká.“ už před prvním otevřením Domova i po volbě „Odplout“. Dítě tak hned ví, že se k Pipovi může vrátit vlastním tempem. Výzva nemá odpočet a odložení mění jen aktuální obrazovku. Všimni si, zda dítě cítí spěch, i když ještě signál neodložilo.

**Přerušení.** U poloviny dětí (lichá čísla kódů) po volbě cesty řekni: „Teď na chvilku přestaneme.“ Pomoz zavřít kartu prohlížeče. Po minutě ji otevři a nech dítě pokračovat. Zapiš, zda samo našlo Domov a pochopilo připomínku „Minulá cesta nedoběhla“ či „Dílna je připravená“.

## Otázky po hraní

Ptej se v tomto pořadí. Neopravuj, neveď. Zapiš odpověď vlastními slovy dítěte, bez jmen.

1. „Co jsi vezl/a a proč?“ (bez předchozí nápovědy, viz issue #34)
2. „Kdo tě volal o pomoc?“
3. „Proč sis vybral/a tuhle cestu? Šlo by to i jinak?“
4. „Bylo něco těžké nebo nefér?“
5. „Chtěl/a bys pomoct Pipovi znovu? S čím?“
6. Ukaž na ozdobu u mola (větrný rukáv nebo úvaz): „Víš, odkud se tu vzala?“

## Záznamový arch (jeden řádek na dítě)

| Kód | Zařízení | Mapa 3D / ilustrovaná | Domov otevřen samo (ano/ne) | Cesta | Změna cesty | Pomoc (žádná / nápověda / spolu) | Odchod během aktivity | Přerušení a návrat | Pochopilo cíl (Pip, čočka, maják: 0–3) | Spojilo čočku se záchranou Pipa (ano/ne) | Po kapitole | Poznámka bez jmen |
|---|---|---|---|---|---|---|---|---|---|---|---|---|

Pochopení cíle počítáme jako počet správně jmenovaných prvků z otázek 1 a 2: Pip, čočka a maják. Před druhou otázkou samostatně zaznamenej, zda dítě v první odpovědi spojilo převoz čočky s rozsvícením majáku, aby Pip našel cestu.

## Vyhodnocení

- Cíl je srozumitelný, pokud většina dětí jmenuje alespoň dva ze tří prvků bez nápovědy.
- Motivaci posuzujeme podle dokončení po nezdaru a podle volby v kroku 6, ne podle rychlosti.
- Každé zjištění, které vede ke změně, zapiš jako samostatnou issue se souhrnem (např. „3 z 5 dětí nevěděly, co vezou“), bez kódů dětí.
- Pokusy v příběhu se nezapisují do pilotního exportu `mishmash.play.v1`, záznamový arch je proto jediný zdroj. Arch obsahuje jen kódy. Pokud je papírový, po přepisu souhrnu ho skartuj.

## Co automatické testy neověřují

`node check-beacon.cjs` a `node check-story.cjs` projdou kapitolu v emulaci Chromia. Bez lidí a skutečného zařízení zůstává neověřeno:

- porozumění textům a Pipovým větám u dětí, včetně dětí, které ještě nečtou plynule,
- dotyk na skutečném mobilu a tabletu (velikost prstu, nechtěná gesta, Safari na iOS),
- plynulost 3D letu na slabším tabletu a výdrž baterie,
- zvuk a hlasitost, čtečka obrazovky VoiceOver nebo TalkBack,
- chování při skutečně zaplněném nebo zakázaném úložišti v soukromém režimu konkrétního prohlížeče (logiku ověřuje `check-story-store.mjs`),
- návrat po delší pauze (dny), aktualizace aplikace mezi návštěvami a současná hra dvou dětí na jednom zařízení.
