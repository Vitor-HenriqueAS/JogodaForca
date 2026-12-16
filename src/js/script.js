// O banco de palavras (TEMAS) vem de palavras.js

const LINHAS_TECLADO = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"]
const TOTAL_VIDAS = 6
const DURACAO = 60 * 3 // 3 minutos, em segundos
const SEM_REPETIR = 20 // quantas palavras recentes não voltam a ser sorteadas
const CHAVE_TEMA = "forca:tema"
const CHAVE_SOM = "forca:som"
const CHAVE_ESCOLHA = "forca:escolha"
const ALEATORIO = "" // valor da escolha "Aleatório"

// ELEMENTOS
const elTema = document.getElementById("tema")
const elTemaRotulo = document.getElementById("temaRotulo")
const elTemaAtual = document.getElementById("temaAtual")
const elEscolha = document.getElementById("escolhaTema")
const elTemaIcone = document.getElementById("temaIcone")
const elTamanho = document.getElementById("tamanho")
const elPalavra = document.getElementById("quantLetra")
const elAnuncio = document.getElementById("anuncio")
const elResultado = document.getElementById("defeatWin")
const elTeclado = document.getElementById("teclado")
const elTimer = document.getElementById("timer")
const elVidas = document.getElementById("vidas")
const elForca = document.getElementById("forca")
const partesForca = elForca.querySelectorAll(".parte")
const btnComeca = document.getElementById("comeca")
const btnTema = document.getElementById("temaToggle")
const btnSom = document.getElementById("som")

// ESTADO DA PARTIDA
let palavra = ""           // palavra sorteada, com acentos
let reveladas = []         // letras já descobertas (null = ainda escondida)
let usadas = new Set()     // letras já jogadas, sem acento
let vidas = TOTAL_VIDAS
let emJogo = false
let timerId = null         // id do setInterval da contagem regressiva
const recentes = []        // últimas palavras sorteadas

// ARMAZENAMENTO (o navegador pode bloquear o localStorage; o jogo segue sem salvar)
function ler(chave) {
    try { return localStorage.getItem(chave) } catch { return null }
}

function salvar(chave, valor) {
    try { localStorage.setItem(chave, valor) } catch { /* sem armazenamento */ }
}

let somLigado = ler(CHAVE_SOM) !== "off"

// Tema escolhido para as próximas palavras (só aceita um tema que existe)
let escolha = ler(CHAVE_ESCOLHA)
if (!Object.hasOwn(TEMAS, escolha)) escolha = ALEATORIO

/**
 * Tira os acentos e o cedilha: "AÇAÍ" -> "ACAI"
 * @param {string} texto
 * @returns {string}
 */
function normalizar(texto) {
    return texto.normalize("NFD").replace(/[̀-ͯ]/g, "")
}

/**
 * Escolhe uma palavra do tema escolhido (ou de um tema aleatório), evitando repetir as últimas sorteadas
 * @returns {{tema: string, icone: string, palavra: string}}
 */
function sortearPalavra() {
    const nomes = escolha ? [escolha] : Object.keys(TEMAS)
    let tema, escolhida
    do {
        tema = nomes[Math.floor(Math.random() * nomes.length)]
        const lista = TEMAS[tema].palavras
        escolhida = lista[Math.floor(Math.random() * lista.length)]
    } while (recentes.includes(escolhida))

    recentes.push(escolhida)
    if (recentes.length > SEM_REPETIR) recentes.shift()

    return { tema, icone: TEMAS[tema].icone, palavra: escolhida }
}

