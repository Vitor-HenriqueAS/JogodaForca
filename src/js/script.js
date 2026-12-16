// BANCO DE PALAVRAS (fica fora das funções para não ser recriado a cada partida)
const TEMAS = {
    "FRUTA": ["UVA", "GOIABA", "ABACAXI", "CAQUI", "MELÃO", "PERA", "ABACATE", "TANGERINA", "LARANJA", "MAÇÃ", "BANANA", "MAMÃO", "MORANGO", "COCO", "MANGA", "PÊSSEGO", "MARACUJÁ", "AÇAÍ", "FIGO", "MELANCIA", "KIWI", "PEQUI", "MEXERICA", "PISTACHE", "GROSELHA", "LICHIA"],
    "OBJETO": ["ZÍPER", "XADREZ", "SPRAY", "FREEZER", "AMPULHETA", "ANZOL", "CADEIRA", "GARRAFA", "PORTA", "CELULAR", "CANETA", "MICROFONE", "ESPELHO", "GELADEIRA", "CARTA", "BRINCO", "GAVETA", "TECLADO", "IMPRESSORA", "PANELA", "COLHER", "LAPISEIRA", "CAIXA", "TV"],
    "ANIMAL": ["MARRECO", "ROUXINOL", "SANGUESSUGA", "PERCEVEJO", "PELICANO", "HAMSTER", "GIRAFA", "JACARÉ", "ONÇA", "RATO", "ÁGUIA", "GATO", "CACHORRO", "ELEFANTE", "BÚFALO", "ZEBRA", "QUATI", "CAVALO", "TOURO", "OVELHA", "VACA", "BOI", "MACACO", "COBRA", "BODE", "BURRO"],
    "COMIDA E BEBIDA": ["STROGONOFF", "MACARRÃO", "CHURRASCO", "PIZZA", "SUSHI", "CAFÉ", "HAMBÚRGUER", "ÁGUA", "LIMONADA", "FEIJOADA", "CACHAÇA", "REFRIGERANTE", "VINHO", "CHAMPAGNE", "CUSCUZ", "OMELETE", "BRIGADEIRO", "BOLO", "TOFU", "PANQUECA", "BACON", "ROCAMBOLE", "PASTEL"],
    "PAÍS": ["EUA", "JAPÃO", "CHINA", "FRANÇA", "ESPANHA", "ITÁLIA", "MÉXICO", "ALEMANHA", "BRASIL", "TURQUIA", "TAILÂNDIA", "QATAR", "JAMAICA", "AUSTRÁLIA", "SUÍÇA", "PARAGUAI", "ARGENTINA", "CANADÁ", "COLÔMBIA", "BOLÍVIA", "CROÁCIA"]
}

const LINHAS_TECLADO = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"]
const TOTAL_VIDAS = 6
const DURACAO = 60 * 3 // 3 minutos, em segundos

// ELEMENTOS
const elTema = document.getElementById("tema")
const elPalavra = document.getElementById("quantLetra")
const elAnuncio = document.getElementById("anuncio")
const elResultado = document.getElementById("defeatWin")
const elTeclado = document.getElementById("teclado")
const elTimer = document.getElementById("timer")
const elVidas = document.getElementById("vidas")
const elForca = document.getElementById("forca")
const partesForca = elForca.querySelectorAll(".parte")
const btnComeca = document.getElementById("comeca")

// ESTADO DA PARTIDA
let palavra = ""           // palavra sorteada, com acentos
let reveladas = []         // letras já descobertas (null = ainda escondida)
let usadas = new Set()     // letras já jogadas, sem acento
let vidas = TOTAL_VIDAS
let emJogo = false
let timerId = null         // id do setInterval da contagem regressiva

/**
 * Tira os acentos e o cedilha: "AÇAÍ" -> "ACAI"
 * @param {string} texto
 * @returns {string}
 */
function normalizar(texto) {
    return texto.normalize("NFD").replace(/[̀-ͯ]/g, "")
}

/**
 * Escolhe um tema e uma palavra aleatoriamente
 * @returns {{tema: string, palavra: string}}
 */
function sortearPalavra() {
    const nomes = Object.keys(TEMAS)
    const tema = nomes[Math.floor(Math.random() * nomes.length)]
    const lista = TEMAS[tema]
    return { tema, palavra: lista[Math.floor(Math.random() * lista.length)] }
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
 * Mostra a palavra com as letras descobertas e "__" no lugar das outras
 */
function mostrarPalavra() {
    elPalavra.textContent = reveladas.map(letra => letra || "__").join(" ")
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
    mostrarPalavra()
    mostrarForca()
    elAnuncio.textContent = `Nova palavra com ${palavra.length} letras. Tema: ${sorteio.tema}.`

    // ESCONDE O BOTÃO START E A DERROTA / VITÓRIA
    btnComeca.style.display = "none"
    elResultado.style.display = "none"

    // HABILITA O TECLADO E RESETA AS CORES
    elTeclado.style.display = "block"
    elTeclado.querySelectorAll(".letras").forEach(botao => {
        botao.disabled = false
        botao.classList.remove("certa", "errada")
        botao.setAttribute("aria-label", botao.dataset.letra)
    })

    startTimer(DURACAO)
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
    botao.disabled = true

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
 * @param {string} cor
 * @param {string} detalhe
 */
function fimDeJogo(titulo, cor, detalhe) {
    emJogo = false
    pararTimer()

    elResultado.querySelector("h1").textContent = titulo
    elResultado.querySelector("h1").style.color = cor
    elResultado.querySelector("h6").textContent = detalhe
    elResultado.style.display = "block"

    elTeclado.style.display = "none"
    btnComeca.style.display = "inline"
    btnComeca.focus()
}

/**
 * Mostra a tela de Derrota com a palavra certa
 * @param {string} [motivo]
 */
function perdeuJogo(motivo = "") {
    fimDeJogo("GAME OVER !", "#F50F00", `${motivo} A Palavra Certa era : ${palavra}`.trim())
}

/**
 * Mostra a tela de Vitória
 */
function ganhouJogo() {
    fimDeJogo("YOU WIN !", "#10F5AE", "")
}

/**
 * @param {string} tema - "claro" ou "escuro"
 * Muda o design da página, diante a escolha do usuario, e salva a escolha
 */
function lightDark(tema) {
    document.documentElement.dataset.theme = tema
    localStorage.setItem("forca:tema", tema)
    marcarTema()
}

function marcarTema() {
    const atual = document.documentElement.dataset.theme
    document.querySelectorAll(".lightDark").forEach(botao => {
        botao.setAttribute("aria-pressed", String(botao.dataset.tema == atual))
    })
}

// EVENTOS
criarTeclado()
marcarTema()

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

document.querySelectorAll(".lightDark").forEach(botao => {
    botao.addEventListener("click", () => lightDark(botao.dataset.tema))
})
