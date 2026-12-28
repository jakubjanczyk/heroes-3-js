import { canWear, hasFullBackpack, randomArtifactOfClass } from '../../../game/heroes/artifacts.js'
import {
  artifactPrice,
  creatureSaleRate,
  mostLots,
  tradeOf,
  tradeRate
} from '../../../game/heroes/marketplace.js'
import { blackMarketStockOf } from '../../../game/heroes/state/black-markets.js'
import { heroById } from '../../../game/heroes/state/hero-details.js'
import { resourcesOf } from '../../../game/heroes/state/kingdoms.js'
import {
  builtIn,
  marketplaceCountOf,
  townOwner,
  townType
} from '../../../game/heroes/state/towns.js'
import { townBuildingsCatalogue } from '../../../game/heroes/town-buildings.js'
import { heroIdAt, heroOwner, viewingPlayer } from '../../../game/state/queries.js'
import { APP_FACT_WORLD_READY, APP_UI_NOTICE_OPENED } from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import {
  APP_COMMAND_BLACK_MARKET_PURCHASE_REQUESTED,
  APP_COMMAND_FREELANCERS_GUILD_OPEN_REQUESTED,
  APP_COMMAND_FREELANCERS_GUILD_SALE_REQUESTED,
  APP_COMMAND_MARKETPLACE_OPEN_REQUESTED,
  APP_COMMAND_MARKETPLACE_TRADE_REQUESTED,
  APP_FACT_BLACK_MARKET_ARTIFACT_BOUGHT,
  APP_FACT_BLACK_MARKET_STOCKED,
  APP_FACT_HERO_CREATURES_SOLD,
  APP_FACT_RESOURCES_TRADED,
  APP_UI_MARKETPLACE_UPDATED,
  APP_UI_TOWN_MESSAGE_OPENED
} from '../events.js'

const NO_ROOM_IN_BACKPACK = 'There is not enough room in your backpack.'

const isFilled = (stack) => Boolean(stack?.creature) && stack.count > 0

