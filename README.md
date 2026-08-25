# FIC WEB — Firmis Image Converter

Extensão de navegador com painel lateral para converter imagens rapidamente, direto no Chrome e sem enviar arquivos para um servidor.

<p align="center">
  <img src="logo-ficweb.png" alt="Logo FIC WEB" width="180">
</p>

<p align="center">
  <strong>Conversão local, rápida e feita para o fluxo de trabalho da Firmis.</strong>
</p>

## Visão geral

O FIC WEB resolve uma tarefa recorrente de produção: transformar imagens entre formatos sem abrir um editor completo ou depender de serviços online.

O projeto usa o **Chrome Side Panel** para permanecer disponível enquanto o usuário navega. Basta arrastar uma ou várias imagens para o painel, e a conversão começa automaticamente usando as preferências salvas.

## Recursos

- Painel lateral persistente no Chrome.
- Arrastar e soltar de arquivos locais ou imagens de páginas.
- Conversão em lote.
- Grid compacto de três colunas.
- Formatos de saída: PNG, JPG, WEBP e AVIF.
- Formato padrão configurável.
- Qualidade fixa ou ajuste automático por dimensão da imagem.
- Download automático ou manual por cartão.
- Botão **Baixar tudo**, com downloads individuais — sem criar ZIP.
- Arquivos gerados com o sufixo `-ficweb`.
- Tema claro e tema escuro.
- Preferências persistidas com `chrome.storage.local`.
- Processamento local com Canvas API.
- Sem frameworks, dependências externas ou backend.

## Privacidade

As imagens são processadas localmente no navegador. O FIC WEB não possui backend, analytics ou mecanismo próprio de upload.

Quando uma imagem é arrastada diretamente de uma página, a extensão tenta buscar a URL fornecida pelo Chrome. Alguns sites bloqueiam esse acesso por suas próprias políticas; nesse caso, basta salvar a imagem e arrastar o arquivo local.

## Instalação para desenvolvimento

1. Clone o repositório:

   ```bash
   git clone https://github.com/firmisbr/fic-web.git
   cd fic-web
   ```

2. Abra `chrome://extensions` no Chrome.
3. Ative o **Modo do desenvolvedor**.
4. Clique em **Carregar sem compactação**.
5. Selecione a pasta clonada do projeto.
6. Clique no ícone da extensão para abrir o painel lateral.

Após alterações no código, clique em **Recarregar** na página de extensões.

## Estrutura

```text
fic-web/
├── .github/workflows/validate.yml  # Validação automática
├── background.js                   # Configuração do Side Panel
├── logo-ficweb.png                 # Identidade visual e ícone
├── manifest.json                   # Manifest V3 da extensão
├── popup.css                       # Interface e temas
├── popup.html                      # Estrutura do painel
├── popup.js                        # Drag and drop, conversão e downloads
├── LICENSE                         # Licença MIT
└── README.md
```

## Desenvolvimento local

O projeto não precisa de instalação de dependências. Para validar os arquivos localmente:

```bash
node --check popup.js
node --check background.js
node -e "JSON.parse(require('fs').readFileSync('manifest.json'))"
```

Também existe uma validação automática no GitHub Actions para o manifesto e os scripts JavaScript.

## Tecnologias

- HTML5
- CSS moderno com variáveis de tema
- JavaScript vanilla
- Chrome Extensions Manifest V3
- Chrome Side Panel API
- Canvas API
- `chrome.storage.local`

## Roadmap

- [ ] Presets de qualidade por uso: web, impressão e redes sociais.
- [ ] Histórico opcional das últimas conversões.
- [ ] Redimensionamento em lote.
- [ ] Atalhos de teclado para abrir o painel e baixar resultados.
- [ ] Página de opções dedicada para configurações avançadas.

## Licença

Distribuído sob a licença MIT. Consulte o arquivo [LICENSE](LICENSE).

Desenvolvido por [Firmis BR](https://github.com/firmisbr).