// SOM (Web Audio API, sem arquivos): clique macio de tecla, acerto, erro, vitória e derrota
const som = {
    contexto: null,
    ruido: null,

    preparar() {
        if (!somLigado) return null
        const Contexto = window.AudioContext || window.webkitAudioContext
        if (!Contexto) return null
        if (!this.contexto) {
            this.contexto = new Contexto()
            // Meio segundo de ruído branco, reaproveitado em todo clique
            const tamanho = Math.floor(this.contexto.sampleRate * 0.5)
            this.ruido = this.contexto.createBuffer(1, tamanho, this.contexto.sampleRate)
            const dados = this.ruido.getChannelData(0)
            for (let i = 0; i < tamanho; i++) dados[i] = Math.random() * 2 - 1
        }
        if (this.contexto.state === "suspended") this.contexto.resume()
        return this.contexto
    },

    // Nota curta com volume que sobe e desce rápido, para não estalar
    nota(frequencia, inicio, duracao, volume, tipo = "sine", frequenciaFinal) {
        const ctx = this.contexto
        const osc = ctx.createOscillator()
        const ganho = ctx.createGain()
        const t = ctx.currentTime + inicio
        osc.type = tipo
        osc.frequency.setValueAtTime(frequencia, t)
        if (frequenciaFinal) osc.frequency.exponentialRampToValueAtTime(frequenciaFinal, t + duracao)
        ganho.gain.setValueAtTime(0.0001, t)
        ganho.gain.exponentialRampToValueAtTime(volume, t + 0.01)
        ganho.gain.exponentialRampToValueAtTime(0.0001, t + duracao)
        osc.connect(ganho).connect(ctx.destination)
        osc.start(t)
        osc.stop(t + duracao + 0.02)
    },

    // "Toc" de teclado mecânico: estalo de ruído filtrado + batida grave
    tecla() {
        const ctx = this.preparar()
        if (!ctx) return
        const t = ctx.currentTime
        const fonte = ctx.createBufferSource()
        const filtro = ctx.createBiquadFilter()
        const ganho = ctx.createGain()
        fonte.buffer = this.ruido
        filtro.type = "bandpass"
        filtro.frequency.value = 1800 + Math.random() * 700 // cada tecla soa um pouco diferente
        filtro.Q.value = 1.4
        ganho.gain.setValueAtTime(0.35, t)
        ganho.gain.exponentialRampToValueAtTime(0.0001, t + 0.035)
        fonte.connect(filtro).connect(ganho).connect(ctx.destination)
        fonte.start(t, Math.random() * 0.4, 0.05)
        this.nota(150, 0, 0.06, 0.12, "sine", 70)
    },

    acerto() {
        if (!this.preparar()) return
        this.nota(880, 0.03, 0.12, 0.06)
        this.nota(1320, 0.09, 0.16, 0.05)
    },

    erro() {
        if (!this.preparar()) return
        this.nota(200, 0.03, 0.2, 0.1, "triangle", 110)
    },

    vitoria() {
        if (!this.preparar()) return
        ;[523, 659, 784, 1047].forEach((f, i) => this.nota(f, 0.1 + i * 0.09, 0.18, 0.07))
    },

    derrota() {
        if (!this.preparar()) return
        ;[330, 262, 196].forEach((f, i) => this.nota(f, 0.1 + i * 0.16, 0.25, 0.08, "triangle"))
    }
}

/**
 * Monta o teclado na tela a partir de LINHAS_TECLADO
 */
function criarTeclado() {
    for (const linha of LINHAS_TECLADO) {
        const div = document.createElement("div")
        div.className = "keyboard"
        for (const letra of linha) {
            const botao = document.createElement("button")
            botao.type = "button"
            botao.className = "letras"
            botao.textContent = letra
            botao.dataset.letra = letra
            botao.setAttribute("aria-label", letra)
            botao.disabled = true
            div.appendChild(botao)
        }
        elTeclado.appendChild(div)
    }
}

/**
 * Monta os botões de escolha de tema: "Aleatório" e um para cada tema
 */
function criarEscolhaTema() {
    const opcoes = [[ALEATORIO, "🎲", "Aleatório"], ...Object.entries(TEMAS).map(([nome, { icone }]) => [nome, icone, nome])]
    for (const [valor, icone, rotulo] of opcoes) {
        const botao = document.createElement("button")
        botao.type = "button"
        botao.className = "chip"
        botao.dataset.escolha = valor
        const spanIcone = document.createElement("span")
        spanIcone.setAttribute("aria-hidden", "true")
        spanIcone.textContent = icone
        botao.append(spanIcone, " " + rotulo[0] + rotulo.slice(1).toLowerCase()) // "Comida e bebida"
        elEscolha.appendChild(botao)
    }
    marcarEscolha()
}

function marcarEscolha() {
    elEscolha.querySelectorAll(".chip").forEach(botao => {
        botao.setAttribute("aria-pressed", String(botao.dataset.escolha === escolha))
    })
}

/**
 * Antes da partida mostra a escolha de tema; durante, o tema sorteado
 * @param {boolean} jogando
 */
function mostrarCardTema(jogando) {
    elEscolha.hidden = jogando
    elTemaAtual.hidden = !jogando
    elTamanho.hidden = !jogando
    elTemaRotulo.textContent = jogando ? "Tema da palavra" : "Escolha o tema"
}

