# MishMash · od pilotu k Orii

Stav úkolů, závislosti a diskuse patří do [GitHub Issues](https://github.com/michalmedvecky/mishmash/issues). Milníky uzavírej podle prokázaného výsledku. Termín určí vlastník produktu. V0.1 je dokončený pilot s deseti hrami a 150 výzvami.

| Milník | Co musí při předvedení fungovat |
|---|---|
| [v0.2 · Mimo má domov](https://github.com/michalmedvecky/mishmash/milestone/1) | Hráč pochopí Pipův signál, zvolí jednu ze dvou cest, rozsvítí maják a po návratu najde tentýž domov. Pilot zůstává dostupný. |
| [v0.3 · První expedice](https://github.com/michalmedvecky/mishmash/milestone/2) | Hráč vybaví vor, dopluje dvěma trasami a vysvětlí dopad volby. Může se vrátit i po špatném rozhodnutí. |
| [v0.4 · Svět si mě pamatuje](https://github.com/michalmedvecky/mishmash/milestone/3) | Rodič spáruje zařízení, profil pokračuje offline a na druhém zařízení. Oddělení rodin, konflikt i výmaz jsou otestované. |
| [v0.5 · Hra se přizpůsobuje](https://github.com/michalmedvecky/mishmash/milestone/4) | Šest oblastí se mění nezávisle oběma směry. Rodič dohledá důvody a upraví nabídku. Věk výběr nezmění. |
| [v0.6 · Živý svět](https://github.com/michalmedvecky/mishmash/milestone/5) | Obyvatel splní delegovanou práci po herním kroku. Následek volby je vidět a lze jej napravit. Pauza neškodí. |
| [v0.7 · Tajemství Orie](https://github.com/michalmedvecky/mishmash/milestone/6) | Výprava za drakem propojí civilizace a vrátí se k dřívějším rozhodnutím. |
| [v1.0 · První veřejné vydání](https://github.com/michalmedvecky/mishmash/milestone/7) | Projdou herní scénáře, kontrola přístupnosti a soukromí i zkouška obnovy dat a návratu verze. Vydání schválí vlastník. |

## Návrh dalšího rozvoje

[Oria jako souvislá plošinovka, katalog her a každodenní vývoj](docs/oria/README.md) rozpracovává #74 a #75 pro společný pilot.

## Orientace pro agenty

- [Jak pracovat s issue](AGENTS.md) a [jak spustit aplikaci](README.md)
- [Vize](docs/VISION.md), [Oria a postavy](docs/WORLD_BIBLE.md), [první kapitola](docs/GAME_DESIGN.md)
- [Architektura](docs/ARCHITECTURE.md), [rozhraní aktivit](docs/ACTIVITY_SDK.md), [data](docs/DATA_MODEL.md)
- [Adaptace](docs/LEARNING_MODEL.md), [rodičovský portál](docs/PARENT_PORTAL.md), [dosavadní pilot](pilot/README.md)

## Pořadí práce

Začni paralelně obsahem, stavovým automatem a kontraktem aktivity. Poté připoj ukládání, zobrazení a jednotlivé adaptéry. Jeden integrátor zapojí moduly do aplikace. QA zkouší hotovou cestu i návrat do starého pilotu.

Úkol bez splněných závislostí zatím nepřebírej. U vzdálenějších milníků nejdřív rozlož velké téma do menších issues. Každá obsahuje rozsah, závislosti, způsob ověření a jednoznačný konec. Model vybírej podle složitosti a potřebných nástrojů.
