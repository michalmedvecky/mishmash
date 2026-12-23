# MishMash · pokyny pro agenty

Komunikuj česky. GitHub Issues je jediný backlog. Nápady, chyby, rozhodnutí i práce na infrastruktuře mají vlastní issue. Nezakládej kopii existujícího úkolu. ZIPy nepředáváme.

## Převzetí práce

1. Načti issue, komentáře, milník a [plán](ROADMAP.md). Ověř blokující issues a otevřené PR. Pokud závislost chybí, popiš přesnou překážku. Nezdvojuj rozpracovanou práci jiného agenta.
2. Pracuj z aktuální main ve větvi issue-ČÍSLO-stručný-název. Pro souběh používej oddělené pracovní kopie. Jeden agent vlastní jednu issue a domluvenou oblast. Změnu sdíleného kontraktu nejdřív popiš v issue a prověř dotčené moduly.
3. Proveď nejmenší úplnou změnu v rozsahu zadání. Zapiš významné rozhodnutí a důvod do příslušného dokumentu. Nový požadavek eviduj zvlášť. Uchovej nesouvisející změny uživatele.
4. Spusť odpovídající kontroly z [README](README.md). U změn UI ověř dotyk na úzkém i širokém displeji, omezený pohyb a režim bez WebGL 2. U ukládání ověř návrat, stará data, smazání a nedostupné úložiště.
5. Commitni, pushni větev a otevři PR s Closes #ČÍSLO, výsledky testů a omezeními. Vyžádej kontrolu před sloučením. Samotné plánování ani vydání nespouští automaticky nasazení.

## Co zachovat

U změn dětské herní obrazovky začni schválenou výtvarnou předlohou. Před sloučením přilož skutečné snímky hry z telefonu a tabletu, označ emulaci, porovnej výsledek s předlohou a zaznamenej první akci hráče bez nápovědy dospělého. Bez vizuálního ověření nech PR rozpracovaný. Cíl i následky ukaž přímo ve světě. Základní průchod musí fungovat bez čtení a posouvání stránky. Zachovej volitelné titulky, přístupné ovládání a omezený pohyb.

- Aktuální aplikace je index.html a games/. Původní dilna.html a demo/ jsou oddělené. Deset her, volná plavba, poklady, režim Karty a místní výsledky musí dál fungovat.
- Obtížnost určují důkazy o zvládnutí jednotlivých dovedností. Žádné věkové stropy, nucené série, tresty za pauzu ani blokace příběhu jedním typem úlohy.
- Používej syntetická data. Do Gitu, issues, logů ani screenshotů nevkládej přístupy nebo skutečná data dětí. Stávající pilotní data zůstávají místní.
- Kód pro novou funkci přidej až s příslušnou issue. Dokumenty popisují i budoucí návrhy.

Zadání přenosné mezi agenty: „Vyřeš v michalmedvecky/mishmash issue #ČÍSLO podle AGENTS.md. Ověř závislosti a předej PR s důkazy o splnění kritérií.“
