/*
  Script da Casa Paraty.

  Aqui ficam todas as chamadas para a API (back-end).
  Rotas usadas:
    GET    /reservas   -> carregarReservas()
    POST   /reserva    -> salvarReserva()   (cadastro)
    PUT    /reserva    -> salvarReserva()   (edição)
    DELETE /reserva    -> excluirReserva()
    GET    /despesas   -> carregarDespesas()
    POST   /despesa    -> salvarDespesa()   (cadastro, uma vez para cada mês repetido)
    PUT    /despesa    -> salvarDespesa()   (edição)
    DELETE /despesa    -> excluirDespesa()
    GET    /resumo     -> carregarResumo()

  A tela mostra sempre um período (um mês ou um ano), escolhido no topo.
  As listas de reservas e despesas mostram só o que é desse período.
*/

// Endereço onde a API está rodando
const API = "http://127.0.0.1:5000";

// Tudo que veio da API fica guardado aqui. A tela filtra pelo período.
let reservas = [];
let despesas = [];

// Período que está sendo mostrado: "2026-01" (um mês) ou "2026" (um ano)
let periodoAtual = "";

// Nome bonito (com acento) de cada categoria, para mostrar na tela
const NOMES_CATEGORIAS = {
    manutencao: "Manutenção",
    limpeza: "Limpeza",
    contas: "Contas",
    impostos: "Impostos",
    condominio: "Condomínio",
    outros: "Outros"
};

const NOMES_MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho",
                     "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];


// ================== FUNÇÕES DE APOIO ==================

