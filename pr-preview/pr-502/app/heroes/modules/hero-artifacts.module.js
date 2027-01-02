import {
  putBackHeldArtifacts,
  putHeldArtifactOn,
  scrollBackpackOf,
  sendAllArtifacts,
  swapAllArtifacts,
  takeArtifactFrom
} from '../../../game/heroes/artifact-exchange.js'
import {
  artifactDefinition,
  equippedForGoodAt,
  isWarMachine,
  putBackHeldArtifact,
  putHeldArtifact,
  scrollBackpack,
  spellScrollPickUpMessage,
  takeArtifact,
  tooLargeForBackpack
} from '../../../game/heroes/artifacts.js'
import {
  assembleCombination,
  combinationQuestionAt,
  combinationToAssemble,
  disassembleCombination
} from '../../../game/heroes/combination-artifacts.js'
import { wearBestArtifacts } from '../../../game/heroes/computer-artifacts.js'
import { heroById } from '../../../game/heroes/state/hero-details.js'
import {
  heroOwner,
  isAboard,
  selectedHeroIdOf,
  viewingPlayer
} from '../../../game/state/queries.js'
import {
  APP_FACT_WORLD_READY,
  APP_UI_INTERACTION_MODAL_CONFIRMED,
  APP_UI_NOTICE_OPENED
} from '../../events.js'
import { defineModule } from '../../modules/shared/module-runtime.js'
import {
  APP_COMMAND_HERO_ARTIFACT_COMBINATION_REQUESTED,
  APP_COMMAND_HERO_ARTIFACT_PUT_BACK_REQUESTED,
  APP_COMMAND_HERO_ARTIFACT_PUT_REQUESTED,
  APP_COMMAND_HERO_ARTIFACT_TAKE_REQUESTED,
  APP_COMMAND_HERO_BACKPACK_SCROLL_REQUESTED,
  APP_COMMAND_HERO_BEST_ARTIFACTS_WEAR_REQUESTED,
  APP_COMMAND_HEROES_ARTIFACT_PUT_BACK_REQUESTED,
  APP_COMMAND_HEROES_ARTIFACT_PUT_REQUESTED,
  APP_COMMAND_HEROES_ARTIFACT_TAKE_REQUESTED,
  APP_COMMAND_HEROES_ARTIFACTS_SEND_REQUESTED,
  APP_COMMAND_HEROES_ARTIFACTS_SWAP_REQUESTED,
  APP_COMMAND_HEROES_BACKPACK_SCROLL_REQUESTED,
  APP_FACT_ARTIFACT_PICKED_UP,
  APP_FACT_BLACK_MARKET_ARTIFACT_BOUGHT,
  APP_FACT_HERO_ARTIFACTS_CAPTURED,
  APP_FACT_HERO_ARTIFACTS_CHANGED,
  APP_FACT_QUEST_COMPLETED,
  APP_FACT_TREASURE_CHEST_OPENED
} from '../events.js'
import { noticesWithPictures } from '../presentation/notice-windows.js'

const SIDES = ['left', 'right']
const CAPTURED_MESSAGE = 'You have captured an enemy artifact!'
const COMBINATION_SUBJECT = 'hero.artifactCombination'
const MUST_BE_EQUIPPED = (name) => `The ${name} must be equipped.`
const TOO_LARGE_FOR_BACKPACK = (name) =>
  `Alas, your backpack cannot hold something as large as a ${name}.`

const QUESTIONS = Object.freeze({
  assemble: (name) =>
    `You possess all of the components needed to assemble the ${name}.  Do you wish to assemble this artifact?`,
  disassemble: () => 'Do you wish to disassemble this artifact?'
})