/**
 * Mostra a palavra: um espaço sublinhado por letra, preenchido quando ela é descoberta
 * @param {boolean[]} [faltavam] - posições que o jogador não descobriu (no fim da partida)
 */
function mostrarPalavra(faltavam = []) {
    const espacos = reveladas.map((letra, posicao) => {
        const span = document.createElement("span")
        span.className = letra ? "espaco aberto" : "espaco"
        if (faltavam[posicao]) span.classList.add("faltou")
        span.textContent = letra || ""
        return span
    })
    elPalavra.replaceChildren(...espacos)
    elPalavra.classList.toggle("longa", reveladas.length > 9)
}

/**
 * Mostra as partes do boneco de acordo com os erros
 */
function mostrarForca() {
    const erros = TOTAL_VIDAS - vidas
    partesForca.forEach((parte, indice) => parte.classList.toggle("visivel", indice < erros))
    elVidas.textContent = vidas
    elForca.setAttribute("aria-label", `Forca: ${vidas} ${vidas == 1 ? "vida restante" : "vidas restantes"}`)
}

/**
 * Reseta tudo para Começar ou Recomeçar a partida e ativa a contagem regressiva
 */
function comeca() {
    pararTimer()

    const sorteio = sortearPalavra()
    palavra = sorteio.palavra
    reveladas = [...palavra].map(() => null)
    usadas = new Set()
    vidas = TOTAL_VIDAS
    emJogo = true

    elTema.textContent = sorteio.tema
    elTemaIcone.textContent = sorteio.icone
    elTamanho.textContent = `${palavra.length} letras`
    mostrarCardTema(true)
    mostrarPalavra()
    mostrarForca()
    elAnuncio.textContent = `Nova palavra com ${palavra.length} letras. Tema: ${sorteio.tema}.`

    // ESCONDE O BOTÃO START E A DERROTA / VITÓRIA
    btnComeca.hidden = true
    elResultado.hidden = true
    document.body.classList.add("jogando")

    // HABILITA O TECLADO E RESETA AS CORES
    elTeclado.hidden = false
    elTeclado.querySelectorAll(".letras").forEach(botao => {
        botao.disabled = false
        botao.classList.remove("certa", "errada")
        botao.setAttribute("aria-label", botao.dataset.letra)
    })

    startTimer(DURACAO)
}

/**
 * Afunda a tecla da tela por um instante (usado no teclado físico)
 * @param {HTMLButtonElement} botao
 */
function afundar(botao) {
    botao.classList.add("pressionada")
    setTimeout(() => botao.classList.remove("pressionada"), 120)
}

/**
 * Joga uma letra (do teclado da tela ou do teclado físico)
 * @param {string} letra - letra sem acento, de A a Z
 */
function letra(letra) {
    if (!emJogo || usadas.has(letra)) return
    usadas.add(letra)

    let acertos = 0
    ;[...palavra].forEach((original, posicao) => {
        if (normalizar(original) == letra) {
            reveladas[posicao] = original // mostra a letra com acento, se tiver
            acertos++
        }
    })

    const botao = elTeclado.querySelector(`[data-letra="${letra}"]`)
    afundar(botao)
    botao.disabled = true
    som.tecla()

    if (acertos > 0) { // CERTO
        botao.classList.add("certa")
        botao.setAttribute("aria-label", `${letra}, acertou`)
        elAnuncio.textContent = `${letra}: acertou, ${acertos} ${acertos == 1 ? "letra" : "letras"}.`
    } else { // ERRADO
        vidas--
        botao.classList.add("errada")
        botao.setAttribute("aria-label", `${letra}, errou`)
        elAnuncio.textContent = `${letra}: errou. ${vidas} ${vidas == 1 ? "vida restante" : "vidas restantes"}.`
        mostrarForca()
    }

    //Mostra a palavra se formando
    mostrarPalavra()

    if (!reveladas.includes(null)) { // Ganhou o Jogo
        ganhouJogo()
    } else if (vidas < 1) { // As vidas acabaram
        perdeuJogo()
    } else if (acertos > 0) {
        som.acerto()
    } else {
        som.erro()
    }
}

/**
 * Converte seg em min/seg em contagem regressiva
 * Se o tempo acabar, mostra a tela de derrota
 * @param {number} duracao - Qual a duração que a Contagem irá ter, em segundos
 */
