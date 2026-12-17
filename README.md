# Casa Paraty — Front-end

Tela para controlar o **aluguel de temporada** de uma casa em Paraty (RJ): reservas de Airbnb, Booking e diretas, despesas da casa e o resultado do mês (**lucro ou prejuízo**).

É uma página única (SPA) feita com **HTML, CSS e JavaScript puro**, sem nenhum framework. Ela conversa com a [Casa Paraty API](https://github.com/taninhaesilva/casa-paraty-api).

> MVP da Sprint 1 da disciplina de Desenvolvimento Full Stack Básico (Pós-graduação em Engenharia de Software — PUC-Rio).

## O que a tela faz

- **Painel de resultado:** escolha um mês (ou o ano todo) e veja receita, comissões, despesas e o resultado, em **verde** quando dá lucro e em **vermelho** quando dá prejuízo. O período escolhido também **filtra as listas** de reservas e despesas, para a tela não ficar poluída.
- **Reservas em cards:** cada card tem a cor da plataforma (Airbnb, Booking ou Direto) e botões para editar e excluir. Se as datas baterem com outra reserva, a tela mostra o aviso da API.
- **Despesas em lista:** cadastro com categoria e, se quiser, ligada a uma reserva (ex.: a faxina depois de uma estadia).
- **Despesas fixas:** o campo *Repetir por quantos meses* cadastra a mesma despesa em vários meses seguidos (ex.: IPTU, condomínio, internet). Se o dia não existir no mês (ex.: 31 de fevereiro), usa o último dia do mês.

## Arquivos

| Arquivo | Para que serve |
|---|---|
| `index.html` | A estrutura da página |
| `style.css` | As cores e o visual (inspirado nas casas coloniais de Paraty) |
| `script.js` | As chamadas para a API e a montagem dos cards e da lista |

## Como usar

1. Coloque a **API para rodar** primeiro (veja o README do repositório da API). Ela precisa estar em `http://127.0.0.1:5000`.
2. Abra o arquivo **`index.html`** direto no navegador (dois cliques no arquivo). Não precisa instalar nada nem subir servidor.

Se aparecer o aviso *"Não consegui falar com a API"*, confira se a API está rodando.

## Onde cada rota da API é chamada

| Rota | Quando é chamada | Função no `script.js` |
|---|---|---|
| `GET /reservas` | Ao abrir a página e depois de cada mudança | `carregarReservas()` |
| `POST /reserva` | Botão **Cadastrar reserva** | `salvarReserva()` |
| `PUT /reserva` | Botão **Editar** no card e depois **Salvar alterações** | `salvarReserva()` |
| `DELETE /reserva` | Botão **Excluir** no card (as despesas ligadas à reserva são excluídas junto) | `excluirReserva()` |
| `GET /despesas` | Ao abrir a página e depois de cada mudança | `carregarDespesas()` |
| `POST /despesa` | Botão **Cadastrar despesa** (uma chamada para cada mês repetido) | `salvarDespesa()` |
| `PUT /despesa` | Botão **Editar** na despesa e depois **Salvar alterações** | `salvarDespesa()` |
| `DELETE /despesa` | Botão **Excluir** na despesa | `excluirDespesa()` |
| `GET /resumo` | Ao abrir a página, depois de cada mudança e nos botões **Ver mês** / **Ver ano todo** | `carregarResumo()` |
