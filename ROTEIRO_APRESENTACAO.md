# Roteiro do vídeo da bilheteria

Apresentação em oito partes, com a divisão entre os integrantes, os arquivos a abrir e as demonstrações. O código deve permanecer visível durante a explicação.

## Preparação

Ambiente: Node 22, dependências instaladas com `npm ci`, editor e dois terminais abertos na pasta do projeto. A porta 3000 precisa estar livre.

No Node 24.11.1/Windows, houve uma falha `UV_HANDLE_CLOSING` no encerramento dos testes, após a impressão dos 16/16 pontos. Nesse caso, conferir também no Node 22, usado na correção. Não alterar os testes.

| Responsável | Apresentação |
| --- | --- |
| Jefferson Coutinho | Abertura, domínio e programação funcional |
| Lucas Bezerra Ribeiro Coutinho | Projeto rodando, concorrência, erro intencional, servidor e benchmark |
| Ambos | Revisar o fluxo inteiro e conferir a gravação |

## Sequência da gravação

| Parte | Responsável | O que fazer na tela | O que explicar |
| --- | --- | --- | --- |
| 1. Abertura | Jefferson | Executar `git log -1` e mostrar os arquivos e o histórico. | Integrantes, contribuições, problema e ordem de construção. |
| 2. Projeto rodando | Lucas | Executar testes, iniciar o servidor e fazer GET e POST. | Pontuação, disponibilidade, pedido e comprovante. |
| 3. Domínio | Jefferson | Abrir `dominio.ts` e executar o exemplo de encapsulamento. | Herança dos erros, status, campo privado, getter e reserva integral. |
| 4. Funcional | Jefferson | Abrir `regras.ts`, `preco.ts` e os testes funcionais. | Meia, fábricas de funções, closure, `map`, `reduce`, pureza e alternativa imperativa. |
| 5. Concorrência | Lucas | Percorrer `reservar` e `comTempoLimite` em `bilheteria.ts`. | Marcação antes do `await`, espera concorrente, devolução e limite. |
| 6. Erro intencional | Lucas | Mover a reserva para depois da cobrança na cópia temporária, testar e desfazer. | Por que uma pessoa pode ser cobrada sem receber a poltrona. |
| 7. Servidor | Lucas | Abrir as rotas e o tratador de erros; depois mostrar `main.ts`. | Respostas HTTP e ligação entre os componentes. |
| 8. Benchmark | Lucas | Reiniciar o servidor e executar `npm run bench`. | Tempo, vendas, recusas, falhas e disponibilidade final. |

Para Jefferson: gravar a parte 1, deixar a parte 2 para Lucas e retornar nas partes 3 e 4.
A demonstração do getter e do campo privado precisa aparecer na parte 3; explicar apenas o conceito não substitui essa demonstração.

## 1. Abertura e construção do projeto

**Na tela:** terminal com `git log -1`, seguido do histórico e da lista de arquivos.

```powershell
git log -1
git log --oneline --reverse
```

Jefferson: `regras.ts`, `preco.ts` e `dominio.ts`. Lucas: `bilheteria.ts`, `main.ts` e registro do benchmark no README.

Muitas pessoas disputam as mesmas poltronas, e a operadora pode demorar, recusar ou não responder. A bilheteria precisa impedir a venda duplicada, recusar pedidos inválidos antes da cobrança e atender outras compras durante a espera.

Ordem de construção:

1. Modelo inicial e interfaces de `tipos.ts`.
2. Regra de meia-entrada: 1/16 ponto.
3. Cálculo funcional dos preços: 4/16.
4. Evento e erros de negócio: 7/16.
5. Venda, devolução das poltronas e tempo limite.
6. Eventos, servidor, testes completos e benchmark.

Os testes e os arquivos prontos do professor foram preservados. Os commits separam essas etapas e registram a contribuição dos dois integrantes.

## 2. Projeto rodando

**Na tela:** resultados dos testes, servidor iniciado e respostas HTTP.

No primeiro terminal:

```powershell
npm test
npm run typecheck
npm start
```

