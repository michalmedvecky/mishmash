// The same description of a new rule is available to the player and in the parent report.
const chapters = {
  flight: [
    ['Stoupavý proud', 'Zkus stejný let dvakrát. Změň jen klapky a sleduj, jak vysoko tě proud vynese.'],
    ['Doručení zásilky', 'Nejdřív se tref do kruhů. Pak zkus zásilku pustit u jiného majáku a porovnej místo dopadu.'],
    ['Proměnlivý vítr', 'Porovnej první místo, kde se oba lety liší. Který kruh nechává pro oba lety nejméně místa?'],
    ['Zásilka ve větru', 'Nejprve vyzkoušej klapky při obou větrech. Když sedí průlet, dolaď místo shození zásilky.'],
  ],
  echo: [
    ['Posun výšky', 'Když jsou všechny tóny stejně daleko od vzoru, posuň celou melodii najednou.'],
    ['Začátek melodie', 'Najdi ve vzoru dvojici tónů, kterou poznáš i ve své melodii. Kde má dvojice začínat?'],
    ['Délka tónu', 'Zkus si rytmus vytleskat. Nejdřív porovnej délky tónů, teprve potom jejich výšku.'],
    ['Melodie a rytmus', 'Najdi začátek podle stoupání a klesání melodie. Pak dolaď výšku a rytmus zvlášť.'],
  ],
  marble: [
    ['Skok přes překážku', 'Zkus posunout můstek a nech stejnou výšku. Sleduj, kde se kulička odrazí a kam dopadne.'],
    ['Brzdná rohož', 'Pokud kulička přejede cíl, vyzkoušej větší brzdění. Ostatní nastavení zatím nech stejné.'],
    ['Odraz od stěny', 'Po nárazu se kulička vrací. Počítej zvlášť cestu ke stěně a od ní zpět k cíli.'],
    ['Skok a návrat', 'Nejprve vyřeš skok. Potom sleduj, jak daleko se kulička vrátí od stěny, a uprav brzdění.'],
  ],
  colors: [
    ['Zesvětlení bílou', 'Porovnej odstín i světlost. Zkus jednu barevnou kapku nahradit bílou a sleduj, co se změní.'],
    ['Dvojitá dávka', 'Jednou dávkou fialové přidáš červenou i modrou. Nech na ně místo ve směsi.'],
    ['Dvě směsi', 'Přepínej mezi nádobkami A a B. Začni tou, u které nejsnáze poznáš převládající barvu.'],
    ['Dva vzory a omezené zásoby', 'Spočítej, kolik kapek zbývá v každé směsi. Fialová dodá dvě najednou, bílá směs zesvětlí.'],
  ],
  bridge: [
    ['Průplav pro loď', 'Křížky nech volné pro loď. Najdi největší součet beden, který se ještě vejde do limitu před první podpěrou.'],
    ['Pohyblivá bedna', 'Modrou bednu přičti k té přímo pod ní. Který úsek má ještě dost volné nosnosti?'],
    ['Dva náklady', 'Sečti každý úsek zvlášť pro horní a dolní řadu. Podpěry musí vyhovovat oběma.'],
    ['Most nad průplavem', 'Najdi místo mimo průplav pro obě podpěry. Váhu modré bedny přičti do horní i dolní řady.'],
  ],
  water: [
    ['Přesměrování vody', 'Sleduj cestu od jedné nádrže až k záhonu. Co dostane stejný záhon po přepnutí směru?'],
    ['Odměření vody', 'Sečti potřeby záhonů. Kolik vody musí dohromady odtéct z obou nádrží?'],
    ['Dvě várky', 'Porovnej ranní a večerní cíle. Který záhon potřebuje vodu aspoň jednou? Ten nech otevřený.'],
    ['Zavlažování na dvě kola', 'Nastavení zůstává stejné. Sleduj, která nádrž má večer méně vody a které záhony z ní dostanou méně.'],
  ],
  post: [
    ['Tlačítko a závora', 'Najdi tlačítko a naplánuj cestu k němu ještě předtím, než dojdeš k závoře.'],
    ['Portál', 'Ukaž si výstup z portálu. Jakou šipku potřebuješ hned po přenesení?'],
    ['Jednosměrky', 'Podívej se na směr šipky na mapě. Kudy se dá pokračovat a kudy se už nevrátíš?'],
    ['Doručení přes překážky', 'Urči si pořadí zastávek. U každé zkontroluj, kudy tě pustí šipky a kam tě přenese portál.'],
  ],
  raft: [
    ['Vodní závaží', 'Zjisti, na kterou stranu se vor naklání. Co se stane, když změníš jen množství vody?'],
    ['Přesun košíku', 'Nejprve vyvaž první úsek. Potom ověř, kam se musí přesunout košík pro druhý úsek.'],
    ['Mělčina', 'Zkontroluj váhu na každé straně. Při posunu stejného kusu blíž ke středu se jeho váha nezmění, ale vor se nakloní jinak.'],
    ['Plavba přes mělčinu', 'Hlídej váhu na mělčině. Pak zkontroluj rovnováhu před i po přesunu košíku a dolaď vodní závaží.'],
  ],
  wind: [
    ['Poryv u větrníku', 'Nejprve ověř, jestli vozík vůbec dojede k větrníku. Teprve tam se projeví poryv.'],
    ['Jízda přes kopec', 'Kolik metrů zbývá vozíku u paty kopce? Zkus změnit jen plachtu a porovnej oba dojezdy.'],
    ['Křehký náklad', 'Zkontroluj přejezd přes hrbol. Vyzkoušej brzdu a sleduj, jak změní dojezd.'],
    ['Křehká zásilka v kopcích', 'Sleduj postupně větrník, kopec a hrbol. Uprav nejprve první místo, kde jízda nevyšla.'],
  ],
  island: [
    ['Dva úseky', 'Pro každý úsek si najdi nejdůležitější schopnost stroje. Který díl se hodí pro oba?'],
    ['Výměna pohonu', 'Základ a nástavbu si necháš. Co musí v druhém úseku zvládnout nový pohon?'],
    ['Přeprava zásilky', 'Zkontroluj, kterou schopnost zásilka ovlivní. Má stroj právě tam dostatečnou rezervu?'],
    ['Výprava se zásilkou', 'Porovnej oba úseky včetně zásilky. Vyber společné díly a před výměnou pohonu přepočítej cenu.'],
  ],
}

export function challenge(id, level) {
  if (level <= 6) return null
  const [name, hint] = chapters[id][level <= 9 ? 0 : level <= 12 ? 1 : level <= 14 ? 2 : 3]
  return { name, hint }
}
