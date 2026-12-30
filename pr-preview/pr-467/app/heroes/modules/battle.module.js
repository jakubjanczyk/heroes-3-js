import { getTowerTargets, planTowerShot } from '../../../game/heroes/arrow-towers.js'
import { GRAIL, withoutGrail, withoutWornIn } from '../../../game/heroes/artifacts.js'
import {
  attackStack,
  batterWalls,
  CATAPULT,
  canHeroAimCatapult,
  canHeroAimTowers,
  canTeleportTo,
  castByStack,
  castDamageSpell,
  castHealingSpell,
  castLastingSpell,
  castRemovingSpell,
  cloneStack,
  createBattle,
  defendStack,
  drainSpellPoints,
  endTactics,
  endTurn,
  findCloneHex,
  finishAction,
  freezeStack,
  getActiveStack,
  getArmyAfterBattle,
  getAttackTargets,
  getBadMoraleChance,
  getCatapultStack,
  getDestroyedWarMachines,
  getExperienceForKills,
  getGoodMoraleChance,
  getHealTargets,
  getManaDrain,
  getRebirthStacks,
  getRoundStartShooter,
  getShotTargets,
  getStackHexes,
  getStackReach,
  getTacticsReach,
  getTacticsSide,
  getTacticsStack,
  getTurnSide,
  getWallBatteringTargets,
  hasCastThisRound,
  hasLivingStacks,
  hasWaited,
  healStack,
  heroBattleSide,
  isTacticsPhase,
  moveStack,
  placeStack,
  planBattleCatapultShot,
  planStackAttack,
  planStackHeal,
  planStackMove,
  planStackShot,
  planTacticsMove,
  planWallBattering,
  rebirthStack,
  resolveAttack,
  resolveShot,
  rollRebirth,
  sacrificeStack,
  selectNextTacticsStack,
  selectTacticsStack,
  shakeWalls,
  shootCatapult,
  shootStack,
  shootTower,
  stepStrike,
  summonDemons,
  teleportStack,
  waitStack
} from '../../../game/heroes/battle.js'
import { planComputerTurn } from '../../../game/heroes/battle-ai.js'
import { planHeroCast } from '../../../game/heroes/battle-ai-spells.js'
import { getSummonCorpses, planSummon } from '../../../game/heroes/battle-demons.js'
import { battleGroundOf, gapOnGround } from '../../../game/heroes/battle-ground.js'
import { describeBattleHeroWindow } from '../../../game/heroes/battle-hero-window.js'
import {
  getObstacleHexes,
  rollBattlefieldObstacles
} from '../../../game/heroes/battle-obstacles.js'
import {
  BATTLE_OUTCOME_LOST,
  BATTLE_OUTCOME_RETREATED,
  BATTLE_OUTCOME_SURRENDERED,
  BATTLE_OUTCOME_WON,
  describeBattleResults
} from '../../../game/heroes/battle-results.js'
import { shouldRetreat } from '../../../game/heroes/battle-retreat.js'
import { getCastTargets, planStackCast } from '../../../game/heroes/battle-spellcasters.js'
import { battleSpellCostChange, isHelpful } from '../../../game/heroes/battle-spells.js'
import {
  fightsFor,
  getSpellBalance,
  isBerserk,
  isPetrified
} from '../../../game/heroes/battle-stats.js'
import { getHexDistance, isSameHex } from '../../../game/heroes/battlefield.js'
import { describeBattleCreatureWindow } from '../../../game/heroes/creature-window.js'
import { defendingHeroExperience } from '../../../game/heroes/enemy-hero-battle.js'
import {
  canHeroCast,
  chooseHeroSpellTargets,
  heroCastCost,
  heroCastDetail
} from '../../../game/heroes/hero-casts.js'
import {
  describeBoulderHit,
  describeCatapultShot,
  describeCatapultTargets,
  describeEarthquakeHit,
  describeMoat,
  describeTowers,
  describeWallPartHex,
  describeWalls,
  hasWallToShake,
  hitWall,
  planEarthquake,
  towerOf
} from '../../../game/heroes/siege-walls.js'
import {
  battleSpellTargeting,
  hasSpellBook,
  spellSkillLevel
} from '../../../game/heroes/spell-book.js'
import { isResistible, rollResisted } from '../../../game/heroes/spell-resistance.js'
import { heroById } from '../../../game/heroes/state/hero-details.js'
import { resourcesOf } from '../../../game/heroes/state/kingdoms.js'
import { victoryConditionOf } from '../../../game/heroes/state/scenario-goal.js'
import { builtIn, tavernCountOf } from '../../../game/heroes/state/towns.js'
import { surrenderPrice } from '../../../game/heroes/surrender.js'
import {
  armyAfterRetreat,
  TAVERN_ROLE_RETREATED,
  TAVERN_ROLE_SURRENDERED
} from '../../../game/heroes/tavern.js'
import { NO_DEFENDER_BONUSES, withDefenderSkills } from '../../../game/heroes/town-visit-bonuses.js'
import {
  activePlayer,
  firstHeroIdOf,
  heroOwner,
  isAboard,
  turnNumber,
  viewingPlayer
} from '../../../game/state/queries.js'
import {
  APP_FACT_ENTITY_REMOVED,
  APP_FACT_WORLD_READY,
  APP_UI_RESTORE_COMPLETED
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import {
  battleDefenderEvents,
  battleDefenderName,
  battleDefenderOf,
  captureDefendedTown,
  defendedTownExperience,
  siegeWallsOf,
  townDefenderBonusesOf,
  townLetsDefenderRetreat
} from '../battle-defenders.js'
import {
  APP_COMMAND_BATTLE_AUTO_COMBAT_REQUESTED,
  APP_COMMAND_BATTLE_CATAPULT_AIM_REQUESTED,
  APP_COMMAND_BATTLE_DEMONS_SUMMON_REQUESTED,
  APP_COMMAND_BATTLE_RESULTS_CLOSE_REQUESTED,
  APP_COMMAND_BATTLE_RETREAT_REQUESTED,
  APP_COMMAND_BATTLE_SPELL_CAST_REQUESTED,
  APP_COMMAND_BATTLE_STACK_ATTACK_REQUESTED,
  APP_COMMAND_BATTLE_STACK_CAST_REQUESTED,
  APP_COMMAND_BATTLE_STACK_DEFEND_REQUESTED,
  APP_COMMAND_BATTLE_STACK_HEAL_REQUESTED,
  APP_COMMAND_BATTLE_STACK_MOVE_REQUESTED,
  APP_COMMAND_BATTLE_STACK_SHOOT_REQUESTED,
  APP_COMMAND_BATTLE_STACK_WAIT_REQUESTED,
  APP_COMMAND_BATTLE_SURRENDER_REQUESTED,
  APP_COMMAND_BATTLE_TACTICS_END_REQUESTED,
  APP_COMMAND_BATTLE_TACTICS_NEXT_REQUESTED,
  APP_COMMAND_BATTLE_TACTICS_STACK_SELECT_REQUESTED,
  APP_COMMAND_BATTLE_WALL_BATTERING_REQUESTED,
  APP_COMMAND_HERO_EXPERIENCE_GAIN_REQUESTED,
  APP_FACT_BATTLE_AUTO_COMBAT_CHANGED,
  APP_FACT_BATTLE_CATAPULT_SHOT,
  APP_FACT_BATTLE_DEMONS_SUMMONED,
  APP_FACT_BATTLE_ENDED,
  APP_FACT_BATTLE_FINISHED,
  APP_FACT_BATTLE_SPELL_CAST,
  APP_FACT_BATTLE_SPELL_POINTS_DRAINED,
  APP_FACT_BATTLE_STACK_ATTACKED,
  APP_FACT_BATTLE_STACK_CAST,
  APP_FACT_BATTLE_STACK_DEFENDED,
  APP_FACT_BATTLE_STACK_FROZE,
  APP_FACT_BATTLE_STACK_HEALED,
  APP_FACT_BATTLE_STACK_MOVED,
  APP_FACT_BATTLE_STACK_PLACED,
  APP_FACT_BATTLE_STACK_REBORN,
  APP_FACT_BATTLE_STACK_SHOT,
  APP_FACT_BATTLE_STACK_WAITED,
  APP_FACT_BATTLE_STARTED,
  APP_FACT_BATTLE_TACTICS_ENDED,
  APP_FACT_BATTLE_TOWER_SHOT,
  APP_FACT_BATTLE_TURN_ENDED,
  APP_FACT_BATTLE_WALL_BATTERED,
  APP_FACT_HERO_ARMY_CHANGED,
  APP_FACT_HERO_ARTIFACTS_CHANGED,
  APP_FACT_HERO_WENT_TO_TAVERN,
  APP_FACT_RESOURCES_GAINED,
  APP_FACT_RESOURCES_SPENT,
  APP_UI_BATTLE_SPELL_AFFECTS_NO_ONE,
  APP_UI_BATTLE_UPDATED
} from '../events.js'
import { armyWithRaisedDead } from '../necromancy-raising.js'

const DEFAULT_STEP_DELAY_MS = 180
const STRIKE_IMPACT_FRACTION = 0.45
const DEFAULT_HERO_NAME = 'Hero'
const FLIGHT_STEPS = 4
const MAGIC_SUPPRESSED = 'This garrison has a powerful enchantment that suppresses all other magic.'

// A sacrificed stack is gone from the battlefield, with no corpse, and so is one raised as Demons.
const withHexes = (stacks, definitions) =>
  stacks
    .filter(({ sacrificed, raisedAs }) => !sacrificed && !raisedAs)
    .map((stack) => ({
      ...stack,
      hexes: getStackHexes(stack),
      spellBalance: getSpellBalance(stack),
      petrified: isPetrified(stack),
      creatureWindow: describeBattleCreatureWindow(stack, definitions)
    }))

const lastingRule = ({ lasting, ...spell }) => ({
  helpful: isHelpful({ lasting, ...spell }),
  addsUp: Boolean(lasting.addsUp),
  castMessage: lasting.castMessage,
  removable: !lasting.cannotBeRemoved,
  endsOnOwnTurn: Boolean(lasting.untilOwnTurn),
  endsOnOwnAttack: Boolean(lasting.untilOwnAttack),
  endsSpellIds: lasting.endsSpells ?? [],
  removesHarmful: Boolean(lasting.removesHarmfulSpells)
})

const sleep = (ms) =>
  ms > 0 ? new Promise((resolve) => setTimeout(resolve, ms)) : Promise.resolve()

// The battle the hero is fighting. The monster's stacks play by `battle-ai.js`, and so do the
// hero's while Auto combat is on.
export const registerBattleModule = defineModule(
  ({ emit, emitAll, config, state, isReplaying }) => {
    const stepDelayMs = config?.battleStepDelayMs ?? DEFAULT_STEP_DELAY_MS
    const random = typeof config?.random === 'function' ? config.random : Math.random
    const moraleRandom =
      typeof config?.moraleRandom === 'function' ? config.moraleRandom : Math.random
    const luckRandom = typeof config?.luckRandom === 'function' ? config.luckRandom : Math.random
    const resistanceRandom =
      typeof config?.resistanceRandom === 'function' ? config.resistanceRandom : Math.random
    const abilityRandom =
      typeof config?.abilityRandom === 'function' ? config.abilityRandom : Math.random
    const catapultRandom =
      typeof config?.catapultRandom === 'function' ? config.catapultRandom : random
    const towerRandom = typeof config?.towerRandom === 'function' ? config.towerRandom : random

    let heroId = null
    // The side the viewing player plays: 'attacker', 'defender', or null for a battle of other
    // players' they don't see.
    let playerSide = null
    let definitions = {}
    let started = null
    let battle = null
    // A move or attack is saved as one fact; until the walk ends the battle is shown as before.
    let moving = null
    // The catapult's stone or a tower's arrow in flight: the battle is shown as before until it
    // lands.
    let throwing = null
    // Where the last stone landed and what it did, shown once.
    let wallHits = []
    let autoCombat = false
    let passedTurns = 0
    // How the battle went, once it is over and its results window waits for the player.
    let outcome = null
    // Which side retreated or surrendered, when one did.
    let leavingSide = 'attacker'
    // The battle as the active stack's turn started, once its bad morale was rolled for.
    let badMoraleRolledFor = null
    // How many of the battle's morale and luck effects the player has been shown.
    let effectsShown = 0
    // What the town's buildings give its defenders, in a battle for a town.
    let defenderBonuses = NO_DEFENDER_BONUSES

    function heroNameOf() {
      return heroById(state.get(), heroId)?.name ?? DEFAULT_HERO_NAME
    }

    const casterNameOf = (casterId) => heroById(state.get(), casterId)?.name ?? DEFAULT_HERO_NAME

    function defenderHeroOf() {
      return battleDefenderOf(started).hero?.({ started, state }) ?? null
    }

    const playerHeroId = () => (playerSide === 'defender' ? defenderHeroOf()?.id : heroId)

    // The player's hero as it casts: a town's defender has the Power its buildings give.
    function heroOfSide(side) {
      if (side === 'attacker') {
        return heroById(state.get(), heroId)
      }
      const defender = heroById(state.get(), defenderHeroOf()?.id)
      return defender && withDefenderSkills(defender, defenderBonuses)
    }

    const castingHero = () => heroOfSide(playerSide)

    function enemyHeroOf() {
      if (playerSide === 'defender') {
        return { name: heroNameOf(), owner: heroOwner(state.get(), heroId) }
      }
      return battleDefenderOf(started).surrenderRefusal ? null : defenderHeroOf()
    }

    const townLetsRetreat = () => townLetsDefenderRetreat({ started, state, definitions })

    // A hero defending a town may leave only through a building that lets it.
    const canRetreat = () =>
      playerSide === 'attacker' || !defenderHeroOf()?.townId || townLetsRetreat()

    const canLeave = () => playerSide === 'attacker' || !defenderHeroOf()?.townId

    // Only an enemy hero takes a surrender, for gold the player may not have.
    function surrenderOffer() {
      const enemy = enemyHeroOf()
      if (!enemy || !canLeave()) {
        return null
      }
      const current = state.get()
      const hero = heroById(current, playerHeroId())
      const price = surrenderPrice({ battle, hero, definitions, side: playerSide })
      const gold = resourcesOf(current, heroOwner(current, hero.id)).GOLD_PILE ?? 0
      return { heroName: enemy.name, owner: enemy.owner, price, canAfford: gold >= price }
    }

    function experienceForWin() {
      const bonus = battleDefenderOf(started).bonusExperience?.({ state, started }) ?? 0
      return getExperienceForKills(battle, 'attacker') + bonus
    }

    const experienceForLeftDefender = () =>
      getExperienceForKills(battle, 'attacker') + defendedTownExperience({ started, state })

    function playerExperience() {
      if (playerSide === 'defender') {
        return outcome === BATTLE_OUTCOME_WON ? 0 : defendingHeroExperience(battle, outcome)
      }
      if (leavingSide === 'defender') {
        return experienceForLeftDefender()
      }
      return outcome === BATTLE_OUTCOME_WON ? experienceForWin() : 0
    }

    function describeResults() {
      return describeBattleResults({
        battle,
        outcome,
        leavingSide,
        heroName: heroNameOf(),
        defenderName: battleDefenderName({ started, state, definitions }),
        experience: playerExperience(),
        playerSide,
        playerHasHero: Boolean(playerHeroId())
      })
    }

    // A reload shows the battle as it is, without the effects that led there.
    function takeNewEffects() {
      const effects = isReplaying() ? [] : battle.effects.slice(effectsShown)
      effectsShown = battle.effects.length
      return effects
    }

    function sideOfViewingPlayer() {
      const current = state.get()
      const viewer = viewingPlayer(current)
      if (!heroId || heroOwner(current, heroId) === viewer) {
        return 'attacker'
      }
      const owner = battleDefenderOf(started).owner?.({ started, state }) ?? defenderHeroOf()?.owner
      return owner === viewer ? 'defender' : null
    }

    // Other players' heroes fight where the player can't see: the battle AI plays both sides.
    const isUnseen = () => playerSide === null

    let map = null
    // Kept from the start of the battle: the boats change as it ends.
    let ground = null

    const groundOf = (started, { walls }) =>
      map && started.tile
        ? battleGroundOf({
            map,
            tile: started.tile,
            ownTerrain: battleDefenderOf(started).terrain?.({ started, definitions }),
            hasWalls: Boolean(walls),
            bothAboard: [heroId, started.defender?.heroId].every((id) => isAboard(state.get(), id))
          })
        : null

    const battlefieldObstaclesOf = (started) => {
      const placed =
        started.battlefieldObstacles ??
        (started.tile
          ? rollBattlefieldObstacles({
              tile: started.tile,
              terrain: ground,
              definitions
            })
          : [])
      return placed.map((obstacle) => ({
        ...obstacle,
        hexes: getObstacleHexes(obstacle, definitions)
      }))
    }

    const siegeOf = (shown, stacks = shown.stacks) => ({
      obstacles: (shown.obstacles ?? []).flatMap(({ hexes }) => hexes),
      gap: shown.gap,
      walls: shown.walls ? describeWalls({ walls: shown.walls, stacks }) : [],
      moat: describeMoat(shown.walls, playerSide),
      towers: describeTowers(shown.walls),
      siege: shown.walls
    })

    function takeWallHits() {
      const hits = wallHits
      wallHits = []
      return hits
    }

    function flightOf({ battle: shown, shot, arrow }) {
      const flightMs = stepDelayMs * FLIGHT_STEPS
      if (shot) {
        const to = describeWallPartHex(shown.walls, shot.part)
        return { catapultStone: { from: shot.from ?? null, to, flightMs } }
      }
      const { name, hex } = towerOf(shown.walls, arrow.tower)
      const target = shown.stacks.find(({ id }) => id === arrow.targetId)
      return { towerArrow: { name, from: hex, to: target.hex, flightMs } }
    }

    function busyView() {
      if (throwing) {
        return {
          shown: throwing.battle,
          stacks: throwing.battle.stacks,
          activeStackId: null,
          ...flightOf(throwing)
        }
      }
      const stacks = moving.battle.stacks.map((stack) =>
        stack.id === moving.stackId ? { ...stack, hex: moving.hex } : stack
      )
      return { shown: moving.battle, stacks, activeStackId: moving.stackId }
    }

    function showBusyBattle(strikes, projectileMs = 0) {
      const { shown, stacks, activeStackId, catapultStone = null, towerArrow = null } = busyView()
      emit(APP_UI_BATTLE_UPDATED, {
        terrain: ground,
        heroId,
        heroName: heroNameOf(),
        heroOwner: heroOwner(state.get(), heroId),
        defenderHero: defenderHeroOf(),
        stacks: withHexes(stacks, definitions),
        ...siegeOf(shown, stacks),
        catapultStone,
        towerArrow,
        wallHits: [],
        activeStackId,
        activeTower: null,
        moving: true,
        strikes,
        projectileMs,
        reachableHexes: [],
        attackTargets: [],
        shotTargets: [],
        healTargetIds: [],
        castTargetIds: [],
        catapultTargets: [],
        wallTargets: [],
        messages: shown.messages,
        effects: [],
        canWait: false,
        canDefend: false,
        canRetreat: false,
        canCastSpell: false,
        tactics: isShownTactics(),
        results: null,
        autoCombat,
        stepDelayMs
      })
    }

    const NO_ORDERS = {
      reachableHexes: [],
      attackTargets: [],
      shotTargets: [],
      healTargetIds: [],
      castTargetIds: [],
      catapultTargets: [],
      wallTargets: []
    }

    function tacticsStackView() {
      const stack = isPlayersTactics() ? getTacticsStack(battle) : null
      return stack
        ? { activeStackId: stack.id, ...NO_ORDERS, reachableHexes: getTacticsReach(battle, stack) }
        : { activeStackId: null, ...NO_ORDERS }
    }

    function activeStackView(activeStack) {
      if (isTacticsPhase(battle)) {
        return tacticsStackView()
      }
      if (isTowersTurn()) {
        const tower = controlledShooter()
        return {
          activeStackId: null,
          activeTower: { tower, side: getTurnSide(battle) },
          ...NO_ORDERS,
          shotTargets: getTowerTargets(battle, tower)
        }
      }
      if (!activeStack) {
        return { activeStackId: null, ...NO_ORDERS }
      }
      if (isCatapultAimTurn()) {
        return {
          activeStackId: activeStack.id,
          ...NO_ORDERS,
          catapultTargets: describeCatapultTargets(battle.walls)
        }
      }
      return {
        activeStackId: activeStack.id,
        reachableHexes: getStackReach(battle, activeStack),
        attackTargets: getAttackTargets(battle, activeStack),
        shotTargets: getShotTargets(battle, activeStack),
        healTargetIds: getHealTargets(battle, activeStack).map(({ id }) => id),
        castTargetIds: getCastTargets(battle, activeStack).map(({ id }) => id),
        summonCorpseIds: getSummonCorpses(battle, activeStack).map(({ id }) => id),
        catapultTargets: [],
        wallTargets: getWallBatteringTargets(battle, activeStack)
      }
    }

    function showBattle() {
      if (isUnseen()) {
        return
      }

      if (moving || throwing) {
        showBusyBattle()
        return
      }

      const activeStack = outcome ? null : turnStack()
      emit(APP_UI_BATTLE_UPDATED, {
        terrain: ground,
        heroId,
        heroName: heroNameOf(),
        heroOwner: heroOwner(state.get(), heroId),
        defenderHero: defenderHeroOf(),
        heroWindows: heroWindows(),
        stacks: withHexes(battle.stacks, definitions),
        ...siegeOf(battle),
        catapultStone: null,
        towerArrow: null,
        wallHits: takeWallHits(),
        ...activeStackView(activeStack),
        messages: battle.messages,
        effects: takeNewEffects(),
        ...playerActions(),
        results: outcome ? describeResults() : null,
        autoCombat,
        stepDelayMs
      })
    }

    function heroWindows() {
      const defender = heroById(state.get(), defenderHeroOf()?.id)
      return {
        attacker: describeBattleHeroWindow({ hero: heroById(state.get(), heroId), definitions }),
        defender: describeBattleHeroWindow({
          hero: defender && withDefenderSkills(defender, defenderBonuses),
          definitions
        })
      }
    }

    function playerActions() {
      const canAct = isPlayersTurn()
      const canLeadHero = isLeadingHerosTurn()
      const canOpenSpellBook =
        canLeadHero &&
        !isTacticsPhase(battle) &&
        !hasCastThisRound(battle, playerSide) &&
        hasSpellBook(heroById(state.get(), playerHeroId()))
      return {
        canWait: (canAct || isShootersTurn()) && !hasWaited(battle, turnStackId()),
        canDefend: canAct || isShootersTurn(),
        canRetreat: canLeadHero && canRetreat(),
        surrenderRefusal:
          playerSide === 'attacker' ? battleDefenderOf(started).surrenderRefusal : null,
        surrender: canLeadHero ? surrenderOffer() : null,
        casterHeroId: playerHeroId() ?? null,
        extraSpellCost: battleSpellCostChange(battle.stacks, playerSide),
        tactics: isShownTactics(),
        canCastSpell: canOpenSpellBook && !battle.magicBlocked,
        castSpellRefusal: canOpenSpellBook && battle.magicBlocked ? MAGIC_SUPPRESSED : null
      }
    }

    function removeArtifactsLostInBattle({ beatenSide }) {
      const heroIds = { attacker: heroId, defender: defenderHeroOf()?.id }
      for (const [side, sideHeroId] of Object.entries(heroIds)) {
        const artifacts = heroById(state.get(), sideHeroId)?.artifacts
        const destroyed = getDestroyedWarMachines(battle, side)
        const losesGrail = side === beatenSide && artifacts?.backpack.includes(GRAIL)
        if (artifacts && (destroyed.length > 0 || losesGrail)) {
          const kept = withoutWornIn(artifacts, destroyed)
          emit(APP_FACT_HERO_ARTIFACTS_CHANGED, {
            heroId: sideHeroId,
            artifacts: losesGrail ? withoutGrail(kept) : kept
          })
        }
      }
    }

    function winBattle() {
      const fought = { emit, state, heroId, battle, started, definitions }
      const defender = battleDefenderOf(started)
      const experience = experienceForWin()
      const { army, tell } = attackerArmyWithRaisedDead()
      removeArtifactsLostInBattle({ beatenSide: 'defender' })
      emit(APP_FACT_BATTLE_ENDED, { entityId: started.entityId, heroId, winner: 'attacker' })
      emit(APP_FACT_HERO_ARMY_CHANGED, { heroId, army })
      tell(emit)
      defender.win(fought)
      emit(APP_COMMAND_HERO_EXPERIENCE_GAIN_REQUESTED, { heroId, amount: experience })
      defender.afterWin?.(fought)
      if (!isUnseen()) {
        defender.showAfterWin?.(fought)
      }
    }

    // Beaten or retreated: the hero leaves the map and the defender keeps what it has left.
    function loseBattle() {
      const fought = { emit, state, heroId, battle, started, definitions, outcome }
      const defender = battleDefenderOf(started)
      const survivors = battle.stacks.filter(
        (stack) => stack.side === 'defender' && stack.count > 0
      )
      removeArtifactsLostInBattle({ beatenSide: 'attacker' })
      emit(APP_FACT_BATTLE_ENDED, { entityId: started.entityId, heroId, winner: 'defender' })
      defender.lose({ ...fought, survivors })
      emit(APP_FACT_ENTITY_REMOVED, { entityId: heroId })
      if (fought.outcome !== BATTLE_OUTCOME_LOST) {
        goToTavern(fought)
      }
    }

    // The defending hero retreated or surrendered: the attacker wins, with the experience for the
    // creatures it killed only, and the defender leaves with its artifacts.
    function defenderLeft() {
      const leftId = defenderHeroOf().id
      const experience = experienceForLeftDefender()
      const fought = { emit, state, heroId, started }
      const { army, tell } = attackerArmyWithRaisedDead()
      removeArtifactsLostInBattle({ beatenSide: 'defender' })
      emitAll([
        {
          type: APP_FACT_BATTLE_ENDED,
          detail: { entityId: started.entityId, heroId, winner: 'attacker' }
        },
        { type: APP_FACT_HERO_ARMY_CHANGED, detail: { heroId, army } },
        { type: APP_FACT_ENTITY_REMOVED, detail: { entityId: leftId } },
        {
          type: APP_FACT_HERO_WENT_TO_TAVERN,
          detail: wentToTavern({ heroId: leftId, battle, outcome, side: 'defender' })
        }
      ])
      tell(emit)
      captureDefendedTown(fought)
      emit(APP_COMMAND_HERO_EXPERIENCE_GAIN_REQUESTED, { heroId, amount: experience })
    }

    function attackerArmyWithRaisedDead() {
      return armyWithRaisedDead({
        state,
        definitions,
        battle,
        heroId,
        beatenSide: 'defender',
        army: getArmyAfterBattle(battle, 'attacker', heroById(state.get(), heroId)?.army ?? [])
      })
    }

    // The roll settles which tavern slot the hero takes when both are worth the same.
    function wentToTavern({ heroId, battle, outcome, side = 'attacker' }) {
      const current = state.get()
      const hero = heroById(current, heroId)
      const player = heroOwner(current, heroId)
      const surrendered = outcome === BATTLE_OUTCOME_SURRENDERED
      return {
        heroId,
        player,
        name: hero.name,
        heroClass: hero.heroClass,
        army: surrendered
          ? getArmyAfterBattle(battle, side, hero.army)
          : armyAfterRetreat(hero, definitions),
        role: surrendered ? TAVERN_ROLE_SURRENDERED : TAVERN_ROLE_RETREATED,
        turnNumber: turnNumber(current),
        ...(activePlayer(current) === player ? {} : { afterOwnTurn: true }),
        roll: random()
      }
    }

    const goToTavern = (fought) => emit(APP_FACT_HERO_WENT_TO_TAVERN, wentToTavern(fought))

    // The roll is saved with the action, so a reload gives the stack the same extra turn.
    function withGoodMoraleRoll(detail, resolved) {
      const chance = getGoodMoraleChance(resolved, detail.stackId)
      return chance > 0 && moraleRandom() < chance ? { ...detail, goodMorale: true } : detail
    }

    function moveDetail(stackId, path) {
      const detail = { stackId, path }
      return withGoodMoraleRoll(detail, moveStack(battle, stackId, path))
    }

    const attackDetail = (detail) => withGoodMoraleRoll(detail, resolveAttack(battle, detail))

    const shotDetail = (detail) => withGoodMoraleRoll(detail, resolveShot(battle, detail))

    // Defending counts toward a stalemate; waiting doesn't, as the stack acts again this round.
    function waitOrDefend(stack, { defend }) {
      emit(defend ? APP_FACT_BATTLE_STACK_DEFENDED : APP_FACT_BATTLE_STACK_WAITED, {
        stackId: stack.id
      })
      if (defend) {
        passedTurns += 1
      }
      continueBattle()
    }

    function playComputerTurn(stack) {
      const plan = planComputerTurn(battle, stack, {
        random,
        luckRandom,
        abilityRandom,
        resistanceRandom
      })
      if (plan?.shot) {
        void walkThenShow({
          stack,
          path: [],
          fact: APP_FACT_BATTLE_STACK_SHOT,
          detail: shotDetail({ stackId: stack.id, ...plan.shot })
        })
        return
      }

      if (plan?.heal) {
        void walkThenShow({
          stack,
          path: [],
          fact: APP_FACT_BATTLE_STACK_HEALED,
          detail: { stackId: stack.id, ...plan.heal }
        })
        return
      }

      if (plan?.cast) {
        void walkThenShow({
          stack,
          path: [],
          fact: APP_FACT_BATTLE_STACK_CAST,
          detail: { stackId: stack.id, ...plan.cast }
        })
        return
      }

      if (plan?.summon) {
        summonWith(stack, plan.summon)
        return
      }

      if (plan?.wait || plan?.defend) {
        waitOrDefend(stack, plan)
        return
      }

      if (plan?.attack) {
        void walkThenShow({
          stack,
          path: plan.attack.path,
          fact: APP_FACT_BATTLE_STACK_ATTACKED,
          detail: attackDetail({ stackId: stack.id, ...plan.attack })
        })
        return
      }

      if (plan?.path) {
        void walkThenShow({
          stack,
          path: plan.path,
          fact: APP_FACT_BATTLE_STACK_MOVED,
          detail: moveDetail(stack.id, plan.path)
        })
        return
      }

      emit(APP_FACT_BATTLE_TURN_ENDED, { stackId: stack.id })
      passedTurns += 1
      continueBattle()
    }

    function closeResults() {
      if (outcome === BATTLE_OUTCOME_WON) {
        winBattle()
      } else if (leavingSide === 'defender') {
        defenderLeft()
      } else {
        loseBattle()
      }
    }

    // The player's hero leaves the battle; a saved retreat with no side is the attacker's.
    function finishAs(battleOutcome) {
      emit(APP_FACT_BATTLE_FINISHED, {
        outcome: battleOutcome,
        ...(playerSide === 'defender' ? { side: 'defender' } : {})
      })
    }

    // A computer hero on the open map leaves a lost battle, unless it has no tavern to go back to
    // or beating it wins the scenario.
    function mayRetreat(side, hero) {
      const current = state.get()
      const townId = side === 'defender' ? defenderHeroOf()?.townId : null
      if (!hero || side === playerSide || (townId && !townLetsRetreat())) {
        return false
      }
      const goal = victoryConditionOf(current)
      if (goal?.type === 'defeatHero' && goal.hero === hero.id) {
        return false
      }
      const besiegedTavern = townId && builtIn(current, townId).has('TAVERN') ? 1 : 0
      return tavernCountOf(current, heroOwner(current, hero.id)) > besiegedTavern
    }

    function retreatsComputer() {
      const side = getTurnSide(battle)
      const enemySide = side === 'attacker' ? 'defender' : 'attacker'
      const hero = side && heroOfSide(side)
      if (!mayRetreat(side, hero)) {
        return false
      }
      const enemyHero = heroOfSide(enemySide)
      if (!shouldRetreat(battle, { side, hero, enemyHero, definitions })) {
        return false
      }
      emit(APP_FACT_BATTLE_FINISHED, { outcome: BATTLE_OUTCOME_RETREATED, side })
      if (isUnseen()) {
        closeResults()
      }
      return true
    }

    // An unseen battle has no results window to wait for.
    function finishBattle(battleOutcome) {
      emit(APP_FACT_BATTLE_FINISHED, { outcome: battleOutcome })
      if (isUnseen()) {
        closeResults()
      }
    }

    // No stack can get anywhere: the player takes over rather than the turns passing forever,
    // and an unseen battle is lost.
    function endStalemate() {
      if (isUnseen()) {
        finishBattle(BATTLE_OUTCOME_LOST)
      } else {
        emit(APP_FACT_BATTLE_AUTO_COMBAT_CHANGED, { enabled: false })
      }
    }

    // A spell can kill the last stacks of both sides: nobody wins, and the hero is beaten.
    function winnerOutcome() {
      if (!hasLivingStacks(battle, 'attacker')) {
        return BATTLE_OUTCOME_LOST
      }
      return hasLivingStacks(battle, 'defender') ? null : BATTLE_OUTCOME_WON
    }

    function isOver() {
      if (outcome) {
        if (isUnseen()) {
          closeResults()
        }
        return true
      }

      const finished = winnerOutcome()
      if (finished) {
        finishBattle(finished)
        return true
      }

      if ((autoCombat || isUnseen()) && passedTurns >= battle.stacks.length) {
        endStalemate()
        return true
      }
      return false
    }

    function continueBattle() {
      rebirthDeadStacks()
      if (isOver()) {
        return
      }

      if (isTacticsPhase(battle)) {
        playTacticsPhase()
        return
      }

      const shooter = getRoundStartShooter(battle)
      if (shooter) {
        playRoundStartShooter(shooter)
        return
      }

      const stack = getActiveStack(battle)
      drainEnemyHero(stack)
      if (freezesInPanic(stack)) {
        emit(APP_FACT_BATTLE_STACK_FROZE, { stackId: stack.id })
        continueBattle()
        return
      }

      if ((!isPlayers(stack) || autoCombat) && !castForTurnSide() && !retreatsComputer()) {
        playComputerTurn(stack)
      }
    }

    function playRoundStartShooter(shooter) {
      if (controlsShooter(shooter)) {
        return
      }
      if (shooter === CATAPULT) {
        void throwStone(planBattleCatapultShot(battle, catapultRandom))
        return
      }
      void shootArrow(planTowerShot(battle, shooter, towerRandom))
    }

    // The computer, and Auto combat for the player, end the tactics phase without placing a stack.
    function playTacticsPhase() {
      if (getTacticsSide(battle) === playerSide && !autoCombat) {
        return
      }

      emit(APP_FACT_BATTLE_TACTICS_ENDED, {})
      continueBattle()
    }

    function rebirthDeadStacks() {
      for (const stack of getRebirthStacks(battle)) {
        emit(APP_FACT_BATTLE_STACK_REBORN, {
          stackId: stack.id,
          count: rollRebirth(stack, abilityRandom)
        })
      }
    }

    function drainEnemyHero(stack) {
      const enemyHero = heroOfSide(stack.side === 'attacker' ? 'defender' : 'attacker')
      const spellPoints = getManaDrain(battle, stack, enemyHero?.spellPoints)
      if (spellPoints > 0) {
        emit(APP_FACT_BATTLE_SPELL_POINTS_DRAINED, {
          heroId: enemyHero.id,
          stackId: stack.id,
          spellPoints
        })
      }
    }

    function freezesInPanic(stack) {
      if (badMoraleRolledFor === battle) {
        return false
      }

      badMoraleRolledFor = battle
      const chance = getBadMoraleChance(battle, stack.id)
      return chance > 0 && moraleRandom() < chance
    }

    // A healer with nobody to heal has no order to wait for.
    const hasOrders = (stack) => !stack.healing || getHealTargets(battle, stack).length > 0

    // A berserk stack's turn plays itself, whoever's it is, and so does a war machine's the hero
    // doesn't aim.
    const isPlayers = (stack) =>
      Boolean(stack) &&
      !isUnseen() &&
      !isBerserk(stack) &&
      (!stack.warMachine || (stack.aimedByHero && hasOrders(stack))) &&
      fightsFor(stack) === playerSide

    const isPlayersTurn = () =>
      Boolean(battle) &&
      !outcome &&
      !moving &&
      !throwing &&
      !autoCombat &&
      !isTacticsPhase(battle) &&
      !getRoundStartShooter(battle) &&
      isPlayers(getActiveStack(battle))

    // The tactics phase the player's hero places their army in, as the view shows it.
    const isShownTactics = () =>
      Boolean(battle) &&
      !outcome &&
      !autoCombat &&
      isTacticsPhase(battle) &&
      getTacticsSide(battle) === playerSide

    const isPlayersTactics = () => isShownTactics() && !moving && !throwing

    // The player's hero with Ballistics aims the catapult, unless Auto combat plays for them.
    const aimsCatapult = () => playerSide === 'attacker' && canHeroAimCatapult(battle)

    // The defending player's hero with Artillery aims the towers.
    const aimsTowers = () => playerSide === 'defender' && canHeroAimTowers(battle)

    const controlsShooter = (shooter) =>
      !autoCombat && (shooter === CATAPULT ? aimsCatapult() : aimsTowers())

    // The tower or the catapult whose turn the player plays, before every stack's.
    function controlledShooter() {
      if (!battle || outcome || moving || throwing || isTacticsPhase(battle)) {
        return null
      }
      const shooter = getRoundStartShooter(battle)
      return shooter && controlsShooter(shooter) ? shooter : null
    }

    const isCatapultAimTurn = () => controlledShooter() === CATAPULT

    const isShootersTurn = () => Boolean(controlledShooter())

    const isTowersTurn = () => isShootersTurn() && !isCatapultAimTurn()

    function aimTowerAt(targetId) {
      const arrow = planTowerShot(battle, controlledShooter(), towerRandom, targetId)
      if (arrow) {
        void shootArrow(arrow)
      }
    }

    const shooterStackId = (shooter) =>
      shooter === CATAPULT ? getCatapultStack(battle).id : shooter

    function turnStackId() {
      const shooter = controlledShooter()
      return shooter ? shooterStackId(shooter) : getActiveStack(battle)?.id
    }

    const turnStack = () =>
      isCatapultAimTurn() ? getCatapultStack(battle) : getActiveStack(battle)

    function aimCatapultAt(part) {
      const canAim = describeCatapultTargets(battle.walls).some((target) => target.part === part)
      if (canAim) {
        void throwStone(planBattleCatapultShot(battle, catapultRandom, part))
      }
    }

    // The wall changes only once the stone lands on it.
    async function throwStone(shot) {
      const throwingBattle = started
      if (shot.damage > 0) {
        passedTurns = 0
      }
      if (isUnseen()) {
        emit(APP_FACT_BATTLE_CATAPULT_SHOT, shot)
        continueBattle()
        return
      }

      const { result } = describeCatapultShot(battle.walls, shot)
      throwing = { battle, shot }
      emit(APP_FACT_BATTLE_CATAPULT_SHOT, shot)
      await sleep(stepDelayMs * FLIGHT_STEPS)
      throwing = null
      if (started !== throwingBattle) {
        return
      }

      wallHits = [{ ...describeWallPartHex(battle.walls, shot.part), result }]
      showBattle()
      continueBattle()
    }

    function batterWallAt(part) {
      const stack = getActiveStack(battle)
      const canAim = getWallBatteringTargets(battle, stack).some((target) => target.part === part)
      if (canAim) {
        void throwBoulders(stack, planWallBattering(battle, stack, part, catapultRandom))
      }
    }

    // Each boulder is shown in flight over the walls as they were before it landed.
    async function throwBoulders(stack, throws) {
      const throwingBattle = started
      passedTurns = 0
      const before = battle
      let walls = before.walls
      const hits = []
      throwing = { battle: before, shot: { ...throws[0], from: stack.hex } }
      emit(APP_FACT_BATTLE_WALL_BATTERED, { stackId: stack.id, throws })
      for (const shot of throws) {
        throwing = { battle: { ...before, walls }, shot: { ...shot, from: stack.hex } }
        showBattle()
        await sleep(stepDelayMs * FLIGHT_STEPS)
        if (started !== throwingBattle) {
          throwing = null
          return
        }
        const { result } = describeBoulderHit(walls, shot, { name: stack.name })
        hits.push({ ...describeWallPartHex(walls, shot.part), result })
        walls = hitWall(walls, shot)
      }
      throwing = null
      wallHits = hits
      showBattle()
      continueBattle()
    }

    // The target is hit only once the arrow lands on it.
    async function shootArrow(arrow) {
      const shootingBattle = started
      passedTurns = 0
      if (isUnseen()) {
        emit(APP_FACT_BATTLE_TOWER_SHOT, arrow)
        continueBattle()
        return
      }

      throwing = { battle, arrow }
      emit(APP_FACT_BATTLE_TOWER_SHOT, arrow)
      await sleep(stepDelayMs * FLIGHT_STEPS)
      throwing = null
      if (started !== shootingBattle) {
        return
      }

      showBattle()
      continueBattle()
    }

    // The player leads a hero as the attacker, or as the defender when the defender is a hero.
    const isLeadingHerosTurn = () =>
      (isPlayersTurn() || isShootersTurn() || isPlayersTactics()) && Boolean(playerHeroId())

    // A stack a mine kills on the way stops where it fell.
    function walkedUntilStopped(stackId, path) {
      const end = battle?.stacks.find(({ id }) => id === stackId)?.hex
      const stop = end ? path.findIndex((hex) => isSameHex(hex, end)) : -1
      return stop === -1 ? path : path.slice(0, stop + 1)
    }

    function* returnFrames(stack, steps) {
      const end = battle?.stacks.find(({ id }) => id === stack.id)?.hex
      if (steps.length && end && isSameHex(end, stack.hex)) {
        for (const to of steps.slice(0, -1).reverse()) yield to
        yield stack.hex
      }
    }

    async function sleepWhileWalking(ms, walkingBattle) {
      await sleep(ms)
      if (started !== walkingBattle) {
        moving = null
        return false
      }
      return true
    }

    async function walkSteps(steps, walkingBattle) {
      for (const to of steps) {
        const from = moving.hex
        moving.hex = to
        showBattle()
        if (!(await sleepWhileWalking(stepDelayMs * getHexDistance(from, to), walkingBattle))) {
          return false
        }
      }
      return true
    }

    async function playStrikes({ stack, path, fact, detail }, walkingBattle) {
      const { strikes } = detail
      if (!strikes?.length || stepDelayMs <= 0) {
        return true
      }
      if (path.length > 0) {
        moving.battle = moveStack(moving.battle, stack.id, path)
      }
      const { projectileMs } = moving
      const retaliatorId = fact === APP_FACT_BATTLE_STACK_ATTACKED ? detail.targetId : null
      showBusyBattle(strikes, projectileMs)
      let delay = stepDelayMs * STRIKE_IMPACT_FRACTION + projectileMs
      for (const strike of strikes) {
        if (!(await sleepWhileWalking(delay, walkingBattle))) {
          return false
        }
        moving.battle = stepStrike(moving.battle, strike, retaliatorId)
        showBusyBattle()
        delay = stepDelayMs + projectileMs
      }
      return sleepWhileWalking(stepDelayMs * (1.5 - STRIKE_IMPACT_FRACTION), walkingBattle)
    }

    function flightTime(stack, { targetId }) {
      const target = battle.stacks.find(({ id }) => id === targetId)
      const distance = getHexDistance(stack.hex, target.hex)
      return stepDelayMs * (0.65 + distance / 9)
    }

    async function walkThenShow({ stack, path, fact, detail }) {
      const walkingBattle = started
      passedTurns = 0
      if (isUnseen()) {
        emit(fact, detail)
        continueBattle()
        return
      }

      // A shooter may also fight hand to hand. Only a shot has time in flight.
      const projectileMs = fact === APP_FACT_BATTLE_STACK_SHOT ? flightTime(stack, detail) : 0
      moving = { stackId: stack.id, hex: stack.hex, battle, projectileMs }
      emit(fact, detail)
      const steps = walkedUntilStopped(stack.id, path)
      if (!(await walkSteps(steps, walkingBattle))) {
        return
      }
      if (!(await playStrikes({ stack, path, fact, detail }, walkingBattle))) {
        return
      }
      if (!(await walkSteps([...returnFrames(stack, steps)], walkingBattle))) {
        return
      }

      moving = null
      showBattle()
      continueBattle()
    }

    function moveActiveStack(hex) {
      const stack = getActiveStack(battle)
      const path = stack && planStackMove(battle, stack, hex)
      if (!path) {
        return
      }

      void walkThenShow({
        stack,
        path,
        fact: APP_FACT_BATTLE_STACK_MOVED,
        detail: moveDetail(stack.id, path)
      })
    }

    function placeTacticsStack(hex) {
      const stack = getTacticsStack(battle)
      const path = stack && planTacticsMove(battle, stack, hex)
      if (!path?.length) {
        return
      }

      void walkThenShow({
        stack,
        path,
        fact: APP_FACT_BATTLE_STACK_PLACED,
        detail: { stackId: stack.id, path }
      })
    }

    function attackWithActiveStack({ targetId, fromHex }) {
      const stack = getActiveStack(battle)
      const attack =
        stack &&
        planStackAttack(battle, stack, {
          targetId,
          fromHex,
          random,
          luckRandom,
          abilityRandom,
          resistanceRandom
        })
      if (!attack) {
        return
      }

      const { path, strikes } = attack
      void walkThenShow({
        stack,
        path,
        fact: APP_FACT_BATTLE_STACK_ATTACKED,
        detail: attackDetail({ stackId: stack.id, targetId, path, strikes })
      })
    }

    function shootWithActiveStack({ targetId, targetHex }) {
      const stack = getActiveStack(battle)
      const shot =
        stack &&
        planStackShot(battle, stack, { targetId, targetHex, random, luckRandom, abilityRandom })
      if (!shot) {
        return
      }

      void walkThenShow({
        stack,
        path: [],
        fact: APP_FACT_BATTLE_STACK_SHOT,
        detail: shotDetail({ stackId: stack.id, targetId, strikes: shot.strikes })
      })
    }

    function healWithActiveStack({ targetId }) {
      const stack = getActiveStack(battle)
      const heal = stack && planStackHeal(battle, stack, { targetId, random })
      if (heal) {
        void walkThenShow({
          stack,
          path: [],
          fact: APP_FACT_BATTLE_STACK_HEALED,
          detail: { stackId: stack.id, ...heal }
        })
      }
    }

    function castWithActiveStack({ targetId }) {
      const stack = getActiveStack(battle)
      const cast = stack && planStackCast(battle, stack, { targetId, random })
      if (cast) {
        void walkThenShow({
          stack,
          path: [],
          fact: APP_FACT_BATTLE_STACK_CAST,
          detail: { stackId: stack.id, ...cast }
        })
      }
    }

    function summonWith(stack, summon) {
      void walkThenShow({
        stack,
        path: [],
        fact: APP_FACT_BATTLE_DEMONS_SUMMONED,
        detail: { stackId: stack.id, ...summon }
      })
    }

    function summonWithActiveStack({ corpseId }) {
      const stack = getActiveStack(battle)
      const summon = stack && planSummon(battle, stack, corpseId)
      if (summon) {
        summonWith(stack, summon)
      }
    }

    function stackCastOn(current, { spellId, effects, rounds, healing, ...cast }) {
      const spell = definitions.spells?.[spellId]
      return castByStack(current, {
        ...cast,
        spellName: spell?.name ?? spellId,
        castMessage: spell?.lasting?.castMessage,
        healing,
        lasting: spell?.lasting ? { spellId, effects, rounds, ...lastingRule(spell) } : null
      })
    }

    // Where Teleport takes its stack, or where the clone stands: undefined when there is no such
    // place, and nothing to keep for another spell.
    function spellDestination({ hero, spell }, { targetIds }, destination) {
      const target = battle.stacks.find(({ id }) => id === targetIds[0])
      if (spell.teleports) {
        const targeting = battleSpellTargeting({ hero, spell, definitions })
        return destination && canTeleportTo(battle, target, destination, targeting)
          ? destination
          : undefined
      }
      if (spell.clones) {
        return findCloneHex(battle, target) ?? undefined
      }
      return null
    }

    const heroSpellCost = (hero, spell, side = playerSide) =>
      heroCastCost(battle, { hero, spell, side, definitions })

    const canCastNow = (hero, spell, spellId, side = playerSide) =>
      canHeroCast(battle, { hero, spell, spellId, side, definitions })

    // Only the attacker can shake the walls; the defender's book finds no one for it.
    function castEarthquake(hero, spell, spellId) {
      if (!hasWallToShake(battle.walls)) {
        emit(APP_UI_BATTLE_SPELL_AFFECTS_NO_ONE, { noWalls: true })
        return
      }
      if (getTurnSide(battle) !== 'attacker') {
        emit(APP_UI_BATTLE_SPELL_AFFECTS_NO_ONE, {})
        return
      }
      const points = spell.earthquake.points[spellSkillLevel(hero, spell, definitions)]
      const hits = planEarthquake(battle.walls, points, catapultRandom)
      const shaken = battle.walls
      emit(APP_FACT_BATTLE_SPELL_CAST, {
        heroId: hero.id,
        spellId,
        wallHits: hits,
        cost: heroSpellCost(hero, spell)
      })
      wallHits = hits.map((hit) => ({
        ...describeWallPartHex(shaken, hit.part),
        result: describeEarthquakeHit(shaken, hit).result,
        cause: 'earthquake'
      }))
      showBattle()
      continueBattle()
    }

    function requestCast(detail) {
      const hero = castingHero()
      const spell = definitions.spells?.[detail.spellId]
      if (!spell?.earthquake) {
        castSpell(detail)
      } else if (canCastNow(hero, spell, detail.spellId)) {
        castEarthquake(hero, spell, detail.spellId)
      }
    }

    function castSpell(
      { spellId, targetId, hex, destination, sacrificedId },
      { hero, side } = { hero: castingHero(), side: playerSide }
    ) {
      const spell = definitions.spells?.[spellId]
      const cast = { hero, spell, spellId, definitions, random }
      const targets = canCastNow(hero, spell, spellId, side)
        ? chooseHeroSpellTargets(battle, cast, { targetId, hex, sacrificedId })
        : null
      if (targets?.noOne) {
        emit(APP_UI_BATTLE_SPELL_AFFECTS_NO_ONE, {})
        return false
      }
      const goesTo = targets && spellDestination({ hero, spell }, targets, destination)
      if (goesTo === undefined || !targets) {
        return false
      }

      const resistedIds = isResistible(spell)
        ? rollResisted(battle.stacks, targets.targetIds, resistanceRandom)
        : []
      emit(APP_FACT_BATTLE_SPELL_CAST, {
        heroId: hero.id,
        spellId,
        ...heroCastDetail(battle, cast, targets),
        ...(goesTo ? { destination: goesTo } : {}),
        ...(resistedIds.length > 0 ? { resistedIds } : {}),
        cost: heroSpellCost(hero, spell, side)
      })
      continueBattle()
      return true
    }

    // The computer's hero, or the player's under Auto combat, casts before its stack acts.
    function castForTurnSide() {
      const side = getTurnSide(battle)
      if (!side || isTacticsPhase(battle) || (side === playerSide && !autoCombat)) {
        return false
      }
      const hero = heroOfSide(side)
      const aim = planHeroCast(battle, { hero, definitions })
      return Boolean(aim) && castSpell(aim, { hero, side })
    }

    // The fact keeps a lasting spell's effects and rounds, a healing spell's hit points and the
    // damage each stack took, as they were when cast. A bolt saved before area spells has its
    // target's damage rather than hits.
    function castSpellOn(
      current,
      {
        heroId: casterId,
        spellId,
        targetId,
        targetIds,
        damage,
        hits,
        effects,
        effectsByTarget,
        rounds,
        healing,
        healings,
        destination,
        sacrificedId,
        resistedIds = []
      }
    ) {
      const spell = definitions.spells?.[spellId]
      const named = {
        heroName: casterNameOf(casterId),
        spellName: spell?.name ?? spellId,
        resistedIds
      }
      const onStacks = { ...named, targetIds: targetIds ?? [targetId] }
      if (spell?.lasting) {
        return castLastingSpell(current, {
          ...onStacks,
          spellId,
          effects,
          effectsByTarget,
          rounds,
          ...lastingRule(spell)
        })
      }
      if (spell?.teleports) {
        return teleportStack(current, { ...onStacks, destination })
      }
      if (spell?.clones) {
        return cloneStack(current, { ...onStacks, destination, rounds })
      }
      if (spell?.sacrifices) {
        return sacrificeStack(current, { ...onStacks, sacrificedId, healing })
      }
      if (spell?.removesSpells) {
        return castRemovingSpell(current, onStacks)
      }
      if (spell?.heals) {
        return castHealingSpell(current, {
          ...onStacks,
          healing,
          healings,
          removesHarmful: Boolean(spell.heals.removesHarmfulSpells)
        })
      }
      return castDamageSpell(current, {
        ...named,
        hits: hits ?? [{ stackId: targetId, damage }],
        chained: Boolean(spell?.chain)
      })
    }

    return {
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: (event) => {
            heroId = null
            definitions = event.detail.definitions ?? {}
            map = event.detail.map ?? null
            started = null
            battle = null
            autoCombat = false
            outcome = null
            leavingSide = 'attacker'
          }
        },
        {
          type: APP_UI_RESTORE_COMPLETED,
          handler: () => {
            if (battle) {
              continueBattle()
            }
          }
        },
        {
          type: APP_FACT_BATTLE_STARTED,
          hearsReplay: true,
          handler: (event) => {
            started = event.detail
            effectsShown = 0
            // A battle saved before battles named their hero was the only hero's.
            heroId = started.heroId ?? firstHeroIdOf(state.get(), viewingPlayer(state.get()))
            playerSide = sideOfViewingPlayer()
            const hero = heroById(state.get(), heroId)
            defenderBonuses = townDefenderBonusesOf({ started, state, definitions })
            const walls = siegeWallsOf({ started, state, definitions })
            const { layout = null } = battleDefenderOf(started)
            ground = groundOf(started, { walls })
            battle = createBattle({
              // Saved paths depend on which half started in the formation column.
              formationAnchor: started.formationAnchor ?? 'front',
              attacker: heroBattleSide(hero, definitions),
              defender: battleDefenderOf(started).side({
                started,
                state,
                heroArmy: hero?.army,
                definitions
              }),
              walls,
              obstacles: walls || layout ? [] : battlefieldObstaclesOf(started),
              gap: gapOnGround(ground),
              defenderBonuses,
              layout,
              magicBlocked: battleDefenderOf(started).blocksMagic?.({
                started,
                state,
                definitions
              }),
              definitions
            })
            showBattle()
            if (!isReplaying()) {
              continueBattle()
            }
          }
        },
        {
          type: APP_FACT_BATTLE_STACK_MOVED,
          hearsReplay: true,
          handler: (event) => {
            if (!battle) {
              return
            }

            const { stackId, path } = event.detail
            battle = finishAction(moveStack(battle, stackId, path), event.detail)
            showBattle()
          }
        },
        {
          type: APP_FACT_BATTLE_STACK_PLACED,
          hearsReplay: true,
          handler: (event) => {
            if (!battle) {
              return
            }

            const { stackId, path } = event.detail
            battle = placeStack(battle, stackId, path.at(-1))
            showBattle()
          }
        },
        {
          type: APP_FACT_BATTLE_TACTICS_ENDED,
          hearsReplay: true,
          handler: () => {
            if (!battle) {
              return
            }

            battle = endTactics(battle)
            showBattle()
          }
        },
        {
          type: APP_FACT_BATTLE_STACK_ATTACKED,
          hearsReplay: true,
          handler: (event) => {
            if (!battle) {
              return
            }

            battle = attackStack(battle, event.detail)
            showBattle()
          }
        },
        {
          type: APP_FACT_BATTLE_STACK_SHOT,
          hearsReplay: true,
          handler: (event) => {
            if (!battle) {
              return
            }

            battle = shootStack(battle, event.detail)
            showBattle()
          }
        },
        {
          type: APP_FACT_BATTLE_STACK_HEALED,
          hearsReplay: true,
          handler: (event) => {
            if (!battle) {
              return
            }

            battle = healStack(battle, event.detail)
            showBattle()
          }
        },
        {
          type: APP_FACT_BATTLE_STACK_CAST,
          hearsReplay: true,
          handler: (event) => {
            if (!battle) {
              return
            }

            battle = stackCastOn(battle, event.detail)
            showBattle()
          }
        },
        {
          type: APP_FACT_BATTLE_DEMONS_SUMMONED,
          hearsReplay: true,
          handler: (event) => {
            if (!battle) {
              return
            }

            battle = summonDemons(battle, event.detail)
            showBattle()
          }
        },
        {
          type: APP_FACT_BATTLE_SPELL_CAST,
          hearsReplay: true,
          handler: (event) => {
            if (!battle) {
              return
            }

            const cast = event.detail.wallHits
              ? shakeWalls(battle, {
                  heroName: casterNameOf(event.detail.heroId),
                  spellName: definitions.spells?.[event.detail.spellId]?.name,
                  wallHits: event.detail.wallHits
                })
              : castSpellOn(battle, event.detail)
            // The same stack's turn goes on, its morale already rolled for.
            if (badMoraleRolledFor === battle) {
              badMoraleRolledFor = cast
            }
            battle = cast
            showBattle()
          }
        },
        {
          type: APP_FACT_BATTLE_CATAPULT_SHOT,
          hearsReplay: true,
          handler: (event) => {
            if (!battle) {
              return
            }

            battle = shootCatapult(battle, event.detail)
            showBattle()
          }
        },
        {
          type: APP_FACT_BATTLE_WALL_BATTERED,
          hearsReplay: true,
          handler: (event) => {
            if (!battle) {
              return
            }

            battle = batterWalls(battle, event.detail)
            showBattle()
          }
        },
        {
          type: APP_FACT_BATTLE_TOWER_SHOT,
          hearsReplay: true,
          handler: (event) => {
            if (!battle) {
              return
            }

            battle = shootTower(battle, event.detail)
            showBattle()
          }
        },
        {
          type: APP_FACT_BATTLE_TURN_ENDED,
          hearsReplay: true,
          handler: (event) => {
            if (!battle) {
              return
            }

            battle = endTurn(battle, event.detail.stackId)
            showBattle()
          }
        },
        {
          type: APP_FACT_BATTLE_STACK_REBORN,
          hearsReplay: true,
          handler: (event) => {
            if (!battle) {
              return
            }

            battle = rebirthStack(battle, event.detail)
            showBattle()
          }
        },
        {
          type: APP_FACT_BATTLE_SPELL_POINTS_DRAINED,
          hearsReplay: true,
          handler: (event) => {
            if (!battle) {
              return
            }

            battle = drainSpellPoints(battle, event.detail)
            showBattle()
          }
        },
        {
          type: APP_FACT_BATTLE_STACK_FROZE,
          hearsReplay: true,
          handler: (event) => {
            if (!battle) {
              return
            }

            battle = freezeStack(battle, event.detail.stackId)
            showBattle()
          }
        },
        {
          type: APP_FACT_BATTLE_STACK_WAITED,
          hearsReplay: true,
          handler: (event) => {
            if (!battle) {
              return
            }

            battle = waitStack(battle, event.detail.stackId)
            showBattle()
          }
        },
        {
          type: APP_FACT_BATTLE_STACK_DEFENDED,
          hearsReplay: true,
          handler: (event) => {
            if (!battle) {
              return
            }

            battle = defendStack(battle, event.detail.stackId)
            showBattle()
          }
        },
        {
          type: APP_FACT_BATTLE_AUTO_COMBAT_CHANGED,
          hearsReplay: true,
          handler: (event) => {
            if (!battle) {
              return
            }

            autoCombat = event.detail.enabled
            passedTurns = 0
            showBattle()
          }
        },
        {
          type: APP_FACT_BATTLE_FINISHED,
          hearsReplay: true,
          handler: (event) => {
            if (!battle) {
              return
            }

            outcome = event.detail.outcome
            leavingSide = event.detail.side ?? 'attacker'
            autoCombat = false
            showBattle()
          }
        },
        {
          type: APP_FACT_BATTLE_ENDED,
          hearsReplay: true,
          handler: () => {
            started = null
            battle = null
            moving = null
            throwing = null
            autoCombat = false
            outcome = null
          }
        },
        {
          type: APP_COMMAND_BATTLE_STACK_MOVE_REQUESTED,
          handler: (event) => {
            if (isPlayersTactics()) {
              placeTacticsStack(event.detail.hex)
              return
            }
            if (!isPlayersTurn()) {
              return
            }

            moveActiveStack(event.detail.hex)
          }
        },
        {
          type: APP_COMMAND_BATTLE_TACTICS_STACK_SELECT_REQUESTED,
          handler: (event) => {
            if (isPlayersTactics()) {
              battle = selectTacticsStack(battle, event.detail.stackId)
              showBattle()
            }
          }
        },
        {
          type: APP_COMMAND_BATTLE_TACTICS_NEXT_REQUESTED,
          handler: () => {
            if (isPlayersTactics()) {
              battle = selectNextTacticsStack(battle)
              showBattle()
            }
          }
        },
        {
          type: APP_COMMAND_BATTLE_TACTICS_END_REQUESTED,
          handler: () => {
            if (isPlayersTactics()) {
              emit(APP_FACT_BATTLE_TACTICS_ENDED, {})
              continueBattle()
            }
          }
        },
        {
          type: APP_COMMAND_BATTLE_STACK_ATTACK_REQUESTED,
          handler: (event) => {
            if (!isPlayersTurn()) {
              return
            }

            attackWithActiveStack(event.detail)
          }
        },
        {
          type: APP_COMMAND_BATTLE_STACK_SHOOT_REQUESTED,
          handler: (event) => {
            if (isTowersTurn()) {
              aimTowerAt(event.detail.targetId)
              return
            }
            if (!isPlayersTurn()) {
              return
            }

            shootWithActiveStack(event.detail)
          }
        },
        {
          type: APP_COMMAND_BATTLE_STACK_HEAL_REQUESTED,
          handler: (event) => {
            if (isPlayersTurn()) {
              healWithActiveStack(event.detail)
            }
          }
        },
        {
          type: APP_COMMAND_BATTLE_STACK_CAST_REQUESTED,
          handler: (event) => {
            if (isPlayersTurn()) {
              castWithActiveStack(event.detail)
            }
          }
        },
        {
          type: APP_COMMAND_BATTLE_DEMONS_SUMMON_REQUESTED,
          handler: (event) => {
            if (isPlayersTurn()) {
              summonWithActiveStack(event.detail)
            }
          }
        },
        {
          type: APP_COMMAND_BATTLE_SPELL_CAST_REQUESTED,
          handler: (event) => {
            if (isLeadingHerosTurn() && !isTacticsPhase(battle)) {
              requestCast(event.detail)
            }
          }
        },
        {
          type: APP_COMMAND_BATTLE_STACK_WAIT_REQUESTED,
          handler: () => {
            const stackId = (isPlayersTurn() || isShootersTurn()) && turnStackId()
            if (!stackId || hasWaited(battle, stackId)) {
              return
            }

            emit(APP_FACT_BATTLE_STACK_WAITED, { stackId })
            continueBattle()
          }
        },
        {
          type: APP_COMMAND_BATTLE_STACK_DEFEND_REQUESTED,
          handler: () => {
            if (!isPlayersTurn() && !isShootersTurn()) {
              return
            }

            emit(APP_FACT_BATTLE_STACK_DEFENDED, { stackId: turnStackId() })
            continueBattle()
          }
        },
        {
          type: APP_COMMAND_BATTLE_CATAPULT_AIM_REQUESTED,
          handler: (event) => {
            if (isCatapultAimTurn()) {
              aimCatapultAt(event.detail.part)
            }
          }
        },
        {
          type: APP_COMMAND_BATTLE_WALL_BATTERING_REQUESTED,
          handler: (event) => {
            if (isPlayersTurn()) {
              batterWallAt(event.detail.part)
            }
          }
        },
        {
          type: APP_COMMAND_BATTLE_RETREAT_REQUESTED,
          handler: () => {
            if (!isLeadingHerosTurn() || !canRetreat()) {
              return
            }

            finishAs(BATTLE_OUTCOME_RETREATED)
          }
        },
        {
          type: APP_COMMAND_BATTLE_SURRENDER_REQUESTED,
          handler: () => {
            const offer = isLeadingHerosTurn() ? surrenderOffer() : null
            if (!offer?.canAfford) {
              return
            }

            const paid = { GOLD_PILE: offer.price }
            emit(APP_FACT_RESOURCES_SPENT, {
              player: heroOwner(state.get(), playerHeroId()),
              resources: paid
            })
            emit(APP_FACT_RESOURCES_GAINED, { player: offer.owner, resources: paid })
            finishAs(BATTLE_OUTCOME_SURRENDERED)
          }
        },
        {
          type: APP_COMMAND_BATTLE_RESULTS_CLOSE_REQUESTED,
          handler: () => {
            if (outcome) {
              closeResults()
            }
          }
        },
        {
          type: APP_COMMAND_BATTLE_AUTO_COMBAT_REQUESTED,
          handler: () => {
            if (!battle || outcome) {
              return
            }

            emit(APP_FACT_BATTLE_AUTO_COMBAT_CHANGED, { enabled: !autoCombat })
            if (autoCombat && !moving && !throwing) {
              continueBattle()
            }
          }
        }
      ]
    }
  },
  {
    id: 'battle',
    phase: 'domain',
    consumes: [
      APP_FACT_WORLD_READY,
      APP_UI_RESTORE_COMPLETED,
      APP_FACT_BATTLE_STARTED,
      APP_FACT_BATTLE_STACK_MOVED,
      APP_FACT_BATTLE_STACK_PLACED,
      APP_FACT_BATTLE_TACTICS_ENDED,
      APP_FACT_BATTLE_STACK_ATTACKED,
      APP_FACT_BATTLE_STACK_SHOT,
      APP_FACT_BATTLE_STACK_HEALED,
      APP_FACT_BATTLE_STACK_CAST,
      APP_FACT_BATTLE_DEMONS_SUMMONED,
      APP_FACT_BATTLE_STACK_REBORN,
      APP_FACT_BATTLE_TURN_ENDED,
      APP_FACT_BATTLE_STACK_WAITED,
      APP_FACT_BATTLE_STACK_DEFENDED,
      APP_FACT_BATTLE_STACK_FROZE,
      APP_FACT_BATTLE_AUTO_COMBAT_CHANGED,
      APP_FACT_BATTLE_SPELL_CAST,
      APP_FACT_BATTLE_SPELL_POINTS_DRAINED,
      APP_FACT_BATTLE_CATAPULT_SHOT,
      APP_FACT_BATTLE_WALL_BATTERED,
      APP_FACT_BATTLE_TOWER_SHOT,
      APP_FACT_BATTLE_FINISHED,
      APP_FACT_BATTLE_ENDED,
      APP_COMMAND_BATTLE_SPELL_CAST_REQUESTED,
      APP_COMMAND_BATTLE_STACK_MOVE_REQUESTED,
      APP_COMMAND_BATTLE_TACTICS_STACK_SELECT_REQUESTED,
      APP_COMMAND_BATTLE_TACTICS_NEXT_REQUESTED,
      APP_COMMAND_BATTLE_TACTICS_END_REQUESTED,
      APP_COMMAND_BATTLE_STACK_ATTACK_REQUESTED,
      APP_COMMAND_BATTLE_STACK_SHOOT_REQUESTED,
      APP_COMMAND_BATTLE_STACK_HEAL_REQUESTED,
      APP_COMMAND_BATTLE_STACK_CAST_REQUESTED,
      APP_COMMAND_BATTLE_DEMONS_SUMMON_REQUESTED,
      APP_COMMAND_BATTLE_STACK_WAIT_REQUESTED,
      APP_COMMAND_BATTLE_STACK_DEFEND_REQUESTED,
      APP_COMMAND_BATTLE_AUTO_COMBAT_REQUESTED,
      APP_COMMAND_BATTLE_CATAPULT_AIM_REQUESTED,
      APP_COMMAND_BATTLE_WALL_BATTERING_REQUESTED,
      APP_COMMAND_BATTLE_RETREAT_REQUESTED,
      APP_COMMAND_BATTLE_SURRENDER_REQUESTED,
      APP_COMMAND_BATTLE_RESULTS_CLOSE_REQUESTED
    ],
    produces: [
      APP_UI_BATTLE_UPDATED,
      APP_FACT_BATTLE_STACK_MOVED,
      APP_FACT_BATTLE_STACK_PLACED,
      APP_FACT_BATTLE_TACTICS_ENDED,
      APP_FACT_BATTLE_STACK_ATTACKED,
      APP_FACT_BATTLE_STACK_SHOT,
      APP_FACT_BATTLE_STACK_HEALED,
      APP_FACT_BATTLE_STACK_CAST,
      APP_FACT_BATTLE_DEMONS_SUMMONED,
      APP_FACT_BATTLE_STACK_REBORN,
      APP_FACT_BATTLE_TURN_ENDED,
      APP_FACT_BATTLE_STACK_WAITED,
      APP_FACT_BATTLE_STACK_DEFENDED,
      APP_FACT_BATTLE_STACK_FROZE,
      APP_FACT_BATTLE_AUTO_COMBAT_CHANGED,
      APP_FACT_BATTLE_SPELL_CAST,
      APP_FACT_BATTLE_SPELL_POINTS_DRAINED,
      APP_FACT_BATTLE_CATAPULT_SHOT,
      APP_FACT_BATTLE_WALL_BATTERED,
      APP_FACT_BATTLE_TOWER_SHOT,
      APP_FACT_BATTLE_FINISHED,
      APP_FACT_BATTLE_ENDED,
      APP_FACT_RESOURCES_SPENT,
      APP_FACT_RESOURCES_GAINED,
      ...battleDefenderEvents,
      APP_FACT_HERO_ARMY_CHANGED,
      APP_FACT_HERO_ARTIFACTS_CHANGED,
      APP_FACT_HERO_WENT_TO_TAVERN,
      APP_COMMAND_HERO_EXPERIENCE_GAIN_REQUESTED,
      APP_UI_BATTLE_SPELL_AFFECTS_NO_ONE
    ]
  }
)
