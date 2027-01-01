/* Guia de movimentos para 12 a 17 anos, adaptado do documento do projeto. Falta a revisão de um profissional de educação física. */
const GUIA = [
 {
  "name": "Agachamento até um banco",
  "goal": "Praticar sentar e levantar com controle e coordenação de pernas.",
  "setup": "Em pé diante de um banco firme, pés confortavelmente afastados e braços à frente se ajudar.",
  "how": "Levar o quadril para trás e dobrar os joelhos até tocar levemente o banco; levantar com calma, sem impulso.",
  "cues": "Manter os pés apoiados; joelhos acompanham a direção dos pés; não forçar profundidade.",
  "easier": "Usar banco mais alto ou apoio estável para as mãos.",
  "harder": "Reduzir gradualmente a ajuda das mãos ou usar agachamento livre, somente se houver controle.",
  "safety": "O banco não pode deslizar. Não usar se houver dor; evitar competição de repetições."
 },
 {
  "name": "Agachamento livre controlado",
  "goal": "Desenvolver coordenação do padrão de agachar.",
  "setup": "Em pé, base confortável, tronco natural e olhar à frente.",
  "how": "Flexionar quadris e joelhos dentro de amplitude confortável; retornar sem quicar.",
  "cues": "Distribuir apoio pelo pé; manter controle do tronco e da descida.",
  "easier": "Agachar até um banco alto.",
  "harder": "Explorar amplitude confortável ou pausa breve, apenas com técnica consistente.",
  "safety": "Sem carga externa como padrão deste guia; não forçar amplitude nem continuar com dor."
 },
 {
  "name": "Flexão na parede",
  "goal": "Praticar empurrar com controle.",
  "setup": "Mãos na parede à altura do peito, um pouco mais afastadas que os ombros; pés firmes.",
  "how": "Dobrar cotovelos aproximando o tronco da parede; empurrar para voltar.",
  "cues": "Corpo alinhado, movimento suave, sem prender a respiração.",
  "easier": "Ficar mais perto da parede e usar amplitude menor.",
  "harder": "Aumentar um pouco a distância dos pés se o controle continuar confortável.",
  "safety": "Pare se houver dor nos punhos, ombros ou cotovelos."
 },
 {
  "name": "Flexão inclinada",
  "goal": "Desenvolver o padrão de empurrar com apoio elevado.",
  "setup": "Mãos em superfície firme e imóvel, mais alta que o chão; corpo alinhado.",
  "how": "Dobrar os cotovelos levando o peito em direção ao apoio; empurrar de volta.",
  "cues": "Não deixar a superfície mover; evitar afundar a região lombar.",
  "easier": "Voltar à flexão na parede.",
  "harder": "Usar apoio um pouco mais baixo somente após domínio e supervisão.",
  "safety": "Não usar cadeira leve, mesa instável ou superfície que possa tombar."
 },
 {
  "name": "Ponte de glúteos",
  "goal": "Praticar extensão de quadril e estabilidade.",
  "setup": "Deitado de costas, joelhos dobrados, pés apoiados no chão.",
  "how": "Elevar suavemente o quadril até alinhar tronco e coxas; descer com controle.",
  "cues": "Não arquear excessivamente as costas; manter pés apoiados.",
  "easier": "Elevar pouco o quadril.",
  "harder": "Pausar brevemente no alto sem acrescentar carga.",
  "safety": "Interromper se causar desconforto lombar ou dor."
 },
 {
  "name": "Bird-dog",
  "goal": "Treinar estabilidade e coordenação do tronco.",
  "setup": "Em quatro apoios, mãos sob ombros e joelhos sob quadris.",
  "how": "Estender lentamente um braço e a perna oposta; voltar e alternar.",
  "cues": "Evitar girar o tronco ou elevar demais a perna.",
  "easier": "Mover apenas um braço ou uma perna por vez.",
  "harder": "Aumentar o tempo de controle, sem perder alinhamento.",
  "safety": "Usar superfície acolchoada para joelhos; parar se houver dor."
 },
 {
  "name": "Dead bug",
  "goal": "Praticar controle do tronco e coordenação.",
  "setup": "Deitado de costas, braços apontando para cima e joelhos dobrados.",
  "how": "Mover lentamente um braço e a perna oposta dentro de amplitude que permita manter o tronco estável; alternar.",
  "cues": "Respirar normalmente; não forçar a lombar contra o chão.",
  "easier": "Mover somente os braços ou tocar um pé no chão de cada vez.",
  "harder": "Aumentar um pouco a amplitude mantendo o controle.",
  "safety": "Se houver desconforto, reduzir amplitude ou interromper."
 },
 {
  "name": "Subida em degrau baixo",
  "goal": "Praticar equilíbrio e coordenação das pernas.",
  "setup": "Diante de degrau baixo, firme e antiderrapante; usar apoio próximo se necessário.",
  "how": "Subir com um pé, trazer o outro e descer com calma; alternar a perna inicial.",
  "cues": "Pé inteiro no degrau; joelho alinhado; sem saltar.",
  "easier": "Praticar transferência de peso no chão ou usar degrau ainda mais baixo.",
  "harder": "Alternar lados com maior fluidez, mantendo controle.",
  "safety": "Supervisão obrigatória; nunca usar banco alto, móvel instável ou superfície molhada."
 },
 {
  "name": "Elevação de panturrilhas",
  "goal": "Praticar controle dos tornozelos e equilíbrio.",
  "setup": "Em pé, perto de uma parede ou apoio firme.",
  "how": "Elevar os calcanhares lentamente e retornar ao chão.",
  "cues": "Evitar balançar; distribuir o peso entre os pés.",
  "easier": "Fazer sentado ou usar apoio das mãos.",
  "harder": "Executar com menos apoio se houver equilíbrio seguro.",
  "safety": "Não fazer em borda elevada; parar se houver dor no tornozelo ou pé."
 },
 {
  "name": "Remada com elástico leve",
  "goal": "Aprender o padrão de puxar com resistência leve.",
  "setup": "Sentado ou em pé, elástico próprio para exercício preso apenas em ponto projetado e verificado por adulto/profissional.",
  "how": "Puxar as mãos em direção ao tronco e retornar lentamente.",
  "cues": "Ombros relaxados; cotovelos seguem movimento confortável; sem trancos.",
  "easier": "Ensaiar o movimento sem elástico.",
  "harder": "Ajustar a amplitude, não a resistência, mantendo técnica; só profissional escolhe resistência.",
  "safety": "Nunca prender em maçaneta ou objeto improvisado; verificar desgaste e fixação antes do uso."
 },
 {
  "name": "Equilíbrio em um pé com apoio",
  "goal": "Desenvolver equilíbrio e consciência corporal.",
  "setup": "Em pé ao lado de uma parede ou apoio firme.",
  "how": "Transferir o peso para um pé e aliviar o outro, usando apoio se necessário; alternar.",
  "cues": "Olhar para um ponto fixo; manter respiração normal.",
  "easier": "Manter a ponta do outro pé tocando o chão.",
  "harder": "Reduzir levemente o apoio, sem fechar os olhos ou criar risco.",
  "safety": "Fazer longe de quinas; não usar superfícies instáveis."
 },
 {
  "name": "Marcha no lugar",
  "goal": "Aumentar gradualmente a atividade e coordenação.",
  "setup": "Em pé, espaço livre e calçado adequado.",
  "how": "Marchar em ritmo confortável, alternando braços e pernas.",
  "cues": "Manter ritmo em que consiga falar; pousar os pés com controle.",
  "easier": "Marcha lenta com apoio próximo.",
  "harder": "Variar direção dos braços ou ritmo moderadamente, sem competição.",
  "safety": "Interromper diante de mal-estar ou falta de ar incomum."
 }
];
