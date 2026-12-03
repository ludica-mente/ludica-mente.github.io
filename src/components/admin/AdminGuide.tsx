import React from 'react';

function TeamGuide(){
 return <details className="admin-guide-chapter" open><summary>Equipe, fotos, redes e depoimentos</summary><p>Em <strong>Equipe e atendimento → Equipe institucional</strong>, cadastre ou edite o perfil profissional interno. Ativar o cadastro não altera a página pública.</p><p>Não há publicação administrativa de fotos, redes sociais ou depoimentos nesta versão. Use apenas conteúdo com autorização de imagem e publicação. Nunca coloque nomes, imagens ou relatos identificáveis de crianças ou dados de saúde no painel.</p></details>;
}

export function AdminGuide({teamOnly=false}:{teamOnly?:boolean}){
 if(teamOnly)return <section className="admin-guide" aria-label="Limites da edição de equipe"><h3>Equipe e conteúdo institucional</h3><TeamGuide/></section>;
 return <section className="admin-guide" aria-label="Guia da administração">
  <h3>Guia da administração</h3><p>Comece pelo caminho que você precisa. Você pode voltar à lista de módulos sem encerrar uma sessão válida.</p>
  <details className="admin-guide-chapter" open><summary>1. Organizar um vídeo ou uma playlist</summary><ol><li>Em <strong>Biblioteca e conteúdos → Vídeos e playlists</strong>, procure por nome, canal ou link.</li><li>Pesquise no YouTube e cadastre o link como rascunho. Escolha tema e origem.</li><li>Abra o vídeo para conferir autoria, público e adequação, registre a evidência e só então aprove. Se arquivar o link, ele sai do catálogo e pode ser restaurado como rascunho.</li></ol><p>Pastas temáticas não significam aprovação. Uma playlist de terceiros pode mudar depois da aprovação.</p></details>
  <details className="admin-guide-chapter"><summary>2. Preparar um PDF</summary><ol><li>Confira os direitos e cadastre o material no inventário editorial.</li><li>Em <strong>Revisão editorial e PDFs</strong>, envie o arquivo de até 5 MiB para área privada. O arquivo não fica público nesse passo.</li><li>Registre a conferência técnica e editorial do PDF exato e exporte o manifesto para a etapa de publicação.</li></ol><p>Um link do Drive pode constar da referência interna do material, se autorizado. Ele ainda não substitui o procedimento de publicação. Não amplie o compartilhamento de pastas ou originais privados.</p></details>
  <TeamGuide/>
  <details className="admin-guide-chapter"><summary>4. Ler números e mensagens</summary><p>Na visão geral, os números são do acervo desta versão do site. Consumo e eventos ficam em <strong>Ludi e integrações → Consumo e monitoramento</strong>; “—” significa que a informação não veio do servidor.</p></details>
  <details className="admin-guide-chapter"><summary>5. Acesso e segurança</summary><p>Use a conta autorizada e confirme o segundo fator quando solicitado. A sessão existe só enquanto o portal permanece aberto, até expirar ou você sair. Não compartilhe senha, QR Code, chave ou código do autenticador.</p></details>
 </section>;
}