// Transforma 1234.5 em "R$ 1.234,50"
function formataDinheiro(valor) {
    return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

// Transforma "2027-01-08" em "08/01/2027"
function formataData(data) {
    const partes = data.split("-");
    return partes[2] + "/" + partes[1] + "/" + partes[0];
}

// Transforma "2026-01" em "Janeiro de 2026" e "2026" em "Ano de 2026"
function nomeDoPeriodo(periodo) {
    if (periodo.length === 4) {
        return "Ano de " + periodo;
    }
    const numeroMes = Number(periodo.substring(5, 7));
    return NOMES_MESES[numeroMes - 1] + " de " + periodo.substring(0, 4);
}

// Soma meses a uma data. Ex.: somaMeses("2026-01-10", 2) devolve "2026-03-10".
// Se o dia não existir no mês (ex.: 31 de fevereiro), usa o último dia do mês.
function somaMeses(data, quantidade) {
    const partes = data.split("-");
    const ano = Number(partes[0]);
    const mes = Number(partes[1]);   // de 1 a 12
    const dia = Number(partes[2]);

    const totalMeses = (mes - 1) + quantidade;          // conta os meses a partir de janeiro
    const novoAno = ano + Math.floor(totalMeses / 12);
    const novoMes = (totalMeses % 12) + 1;              // volta para 1 a 12

    // new Date(ano, mes, 0) devolve o último dia do mês anterior a "mes"
    const ultimoDia = new Date(novoAno, novoMes, 0).getDate();
    const novoDia = Math.min(dia, ultimoDia);

    return novoAno + "-" + String(novoMes).padStart(2, "0") + "-" + String(novoDia).padStart(2, "0");
}

// Mostra uma mensagem no topo da tela por alguns segundos
let relogioAviso;
function mostraAviso(texto, tipo) {
    const aviso = document.getElementById("aviso");
    aviso.textContent = texto;
    aviso.className = "aviso aviso-" + tipo;   // aviso-sucesso ou aviso-erro

    clearTimeout(relogioAviso);   // cancela o relógio do aviso anterior, se houver
    relogioAviso = setTimeout(function () {
        aviso.className = "aviso escondido";
    }, 6000);
}

// Lê a resposta da API. Se a API devolveu erro, dispara o erro com a mensagem dela.
async function lerResposta(resposta) {
    const dados = await resposta.json();
    if (!resposta.ok) {
        // As nossas mensagens vêm em "mensagem". Erros de validação (422) vêm em outro formato.
        const mensagem = dados.mensagem || "Dados inválidos. Confira os campos.";
        throw new Error(mensagem);
    }
    return dados;
}

// Mostra o erro na tela
function erroDeConexao(erro) {
    if (erro instanceof TypeError) {
        mostraAviso("Não consegui falar com a API. Confira se ela está rodando.", "erro");
    } else {
        mostraAviso(erro.message, "erro");
    }
}

// Se uma data não está no período que está na tela, troca para o mês dessa data.
// Assim, o que acabou de ser cadastrado aparece na lista.
function mostrarPeriodoDaData(data) {
    if (!data.startsWith(periodoAtual)) {
        periodoAtual = data.substring(0, 7);   // "2026-03-15" vira "2026-03"
        document.getElementById("campoMes").value = periodoAtual;
    }
}

// Busca tudo de novo na API e redesenha a tela
async function atualizarTudo() {
    await carregarReservas();
    await carregarDespesas();
    mostrarPeriodo();
}


// ================== PERÍODO ==================

// Botão "Ver mês": usa o mês escolhido (ex.: 2026-01)
function verMes() {
    periodoAtual = document.getElementById("campoMes").value;
    mostrarPeriodo();
}

// Botão "Ver ano todo": usa só o ano (ex.: 2026)
function verAno() {
    periodoAtual = document.getElementById("campoMes").value.substring(0, 4);
    mostrarPeriodo();
}

// Redesenha o resultado e as duas listas para o período atual
function mostrarPeriodo() {
    document.getElementById("tituloPeriodo").textContent = nomeDoPeriodo(periodoAtual);
    mostrarReservas();
    mostrarDespesas();
    carregarResumo(periodoAtual);
}


// ================== RESERVAS ==================

// GET /reservas - busca todas as reservas
async function carregarReservas() {
    try {
        const resposta = await fetch(API + "/reservas");
        const dados = await lerResposta(resposta);
        reservas = dados.reservas;
        preencherSelectReservas();
    } catch (erro) {
        erroDeConexao(erro);
    }
}

// Monta um card para cada reserva com entrada no período atual
function mostrarReservas() {
    // filter: fica só com as reservas cuja entrada começa com o período (ex.: "2026-01")
    const doPeriodo = reservas.filter(function (r) {
        return r.check_in.startsWith(periodoAtual);
    });

    document.getElementById("tituloListaReservas").textContent =
        "Entradas · " + nomeDoPeriodo(periodoAtual) + " (" + doPeriodo.length + ")";

    const lista = document.getElementById("listaReservas");
    lista.innerHTML = "";

    if (doPeriodo.length === 0) {
        lista.innerHTML = '<p class="vazio">Nenhuma reserva com entrada neste período.</p>';
        return;
    }

    for (const r of doPeriodo) {
        const classe = r.plataforma.toLowerCase();   // airbnb, booking ou direto
        lista.innerHTML += `
            <div class="card card-${classe}">
                <div class="card-topo">
                    <h3>${r.hospede}</h3>
                    <span class="etiqueta etiqueta-${classe}">${r.plataforma}</span>
                </div>
                <p>${formataData(r.check_in)} a ${formataData(r.check_out)}</p>
                <p><strong>${formataDinheiro(r.valor)}</strong></p>
                <div class="card-botoes">
                    <button class="botao botao-pequeno botao-claro" onclick="editarReserva(${r.id})">Editar</button>
                    <button class="botao botao-pequeno botao-excluir" onclick="excluirReserva(${r.id})">Excluir</button>
                </div>
            </div>
        `;
    }
}

// POST /reserva (cadastro) ou PUT /reserva (edição)
async function salvarReserva(evento) {
    evento.preventDefault();   // impede a página de recarregar ao enviar o formulário

    const reserva = {
        hospede: document.getElementById("hospede").value,
        plataforma: document.getElementById("plataforma").value,
        check_in: document.getElementById("checkIn").value,
        check_out: document.getElementById("checkOut").value,
        valor: Number(document.getElementById("valorReserva").value)
    };

    const id = document.getElementById("reservaId").value;

    try {
        let resposta;
        if (id === "") {
            // Não tem id: é uma reserva nova
            resposta = await fetch(API + "/reserva", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(reserva)
            });
        } else {
            // Tem id: estamos editando uma reserva que já existe
            resposta = await fetch(API + "/reserva?id=" + id, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(reserva)
            });
        }
        const dados = await lerResposta(resposta);
        mostraAviso(dados.mensagem, "sucesso");
        cancelarEdicao();
        mostrarPeriodoDaData(reserva.check_in);
        atualizarTudo();
    } catch (erro) {
        erroDeConexao(erro);
    }
}

// Coloca os dados da reserva no formulário para editar
function editarReserva(id) {
    const reserva = reservas.find(function (r) { return r.id === id; });

    document.getElementById("reservaId").value = reserva.id;
    document.getElementById("hospede").value = reserva.hospede;
    document.getElementById("plataforma").value = reserva.plataforma;
    document.getElementById("checkIn").value = reserva.check_in;
    document.getElementById("checkOut").value = reserva.check_out;
    document.getElementById("valorReserva").value = reserva.valor;

    document.getElementById("botaoReserva").textContent = "Salvar alterações";
    document.getElementById("botaoCancelar").classList.remove("escondido");
    document.getElementById("hospede").focus();
}

