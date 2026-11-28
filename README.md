# Bilheteria concorrente

**Vídeo:** [Assistir à apresentação](https://drive.google.com/file/d/1q03JtDuhdxT-RtZ6xdTfPSrQ1Detx7eu/view)

Projeto final de Paradigmas de Linguagens de Programação: uma API de venda de ingressos com cálculo funcional de preços, eventos orientados a objetos e processamento concorrente de reservas.

## Organização

| Arquivo | Responsabilidade |
| :--- | :--- |
| `src/tipos.ts` | Interfaces e tipos do projeto |
| `src/regras.ts` | Regra de meia-entrada |
| `src/preco.ts` | Montagem dos ingressos e cálculo dos preços |
| `src/dominio.ts` | Eventos, poltronas e erros de negócio |
| `src/bilheteria.ts` | Venda, pagamento, tempo limite e comprovantes |
| `src/servidor.ts` | Rotas HTTP e tratamento dos erros |
| `src/main.ts` | Configuração dos eventos e inicialização |
| `src/pagamento.ts` | Operadora de pagamento simulada |
| `src/bench.ts` | Benchmark de pedidos simultâneos |
| `testes/` | Testes de correção |

Os tipos, o servidor, a operadora simulada, o benchmark, os testes e as configurações foram fornecidos no modelo do professor.

## Execução

Requer Node.js 22 ou superior.

```bash
npm ci
npm test
npm run typecheck
npm start
```

Com o servidor em execução, `GET http://localhost:3000/eventos` lista os eventos e `POST http://localhost:3000/reservas` realiza uma compra.

Exemplo de reserva no PowerShell, em outro terminal:

```powershell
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

Invoke-RestMethod -Uri "http://localhost:3000/reservas" `
    -Method Post `
    -ContentType "application/json" `
    -Body $pedido
```

## Integrantes

| Nome | Usuário do GitHub | Parte principal |
| :--- | :--- | :--- |
| Jefferson Coutinho | Jeff-Cunha | Meia-entrada, preço (funcional), evento e erros (OO) |
| Lucas Bezerra Ribeiro Coutinho | LucasCoutinho07 | Venda concorrente (bilheteria), servidor (`main.ts`) e bench |

## Decisões

### 1. Concorrência

O `reservar` da bilheteria marca as poltronas com `evento.reservar(poltronas)` antes de cobrar. A conferência e a marcação acontecem sem nenhum `await` no meio. Quando outro pedido é atendido durante a espera, as poltronas já estão marcadas.

O `await` perigoso é o do pagamento: se as poltronas fossem marcadas depois dele, vários pedidos poderiam encontrar a mesma poltrona livre e iniciar cobranças. Se o pagamento falha ou ultrapassa o tempo limite, as poltronas são liberadas.

### 2. Orientação a objetos

O `Evento` esconde a lista `#poltronasVendidas`. De fora, é possível consultar `disponivel`, mas apenas os métodos `reservar` e `liberar` alteram a lista, conferindo as regras.

O `reservar` é tudo ou nada para que um pedido de várias pessoas não fique com apenas parte das poltronas. Todas são validadas antes da alteração do estado. Os erros de negócio herdam de `ErroDeNegocio` e guardam o próprio `status`, permitindo ao servidor reconhecer toda a hierarquia com um único `instanceof`.

### 3. Programação funcional

As funções de `preco.ts` preservam as entradas e não consultam estado externo. Com uma regra de elegibilidade pura, as mesmas entradas produzem as mesmas saídas. Isso facilita compreender e testar os cálculos.

É possível importar as funções e comparar seus resultados sem iniciar o servidor. Por exemplo, `calcularTotal` com ingressos de 50 e 100 deve devolver 165. Os testes também usam listas congeladas para verificar que as entradas não são alteradas.

### 4. Alternativa em outro paradigma

O cálculo do total, em estilo imperativo, usaria uma variável acumuladora com `let` e um laço `for`, aplicando a taxa no final. O resultado poderia ser o mesmo, mas seria necessário acompanhar as mudanças dessa variável. Neste projeto, `reduce` expressa a soma sem reatribuir um acumulador e atende à proposta funcional do enunciado.

### 5. Concorrência e paralelismo

Neste projeto, o JavaScript atende os pedidos em uma única thread, intercalando o andamento durante as esperas assíncronas. A conferência e a marcação das poltronas não possuem um `await` entre elas.

Com vários processos atendendo vendas em paralelo, cada um poderia manter sua própria lista de poltronas. Seria necessário um controle compartilhado, como um banco de dados com transação e restrição de unicidade por evento e poltrona, para impedir vendas conflitantes.

## Resultados do benchmark

Com o servidor no ar, o comando abaixo envia 200 pedidos simultâneos ao evento 1, dois por poltrona:

```bash
npm run bench
```

| Cenário | Pedidos | Tempo (ms) | Vendidos | Poltrona ocupada | Falha de pagamento |
| :--- | ---: | ---: | ---: | ---: | ---: |
| Padrão (`main.ts`) | 200 | 111 | 87 | 100 | 13 |

Nessa execução, houve 100 recusas por poltrona ocupada. Dos outros 100 pedidos, 87 foram vendidos e 13 falharam no pagamento. A operadora simulada tem probabilidade de falha de 10%, portanto os números variam a cada execução.

Sobraram 13 poltronas livres, correspondentes às cobranças recusadas. O tempo de 111 ms, com 80 ms de latência por cobrança, mostra que as esperas não foram acumuladas uma a uma.

As vendas ficam na memória enquanto o servidor está funcionando. Antes de repetir o benchmark, encerre `npm start` com Ctrl+C e inicie o servidor novamente para restaurar a disponibilidade.
