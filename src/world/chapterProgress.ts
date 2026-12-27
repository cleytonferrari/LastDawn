import type { ItemId } from '../items/catalog.ts'
import { fieldNotes, type FieldNoteId } from './fieldNotes.ts'

export const chapterOpening = 'Uma caminhonete ficou na estrada. Talvez ainda possa me tirar daqui.'

/**
 * Conhecimento adquirido durante a partida. Os fatos são persistentes mesmo que
 * um item seja descartado ou transferido; a condição atual do veículo é separada.
 */
export const chapterFacts = [
  'truck-inspected',
  'key-found',
  'battery-found',
  'fuel-can-found',
  'hammer-found',
  'metal-bar-found',
  'lock-inspected',
  'crowbar-made',
  'house-opened',
  'container-opened',
] as const
export type ChapterFact = (typeof chapterFacts)[number]

export type RecoveryStatus = {
  keyAvailable: boolean
  batteryAvailable: boolean
  batteryInstalled: boolean
  emptyCanAvailable: boolean
  fullCanAvailable: boolean
  fueled: boolean
  crowbarAvailable: boolean
  hammerAvailable: boolean
  metalBarAvailable: boolean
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
  'hammer-found': 'O caixote do acampamento guardava um martelo.',
  'metal-bar-found': 'Havia uma barra de metal no veículo sucateado.',
  'crowbar-made': 'O pé de cabra foi fabricado na bancada do galpão.',
  'house-opened': 'A porta da casa foi destrancada.',
  'container-opened': 'O cadeado do contêiner foi rompido.',
}

export class ChapterProgress {
  private readonly facts = new Set<ChapterFact>()
  private readonly readNotes = new Set<FieldNoteId>()

  readNote(id: FieldNoteId) {
    this.readNotes.add(id)
  }

  hasReadNote(id: FieldNoteId) {
    return this.readNotes.has(id)
  }

  snapshot() {
    return { facts: [...this.facts], notes: [...this.readNotes] }
  }

  restore({ facts, notes }: ReturnType<ChapterProgress['snapshot']>) {
    this.reset()
    for (const fact of facts) this.record(fact)
    for (const note of notes) this.readNote(note)
  }

  record(fact: ChapterFact) {
    const fresh = !this.facts.has(fact)
    this.facts.add(fact)
    return fresh
  }

  has(fact: ChapterFact) {
    return this.facts.has(fact)
  }

  get discoveries() {
    return [
      ...[...this.facts].flatMap((fact) =>
        fact === 'truck-inspected' || fact === 'lock-inspected' ? [] : [discoveryNotes[fact]],
      ),
      ...fieldNotes
        .filter(({ id }) => this.readNotes.has(id))
        .map(({ title, text }) => `${title}: ${text}`),
    ]
  }

  objectives(
    status: RecoveryStatus,
    location: (item: ItemId) => string | undefined = () => undefined,
  ): ChapterObjective[] {
    const { crowbarAvailable, hammerAvailable, metalBarAvailable } = status
    const toolHint = () => {
      if (crowbarAvailable) return 'Equipe o pé de cabra para abrir.'
      const crowbar = this.has('crowbar-made') && location('crowbar')
      if (crowbar) return `Recupere o pé de cabra ${crowbar}.`
      if (hammerAvailable && metalBarAvailable)
        return 'Você já tem o necessário. Fabrique um pé de cabra na bancada do galpão.'
      if (
        !hammerAvailable &&
        !metalBarAvailable &&
        !this.has('hammer-found') &&
        !this.has('metal-bar-found')
      )
        return 'O galpão a leste tem uma bancada: procure um martelo no acampamento e uma barra no veículo sucateado.'
      const hammer = this.has('hammer-found') && location('hammer')
      const metalBar = this.has('metal-bar-found') && location('metal-bar')
      return [
        !hammerAvailable &&
          (hammer ? `Recupere o martelo ${hammer}.` : 'Procure um martelo no acampamento.'),
        !metalBarAvailable &&
          (metalBar
            ? `Recupere a barra de metal ${metalBar}.`
            : 'Procure uma barra de metal no veículo sucateado.'),
        'Use a bancada do galpão para fabricar o pé de cabra.',
      ]
        .filter(Boolean)
        .join(' ')
    }
    const blocked = this.has('lock-inspected') && !crowbarAvailable
    if (!this.has('truck-inspected')) {
      return blocked
        ? [{ id: 'crowbar', text: 'Conseguir um pé de cabra', hint: toolHint(), complete: false }]
        : []
    }
    const key = this.has('key-found') && location('truck-key')
    const battery = this.has('battery-found') && location('car-battery')
    const fullCan =
      this.has('fuel-can-found') && !status.fullCanAvailable && location('filled-fuel-can')
    const emptyCan = this.has('fuel-can-found') && location('empty-fuel-can')
    const objectives: ChapterObjective[] = [
      {
        id: 'key',
        text: 'Ter a chave da caminhonete na mochila',
        hint: key
          ? `Recupere a chave ${key}.`
          : 'A cabine elevada do posto de vigia é um bom lugar para procurar.',
        complete: status.keyAvailable,
      },
      {
        id: 'battery',
        text: 'Instalar uma bateria',
        hint: status.batteryAvailable
          ? 'Leve a bateria até o compartimento do motor.'
          : battery
            ? `Recupere a bateria ${battery}.`
            : `Procure na casa abandonada.${this.has('house-opened') ? '' : ` ${toolHint()}`}`,
        complete: status.batteryInstalled,
      },
      {
        id: 'fuel',
        text: 'Abastecer a caminhonete',
        hint: status.fullCanAvailable
          ? 'Leve o galão cheio até a tampa do tanque da caminhonete.'
          : status.emptyCanAvailable
            ? 'Leve o galão ao posto de combustível, na estrada a leste.'
            : fullCan || emptyCan
              ? `Recupere ${fullCan ? `o galão cheio ${fullCan}` : `o galão vazio ${emptyCan}`}.`
              : `Procure um galão na prateleira do contêiner.${this.has('container-opened') ? '' : ` ${toolHint()}`}`,
        complete: status.fueled,
      },
    ]
    const next = objectives.find(({ complete }) => !complete)
    return objectives.filter((objective) => objective.complete || objective === next)
  }

  reset() {
    this.facts.clear()
    this.readNotes.clear()
  }
}
