# MishMash – kontext pro pokračování

Komunikuj česky. Uživatel chce vývoj přímo v Gitu, samostatné commity a push do jím určeného GitHub repozitáře. Nepředávej ZIPy. Kubernetes může řešit jiný agent. Přístupy neukládej do repozitáře.

## Co ověřujeme

Hra pro děti na ZŠ, první cílová skupina 8–12 let. Na mobilu a tabletu má dítě samo zkoumat „co se stane, když spojím tyhle věci?“. Důležitý signál je návrat k pokusům i po úspěchu. Sleduj, zda dítě záměrně změní jeden díl, předpoví výsledek a porovná ho. Chceme více řešení, legrační neúspěchy, okamžitou odezvu a možnost bez ztráty skončit. Bez tlaku na denní návštěvy, reklam a trestů za pauzu.

## Stav při předání z Work

První commit 8b340b9 na main. Prototyp Létající dílna v index.html zkouší užší mechaniku. Dítě vybaví Mima až třemi ze šesti dílů a snaží se chytit jablko. Hra má šest výzev, stopu letu, místní deník a volný režim. Je to parametrický model letu. Původní širší vize zahrnuje volné spojování materiálů podle vlastností, stavbu vlastních strojů a využití vynálezů při objevování ostrovů. Tyto funkce dosud nejsou implementované. Nejdřív ověř zábavnost samotných pokusů.

## Při prvním lokálním spuštění

1. Přečti README.md, ověř stav Gitu a spusť `node check.cjs`. Při předání test s náhradním DOM prošel. Vykreslení SVG bylo zkontrolováno samostatně.
2. Spusť místní server na loopbacku a otevři hru v prohlížeči. V předchozím prostředí byla obě spuštění blokována. Ověř dotyk, přetažení, malé displeje, přechody mezi výzvami, volný let a obnovení deníku. Oprav zjištěné chyby a zopakuj testy.
3. Zkontroluj git remote -v a přístup ke GitHubu. Při předání nebyl nastaven remote, chyběla cílová URL a nefungovalo DNS pro github.com. Pokud cíl stále chybí, vyžádej URL. Před prvním pushem ověř vzdálenou historii, zachovej existující práci. Dosud neproběhl push ani nasazení.
