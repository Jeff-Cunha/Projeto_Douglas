import type { EventoInfo } from "./tipos.ts";

export abstract class ErroDeNegocio extends Error {
  constructor(mensagem: string, public readonly status: number) {
    super(mensagem);
    this.name = this.constructor.name;
  }
}

export class DadosInvalidosErro extends ErroDeNegocio {
  constructor(mensagem: string) {
    super(mensagem, 400);
  }
}

export class NaoEncontradoErro extends ErroDeNegocio {
  constructor(mensagem: string) {
    super(mensagem, 404);
  }
}

export class PoltronaOcupadaErro extends ErroDeNegocio {
  constructor(mensagem: string) {
    super(mensagem, 409);
  }
}

export class PagamentoErro extends ErroDeNegocio {
  constructor(mensagem: string) {
    super(mensagem, 502);
  }
}

export class Evento {
  #poltronasVendidas: number[] = [];

  constructor(
    public readonly id: number,
    public readonly nome: string,
    public readonly preco: number,
    public readonly capacidade: number,
  ) {}

  get disponivel(): number {
    return this.capacidade - this.#poltronasVendidas.length;
  }

  reservar(poltronas: readonly number[]): void {
    if (
      !Array.isArray(poltronas) ||
      poltronas.length === 0 ||
      poltronas.some((poltrona) =>
        !Number.isInteger(poltrona) || poltrona < 1 || poltrona > this.capacidade
      ) ||
      new Set(poltronas).size !== poltronas.length
    ) {
      throw new DadosInvalidosErro("Escolha poltronas válidas e sem repetição.");
    }

    if (poltronas.some((poltrona) => this.#poltronasVendidas.includes(poltrona))) {
      throw new PoltronaOcupadaErro("Uma das poltronas já está vendida.");
    }

    // Só altera o estado depois de validar o pedido inteiro.
    this.#poltronasVendidas = [...this.#poltronasVendidas, ...poltronas];
  }

  liberar(poltronas: readonly number[]): void {
    if (
      !Array.isArray(poltronas) ||
      poltronas.some((poltrona) => !this.#poltronasVendidas.includes(poltrona))
    ) {
      throw new DadosInvalidosErro("Só é possível liberar poltronas vendidas.");
    }

    this.#poltronasVendidas = this.#poltronasVendidas.filter(
      (poltrona) => !poltronas.includes(poltrona),
    );
  }

  info(): EventoInfo {
    return {
      id: this.id,
      nome: this.nome,
      preco: this.preco,
      capacidade: this.capacidade,
      disponivel: this.disponivel,
    };
  }
}