function startTimer(duracao) {
    let timer = duracao
    const mostrar = () => {
        const minutos = String(Math.floor(timer / 60)).padStart(2, "0")
        const segundos = String(timer % 60).padStart(2, "0")
        elTimer.textContent = minutos + ":" + segundos
        elTimer.classList.toggle("acabando", timer <= 30)
    }

    mostrar()
    timerId = setInterval(function () {
        timer--
        mostrar()
        if (timer <= 0) {
            perdeuJogo("O tempo acabou!")
        }
    }, 1000)
}

/**
 * Para a contagem regressiva na hora
 */
function pararTimer() {
    clearInterval(timerId)
    timerId = null
}

/**
 * Encerra a partida: para o tempo, esconde o teclado e mostra o resultado
 * @param {string} titulo
 * @param {"vitoria"|"derrota"} tipo
 * @param {string} detalhe
 */
function fimDeJogo(titulo, tipo, detalhe) {
    emJogo = false
    pararTimer()
    document.body.classList.remove("jogando")

    // Mostra a palavra inteira (na derrota, as letras que faltavam ficam marcadas)
    const faltavam = reveladas.map(letra => letra === null)
    reveladas = [...palavra]
    mostrarPalavra(faltavam)

    elResultado.querySelector(".resultado-titulo").textContent = titulo
    elResultado.querySelector(".resultado-detalhe").textContent = detalhe
    elResultado.className = tipo
    elResultado.hidden = false

    elTeclado.hidden = true
    mostrarCardTema(false)
    elTemaRotulo.textContent = "Escolha o tema da próxima palavra"
    btnComeca.textContent = "JOGAR DE NOVO"
    btnComeca.hidden = false
    btnComeca.focus()
}

/**
 * Mostra a tela de Derrota com a palavra certa
 * @param {string} [motivo]
 */
function perdeuJogo(motivo = "") {
    som.derrota()
    fimDeJogo("GAME OVER !", "derrota", `${motivo} A palavra certa era: ${palavra}`.trim())
}

/**
 * Mostra a tela de Vitória
 */
function ganhouJogo() {
    som.vitoria()
    fimDeJogo("YOU WIN !", "vitoria", "")
}

// TEMA CLARO / ESCURO (salvo no navegador)
function aplicarTema(tema) {
    document.documentElement.dataset.theme = tema
    const proximo = tema == "escuro" ? "claro" : "escuro"
    btnTema.setAttribute("aria-label", `Ativar tema ${proximo}`)
    btnTema.title = `Tema ${proximo}`
}

// SOM LIGADO / DESLIGADO (salvo no navegador)
function aplicarSom() {
    btnSom.setAttribute("aria-pressed", String(somLigado))
    btnSom.querySelector("span").textContent = somLigado ? "🔊" : "🔇"
    btnSom.title = somLigado ? "Desligar som" : "Ligar som"
}

// EVENTOS
criarTeclado()
criarEscolhaTema()
elTeclado.hidden = true
aplicarTema(document.documentElement.dataset.theme)
aplicarSom()

// Um listener só para todas as teclas da tela (delegação de eventos)
elTeclado.addEventListener("click", evento => {
    const botao = evento.target.closest(".letras")
    if (botao) letra(botao.dataset.letra)
})

// Teclado físico: letras jogam, Enter começa uma partida nova
document.addEventListener("keydown", evento => {
    if (evento.ctrlKey || evento.metaKey || evento.altKey || evento.repeat) return

    const tecla = normalizar(evento.key.toUpperCase())
    if (/^[A-Z]$/.test(tecla) && emJogo) {
        evento.preventDefault()
        letra(tecla)
    } else if (evento.key == "Enter" && !emJogo && evento.target.tagName != "BUTTON") {
        comeca()
    }
})

btnComeca.addEventListener("click", comeca)

elEscolha.addEventListener("click", evento => {
    const botao = evento.target.closest(".chip")
    if (!botao) return
    escolha = botao.dataset.escolha
    salvar(CHAVE_ESCOLHA, escolha)
    marcarEscolha()
})

btnTema.addEventListener("click", () => {
    const tema = document.documentElement.dataset.theme == "escuro" ? "claro" : "escuro"
    aplicarTema(tema)
    salvar(CHAVE_TEMA, tema)
})

btnSom.addEventListener("click", () => {
    somLigado = !somLigado
    salvar(CHAVE_SOM, somLigado ? "on" : "off")
    aplicarSom()
    if (somLigado) som.tecla()
})