export const registerMarketplaceModule = defineModule(
  ({ emit, config, state }) => {
    const random = typeof config?.random === 'function' ? config.random : Math.random
    let definitions = {}
    let markets = new Map()
    let towns = new Map()

    function townTraderOf(current, townId) {
      const player = townOwner(current, townId)
      if (player !== viewingPlayer(current) || !builtIn(current, townId).has('MARKETPLACE')) {
        return null
      }
      return { player, marketplaces: marketplaceCountOf(current, player) }
    }

    function marketTraderOf(current, market) {
      const player = heroOwner(current, heroIdAt(current, market.tile))
      const marketplaces = definitions.markets?.[market.type]?.marketplaces
      if (!player || player !== viewingPlayer(current) || !marketplaces) {
        return null
      }
      return { player, marketplaces }
    }

    function traderOf(current, entityId) {
      const market = markets.get(entityId)
      return market ? marketTraderOf(current, market) : townTraderOf(current, entityId)
    }

    function guildOf(current, townId) {
      if (!towns.has(townId) || townOwner(current, townId) !== viewingPlayer(current)) {
        return null
      }
      const { buildings } = townBuildingsCatalogue(definitions, townType(current, townId))
      const built = builtIn(current, townId)
      const buildingId = Object.keys(buildings).find(
        (id) => buildings[id].market === 'creatures' && built.has(id)
      )
      return buildingId ? { name: buildings[buildingId].name } : null
    }

    function visitingHeroOf(current, townId) {
      return heroById(current, heroIdAt(current, towns.get(townId)?.tile))
    }

    function ratesOf(resourceTypes, marketplaces) {
      return Object.fromEntries(
        resourceTypes.map((given) => [
          given,
          Object.fromEntries(
            resourceTypes.map((received) => [
              received,
              tradeRate(definitions.marketplace, marketplaces, given, received)
            ])
          )
        ])
      )
    }

    function resourcesHeld(current, player) {
      const held = resourcesOf(current, player)
      return Object.keys(definitions.resources ?? {}).map((resourceType) => ({
        resourceType,
        name: definitions.resources[resourceType].name,
        amount: held[resourceType] ?? 0
      }))
    }

    function guildSwitchOf(current, entityId) {
      return guildOf(current, entityId) && visitingHeroOf(current, entityId)
        ? 'freelancers-guild'
        : null
    }

    function show(entityId, { traded = false } = {}) {
      const current = state.get()
      const trader = traderOf(current, entityId)
      if (!trader) {
        return
      }
      const resources = resourcesHeld(current, trader.player)
      emit(APP_UI_MARKETPLACE_UPDATED, {
        entityId,
        mode: 'resources',
        traded,
        resources,
        rates: ratesOf(
          resources.map(({ resourceType }) => resourceType),
          trader.marketplaces
        ),
        switchTo: markets.has(entityId) ? null : guildSwitchOf(current, entityId)
      })
    }

    function trade({ entityId, given, received, lots }) {
      const current = state.get()
      const trader = traderOf(current, entityId)
      const rate =
        trader && tradeRate(definitions.marketplace, trader.marketplaces, given, received)
      const held = resourcesOf(current, trader?.player)[given] ?? 0
      if (!rate || !Number.isInteger(lots) || lots < 1 || lots > mostLots(rate, held)) {
        return
      }
      const amounts = tradeOf(rate, lots)
      emit(APP_FACT_RESOURCES_TRADED, {
        player: trader.player,
        given: { [given]: amounts.given },
        received: { [received]: amounts.received }
      })
      show(entityId, { traded: true })
    }

    function blackMarketOf(current, entityId) {
      const market = markets.get(entityId)
      const definition = definitions.markets?.[market?.type]
      const trader = definition?.sells === 'artifacts' && marketTraderOf(current, market)
      return trader ? { ...trader, market, definition } : null
    }

    function stockOnFirstVisit(entityId) {
      const current = state.get()
      const blackMarket = blackMarketOf(current, entityId)
      if (!blackMarket || blackMarketStockOf(current, entityId)) {
        return
      }
      const { market, definition } = blackMarket
      emit(APP_FACT_BLACK_MARKET_STOCKED, {
        entityId,
        artifacts:
          market.artifacts ??
          definition.stock.map((artifactClass) =>
            randomArtifactOfClass(definitions, artifactClass, random)
          )
      })
    }

    function priceOf({ marketplaces }, artifactId, given) {
      const cost = definitions.artifacts?.[artifactId]?.cost
      return artifactPrice(definitions.marketplace, marketplaces, cost, given)
    }

    function showBlackMarket(entityId, { traded = false } = {}) {
      const current = state.get()
      const blackMarket = blackMarketOf(current, entityId)
      if (!blackMarket) {
        return
      }
      const stock = blackMarketStockOf(current, entityId)
      const resources = resourcesHeld(current, blackMarket.player)
      emit(APP_UI_MARKETPLACE_UPDATED, {
        entityId,
        mode: 'artifacts',
        title: blackMarket.definition.name,
        traded,
        resources,
        artifacts: stock.map(
          (artifactId) =>
            artifactId && { name: definitions.artifacts?.[artifactId]?.name ?? artifactId }
        ),
        prices: Object.fromEntries(
          resources.map(({ resourceType }) => [
            resourceType,
            stock.map((artifactId) => priceOf(blackMarket, artifactId, resourceType))
          ])
        ),
        switchTo: null
      })
    }

    function buyArtifact({ entityId, index, given }) {
      const current = state.get()
      const blackMarket = blackMarketOf(current, entityId)
      const artifact = blackMarket && blackMarketStockOf(current, entityId)?.[index]
      const price = artifact && priceOf(blackMarket, artifact, given)
      if (!price || (resourcesOf(current, blackMarket.player)[given] ?? 0) < price) {
        return
      }
      const hero = heroById(current, heroIdAt(current, blackMarket.market.tile))
      if (hasFullBackpack(hero.artifacts) && !canWear(hero.artifacts, artifact, definitions)) {
        emit(APP_UI_NOTICE_OPENED, { title: null, message: NO_ROOM_IN_BACKPACK })
        return
      }
      emit(APP_FACT_BLACK_MARKET_ARTIFACT_BOUGHT, {
        entityId,
        player: blackMarket.player,
        heroId: hero.id,
        index,
        artifact,
        given: { [given]: price }
      })
      showBlackMarket(entityId, { traded: true })
    }

    function open(entityId) {
      if (blackMarketOf(state.get(), entityId)) {
        stockOnFirstVisit(entityId)
        showBlackMarket(entityId)
      } else {
        show(entityId)
      }
    }

    function saleRate(player, creature, received) {
      const goldCost = definitions.monsters?.[creature]?.cost?.GOLD_PILE
      const marketplaces = marketplaceCountOf(state.get(), player)
      return creatureSaleRate(definitions.marketplace, marketplaces, goldCost, received)
    }

    // The hero keeps at least one creature: the last stack sells all but one.
    function stacksOf(hero) {
      const filled = hero.army.filter(isFilled).length
      return hero.army
        .map((stack, slot) => ({ stack, slot }))
        .filter(({ stack }) => isFilled(stack))
        .map(({ stack, slot }) => ({
          slot,
          creature: stack.creature,
          name: definitions.monsters?.[stack.creature]?.name ?? stack.creature,
          namePlural: definitions.monsters?.[stack.creature]?.namePlural ?? stack.creature,
          count: stack.count,
          sellable: filled > 1 ? stack.count : stack.count - 1
        }))
    }

    function saleRatesOf(player, stacks, resourceTypes) {
      return Object.fromEntries(
        stacks.map(({ slot, creature }) => [
          slot,
          Object.fromEntries(
            resourceTypes.map((received) => [received, saleRate(player, creature, received)])
          )
        ])
      )
    }

    function showGuild(townId, { traded = false } = {}) {
      const current = state.get()
      const guild = guildOf(current, townId)
      if (!guild) {
        return
      }
      const hero = visitingHeroOf(current, townId)
      if (!hero) {
        emit(APP_UI_TOWN_MESSAGE_OPENED, {
          message: `Only visiting heroes may use the ${guild.name}.`
        })
        return
      }
      const player = townOwner(current, townId)
      const resources = resourcesHeld(current, player)
      const stacks = stacksOf(hero)
      emit(APP_UI_MARKETPLACE_UPDATED, {
        entityId: townId,
        mode: 'creatures',
        title: guild.name,
        traded,
        heroName: hero.name,
        stacks,
        resources,
        rates: saleRatesOf(
          player,
          stacks,
          resources.map(({ resourceType }) => resourceType)
        ),
        switchTo: builtIn(current, townId).has('MARKETPLACE') ? 'marketplace' : null
      })
    }

    function sell({ entityId: townId, slot, received, lots }) {
      const current = state.get()
      const hero = guildOf(current, townId) && visitingHeroOf(current, townId)
      const stack = hero && stacksOf(hero).find((candidate) => candidate.slot === slot)
      const player = townOwner(current, townId)
      const rate = stack && saleRate(player, stack.creature, received)
      if (!rate || !Number.isInteger(lots) || lots < 1 || lots > mostLots(rate, stack.sellable)) {
        return
      }
      const amounts = tradeOf(rate, lots)
      emit(APP_FACT_HERO_CREATURES_SOLD, {
        player,
        heroId: hero.id,
        slot,
        count: amounts.given,
        received: { [received]: amounts.received }
      })
      showGuild(townId, { traded: true })
    }

    function entitiesOfKind(event, kind) {
      return new Map(
        (event.detail.scenario?.entities ?? [])
          .filter((entity) => entity.kind === kind)
          .map((entity) => [entity.id, entity])
      )
    }

    return {
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: (event) => {
            definitions = event.detail.definitions ?? {}
            markets = entitiesOfKind(event, 'MARKET')
            towns = entitiesOfKind(event, 'TOWN')
          }
        },
        {
          type: APP_COMMAND_MARKETPLACE_OPEN_REQUESTED,
          handler: (event) => open(event.detail.entityId)
        },
        {
          type: APP_COMMAND_MARKETPLACE_TRADE_REQUESTED,
          handler: (event) => trade(event.detail)
        },
        {
          type: APP_COMMAND_BLACK_MARKET_PURCHASE_REQUESTED,
          handler: (event) => buyArtifact(event.detail)
        },
        {
          type: APP_COMMAND_FREELANCERS_GUILD_OPEN_REQUESTED,
          handler: (event) => showGuild(event.detail.entityId)
        },
        {
          type: APP_COMMAND_FREELANCERS_GUILD_SALE_REQUESTED,
          handler: (event) => sell(event.detail)
        }
      ]
    }
  },
  {
    id: 'marketplace',
    phase: 'domain',
    consumes: [
      APP_FACT_WORLD_READY,
      APP_COMMAND_MARKETPLACE_OPEN_REQUESTED,
      APP_COMMAND_MARKETPLACE_TRADE_REQUESTED,
      APP_COMMAND_BLACK_MARKET_PURCHASE_REQUESTED,
      APP_COMMAND_FREELANCERS_GUILD_OPEN_REQUESTED,
      APP_COMMAND_FREELANCERS_GUILD_SALE_REQUESTED
    ],
    produces: [
      APP_UI_MARKETPLACE_UPDATED,
      APP_UI_NOTICE_OPENED,
      APP_UI_TOWN_MESSAGE_OPENED,
      APP_FACT_BLACK_MARKET_STOCKED,
      APP_FACT_BLACK_MARKET_ARTIFACT_BOUGHT,
      APP_FACT_RESOURCES_TRADED,
      APP_FACT_HERO_CREATURES_SOLD
    ]
  }
)
