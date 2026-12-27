/**
 * Conhecimento adquirido durante a partida. Os fatos são persistentes mesmo que
 * um item seja descartado ou transferido; a condição atual do veículo é separada.
 */
export type ChapterFact =
  | 'truck-inspected'
  | 'key-found'
  | 'battery-found'
  | 'fuel-can-found'
  | 'crowbar-made'
  | 'house-opened'
  | 'container-opened'

export type RecoveryStatus = {
  keyAvailable: boolean
  batteryAvailable: boolean
  batteryInstalled: boolean
  emptyCanAvailable: boolean
  fullCanAvailable: boolean
  fueled: boolean
}

export type ChapterObjective = {
  id: string
  text: string
  hint?: string
  complete: boolean
}

const discoveryNotes = {
  'key-found': 'A chave estava na bandeja da cabine do posto de vigia.',
  'battery-found': 'A bancada da casa guardava uma bateria.',
  'fuel-can-found': 'Na prateleira do contêiner havia um galão vazio.',
  'crowbar-made': 'O pé de cabra foi fabricado na bancada do galpão.',
  'house-opened': 'A porta da casa foi destrancada.',
  'container-opened': 'O cadeado do contêiner foi rompido.',
}

export class ChapterProgress {
  private readonly facts = new Set<ChapterFact>()

  record(fact: ChapterFact) {
    const fresh = !this.facts.has(fact)
    this.facts.add(fact)
    return fresh
  }

  has(fact: ChapterFact) {
    return this.facts.has(fact)
  }

  get discoveries() {
    return [...this.facts].flatMap((fact) =>
      fact === 'truck-inspected' ? [] : [discoveryNotes[fact]],
    )
  }

  objectives(status: RecoveryStatus): ChapterObjective[] {
    if (!this.has('truck-inspected')) return []
    const objectives: ChapterObjective[] = [
      {
        id: 'key',
        text: 'Ter a chave da caminhonete na mochila',
        hint: this.has('key-found')
          ? 'Recupere a chave que encontrou na cabine do posto de vigia.'
          : 'A cabine elevada do posto de vigia é um bom lugar para procurar.',
        complete: status.keyAvailable,
      },
      {
        id: 'battery',
        text: 'Instalar uma bateria',
        hint: status.batteryAvailable
          ? 'Leve a bateria até o compartimento do motor.'
          : this.has('battery-found')
            ? 'Recupere a bateria que encontrou na bancada da casa.'
            : 'Procure na casa abandonada. Se a porta estiver trancada, use um pé de cabra.',
        complete: status.batteryInstalled,
      },
      {
        id: 'fuel',
        text: 'Abastecer a caminhonete',
        hint: status.fullCanAvailable
          ? 'Leve o galão cheio até a tampa do tanque da caminhonete.'
          : status.emptyCanAvailable
            ? 'Encha o galão no reservatório do posto de combustível, na estrada a leste.'
            : this.has('fuel-can-found')
              ? 'Recupere o galão que encontrou na prateleira do contêiner.'
              : 'Procure um galão na prateleira do contêiner. O cadeado pode exigir um pé de cabra.',
        complete: status.fueled,
      },
    ]
    const next = objectives.find(({ complete }) => !complete)
    return objectives.filter((objective) => objective.complete || objective === next)
  }

  reset() {
    this.facts.clear()
  }
}