Os testes verificam as regras, o cálculo, o domínio, a concorrência e o serviço HTTP. A pontuação esperada é 16/16. O TypeScript verifica a compatibilidade dos tipos; os testes verificam o comportamento.

No segundo terminal:

```powershell
Invoke-RestMethod http://localhost:3000/eventos

$pedido = @{
    eventoId = 1
    ingressos = @(@{
        nome = "Ana"
        idade = 20
        estudante = $true
        pcd = $false
        poltrona = 7
    })
} | ConvertTo-Json -Depth 4

Invoke-WebRequest http://localhost:3000/reservas -Method Post `
    -ContentType "application/json" -Body $pedido -SkipHttpErrorCheck |
    Select-Object StatusCode, Content
```

`GET /eventos` mostra os eventos e a quantidade disponível. `POST /reservas` envia um pedido com pessoas e poltronas. Quando o pagamento aprova, a resposta 201 contém o identificador da reserva, os ingressos e o total.

Com preço-base de R$ 100, Ana estudante paga R$ 50; com a taxa de 10%, o total é R$ 55. O pagamento aprovado retorna 201. Uma recusa aleatória da operadora retorna 502 e libera a poltrona.

## 3. Orientação a objetos em dominio.ts

**Na tela:** `src/dominio.ts`, primeiro a hierarquia de erros, depois a classe `Evento`.

### Erros de negócio

`ErroDeNegocio` herda de `Error` e reúne mensagem e status. Cada filha representa uma situação: dados inválidos usam 400, evento inexistente usa 404, poltrona ocupada usa 409 e pagamento não aprovado usa 502.

O status pertence ao erro porque ele já descreve a categoria do problema. O servidor consegue tratar toda a hierarquia com `instanceof ErroDeNegocio` e usar `erro.status`, sem repetir as regras de cada caso na camada HTTP.

### Encapsulamento e consistência

O campo `#poltronasVendidas` é privado: quem usa o objeto não recebe a lista para modificá-la. O getter `disponivel` calcula a capacidade menos as vendidas, sem oferecer um setter.

`reservar` rejeita listas vazias, números fora dos limites, valores que não são inteiros e repetições. Depois verifica a ocupação. O estado só muda quando todas as verificações passam.

Se a poltrona 2 está ocupada, `reservar([1, 2, 3])` precisa recusar o pedido inteiro. Marcar 1 e só depois descobrir o problema em 2 deixaria uma reserva parcial. A validação prévia evita isso. `liberar` também verifica as poltronas antes de removê-las, e `info` devolve apenas o resumo público.

### Demonstração da proteção

Executem este exemplo no segundo terminal; ele não altera arquivos do projeto:

```powershell
@'
import { Evento } from './src/dominio.ts';
const evento = new Evento(1, 'Exemplo', 100, 5);
evento.reservar([2]);
try { evento.reservar([1, 2, 3]); }
catch (erro) { console.log(erro.name, erro.status); }
console.log('Disponíveis após a recusa:', evento.disponivel);
try { evento.disponivel = 999; }
catch (erro) { console.log('Getter protegido:', erro.name); }
try { eval('evento.#poltronasVendidas'); }
catch (erro) { console.log('Campo privado:', erro.name); }
console.log('Disponibilidade preservada:', evento.disponivel);
'@ | node --import tsx --input-type=module
```

Resultado esperado: quatro poltronas disponíveis após a recusa. A atribuição ao getter é rejeitada, e o acesso externo ao campo privado produz erro de sintaxe.

## 4. Programação funcional em preco.ts

**Na tela:** `src/regras.ts` e depois `src/preco.ts`.

`direitoAMeia` recebe uma pessoa e devolve um booleano. O operador `||` expressa que basta uma condição: estudante, PcD ou pelo menos 60 anos.

`valorDoIngresso` recebe o preço-base e devolve outra função, que recebe o tipo do ingresso. Por isso `valorDoIngresso(100)("meia")` resulta em 50. A função devolvida mantém acesso ao preço por uma closure.

`aplicarTaxa` também é uma fábrica: recebe um percentual e devolve a função que o aplica. `aplicarTaxa(0.1)(150)` resulta em 165. Essas fábricas são funções de ordem superior porque devolvem funções.

