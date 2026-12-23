/* Trilha: orquestra de Natal, uma faixa por arquivo em musicas/. */
const $=i=>document.getElementById(i);
const FAIXAS=4,arquivo=n=>`musicas/orquestra-${String(n+1).padStart(2,'0')}.mp3`;
const som=new Audio();som.preload='auto';som.volume=.85;som.src=arquivo(0);
let faixa=0,toca=false,pedido=0;
function mostra(){$('som').textContent=toca?`Orquestra de Natal ${faixa+1} de ${FAIXAS}`:'Ligar a música';$('som').setAttribute('aria-pressed',toca);document.body.classList.toggle('tocando',toca)}
async function liga(v){
 const p=++pedido;toca=v;$('aviso').textContent='';mostra();
 if(!v)return som.pause();
 try{await som.play()}catch(e){if(p!==pedido)return;toca=false;$('aviso').textContent='Não consegui tocar o som. Toque no botão de novo.';mostra()}
}
function pula(v){faixa=(faixa+v+FAIXAS)%FAIXAS;som.src=arquivo(faixa);return liga(true)}
som.onended=()=>pula(1);
$('antes').onclick=()=>pula(-1);$('depois').onclick=()=>pula(1);
$('som').onclick=()=>{if(!toca)palco.festa();liga(!toca)};
// os navegadores só liberam som depois de um toque: qualquer toque na tela já começa a música
let primeiro=true;
addEventListener('click',e=>{if(primeiro&&!toca&&!e.target.closest('#tocador'))liga(true);primeiro=false});
// volume de cada faixa, 8 leituras por segundo, de 0 a 9: faz a cena dançar com a orquestra
let ritmo=[];fetch('musicas/ritmo.json').then(r=>r.json()).then(r=>ritmo=r).catch(()=>{});
function energia(){return toca&&!som.paused?+(ritmo[faixa]?.[Math.floor(som.currentTime*8)]||0)/11:0}
