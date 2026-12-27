# AGENTS.md — Minha Biblioteca do Bruno

## Objetivo e pessoas
Projeto educativo de inventário de livros para Bruno, que participa das decisões de produto. O responsável adulto acompanha publicação, infraestrutura e segurança. Explique as mudanças de forma simples.

## Autorização contínua para a biblioteca
O usuário autorizou o Codex a desenvolver, testar, corrigir e publicar a biblioteca em main, inclusive alterações de funcionalidades, visual, arquitetura, segurança, GitHub Actions e implantação do Worker e D1 exclusivos da biblioteca. Execute as tarefas solicitadas sem pedir nova confirmação a cada etapa. Use as integrações disponíveis e informe resultados e bloqueios reais.

Esta autorização se limita à biblioteca. Preserve os dados do tablet, o fluxo de verificação da migração e o isolamento do projeto financeiro. Respeite os controles de acesso e as confirmações obrigatórias da plataforma.

## Repositório e publicação atuais
- GitHub: `brunormed15/minha-biblioteca` (usar exclusivamente este repositório para a biblioteca).
- Site atual: https://brunormed15.github.io/minha-biblioteca/
- `index.html`: aplicativo web estático HTML/CSS/JS.
- `importar.html`: importador de backup JSON da biblioteca antiga.
- O código está no GitHub Pages. **Os registros dos livros NÃO estão no GitHub**: ficam no IndexedDB do navegador/dispositivo que efetuou a importação.
- O usuário informou que os **24 livros, com suas capas, aparecem no tablet**. Isto é uma observação do usuário, não uma verificação remota do conteúdo.

## Dados locais — NÃO PERDER
- Banco IndexedDB atual: `biblioteca-bruno`, versão 1.
- Object store: `books`, `keyPath: "id"`, `autoIncrement: true`.
- Campos presentes no formato inicialmente importado: `id`, `title`, `author`, `series`, `rating` (0–5), `read` ("Sim"/"Não"), `loan` ("Sim"/"Não"), `borrower`, `cover` (data URL).
- A versão atual de `index.html` normaliza os campos antigos `read`/`loan`/`borrower` para `readStatus` ("lido"/"nao_lido"), `loanStatus` ("emprestado"/"nao_emprestado"), `borrowerName` ao exibir; registros editados podem ter esses campos novos. **Aceitar ambos os formatos durante migração.**
- `importar.html` importa o JSON da biblioteca anterior e ignora duplicatas por título + autor + coleção. A biblioteca original usava outro banco local, `MinhaBibliotecaLocalDB`.
- Existe um arquivo de backup JSON exportado no tablet, mencionado como `backup_biblioteca_bruno.json`; **não presumir que esteja acessível no ambiente Codex**.
- Não limpar IndexedDB, não alterar origem/URL sem plano de migração, não substituir dados, não apagar backups. Dados locais pertencem ao navegador/origem específicos. **O agente não pode acessar o IndexedDB do tablet remotamente por apenas ter acesso ao GitHub.**
- A primeira migração para nuvem deve ser iniciada pelo próprio tablet via exportação/importação explícita ou upload do backup, com prévia, deduplicação, conferência de 24 registros e capas e confirmação antes de mudar o armazenamento principal. Nunca presumir que os 24 registros já estão no repositório.

## Decisão de arquitetura aprovada
O responsável decidiu migrar a biblioteca para **Cloudflare D1 (SQLite)**, criando um banco **novo, totalmente independente** do projeto financeiro preexistente. A conta Cloudflare pode ser a mesma, mas os bancos, credenciais, Worker/API, migrações e backups devem ser separados. Nome sugerido: `biblioteca-bruno-db` (verificar disponibilidade). Escala prevista: ~300 livros.
- Preservar repositório e app web do Bruno; integrar uma API segura (Cloudflare Worker ou equivalente) com D1.
- Não inserir token GitHub, Cloudflare API token, chaves privadas ou segredos no JavaScript servido ao navegador ou no repositório.
- Configurar autenticação/autorização apropriada antes de permitir mutações; o site GitHub Pages é público e não protege por si só uma API de escrita.
- Planejar fotos das capas em armazenamento separado, se necessário, com políticas de acesso e backup; evitar depender de base64 gigante em D1.
- Exportação de dados + cópias de segurança independentes, com teste de restauração. Histórico Git não é backup do banco D1.
- Não modificar o aplicativo financeiro nem seus recursos Cloudflare.
- O responsável prefere implantação **automatizada pelo Codex**, aproveitando credenciais/integrações já autorizadas; evitar pedir operações manuais no painel quando as ferramentas disponíveis puderem realizá-las. Se a conta/credenciais não estiverem acessíveis, informar exatamente o bloqueio, sem fingir que a implantação ocorreu.

## Produto e UX
- Biblioteca em português do Brasil, confortável no tablet, com capas visíveis em cartões, título, autor, coleção/série, nota de 0–5 estrelas, lido/não lido, emprestado e nome do destinatário.
- Cadastro e edição, exclusão com confirmação, busca, filtros e ordenação.
- Upload/foto da capa; reconhecimento automático a partir de fotos foi solicitado anteriormente, mas não presumir que esteja implementado ou confiável.
- Atalho na tela inicial, funcionamento offline/PWA desejados. Sincronização offline deve tratar conflitos e não sobrescrever dados silenciosamente.
- **Pendência importante:** o responsável considera o visual atual antigo/feio. Restaurar visual mais caprichado inspirado no aplicativo original, incorporando o feedback do responsável e do Bruno. Não declarar que a aparência antiga já foi restaurada com sucesso.
- O app original tinha interface mais trabalhada e recursos de filtro/edição; o HTML original pode não estar neste repositório.

## Sequência segura recomendada para Codex
1. Inspecionar código e verificar se há credenciais Cloudflare autorizadas no ambiente; nunca expor segredos.
2. Planejar e executar as mudanças dentro da autorização contínua.
3. Provisionar D1 e Worker **se houver acesso autorizado**; manter isolados do financeiro.
4. Implementar schema, API segura, testes e backups.
5. Criar fluxo de migração com validação de 24 livros e imagens no tablet; não remover IndexedDB.
6. Conferir contagem, conteúdo e capas após importação; só então ativar sincronização e novo armazenamento.
7. Refinar UI com feedback do responsável e do Bruno.

## Estado de execução
A produção é privada no ChatGPT Sites. O código da versão gerenciada está em _sites. A tabela books foi criada no D1 do Sites e as capas usam R2. O acesso usa a conta proprietária do ChatGPT. Preserve essa audiência. O fluxo legado de implantação com tokens é manual e separado. A migração real depende da exportação no tablet e de conferência pelo proprietário.