`montarIngressos` recebe a regra de meia como argumento. Isso separa a decisão de elegibilidade da montagem dos ingressos. O `map` cria uma nova lista, preservando a ordem, o nome e a poltrona de cada pessoa.

`calcularTotal` usa `reduce` com acumulador inicial zero e aplica 10% ao subtotal. Uma lista vazia produz zero. O arredondamento da meia e da taxa evita resíduos de ponto flutuante sem converter valores para texto.

As funções preservam os dados de entrada e não consultam estado externo. Quando a regra recebida também é pura, a mesma entrada produz a mesma saída. Os testes funcionais em `testes/projeto.ts` verificam esses cálculos diretamente, sem iniciar o servidor ou chamar a operadora.

Para a pergunta sobre outro paradigma: o total também poderia ser calculado com uma variável acumuladora e um laço `for`. O resultado seria o mesmo, mas seria necessário acompanhar as mudanças dessa variável. Neste projeto, `reduce` expressa a soma e atende à proposta funcional do enunciado. Não é preciso implementar a alternativa no arquivo da entrega.

## 5. Concorrência em bilheteria.ts

**Na tela:** `src/bilheteria.ts`, percorrendo `reservar` na ordem.

O método valida os ingressos, encontra o evento, extrai as poltronas e chama `evento.reservar`. Só depois monta os ingressos, calcula o total e espera o pagamento.

A linha mais importante é `evento.reservar(poltronas)` antes do `await`. A conferência e a marcação são síncronas, sem uma interrupção assíncrona entre elas. Quando outro pedido entra durante a espera do pagamento, já encontra a poltrona marcada e é recusado antes de cobrar.

Uma compra de outra poltrona pode avançar enquanto a primeira aguarda. O Node intercala o andamento dos pedidos durante as esperas; não precisa terminar uma compra inteira para começar a próxima.

Em `comTempoLimite`, `Promise.race` acompanha a cobrança e uma promessa que rejeita quando o relógio vence. O `finally` limpa o timer. O limite termina a espera, mas não cancela uma operação externa por si só.

O `catch` devolve as poltronas e lança `PagamentoErro` se a cobrança falhar ou passar do limite. No sucesso, o contador gera um novo `reservaId` e o método devolve o comprovante.

Concorrência e paralelismo: neste projeto, o JavaScript intercala pedidos em uma única thread durante as esperas. Com vários processos ou núcleos atendendo vendas, o estado em memória não bastaria: cada processo poderia ter sua própria lista de poltronas. Seria necessário um controle compartilhado, como uma transação com unicidade por evento e poltrona no banco de dados.

## 6. Demonstração do erro e correção

**Na tela:** alteração do código, diff e testes que falham. Façam a demonstração em uma cópia temporária da mesma revisão, mantendo o projeto da entrega intacto.

No segundo terminal, a partir da pasta da entrega:

```powershell
$entrega = (Get-Location).Path
$demo = Join-Path $env:TEMP ("bilheteria-demo-" + [guid]::NewGuid().ToString('N'))
git clone --no-hardlinks -- $entrega $demo
Set-Location $demo
npm ci
git log -1
```

Abram `src/bilheteria.ts` **dessa cópia** no editor. Retirem `evento.reservar(poltronas)` da posição anterior ao pagamento e coloquem a chamada depois dele, dentro do `try`:

```typescript
await comTempoLimite(this.#pagar(total), this.#limitePagamentoMs);
evento.reservar(poltronas);
```

Executem:

```powershell
git diff -- src/bilheteria.ts
npm test
```

Expliquem o caminho do erro: dois pedidos veem a poltrona livre e iniciam a cobrança. Depois do `await`, só um consegue marcá-la. O outro pode já ter sido cobrado sem receber ingresso.

Conferir os testes que falharam: a quantidade de vendas pode parecer correta enquanto há cobranças indevidas. Por isso os testes verificam também quantas pessoas foram cobradas.

Desfaçam apenas a alteração intencional na cópia temporária e mostrem a recuperação:

```powershell
git restore -- src/bilheteria.ts
git diff -- src/bilheteria.ts
npm test
Set-Location $entrega
```

O diff deve ficar vazio e os testes devem voltar aos 16/16 pontos. Confiram que o editor voltou ao projeto da entrega antes da próxima parte.

## 7. Servidor em servidor.ts

**Na tela:** `src/servidor.ts`, seguido de `src/main.ts`.

`criarServidor` monta o aplicativo Express. `express.json()` interpreta o corpo JSON. A rota `GET /eventos` consulta a bilheteria; `POST /reservas` aguarda a venda e responde 201 com o comprovante.

No Express 5, erros de rotas assíncronas chegam ao tratador de quatro parâmetros. `instanceof ErroDeNegocio` reconhece a hierarquia e `erro.status` determina a resposta. JSON inválido recebe 400; falhas inesperadas recebem 500.

`main.ts` conecta os componentes: três eventos, operadora com 80 ms de latência e 10% de falhas, bilheteria com limite de 500 ms e servidor na porta 3000. O evento 1 tem 100 poltronas para o cenário do benchmark.

## 8. Benchmark e interpretação

**Na tela:** servidor reiniciado, `npm run bench` e resultados.

No primeiro terminal, parem o servidor com **Ctrl+C** e iniciem novamente:

```powershell
npm start
```

Isso restaura as poltronas usadas nas demonstrações. No segundo terminal, confirmem que estão na pasta da entrega e executem:

```powershell
npm run bench
```

O benchmark envia 200 pedidos para 100 poltronas, dois por poltrona. Expliquem os status: 201 é compra concluída, 409 é poltrona ocupada e 502 é falha de pagamento. As poltronas dos pagamentos recusados devem voltar à disponibilidade.

Comparem o tempo total com os 80 ms por cobrança. A duração não soma a espera de cada pedido um a um, pois os pagamentos aguardam concorrentemente. A taxa de falha é aleatória, então as quantidades variam entre execuções.

No README: 111 ms, 87 vendas, 100 recusas por ocupação e 13 falhas de pagamento. Na gravação, explicar os resultados da execução mostrada. Se a tabela for atualizada, ela deve usar os valores dessa execução.

Os três paradigmas se encontram na reserva: funções calculam os preços, objetos protegem as poltronas e o fluxo assíncrono mantém várias compras em andamento sem vender a mesma poltrona duas vezes.

## Perguntas do README

As cinco perguntas têm respostas na seção **Decisões** do README. Durante a apresentação, elas se relacionam com os seguintes trechos:

| Pergunta | Resposta principal | Quem explica e onde |
| --- | --- | --- |
| 1. Concorrência e `await` perigoso | Reservar antes de aguardar o pagamento impede que outro pedido compre a mesma poltrona. | Lucas, partes 5 e 6. |
| 2. Encapsulamento, tudo ou nada e erros | O evento protege a lista privada; valida todo o pedido antes de alterar o estado; os erros compartilham uma classe base e guardam os status. | Jefferson, parte 3. |
| 3. Pureza e testes sem servidor | O cálculo preserva as entradas e pode ser chamado e verificado diretamente, sem HTTP ou operadora. | Jefferson, parte 4. |
| 4. Outro paradigma | Uma soma imperativa usaria acumulador e laço; `reduce` evita a reatribuição do acumulador e se ajusta à proposta funcional. | Jefferson, final da parte 4. |
| 5. Concorrente versus paralelo | As esperas são intercaladas; vários processos precisariam de um controle compartilhado das poltronas. | Lucas, parte 5. |

## Conferência antes do envio

- O vídeo mostra as oito partes na ordem, com código legível e explicações próprias.
- A demonstração incorreta foi desfeita e os testes corretos estão visíveis.
- O README contém integrantes, respostas, benchmark e o link do vídeo no início.
- A frase inicial do README que diz que os arquivos estão vazios foi atualizada.
- Repositório e vídeo abrem em uma janela anônima, sem exigir login.
- O envio no Blackboard inclui nome do grupo, links, nomes completos e RGMs.