// Limpa o formulário e volta para o modo "cadastrar"
function cancelarEdicao() {
    document.getElementById("formReserva").reset();
    document.getElementById("reservaId").value = "";
    document.getElementById("botaoReserva").textContent = "Cadastrar reserva";
    document.getElementById("botaoCancelar").classList.add("escondido");
}

// DELETE /reserva
async function excluirReserva(id) {
    // Conta as despesas ligadas, porque elas também serão excluídas
    const ligadas = despesas.filter(function (d) { return d.reserva_id === id; }).length;

    let pergunta = "Quer mesmo excluir esta reserva?";
    if (ligadas > 0) {
        pergunta = "Quer mesmo excluir esta reserva? " + ligadas +
                   " despesa(s) ligada(s) a ela também será(ão) excluída(s).";
    }
    if (!confirm(pergunta)) {
        return;
    }
    try {
        const resposta = await fetch(API + "/reserva?id=" + id, { method: "DELETE" });
        const dados = await lerResposta(resposta);
        mostraAviso(dados.mensagem, "sucesso");
        atualizarTudo();
    } catch (erro) {
        erroDeConexao(erro);
    }
}

// Coloca todas as reservas na caixinha "Ligada à reserva" do formulário de despesas,
// ordenadas pelo número (id) do maior para o menor: a mais recente aparece primeiro.
function preencherSelectReservas() {
    // slice() faz uma cópia, para não mudar a ordem dos cards (que é por data)
    const ordenadas = reservas.slice().sort(function (a, b) {
        return b.id - a.id;
    });

    const select = document.getElementById("reservaDaDespesa");
    select.innerHTML = '<option value="">Nenhuma (despesa geral)</option>';
    for (const r of ordenadas) {
        select.innerHTML += `<option value="${r.id}">#${r.id} - ${r.hospede} (${formataData(r.check_in)})</option>`;
    }
}


// ================== DESPESAS ==================

// GET /despesas - busca todas as despesas
async function carregarDespesas() {
    try {
        const resposta = await fetch(API + "/despesas");
        const dados = await lerResposta(resposta);
        despesas = dados.despesas;
    } catch (erro) {
        erroDeConexao(erro);
    }
}

// Monta um item da lista para cada despesa do período atual
function mostrarDespesas() {
    const doPeriodo = despesas.filter(function (d) {
        return d.data.startsWith(periodoAtual);
    });

    document.getElementById("tituloListaDespesas").textContent =
        "Lançamentos · " + nomeDoPeriodo(periodoAtual) + " (" + doPeriodo.length + ")";

    const lista = document.getElementById("listaDespesas");
    lista.innerHTML = "";

    if (doPeriodo.length === 0) {
        lista.innerHTML = '<li class="vazio">Nenhuma despesa neste período.</li>';
        return;
    }

    for (const d of doPeriodo) {
        // Se a despesa está ligada a uma reserva, mostra o nome do hóspede
        let ligacao = "";
        if (d.reserva_id) {
            const reserva = reservas.find(function (r) { return r.id === d.reserva_id; });
            if (reserva) {
                ligacao = " · reserva de " + reserva.hospede;
            }
        }

        lista.innerHTML += `
            <li>
                <div class="descricao-despesa">
                    ${d.descricao}
                    <span class="detalhe">${formataData(d.data)} · ${NOMES_CATEGORIAS[d.categoria] || d.categoria}${ligacao}</span>
                </div>
                <span class="valor">${formataDinheiro(d.valor)}</span>
                <span class="botoes-despesa">
                    <button class="botao botao-pequeno botao-claro" onclick="editarDespesa(${d.id})">Editar</button>
                    <button class="botao botao-pequeno botao-excluir" onclick="excluirDespesa(${d.id})">Excluir</button>
                </span>
            </li>
        `;
    }
}