export const registerHeroArtifactsModule = defineModule(
  ({ emit, state }) => {
    let definitions = {}

    const selectedHeroId = () => selectedHeroIdOf(state.get(), viewingPlayer(state.get()))

    function rearrange(rearrangeArtifacts, heroId = selectedHeroId()) {
      const hero = heroById(state.get(), heroId)
      const artifacts = hero && rearrangeArtifacts(hero.artifacts)
      if (artifacts) {
        emit(APP_FACT_HERO_ARTIFACTS_CHANGED, { heroId, artifacts })
      }
      return Boolean(artifacts)
    }

    // The question names the combination to assemble, or the place of the one to take apart.
    function ask(heroId, question) {
      const artifact = artifactDefinition(question.artifact, definitions) ?? {}
      emit(APP_UI_NOTICE_OPENED, {
        title: null,
        message: artifact.description ?? '',
        details: [QUESTIONS[question.action](artifact.name)],
        rewards: [{ label: artifact.name, caption: [artifact.name], isArtifact: true }],
        isQuestion: true,
        subject: { kind: COMBINATION_SUBJECT, heroId, question }
      })
    }

    // Asked when an artifact goes on a worn slot and with it every part of a combination is worn.
    function offerToAssemble(heroId, artifactId) {
      const artifacts = heroById(state.get(), heroId)?.artifacts
      const combination = artifacts && combinationToAssemble(artifacts, artifactId, definitions)
      if (combination) {
        ask(heroId, { action: 'assemble', artifact: combination })
      }
    }

    function tellScrollFound(heroId, artifactId) {
      const spell = artifactDefinition(artifactId, definitions)?.scrollSpell
      const isViewingPlayers = heroOwner(state.get(), heroId) === viewingPlayer(state.get())
      if (!spell || !isViewingPlayers) {
        return
      }
      const name = definitions.spells?.[spell]?.name ?? spell
      emit(APP_UI_NOTICE_OPENED, {
        title: null,
        message: spellScrollPickUpMessage(name),
        rewards: [{ label: name, caption: [name], isSpellScroll: true }]
      })
    }

    function offerAfterPickUp({ heroId, artifact }) {
      const backpack = heroById(state.get(), heroId)?.artifacts?.backpack ?? []
      if (artifact && backpack.at(-1) !== artifact) {
        offerToAssemble(heroId, artifact)
      }
    }

    // The player is told what their hero captured and asked about each combination it completes,
    // after the message; another player's hero assembles them straight away.
    function tellCaptured({ heroId, artifacts: captured }) {
      const isViewingPlayers = heroOwner(state.get(), heroId) === viewingPlayer(state.get())
      if (isViewingPlayers) {
        showCaptured(captured)
      }
      assembleOrAsk(heroId, captured)
    }

    function assembleOrAsk(heroId, gained) {
      const isViewingPlayers = heroOwner(state.get(), heroId) === viewingPlayer(state.get())
      for (const combination of combinationsCompletedBy(heroId, gained)) {
        if (isViewingPlayers) {
          ask(heroId, { action: 'assemble', artifact: combination })
        } else {
          rearrange((artifacts) => assembleCombination(artifacts, combination, definitions), heroId)
        }
      }
    }

    function wearBest(heroId) {
      const hero = heroById(state.get(), heroId)
      const best =
        hero && wearBestArtifacts(hero, { definitions, aboard: isAboard(state.get(), heroId) })
      if (best) {
        emit(APP_FACT_HERO_ARTIFACTS_CHANGED, { heroId, artifacts: best.artifacts })
        assembleOrAsk(heroId, best.putOn)
      }
    }

    function tellQuestArtifacts({ heroId, reward }) {
      const gained = reward?.artifacts ?? []
      if (gained.length === 0) {
        return
      }
      for (const artifactId of gained) {
        tellScrollFound(heroId, artifactId)
      }
      const justPacked = heroById(state.get(), heroId).artifacts.backpack.slice(-gained.length)
      assembleOrAsk(
        heroId,
        gained.filter((artifactId) => !justPacked.includes(artifactId))
      )
    }

    function showCaptured(captured) {
      const pictures = captured.map((artifactId) => {
        const name = artifactDefinition(artifactId, definitions)?.name ?? artifactId
        return { label: name, caption: [name], isArtifact: true }
      })
      for (const notice of noticesWithPictures(CAPTURED_MESSAGE, pictures)) {
        emit(APP_UI_NOTICE_OPENED, notice)
      }
    }

    function combinationsCompletedBy(heroId, gained) {
      const artifacts = heroById(state.get(), heroId)?.artifacts
      const combinations = new Set(
        gained.map((artifactId) => combinationToAssemble(artifacts, artifactId, definitions))
      )
      return [...combinations].filter(Boolean)
    }

    const nameOf = (artifactId) => artifactDefinition(artifactId, definitions)?.name ?? artifactId

    function refusedToTake(artifacts, place) {
      const artifactId = equippedForGoodAt(artifacts, place, definitions)
      if (artifactId) {
        const name = nameOf(artifactId)
        emit(APP_UI_NOTICE_OPENED, {
          title: null,
          message: MUST_BE_EQUIPPED(name),
          rewards: [{ label: name, caption: [name], isArtifact: true }]
        })
      }
      return Boolean(artifactId)
    }

    function refusedToPut(artifacts, place) {
      const artifactId = tooLargeForBackpack(artifacts, place, definitions)
      if (artifactId) {
        emit(APP_UI_NOTICE_OPENED, {
          title: null,
          message: TOO_LARGE_FOR_BACKPACK(nameOf(artifactId))
        })
      }
      return Boolean(artifactId)
    }

    const exchangedArtifacts = (heroIds, side) => heroById(state.get(), heroIds?.[side])?.artifacts

    const heldInExchange = (heroIds) =>
      SIDES.map((side) => exchangedArtifacts(heroIds, side)).find((artifacts) => artifacts?.held)

    // Alone on the hero screen, a war machine has no other place to go, so it isn't picked up.
    function takeFromSelectedHero(place) {
      const artifacts = heroById(state.get(), selectedHeroId())?.artifacts
      if (refusedToTake(artifacts, place)) {
        return
      }
      if (!isWarMachine(artifacts?.worn?.[place.slot], definitions)) {
        rearrange((each) => takeArtifact(each, place, definitions))
      }
    }

    function putOnSelectedHero(place) {
      const heroId = selectedHeroId()
      const held = heroById(state.get(), heroId)?.artifacts?.held
      if (refusedToPut(heroById(state.get(), heroId)?.artifacts, place)) {
        return
      }
      const isPut = rearrange((artifacts) => putHeldArtifact(artifacts, place, definitions), heroId)
      if (isPut && place.slot) {
        offerToAssemble(heroId, held)
      }
    }

    function answer({ heroId, question }) {
      rearrange(
        (artifacts) =>
          question.action === 'assemble'
            ? assembleCombination(artifacts, question.artifact, definitions)
            : disassembleCombination(artifacts, question.place, definitions),
        heroId
      )
    }

    function askAbout({ heroId, place }) {
      const artifacts = heroById(state.get(), heroId)?.artifacts
      const question = combinationQuestionAt(artifacts, place, definitions)
      if (question) {
        ask(heroId, { ...question, place })
      }
    }

    function exchange(heroIds, exchangeArtifacts) {
      const heroes = SIDES.map((side) => heroById(state.get(), heroIds?.[side]))
      if (heroes.some((hero) => !hero) || heroes[0].id === heroes[1].id) {
        return false
      }

      const artifacts = { left: heroes[0].artifacts, right: heroes[1].artifacts }
      const changed = exchangeArtifacts(artifacts)
      if (!changed) {
        return false
      }
      SIDES.forEach((side, index) => {
        if (changed[side] !== artifacts[side]) {
          emit(APP_FACT_HERO_ARTIFACTS_CHANGED, {
            heroId: heroes[index].id,
            artifacts: changed[side]
          })
        }
      })
      return true
    }

    return {
      subscriptions: [
        {
          type: APP_FACT_WORLD_READY,
          handler: (event) => {
            definitions = event.detail.definitions
          }
        },
        {
          type: APP_COMMAND_HERO_ARTIFACT_TAKE_REQUESTED,
          handler: ({ detail: { place } }) => takeFromSelectedHero(place)
        },
        {
          type: APP_COMMAND_HERO_ARTIFACT_PUT_REQUESTED,
          handler: ({ detail: { place } }) => putOnSelectedHero(place)
        },
        {
          type: APP_COMMAND_HERO_ARTIFACT_COMBINATION_REQUESTED,
          handler: ({ detail }) => askAbout(detail)
        },
        {
          type: APP_FACT_ARTIFACT_PICKED_UP,
          handler: ({ detail }) => {
            tellScrollFound(detail.heroId, detail.artifact)
            offerAfterPickUp(detail)
          }
        },
        {
          type: APP_FACT_QUEST_COMPLETED,
          handler: ({ detail }) => tellQuestArtifacts(detail)
        },
        {
          type: APP_FACT_TREASURE_CHEST_OPENED,
          handler: ({ detail }) => offerAfterPickUp(detail)
        },
        {
          type: APP_FACT_BLACK_MARKET_ARTIFACT_BOUGHT,
          handler: ({ detail }) => offerAfterPickUp(detail)
        },
        {
          type: APP_FACT_HERO_ARTIFACTS_CAPTURED,
          handler: ({ detail }) => tellCaptured(detail)
        },
        {
          type: APP_UI_INTERACTION_MODAL_CONFIRMED,
          handler: ({ detail: { choice, subject } }) => {
            if (subject?.kind === COMBINATION_SUBJECT && choice === 'yes') {
              answer(subject)
            }
          }
        },
        {
          type: APP_COMMAND_HERO_ARTIFACT_PUT_BACK_REQUESTED,
          handler: () => rearrange((artifacts) => putBackHeldArtifact(artifacts, definitions))
        },
        {
          type: APP_COMMAND_HERO_BACKPACK_SCROLL_REQUESTED,
          handler: ({ detail: { heroId, direction } }) =>
            rearrange((artifacts) => scrollBackpack(artifacts, direction), heroId)
        },
        {
          type: APP_COMMAND_HERO_BEST_ARTIFACTS_WEAR_REQUESTED,
          handler: ({ detail: { heroId } }) => wearBest(heroId)
        },
        {
          type: APP_COMMAND_HEROES_ARTIFACT_TAKE_REQUESTED,
          handler: ({ detail: { heroIds, side, place } }) => {
            if (!refusedToTake(exchangedArtifacts(heroIds, side), place)) {
              exchange(heroIds, (artifacts) =>
                takeArtifactFrom(artifacts, side, place, definitions)
              )
            }
          }
        },
        {
          type: APP_COMMAND_HEROES_ARTIFACT_PUT_REQUESTED,
          handler: ({ detail: { heroIds, side, place } }) => {
            const held = heldInExchange(heroIds)?.held
            if (refusedToPut(heldInExchange(heroIds), place)) {
              return
            }
            const isPut = exchange(heroIds, (artifacts) =>
              putHeldArtifactOn(artifacts, side, place, definitions)
            )
            if (isPut && place.slot) {
              offerToAssemble(heroIds[side], held)
            }
          }
        },
        {
          type: APP_COMMAND_HEROES_ARTIFACT_PUT_BACK_REQUESTED,
          handler: ({ detail: { heroIds } }) =>
            exchange(heroIds, (artifacts) => putBackHeldArtifacts(artifacts, definitions))
        },
        {
          type: APP_COMMAND_HEROES_BACKPACK_SCROLL_REQUESTED,
          handler: ({ detail: { heroIds, side, direction } }) =>
            exchange(heroIds, (artifacts) => scrollBackpackOf(artifacts, side, direction))
        },
        {
          type: APP_COMMAND_HEROES_ARTIFACTS_SEND_REQUESTED,
          handler: ({ detail: { heroIds, fromSide } }) =>
            exchange(heroIds, (artifacts) => sendAllArtifacts(artifacts, fromSide, definitions))
        },
        {
          type: APP_COMMAND_HEROES_ARTIFACTS_SWAP_REQUESTED,
          handler: ({ detail: { heroIds } }) => exchange(heroIds, swapAllArtifacts)
        }
      ]
    }
  },
  {
    id: 'hero-artifacts',
    phase: 'domain',
    consumes: [
      APP_FACT_QUEST_COMPLETED,
      APP_FACT_WORLD_READY,
      APP_FACT_ARTIFACT_PICKED_UP,
      APP_FACT_BLACK_MARKET_ARTIFACT_BOUGHT,
      APP_FACT_TREASURE_CHEST_OPENED,
      APP_FACT_HERO_ARTIFACTS_CAPTURED,
      APP_UI_INTERACTION_MODAL_CONFIRMED,
      APP_COMMAND_HERO_ARTIFACT_COMBINATION_REQUESTED,
      APP_COMMAND_HERO_ARTIFACT_TAKE_REQUESTED,
      APP_COMMAND_HERO_ARTIFACT_PUT_REQUESTED,
      APP_COMMAND_HERO_ARTIFACT_PUT_BACK_REQUESTED,
      APP_COMMAND_HERO_BACKPACK_SCROLL_REQUESTED,
      APP_COMMAND_HERO_BEST_ARTIFACTS_WEAR_REQUESTED,
      APP_COMMAND_HEROES_ARTIFACT_TAKE_REQUESTED,
      APP_COMMAND_HEROES_ARTIFACT_PUT_REQUESTED,
      APP_COMMAND_HEROES_ARTIFACT_PUT_BACK_REQUESTED,
      APP_COMMAND_HEROES_BACKPACK_SCROLL_REQUESTED,
      APP_COMMAND_HEROES_ARTIFACTS_SEND_REQUESTED,
      APP_COMMAND_HEROES_ARTIFACTS_SWAP_REQUESTED
    ],
    produces: [APP_FACT_HERO_ARTIFACTS_CHANGED, APP_UI_NOTICE_OPENED]
  }
)
