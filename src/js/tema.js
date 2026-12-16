// Aplica o tema salvo antes da primeira pintura, para a tela não piscar.
// Fica num arquivo (e não inline) para a política de segurança (CSP) bloquear qualquer script inline.
(function () {
    var salvo = null
    try { salvo = localStorage.getItem("forca:tema") } catch (erro) { /* armazenamento bloqueado */ }
    document.documentElement.dataset.theme = salvo === "claro" ? "claro" : "escuro"
})()