// POST /despesa (cadastro, uma vez para cada mês) ou PUT /despesa (edição)
async function salvarDespesa(evento) {
    evento.preventDefault();

    const dataInicial = document.getElementById("dataDespesa").value;
    const vezes = Number(document.getElementById("repetirMeses").value);
    const reservaEscolhida = document.getElementById("reservaDaDespesa").value;
    const id = document.getElementById("despesaId").value;

    // Tem id: estamos editando uma despesa que já existe (só ela, sem repetir)
    if (id !== "") {
        const despesa = {
            data: dataInicial,
            categoria: document.getElementById("categoria").value,
            descricao: document.getElementById("descricao").value,
            valor: Number(document.getElementById("valorDespesa").value),
            reserva_id: reservaEscolhida === "" ? null : Number(reservaEscolhida)
        };
        try {
            const resposta = await fetch(API + "/despesa?id=" + id, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(despesa)
            });
            const dados = await lerResposta(resposta);
            mostraAviso(dados.mensagem, "sucesso");
            cancelarEdicaoDespesa();
            mostrarPeriodoDaData(dataInicial);
            atualizarTudo();
        } catch (erro) {
            erroDeConexao(erro);
        }
        return;
    }

    // Não tem id: é despesa nova. Cadastra uma vez para cada mês pedido.
    try {
        for (let i = 0; i < vezes; i++) {
            const despesa = {
                data: somaMeses(dataInicial, i),   // mês 0 = o escolhido, depois +1, +2...
                categoria: document.getElementById("categoria").value,
                descricao: document.getElementById("descricao").value,
                valor: Number(document.getElementById("valorDespesa").value),
                // Se não escolheu reserva, manda null (vazio)
                reserva_id: reservaEscolhida === "" ? null : Number(reservaEscolhida)
            };
            const resposta = await fetch(API + "/despesa", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(despesa)
            });
            await lerResposta(resposta);
        }

        if (vezes === 1) {
            mostraAviso("Despesa cadastrada com sucesso!", "sucesso");
        } else {
            const ultimaData = somaMeses(dataInicial, vezes - 1);
            mostraAviso(vezes + " despesas cadastradas, de " + formataData(dataInicial) +
                        " até " + formataData(ultimaData) + ".", "sucesso");
        }

        document.getElementById("formDespesa").reset();
        mostrarPeriodoDaData(dataInicial);
    } catch (erro) {
        erroDeConexao(erro);
    }
    atualizarTudo();   // redesenha mesmo se deu erro no meio, para mostrar o que foi salvo
}

// Coloca os dados da despesa no formulário para editar
function editarDespesa(id) {
    const despesa = despesas.find(function (d) { return d.id === id; });

    document.getElementById("despesaId").value = despesa.id;
    document.getElementById("dataDespesa").value = despesa.data;
    document.getElementById("categoria").value = despesa.categoria;
    document.getElementById("descricao").value = despesa.descricao;
    document.getElementById("valorDespesa").value = despesa.valor;
    document.getElementById("reservaDaDespesa").value = despesa.reserva_id || "";

    document.getElementById("botaoDespesa").textContent = "Salvar alterações";
    document.getElementById("botaoCancelarDespesa").classList.remove("escondido");
    document.getElementById("campoRepetir").classList.add("escondido");   // na edição não repete
    document.getElementById("descricao").focus();
}

// Limpa o formulário de despesa e volta para o modo "cadastrar"
function cancelarEdicaoDespesa() {
    document.getElementById("formDespesa").reset();
    document.getElementById("despesaId").value = "";
    document.getElementById("botaoDespesa").textContent = "Cadastrar despesa";
    document.getElementById("botaoCancelarDespesa").classList.add("escondido");
    document.getElementById("campoRepetir").classList.remove("escondido");
}

// DELETE /despesa
async function excluirDespesa(id) {
    if (!confirm("Quer mesmo excluir esta despesa?")) {
        return;
    }
    try {
        const resposta = await fetch(API + "/despesa?id=" + id, { method: "DELETE" });
        const dados = await lerResposta(resposta);
        mostraAviso(dados.mensagem, "sucesso");
        atualizarTudo();
    } catch (erro) {
        erroDeConexao(erro);
    }
}


// ================== RESUMO ==================

// GET /resumo - mostra receita, comissões, despesas e o resultado do período
async function carregarResumo(periodo) {
    try {
        const resposta = await fetch(API + "/resumo?periodo=" + periodo);
        const dados = await lerResposta(resposta);

        document.getElementById("valorReceita").textContent = formataDinheiro(dados.receita);
        document.getElementById("valorComissoes").textContent = formataDinheiro(dados.comissoes);
        document.getElementById("valorDespesas").textContent = formataDinheiro(dados.despesas);
        document.getElementById("valorResultado").textContent = formataDinheiro(dados.resultado);
        document.getElementById("qtdReservas").textContent =
            dados.quantidade_reservas + " reserva(s) com entrada neste período";

        // Caixa do resultado: verde se deu lucro, vermelha se deu prejuízo
        const caixa = document.getElementById("caixaResultado");
        if (dados.situacao === "lucro") {
            caixa.className = "numero numero-destaque lucro";
            document.getElementById("rotuloResultado").textContent = "Lucro";
        } else {
            caixa.className = "numero numero-destaque prejuizo";
            document.getElementById("rotuloResultado").textContent = "Prejuízo";
        }
    } catch (erro) {
        erroDeConexao(erro);
    }
}


// ================== AO ABRIR A PÁGINA ==================

// Começa mostrando o mês atual
const hoje = new Date();
periodoAtual = hoje.getFullYear() + "-" + String(hoje.getMonth() + 1).padStart(2, "0");
document.getElementById("campoMes").value = periodoAtual;

atualizarTudo();
