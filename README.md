# AguaAlerta

Protótipo web de alerta de enchentes por rua, desenvolvido na Global Solution FIAP · CitizenTech por Geovana Araujo e Julia Lima Santos.

O projeto reúne a visão do morador e a da Defesa Civil para demonstrar o fluxo entre a revisão de um alerta, a consulta do mapa, o registro de uma ocorrência e a preparação do plano familiar.

## Executar localmente

Com o Python 3 instalado, abra o terminal na pasta do projeto e execute:

```bash
python -m http.server 8080
```

Acesse [localhost:8080](http://localhost:8080). O projeto utiliza HTML, CSS e JavaScript puro e dispensa instalação de dependências. A abertura direta do HTML como arquivo não habilita o carregamento dos módulos e o modo offline.

## O que testar

| Tela | Fluxo |
| --- | --- |
| Início | Consulte o cenário da Rua das Acácias e teste a requisição ao Open-Meteo. |
| Mapa | Alterne entre 1, 3 e 6 horas, selecione uma rua e mostre a rota ilustrativa. |
| Relatar | Escolha uma ocorrência, selecione uma rua e salve. Você pode anexar uma foto e incluir coordenadas com sua autorização. |
| Plano | Marque itens do checklist, recarregue a página e teste a impressão. |
| Defesa Civil | Confira os relatos locais, preencha o agente, revise a mensagem e confirme o disparo simulado. Alterar os campos exige revisão novamente. |
| Alerta recebido | Veja a última mensagem simulada. A leitura em voz alta depende das vozes instaladas no navegador ou no sistema. |

O IndexedDB guarda relatos, fotos e histórico de alertas. O localStorage guarda o checklist. O service worker permite reabrir o protótipo offline depois que a primeira visita concluir o cache. Use HTTPS ou localhost. Para testar, abra o projeto online, espere o service worker ficar ativo, desconecte e recarregue. Os dados ficam no navegador em que foram registrados.

## Integração meteorológica

A tela inicial consulta a API pública do [Open-Meteo](https://open-meteo.com/en/docs) para mostrar temperatura e precipitação do intervalo atual em São Paulo. A consulta utiliza coordenadas fixas da cidade, sem compartilhar a geolocalização adicionada a um relato. A previsão e o nível de risco do cenário são fictícios e independentes da API.

## Publicar no GitHub Pages

1. Crie um repositório no GitHub e envie o **conteúdo** desta pasta para a raiz da branch `main`.
2. Abra **Settings → Pages**, selecione **Deploy from a branch** e escolha `main` / `(root)`.
3. Abra a URL publicada pelo GitHub. As seis telas usam rotas com hash, como `#mapa` e `#defesa`.

[Documentação do GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Escopo da demonstração

Os níveis de risco, as leituras dos sensores, o abrigo, a rota e os disparos são exemplos do protótipo. A interface usa armazenamento local e simula os canais de alerta. Uma implantação real exigiria backend, autenticação de agentes, sincronização de relatos, integração com sensores e mensageria, validação das rotas e do modelo de risco.
