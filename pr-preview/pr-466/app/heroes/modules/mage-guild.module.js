import { isTown } from '../../../game/heroes/entity-kinds.js'
import {
  allSpellsText,
  BUY_SPELL_BOOK_QUESTION,
  buildingTeachingEverySpell,
  extraSpellPlaces,
  highestMageGuildLevel,
  isMageGuild,
  mageGuildLevel,
  rollMageGuildSpells,
  SHORT_OF_CASH_FOR_SPELL_BOOK,
  SPELL_BOOK_COST,
  spellPlacesAt,
  spellsTaught,
  spellsToLearn
} from '../../../game/heroes/mage-guild.js'
import { hasSpellBook } from '../../../game/heroes/spell-book.js'
import { heroById } from '../../../game/heroes/state/hero-details.js'
import { resourcesOf } from '../../../game/heroes/state/kingdoms.js'
import { mageGuildSpellsOf } from '../../../game/heroes/state/mage-guilds.js'
import { builtIn, townOwner } from '../../../game/heroes/state/towns.js'
import { townBuildingsCatalogue } from '../../../game/heroes/town-buildings.js'
import { activePlayer, heroIdAt } from '../../../game/state/queries.js'
import {
  APP_FACT_HERO_HIRED,
  APP_FACT_WORLD_READY,
  APP_UI_INTERACTION_MODAL_CONFIRMED,
  APP_UI_NOTICE_OPENED
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import {
  APP_COMMAND_MAGE_GUILD_LEARN_REQUESTED,
  APP_COMMAND_MAGE_GUILD_OPEN_REQUESTED,
  APP_FACT_HERO_SPELL_BOOK_BOUGHT,
  APP_FACT_HERO_SPELLS_LEARNED,
  APP_FACT_MAGE_GUILD_SPELLS_ROLLED,
  APP_FACT_RESOURCES_SPENT,
  APP_FACT_TOWN_BUILDING_BUILT,
  APP_FACT_TOWN_LEFT,
  APP_FACT_TOWN_VISITED,
  APP_UI_MAGE_GUILD_UPDATED
} from '../events.js'
import { SPELL_BOOK_PICTURE } from '../presentation/artifacts.js'

const SPELL_BOOK_SUBJECT = 'mageGuild.spellBook'

// A town's Mage Guild: each built level's spells, drawn the first time they are needed, and taught
// to the hero in the town. A hero there without a spell book is offered one on opening the guild.
export const registerMageGuildModule = defineModule(
  ({ emit, emitAll, config, state }) => {
    const random = typeof config?.random === 'function' ? config.random : Math.random
    let definitions = {}
    let townsById = new Map()
    let openTownId = null

    function guildOf(townId) {
      const town = townsById.get(townId)
      const { hall, buildings } = townBuildingsCatalogue(definitions, town.type)
      const built = builtIn(state.get(), townId)
      return {
        type: town.type,
        builtLevel: mageGuildLevel(built),
        highestLevel: highestMageGuildLevel(hall),
        extraPlaces: extraSpellPlaces(built, buildings),
        everySpellBuilding: buildingTeachingEverySpell(built, buildings)
      }
    }

    function describeSpell(spellId) {
      const spell = definitions.spells?.[spellId] ?? {}
      const name = spell.name ?? spellId
      return {
        spellId,
        name,
        status: name,
        title: name,
        description: spell.descriptions?.[0]?.text ?? ''
      }
    }

    function describeAllSpells({ name }) {
      const text = allSpellsText(name)
      return {
        spellId: 'ALL_SPELLS',
        name: 'All spells',
        status: text,
        title: name,
        description: text
      }
    }

    function show() {
      const { type, builtLevel, highestLevel, extraPlaces, everySpellBuilding } =
        guildOf(openTownId)
      const rolled = mageGuildSpellsOf(state.get(), openTownId)
      const levels = Array.from({ length: highestLevel }, (_, index) => {
        const level = index + 1
        const places = spellPlacesAt(level, extraPlaces)
        if (everySpellBuilding) {
          const spells = new Array(places).fill(describeAllSpells(everySpellBuilding))
          return { level, spells, closedScrolls: 0 }
        }
        const isBuilt = level <= builtLevel
        return {
          level,
          spells: isBuilt ? (rolled[level] ?? []).map(describeSpell) : [],
          closedScrolls: isBuilt ? 0 : places
        }
      })
      emit(APP_UI_MAGE_GUILD_UPDATED, { entityId: openTownId, townType: type, levels })
    }

    // A level is rolled when first needed, and topped up when a building adds places to it.
    function rollMissingPlaces(townId) {
      const { type, builtLevel, extraPlaces } = guildOf(townId)
      const rolled = mageGuildSpellsOf(state.get(), townId)
      return Array.from({ length: builtLevel }, (_, index) => index + 1)
        .map((level) => ({
          level,
          rolledBefore: rolled[level],
          spells: rollMageGuildSpells({
            spells: definitions.spells,
            townType: type,
            level,
            random,
            rolledBefore: rolled[level],
            places: spellPlacesAt(level, extraPlaces)
          })
        }))
        .filter(({ rolledBefore, spells }) => !rolledBefore || spells.length > rolledBefore.length)
        .map(({ level, spells }) => ({
          type: APP_FACT_MAGE_GUILD_SPELLS_ROLLED,
          detail: { entityId: townId, level, spells }
        }))
    }

    function addsSpells({ entityId, buildingId }) {
      const town = townsById.get(entityId)
      const { buildings } = townBuildingsCatalogue(definitions, town.type)
      return (
        extraSpellPlaces([buildingId], buildings) > 0 ||
        buildingTeachingEverySpell([buildingId], buildings) !== null
      )
    }

    function hasGuild(townId) {
      return townsById.has(townId) && guildOf(townId).builtLevel > 0
    }

    function rollAndTeach(townId, heroId) {
      const rolls = rollMissingPlaces(townId)
      if (rolls.length > 0) {
        emitAll(rolls)
      }
      const hero = heroId && heroById(state.get(), heroId)
      const { builtLevel, everySpellBuilding } = guildOf(townId)
      const taught = spellsTaught({
        teachesEverySpell: everySpellBuilding !== null,
        spells: definitions.spells,
        rolled: mageGuildSpellsOf(state.get(), townId),
        builtLevel
      })
      const spells = spellsToLearn({ taught, hero })
      if (spells.length > 0) {
        emit(APP_FACT_HERO_SPELLS_LEARNED, { heroId, spells })
      }
    }

    function teachHeroIn(townId, heroId) {
      if (hasGuild(townId)) {
        rollAndTeach(townId, heroId)
      }
    }

    function heroInTown(townId) {
      return heroIdAt(state.get(), townsById.get(townId).tile)
    }

    function open(townId) {
      openTownId = townId
      rollAndTeach(townId, null)
      show()
    }

    function goldOf(townId) {
      return resourcesOf(state.get(), townOwner(state.get(), townId))?.GOLD_PILE ?? 0
    }

    function offerSpellBook(townId, heroId) {
      if (goldOf(townId) < SPELL_BOOK_COST.GOLD_PILE) {
        open(townId)
        emit(APP_UI_NOTICE_OPENED, { title: null, message: SHORT_OF_CASH_FOR_SPELL_BOOK })
        return
      }
      emit(APP_UI_NOTICE_OPENED, {
        title: null,
        message: BUY_SPELL_BOOK_QUESTION,
        rewards: [{ label: 'Spell Book', caption: ['Spell Book'], picture: SPELL_BOOK_PICTURE }],
        isQuestion: true,
        subject: { kind: SPELL_BOOK_SUBJECT, townId, heroId }
      })
    }

    function requestOpen(townId) {
      if (!hasGuild(townId)) {
        return
      }
      const heroId = heroInTown(townId)
      const isPlayersTurn = townOwner(state.get(), townId) === activePlayer(state.get())
      if (heroId && isPlayersTurn && !hasSpellBook(heroById(state.get(), heroId))) {
        offerSpellBook(townId, heroId)
        return
      }
      open(townId)
    }

    function buySpellBook(townId, heroId, gold = goldOf(townId)) {
      if (gold < SPELL_BOOK_COST.GOLD_PILE || heroInTown(townId) !== heroId) {
        return
      }
      emitAll([
        {
          type: APP_FACT_RESOURCES_SPENT,
          detail: {
            player: townOwner(state.get(), townId),
            resources: { ...SPELL_BOOK_COST },
            reason: 'mageGuild.spellBook',
            entityId: townId
          }
        },
        { type: APP_FACT_HERO_SPELL_BOOK_BOUGHT, detail: { heroId, entityId: townId } }
      ])
      rollAndTeach(townId, heroId)
    }

    function learnFor({ heroId, entityId, treasury }) {
      if (!hasGuild(entityId)) {
        return
      }
      if (!hasSpellBook(heroById(state.get(), heroId))) {
        buySpellBook(entityId, heroId, treasury?.GOLD_PILE ?? 0)
        return
      }
      rollAndTeach(entityId, heroId)
    }

    function answerSpellBookOffer({ choice, subject }) {
      if (choice === 'yes') {
        buySpellBook(subject.townId, subject.heroId)
      }
      open(subject.townId)
    }

    return {
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: (event) => {
            definitions = event.detail.definitions ?? {}
            townsById = new Map(
              event.detail.scenario.entities.filter(isTown).map((town) => [town.id, town])
            )
            openTownId = null
          }
        },
        {
          type: APP_COMMAND_MAGE_GUILD_OPEN_REQUESTED,
          handler: (event) => requestOpen(event.detail.entityId)
        },
        {
          type: APP_COMMAND_MAGE_GUILD_LEARN_REQUESTED,
          handler: (event) => learnFor(event.detail)
        },
        {
          type: APP_UI_INTERACTION_MODAL_CONFIRMED,
          handler: ({ detail }) => {
            if (detail.subject?.kind === SPELL_BOOK_SUBJECT) {
              answerSpellBookOffer(detail)
            }
          }
        },
        {
          type: APP_FACT_TOWN_VISITED,
          handler: ({ detail }) => teachHeroIn(detail.entityId, detail.heroId)
        },
        {
          type: APP_FACT_HERO_HIRED,
          handler: ({ detail }) => teachHeroIn(detail.entityId, detail.heroId)
        },
        {
          type: APP_FACT_TOWN_BUILDING_BUILT,
          handler: ({ detail }) => {
            if (isMageGuild(detail.buildingId) || addsSpells(detail)) {
              teachHeroIn(detail.entityId, heroInTown(detail.entityId))
            }
          }
        },
        {
          type: APP_FACT_TOWN_LEFT,
          handler: () => {
            openTownId = null
          }
        }
      ]
    }
  },
  {
    id: 'mage-guild',
    phase: 'domain',
    consumes: [
      APP_FACT_WORLD_READY,
      APP_COMMAND_MAGE_GUILD_OPEN_REQUESTED,
      APP_COMMAND_MAGE_GUILD_LEARN_REQUESTED,
      APP_UI_INTERACTION_MODAL_CONFIRMED,
      APP_FACT_TOWN_VISITED,
      APP_FACT_HERO_HIRED,
      APP_FACT_TOWN_BUILDING_BUILT,
      APP_FACT_TOWN_LEFT
    ],
    produces: [
      APP_FACT_MAGE_GUILD_SPELLS_ROLLED,
      APP_FACT_RESOURCES_SPENT,
      APP_FACT_HERO_SPELL_BOOK_BOUGHT,
      APP_FACT_HERO_SPELLS_LEARNED,
      APP_UI_MAGE_GUILD_UPDATED,
      APP_UI_NOTICE_OPENED
    ]
  }
)
