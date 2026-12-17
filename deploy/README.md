# Nasazení MishMash do k3s

MishMash běží jako statický web v nginx na portu 8080. Prohlížeč ukládá herní pokrok do localStorage pro danou adresu webu. Při změně domény, protokolu či portu se otevře jiné úložiště.

## Sestavení a import obrazu

Na stroji s Dockerem spusť z kořene repozitáře následující příkazy. Pro uzly k3s s procesorem ARM64 použij `linux/arm64`.

```sh
docker build --platform linux/amd64 -t mishmash:0.1.0 .
docker save -o mishmash-0.1.0.tar mishmash:0.1.0
```

Přenes archiv na každý uzel, na kterém může aplikace běžet. Na každém z nich spusť import do containerd používaného k3s a ověř přítomnost obrazu.

```sh
sudo k3s ctr images import mishmash-0.1.0.tar
sudo k3s ctr images ls name==docker.io/library/mishmash:0.1.0
```

Při různých architekturách uzlů sestav pro každou její variantu a importuj ji na odpovídající uzly. Pro další vydání zvol novou značku, importuj ji a uprav pole `image` v manifestu před jeho aplikováním.

## Spuštění a kontrola

Příkazy používají aktuální kontext a jmenný prostor kubectl. Na serveru k3s můžeš použít také `sudo k3s kubectl`.

```sh
kubectl apply -f deploy/mishmash.yaml
kubectl rollout status deployment/mishmash --timeout=120s
kubectl port-forward service/mishmash 8080:80
```

Po spuštění přesměrování otevři [rozcestník](http://127.0.0.1:8080/).

## Volitelný přístup přes Traefik

Pokud v clusteru běží Traefik s třídou `traefik`, nastav v `deploy/ingress.yaml` vlastní hostname směřující na adresu Traefiku. Ukázkový hostname `mishmash.test` lze při testu nasměrovat v místním souboru hosts. Použij stejný jmenný prostor jako u Deploymentu a Service.

```sh
kubectl apply -f deploy/ingress.yaml
```

Ukázka směruje HTTP. Pro HTTPS doplň konfiguraci TLS a odpovídající certifikát podle nastavení clusteru.

## Kontrola před nasazením

Příkaz `kubectl kustomize deploy` vykreslí Deployment a Service lokálně. Volitelný Ingress zůstane stranou. Pro kontrolu proti API cílového clusteru před zápisem použij `kubectl apply --dry-run=server -k deploy`. Příkaz `kubectl apply -k deploy` pak nasadí stejnou dvojici prostředků jako výše.

Pokud používáš registr místo ručního importu, nahraď `image` adresou obrazu v registru a změň `imagePullPolicy` z `Never` na `IfNotPresent`. Používej novou značku pro každou verzi. Výchozí obraz vychází z [nginx-unprivileged](https://github.com/nginx/docker-nginx-unprivileged).
