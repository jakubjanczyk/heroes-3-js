import { DEFAULT_PLAYER, playerColorsOf } from '../../state/core-slices.js'
import { heroIdsOf, heroOwner, playerColors } from '../../state/queries.js'
import { calendarDateOfTurn } from '../calendar.js'
import { specialtyIncomeOf, withSkillSpecialty } from '../hero-specialty.js'
import { dailyIncomeOfMines } from '../mine-income.js'
import { estatesGoldOf } from '../secondary-skills.js'
import { COMPUTER_STARTING_RESOURCES, startingResourcesOf } from '../starting-resources.js'
import { sumIncomes } from '../town-income.js'
import { heroById } from './hero-details.js'
import { mineIdsOf } from './map-objects.js'
import { dailyIncomeOf, townIdsOf, weeklyInterestOf } from './towns.js'

function addResources(resources, added = {}, sign = 1) {
  const totals = { ...resources }
  for (const [resourceType, amount] of Object.entries(added)) {
    const parsedAmount = Number(amount)
    totals[resourceType] =
      (totals[resourceType] ?? 0) + sign * (Number.isFinite(parsedAmount) ? parsedAmount : 0)
  }
  return totals
}

function changeResources(kingdoms, player, added, sign = 1) {
  const kingdom = kingdoms[player] ?? { resources: {} }
  return { ...kingdoms, [player]: { resources: addResources(kingdom.resources, added, sign) } }
}

// What a hero or town gets for free has no cost. Neither do purchases in old saves: those are paid
// for by a `fact.resources.spent` of their own.
function payForPurchase(kingdoms, { player, cost }) {
  return cost ? changeResources(kingdoms, player, cost, -1) : kingdoms
}

function payForSurrender(kingdoms, { player, cost, paidTo }) {
  return cost ? changeResources(payForPurchase(kingdoms, { player, cost }), paidTo, cost) : kingdoms
}

function gainReward(kingdoms, { player, reward }) {
  return reward?.resources ? changeResources(kingdoms, player, reward.resources) : kingdoms
}

function payForQuest(kingdoms, { player, cost, reward }) {
  return gainReward(payForPurchase(kingdoms, { player, cost }), { player, reward })
}

// Resources found before facts named the hero who found them were the red player's.
function finderOf(previousState, heroId) {
  return heroOwner(previousState, heroId) ?? DEFAULT_PLAYER
}

function heroesIncomeOf(state, player, definitions) {
  const heroes = heroIdsOf(state, player)
    .map((heroId) => heroById(state, heroId))
    .filter(Boolean)
  const estatesGold = heroes.reduce(
    (total, hero) =>
      total + Math.round(withSkillSpecialty(hero, 'ESTATES', definitions, estatesGoldOf([hero]))),
    0
  )
  return sumIncomes([{ GOLD_PILE: estatesGold }, specialtyIncomeOf(heroes, definitions)])
}

export function dailyIncomeOfPlayer(state, player, definitions) {
  const towns = townIdsOf(state, player).map((townId) =>
    dailyIncomeOf(state.towns.byId[townId], definitions)
  )
  const mines = dailyIncomeOfMines({
    mines: mineIdsOf(state, player).map((mineId) => state.mines[mineId]),
    definitions
  })
  return sumIncomes([...towns, mines, heroesIncomeOf(state, player, definitions)])
}

// Counted on what the player holds as the week ends, before the new day's income.
function weeklyInterestOfPlayer(state, player, definitions) {
  const resources = resourcesOf(state, player)
  return sumIncomes(
    townIdsOf(state, player).map((townId) =>
      weeklyInterestOf(state.towns.byId[townId], definitions, resources)
    )
  )
}

function payIncome(kingdoms, { turnNumber }, { previousState, definitions }) {
  const isNewWeek = calendarDateOfTurn(turnNumber).day === 1
  return playerColors(previousState).reduce(
    (paid, player) =>
      changeResources(
        changeResources(
          paid,
          player,
          isNewWeek ? weeklyInterestOfPlayer(previousState, player, definitions) : {}
        ),
        player,
        dailyIncomeOfPlayer(previousState, player, definitions)
      ),
    kingdoms
  )
}

export const kingdomsSlice = {
  key: 'kingdoms',
  initial: ({ scenario }) =>
    Object.fromEntries(
      playerColorsOf(scenario).map((player) => [
        player,
        {
          resources: {
            ...(player === DEFAULT_PLAYER
              ? startingResourcesOf(scenario)
              : COMPUTER_STARTING_RESOURCES)
          }
        }
      ])
    ),
  on: {
    'fact.resource.collected': (kingdoms, { heroId, entityType, amount }, { previousState }) =>
      changeResources(kingdoms, finderOf(previousState, heroId), { [entityType]: amount }),
    'fact.treasureChest.opened': (kingdoms, { heroId, resources }, { previousState }) =>
      resources ? changeResources(kingdoms, finderOf(previousState, heroId), resources) : kingdoms,
    'fact.resources.gained': (kingdoms, { player = DEFAULT_PLAYER, resources }) =>
      changeResources(kingdoms, player, resources),
    'fact.town.resources.produced': (kingdoms, { player, resources }) =>
      changeResources(kingdoms, player, resources),
    'fact.timedEvent.happened': (kingdoms, { player, resources }) =>
      changeResources(kingdoms, player, resources),
    'fact.resources.spent': (kingdoms, { player = DEFAULT_PLAYER, resources }) =>
      changeResources(kingdoms, player, resources, -1),
    'fact.resources.traded': (kingdoms, { player, given, received }) =>
      changeResources(changeResources(kingdoms, player, given, -1), player, received),
    'fact.blackMarket.artifactBought': (kingdoms, { player, given }) =>
      changeResources(kingdoms, player, given, -1),
    'fact.hero.creaturesSold': (kingdoms, { player, received }) =>
      changeResources(kingdoms, player, received),
    'fact.town.building.built': payForPurchase,
    'fact.town.creatures.recruited': payForPurchase,
    'fact.dwelling.creatures.recruited': payForPurchase,
    'fact.hero.spellBook.bought': payForPurchase,
    'fact.hero.secondarySkill.learned': payForPurchase,
    'fact.entities.added': payForPurchase,
    'fact.hero.bonusObject.visited': payForPurchase,
    'fact.map.revealed': payForPurchase,
    'fact.hero.hired': payForPurchase,
    'fact.entity.removed': payForPurchase,
    'fact.quest.completed': payForQuest,
    'fact.mapObject.visited': gainReward,
    'fact.battle.finished': payForSurrender,
    'fact.turn.ended': payIncome
  }
}

export const RESOURCE_CHANGING_FACTS = Object.freeze(Object.keys(kingdomsSlice.on))

export function resourcesOf(state, player) {
  return state.kingdoms[player]?.resources ?? {}
}
