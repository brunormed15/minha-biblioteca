# Biblioteca do Bruno

O GitHub Pages mantém a origem do IndexedDB biblioteca-bruno, versão 1. A página migrar.html fica em leitura para preservar a coleção. O importador antigo importar.html só adiciona registros locais e não participa da migração.

## Versão privada em produção

[Abra a Biblioteca do Bruno](https://biblioteca-bruno-estante.slateinlet129.chatgpt.site) com a conta proprietária no ChatGPT. Sites gerencia o acesso, o D1 exclusivo (DB) e as capas em R2 (BUCKET). O GitHub Pages continua sendo a origem do acervo local. No tablet use [Baixar backup](https://brunormed15.github.io/minha-biblioteca/migrar.html) e, na biblioteca privada, Importar do tablet. Confira os 24 livros e as capas. A cópia local continua independente.

O diretório _sites contém o código da versão gerenciada. Execute cd _sites, node --test e node build.mjs com Node 24. Publique alterações no mesmo projeto privado pelo Sites. O envio ao GitHub não atualiza o Sites.

## Implantação antiga opcional em conta própria

O fluxo Biblioteca D1 executa testes e node deploy.mjs apenas por solicitação manual. Usa CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN (D1 e Workers Scripts com edição) e LIBRARY_TOKEN (chave aleatória exclusiva de 32 a 128 caracteres alfanuméricos, hífen ou sublinhado) como secrets. Não reutilize chaves financeiras. O script cria biblioteca-bruno-db se ausente, exige uma tabela de identificação exclusiva antes de reutilizar esse banco e publica o Worker biblioteca-bruno. O endereço workers.dev aparece no log do Wrangler. Não publique arquivos de segredo.

## Migração e recuperação

1. No tablet, no mesmo navegador, perfil e endereço original, confira os 24 livros e baixe o JSON. Guarde uma cópia privada, incluindo capas e eventuais dados de empréstimos.
2. Entre na versão privada com o ChatGPT. Em Importar do tablet, escolha o arquivo e mantenha marcada a migração inicial. Aguarde a confirmação de 24 livros verificados. Não limpe os dados do navegador.
3. A importação adiciona IDs ausentes e compara todos os campos, inclusive capas, com uma nova leitura. Se houver falha parcial, reapresente o mesmo arquivo. Se houver conflito, exporte a nuvem antes de investigar. Não altere o acervo durante a migração.
4. Baixe novos backups regularmente e antes de excluir livros. Para recuperação de outra quantidade, desmarque a migração inicial e use uma base vazia ou subconjunto idêntico. O JSON não é criptografado.

Na implantação antiga, a API exige Authorization Bearer em /api/books (GET lista IDs e revisões, POST cria) e /api/books/{id} (GET consulta, PUT edita e DELETE exclui com If-Match igual à revisão). O limite por livro é 1.800.000 bytes de JSON com a capa em data URL. Arquivos maiores interrompem a cópia sem alterar o original.

Execute node --test com Node 24 para testar com SQLite em memória.
