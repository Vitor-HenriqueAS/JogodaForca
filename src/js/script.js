// Guarda o id do setInterval da contagem regressiva, para poder pará-lo na hora
let timerId = null

/**
 * Chama função aleatorio() e guardando retorno no selectbox
 * - Reseta os itens para Começar ou Recomeçar a partida
 * - Ativa a Contagem Regressiva, qtd 3 min
 */
function comeca() {
    qtdRisco = []
    selectbox = aleatorio()
    var quantLetra = document.getElementById("quantLetra") 

    for (let posicao in selectbox) {
        qtdRisco.push("__");
    }
    quantLetra.innerHTML = qtdRisco.join(" ")

    // DESABILITA BOTAO COMEÇA
    document.getElementById("comeca").style.display = "none"

    // HABILITA TECLA POR TECLA, E RESET A COR
    let teclado = document.querySelectorAll(".letras")
    for(var x = 0;x < 27;x++){
        teclado[x].style.backgroundColor = "white";
        teclado[x].disabled = false
    }
    // HABILITA O TECLADO
    key = document.querySelectorAll(".keyboard")
        for(var x = 0;x < 3;x++){
            key[x].style.display = "block"
        }
    // RESET NA VIDA
    vida = document.querySelectorAll(".vida")
    for(var x = 0;x < 6;x++){
        vida[x].style.display = 'inline';
    }

    //RESETA
    vidas = 6
    resposta = qtdRisco
    win = ""

    // ESCONDE A DERROTA / VITORIA
    document.getElementById("defeatWin").style.display = "none"

    // ATIVA A CONTAGEM REGRESSIVA (parando antes a de uma partida anterior, se ainda estiver rodando)
    pararTimer()
    var duration = 60 * 3; // Converter para segundos
    display = document.querySelector('#timer'); // selecionando o timer
    startTimer(duration, display); // iniciando o timer
}

/**
 * Escolhe o tema aleatoriamente, já colocando na tela
 * @returns {string} - A palavra a ser descorberta pelo player
 */
function aleatorio(){
    var numPalavra = 0

    var temas = [
        ["FRUTA", "UVA", "GOIABA", "ABACAXI", "CAQUI", "MELAO", "PERA", "ABACATE", "TANGERINA", "LARANJA", "MAÇA", "BANANA", "MAMAO", "MORANGO", "COCO", "MANGA", "PESSEGO", "MARACUJA", "AÇAI", "FIGO", "MELANCIA", "KIWI", "PEQUI", "MEXERICA", "PISTACHE", "GROSELHA", "LICHIA"],
        ["OBJETO", "ZIPER", "XADREZ", "SPRAY", "FREEZER", "AMPULHETA", "ANZOL", "CADEIRA", "GARRAFA", "PORTA", "CELULAR", "CANETA", "MICROFONE", "ESPELHO", "GELADEIRA", "CARTA", "BRINCO", "GAVETA", "TECLADO", "IMPRESSORA", "PANELA", "COLHER", "LAPISEIRA", "CAIXA", "TV"],
        ["ANIMAL", "MARRECO", "ROUXINOL", "SANGUESSUGA", "PERCEVEJO", "PELICANO", "HAMSTER", "GIRAFA", "JACARE", "ONÇA", "RATO", "AGUIA", "GATO", "CACHORRO", "ELEFANTE", "BUFALO", "ZEBRA", "QUATI", "CAVALO", "TOURO", "OVELHA", "VACA", "BOI", "MACACO", "COBRA", "BODE", "BURRO"],
        ["COMIDA E BEBIDA", "STROGONOFF", "MACARRAO", "CHURRASCO", "PIZZA", "SUSHI", "CAFE", "HAMBURGUER", "AGUA", "LIMONADA", "FEIJOADA", "CACHAÇA", "REFRIGERANTE", "VINHO", "CHAMPAGNE", "CUSCUZ", "OMELETE", "BRIGADEIRO", "BOLO", "TOFU", "PANQUECA", "BACON", "ROCAMBOLE", "PASTEL"],
        ["PAÍS", "EUA", "JAPAO", "CHINA", "FRANÇA", "ESPANHA", "ITALIA", "MEXICO", "ALEMANHA", "BRASIL", "TURQUIA", "TAILANDIA", "QATAR", "JAMAICA", "AUSTRALIA", "SUIÇA", "PARAGUAI", "ARGENTINA", "CANADA", "COLOMBIA", "BOLIVIA", "CROACIA"]
    ]
    var numTema = Math.floor(Math.random() * temas.length);
    // O índice 0 é o nome do tema, então a palavra é sorteada entre 1 e length - 1
    numPalavra = 1 + Math.floor(Math.random() * (temas[numTema].length - 1));
    var selectbox = temas[numTema][numPalavra]
    document.getElementById("tema").innerHTML = temas[numTema][0]
    return selectbox
}

