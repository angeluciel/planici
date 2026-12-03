# Roteiro de teste

Passo a passo para testar o Planici pela interface, em cerca de 15 minutos. Cada passo traz a ação e, depois da
seta (→), o resultado esperado. Os nomes de botões e telas são os da interface em português.

**Acesso:** `<URL do app>`

**Conta de teste:** enviada no formulário de entrega. A organização dessa conta já tem clientes e serviços
cadastrados.

**Dados:** use apenas dados fictícios. Para CPF, use um gerador de CPF de teste.

> **TODO (dono):** SPEC-0013 (termos): se já estiver em produção, incluir 'aceitar os termos' no passo 1.1 e um link
> para /pt-BR/terms

## 1. Conta e organização

1. Em `<URL do app>/pt-BR/register`, crie uma conta com um e-mail que você consiga abrir: o cadastro pede o código
   enviado para ele. → Ao terminar o cadastro, abre a tela de criação de organização.
2. Crie uma organização. → Abre a página "Sua organização". Em **Formulários**, a lista "Modelos de formulário" já
   tem os modelos padrão "Cliente" e "Serviço".
3. Abra o menu da conta, clique em **Sair** e entre de novo em `<URL do app>/pt-BR/login`. → O login abre "Suas
   organizações"; ao escolher a organização, abre a lista de **Clientes** dela.

## 2. Modelo de formulário

1. **Formulários** → **Novo** → **Novo modelo de cliente**. → "Nome completo", "E-mail" e "Telefone" já vêm no
   modelo, com a marca "Sistema", e não têm a opção **Remover**.
2. Com **Novo campo**, adicione um campo **Seleção** com 2 opções (**Adicionar opção**), um **CPF** e um **Texto
   curto**. → O CPF fica marcado como **Dado protegido** e não pode ser desmarcado ("Este tipo de campo sempre é
   protegido").
3. Tente salvar com uma Seleção de só 1 opção. → Erro "Adicione pelo menos 2 opções.".
4. Volte a 2 opções, dê um nome ao modelo e clique em **Salvar**. → Aparece o aviso "Modelo publicado"; de volta a
   **Formulários**, o modelo está na lista.

## 3. Clientes

1. **Clientes** → **Novo** e escolha o modelo criado. → O formulário mostra os campos desse modelo.
2. Digite o CPF `123.456.789-00` e um e-mail inválido. → Os campos mostram "CPF inválido." e "E-mail inválido.".
3. Corrija os dois, marque a declaração de consentimento ("Declaro que obtive do titular…") e salve. → O cliente é
   criado; o CPF aparece mascarado (`••••••`) até você clicar em **Mostrar**.
4. Edite o cliente e salve. → As alterações aparecem.
5. Na lista, busque com 1 letra e depois com 2 ou mais. → Com 1 letra aparece a dica "Digite ao menos 2 caracteres
   para buscar."; com 2 ou mais, a lista filtra. Teste também o filtro **Modelo**, o total de clientes e **Ordenar
   por** (Nome A–Z, Nome Z–A, Última atualização).
6. Clique em **Inativar** e depois em **Reativar**. → O cliente sai dos **Ativos** e aparece em **Inativos**, depois
   volta.

## 4. Serviços

1. **Serviços** → **Novo**, escolha o modelo "Serviço" e preencha nome, duração e preço. → O serviço aparece na
   lista, com o preço em R$.
2. Clique em **Arquivar** e depois em **Reativar**. → O serviço vai para **Arquivados** e depois volta aos
   **Ativos**.

## 5. Isolamento entre organizações

1. Copie a URL de um cliente da organização A.
2. Saia, entre com outra conta, de outra organização, e abra essa URL. → Os dados da organização A não aparecem; abre
   a página "Página não encontrada".

## 6. Endereço inexistente

1. Abra `<URL do app>/pt-BR/qualquer-coisa`. → Abre a página "Página não encontrada", em português.

Para testes automatizados e cobertura, veja [Qualidade e testes](Qualidade-e-Testes).
