# Bilheteria concorrente

**Link do vídeo:** (preencher depois da gravação)

Projeto final de Paradigmas de Linguagens de Programação. Enunciado completo no Blackboard.

Os arquivos de `src/` que vocês escrevem já existem, vazios; o `tipos.ts` e o `servidor.ts` vêm prontos. O que vai em cada um está no passo
indicado do enunciado:

| Arquivo | Passo do enunciado |
| :--- | :--- |
| `src/tipos.ts` (pronto) | 1: os tipos |
| `src/regras.ts` | 2: meia-entrada |
| `src/preco.ts` | 3: preço (funcional) |
| `src/dominio.ts` | 4: evento e erros (orientado a objetos) |
| `src/bilheteria.ts` | 5: a venda, onde a concorrência aparece |
| `src/servidor.ts` (pronto) e `src/main.ts` | 6: ligar o servidor |

Não alterem `src/pagamento.ts`, `src/servidor.ts`, `src/bench.ts` nem `testes/`: a correção usa os originais.

Para começar, sigam o `GUIA.md`. Depois dele, os comandos são:

```bash
npm install
npm test          # correção automática: mostra os pontos
npm start         # serviço em http://localhost:3000
npm run bench     # com o serviço no ar: 200 pedidos simultâneos no evento 1, dois por poltrona
```

Exemplo de pedido:

```bash
curl -X POST localhost:3000/reservas -H 'Content-Type: application/json' \
  -d '{"eventoId":1,"ingressos":[{"nome":"Ana","idade":20,"estudante":true,"pcd":false,"poltrona":7}]}'
```

---

## Preencham (avaliado no vídeo)

### Integrantes

| Nome | Usuário do GitHub | Parte principal |
| :--- | :--- | :--- |
| Jefferson Coutinho | Jeff-Cunha | Meia-entrada, preço (funcional), evento e erros (OO) |
| Lucas Bezerra Ribeiro Coutinho | LucasCoutinho07 | Venda concorrente (bilheteria), servidor (`main.ts`) e bench |

### Decisões

1. **Concorrência.** Como vocês garantem que duas pessoas não ficam com a mesma poltrona? Onde estava o
   `await` perigoso?

   O `reservar` da bilheteria marca as poltronas com `evento.reservar(poltronas)` antes de cobrar. Conferir
   e marcar acontecem sem nenhum `await` no meio, então outro pedido não entra entre as duas coisas. O
   `await` perigoso é o do pagamento: se as poltronas fossem marcadas depois dele, vários pedidos veriam a
   mesma poltrona livre e seriam cobrados. Se o pagamento falha ou passa do tempo limite, as poltronas são
   liberadas.
2. **OO.** O que o `Evento` esconde e por quê? Por que o `reservar` é tudo ou nada? Por que os erros são uma hierarquia de classes?

   O `Evento` esconde a lista `#poltronasVendidas`: de fora dá para ler `disponivel`, e só os métodos
   `reservar` e `liberar` alteram a lista, sempre conferindo as regras. O `reservar` é tudo ou nada para que
   um pedido de várias pessoas não fique com apenas parte das poltronas. Todos os erros de negócio herdam de
   `ErroDeNegocio` e guardam o próprio `status`, então o servidor trata todos com um único `instanceof`.
3. **Funcional.** O que ganhamos com `preco.ts` puro? Como vocês testariam ele sem subir o servidor?

   As funções de `preco.ts` não alteram a entrada nem dependem de estado externo: a mesma entrada dá sempre a
   mesma saída. Isso facilita entender e testar. Basta importar a função e comparar o resultado; por exemplo,
   `calcularTotal` com ingressos de 50 e 100 deve devolver 165.
4. **Se fosse em outro paradigma.** Escolham uma das partes e expliquem como ficaria em outro
   paradigma, e se ficaria melhor ou pior.

   O cálculo do total, em estilo imperativo, usaria uma variável acumuladora com `let` e um laço `for` para
   somar cada ingresso, aplicando a taxa no final. Funcionaria, mas ficaria pior neste projeto: há mais estado
   mudando para acompanhar, enquanto o `reduce` expressa a soma sem reatribuir variáveis.
5. **Concorrente × paralelo.** O Node roda o JavaScript numa linha só: os pedidos de vocês são
   concorrentes, não paralelos. O que mudaria se a venda rodasse em vários núcleos ao mesmo tempo?

   Dois pedidos poderiam conferir a mesma poltrona no mesmo instante e os dois marcá-la. Além disso, processos
   separados não compartilham a memória do `Evento`. Seria preciso um controle comum entre eles, como um banco
   de dados com transação e restrição de unicidade por evento e poltrona.

### Resultados do bench

| Cenário | Pedidos | Tempo (ms) | Vendidos | Poltrona ocupada | Falha de pagamento |
| :--- | ---: | ---: | ---: | ---: | ---: |
| Padrão (`main.ts`) | 200 | 111 | 87 | 100 | 13 |

O bench ocupa as poltronas do evento 1: para rodar de novo, parem o `npm start` (Ctrl+C) e subam outra
vez.

O que os números mostram:

Os 200 pedidos disputaram as 100 poltronas do evento 1, dois por poltrona. Houve 100 recusas por poltrona
ocupada. Dos outros 100 pedidos, 87 foram vendidos e 13 falharam no pagamento (a operadora falsa falha em
média 10% das vezes, então o número varia a cada execução). Sobraram 13 poltronas livres, o que mostra que as
poltronas dos pagamentos com falha foram devolvidas. O tempo total de 111 ms, com 80 ms de latência por
cobrança, mostra que os pedidos não esperaram uns pelos outros.