/**
 * @param {number} duration - Qual a duração que a Contagem irá ter
 * @param {object} display  - Onde será exibido a contagem
 * Converte seg em min/seg em contagem regressiva
 * Se o tempo acabar (--timer < 0), mostra a tela de derrota
 * O id do intervalo fica em timerId, e pararTimer() o encerra (perdeu por vidas/ ganhou)
 */
function startTimer(duration, display) {
    let timer = duration, minutes, seconds;
    timerId = setInterval(function () {
        minutes = parseInt(timer / 60, 10);
        seconds = parseInt(timer % 60, 10);
        minutes = minutes < 10 ? "0" + minutes : minutes;
        seconds = seconds < 10 ? "0" + seconds : seconds;
        display.textContent = minutes + ":" + seconds;

        if (--timer < 0) {
            perdeuJogo()
        }
    }, 1000);
}

/**
 * Para a contagem regressiva na hora
 */
function pararTimer() {
    clearInterval(timerId);
    timerId = null;
}

function letra(letra, id) {
    var quantLetra = document.getElementById("quantLetra")
    var semErro = 0

    //SE AS VIDAS NÃO ACABAREM !
    if(vidas > 0){

        for (let x in selectbox){

            if (selectbox[x] == letra){
                qtdRisco.splice(x, 1, letra);
                resposta = qtdRisco
                semErro += 1 // se errou alguma vez fica 0
            }
            else{
                resposta = qtdRisco
            }
        }
        if(semErro < 1){ // ERRADO
            document.getElementById(id).style.backgroundColor = "red";
            document.getElementById(id).disabled = true
            coracao = "v"+ vidas
            vidas -= 1
            document.getElementById(coracao).style.display = 'none'
        }
        else{ //CERTO
            document.getElementById(id).style.backgroundColor = "green";
            document.getElementById(id).disabled = true

            var resposta1 = resposta.toString().replaceAll(",","")
            var resposta2 = resposta1.toString().replaceAll("__","")
            win = resposta2.toString().replaceAll(" ","")
            
        }
    
        if (selectbox == win){ // Ganhou o Jogo
            ganhouJogo()
        }
    
        //Mostra a palavra se formando
        quantLetra.innerHTML = resposta.join(" ")
    }

    //SE AS VIDAS ACABAREM !
    if (vidas < 1){
        perdeuJogo()
    }
}

/**
 * @param {string} sl - Saber se o usuario quer tema claro/escuro (sl = sol ou lua)
 * Muda o design da página, diante a escolha do usuario
 */
function lightDark(sl){
    if (sl == "sol"){
        document.body.style.backgroundColor = '#e3eeff';
        document.querySelector("nav").style.backgroundColor = '#a1c4fd'
        document.querySelector("#comeca").style.backgroundColor = '#a1c4fd'
        document.querySelector(".nav-list").style.color = "black"
        document.querySelector("a").style.color = "black"
        document.querySelector(".jogo").style.color = "black"
    }
    if (sl == "lua"){
        document.body.style.backgroundColor = '#202020';
        document.querySelector("nav").style.backgroundColor = '#3a0202'
        document.querySelector("#comeca").style.backgroundColor = '#3a0202'
        document.querySelector(".nav-list").style.color = "#fff"
        document.querySelector("a").style.color = "#fff"
        document.querySelector(".jogo").style.color = "#fff"
    }
}

/**
 * Aparece a tela de Derrota com o display
 * Desaparece o teclado com display
 * e para o tempo
 */
function perdeuJogo(){
    document.getElementById("comeca").style.display = "inline"
    document.querySelector("#defeatWin h1").innerHTML = "GAME OVER !"
    document.querySelector("#defeatWin h1").style.color = "#F50F00"
    document.querySelector("#defeatWin h6").innerHTML = "A Palavra Certa era : "+ selectbox // Colocar palavra certa ao errar e acertar
    document.querySelector("#defeatWin h6").style.color = "#D90E00"
    document.getElementById("defeatWin").style.display = "inline"
    vidas = 6

    key = document.querySelectorAll(".keyboard")
    for(var x = 0;x < 3;x++){
        key[x].style.display = "none"
    }

    pararTimer()
}

/**
 * Aparece a tela de Vitória com o display
 * Desaparece o teclado com display
 * e para o tempo
 */
function ganhouJogo(){
    document.getElementById("comeca").style.display = "inline"

    let teclado = document.querySelectorAll(".letras")
    for(var x = 0;x < 27;x++){
        teclado[x].disabled = true
    }
    win = ""

    document.querySelector("#defeatWin h1").innerHTML = "YOU WIN !"
    document.querySelector("#defeatWin h1").style.color = "#10F5AE"
    document.querySelector("#defeatWin h6").innerHTML = ""
    document.getElementById("defeatWin").style.display = "inline"
    vidas = 6

    key = document.querySelectorAll(".keyboard")
    for(var x = 0;x < 3;x++){
        key[x].style.display = "none"
    }

    pararTimer()
}