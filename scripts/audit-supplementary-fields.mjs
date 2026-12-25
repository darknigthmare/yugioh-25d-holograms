import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { loadNativeAuditInputs } from './native-field-audit-inputs.mjs';
import { distinctFieldRuns, countFieldScenarios } from './field-atlas-evidence.mjs';
import { auditFieldReplacement } from './audit-field-replacement.mjs';
import {
  createNativeFieldScenarioRunner, perform, endTurn, enterBattle,
  hasCode, requireChain, json
} from './native-field-audit-harness.mjs';
import * as toolkit from '../src/core/native/NativeCardCatalogue.js';
import { supplementaryFields, supplementaryChecks } from '../src/ui/FieldSpellAtlas.js';

const CHESS = 24056179, CARNATION = 101403056, FOREST = 101403059, SHRINE = 101403062, AUTUMN = 101403071;
const BLUE = 89631139, GIRL = 38033121, DARK = 46986414, HOLE = 53129443, MST = 5318639;
const REINDSURM = 101403027, AMURUSA = 101403024, LUVIAN = 101403025;
const MALUTH = 101403010, ANN = 101403011, ILLUSION = 101403078;
const WOLF = 87871125, FOXY = 94620082, JACK = 56003780, BLASTER = 53804307, SHELL = 33365932;
const SPRING = 60600821, SUMMER = 97254001;

// Independent of the archived illustration snapshot. Each branch exercises
// the supplied Lua scripts through real prompts, including non-TCG cards.
export async function inspectSupplementaryFields(inputs, core) {
  const { scenarios, run } = createNativeFieldScenarioRunner(inputs, core);
  const fields = supplementaryFields(inputs.resources, toolkit);
  const branch = (field, label, exercise) => {
    const description = supplementaryChecks[field]?.[label];
    assert.ok(description, 'This case must have its own entry in the Field guide');
    return run('supplement-' + field + '-' + label, [field], description, session => {
      const { C } = session;
      const { HAND:H, DECK:D, GRAVE:G, MZONE:M, SZONE:S, EXTRA:X, REMOVED:B } = C.OcgLocation;
      const add = (...rows) => rows.forEach(([code, location = H, controller = 0, slot = 0]) =>
        session.add(code, controller, location, slot));
      const play = (code = field, choices = {}) => perform(session, 'activate', code, choices);
      const activate = (choices = {}) => {
        session.baseDecks().start();
        const idle = play(field, choices);
        requireChain(session, field);
        assert.equal(session.card(0, S, 5).code, field);
        return idle;
      };
      const inZone = (code, location, controller = 0) =>
        assert.ok(hasCode(session, controller, location, code), 'Expected ' + code + ' in ' + controller + '/' + location);
      const offered = (prompt, expected) => assert.equal(prompt.activates.some(item => item.code === field), expected);
      const turn = choices => endTurn(session, choices);
      const events = type => session.messages.filter(message => message.type === C.OcgMessageType[type]);
      add([field]);
      exercise({ session, C, H, D, G, M, S, X, B, add, play, activate, inZone, offered, turn, events });
    });
  };

  await branch(CHESS, 'continuous',
    ({ session, C, G, S, add, activate, play, offered }) => {
      add([BLUE,G],[DARK,G]);
      offered(activate(), true);
      offered(play(CHESS, { codes:[BLUE] }), false);
      const card = session.card(0, S, 0);
      assert.equal(card.code, BLUE);
      assert.equal(card.type, C.OcgType.SPELL | C.OcgType.CONTINUOUS);
      assert.ok(card.position & C.OcgPosition.FACEUP);
    });
  await branch(CHESS, 'opponent',
    ({ G, S, add, activate, play, offered, turn, inZone }) => {
      add([BLUE,G,1]);
      offered(activate(), false);
      offered(turn(), true);
      play();
      inZone(BLUE, S, 1);
    });
  await branch(CHESS, 'promotion',
    ({ M, G, add, activate, turn, inZone }) => {
      add([GIRL,M]);
      activate();
      turn({ chainCodes:[CHESS] });
      inZone(GIRL, G);
      inZone(DARK, M);
    });

  await branch(CARNATION, 'dragon',
    ({ G, H, D, add, activate, play, inZone, offered }) => {
      add([BLUE],[BLUE],[REINDSURM,D],[REINDSURM,D],[LUVIAN,D]);
      offered(activate(), true);
      offered(play(), false);
      inZone(BLUE, G);
      inZone(REINDSURM, H);
      inZone(LUVIAN, D);
    });
  await branch(CARNATION, 'same-name',
    ({ D, add, activate, offered }) => {
      add([AMURUSA],[AMURUSA,D],[REINDSURM,D]);
      offered(activate(), false);
    });
  await branch(CARNATION, 'disrupted',
    ({ G, D, add, activate, play, inZone }) => {
      add([MST],[AMURUSA],[LUVIAN,D]);
      activate();
      play(CARNATION, { chainCodes:[MST], codes:[AMURUSA, CARNATION] });
      inZone(MST, G);
      inZone(CARNATION, G);
      inZone(AMURUSA, G);
      inZone(LUVIAN, D);
    });

  await branch(FOREST, 'search',
    ({ H, D, add, activate, inZone, offered }) => {
      add([MALUTH,D],[FOREST]);
      offered(activate(), false);
      inZone(MALUTH, H);
    });
  await branch(FOREST, 'protection',
    ({ G, M, add, activate, play, inZone }) => {
      add([HOLE],[MALUTH,M],[BLUE,M,0,1],[ANN,M,1]);
      activate();
      play(HOLE, { yes:false });
      inZone(MALUTH, M);
      inZone(BLUE, G);
      inZone(ANN, G, 1);
    });
  await branch(FOREST, 'trap',
    ({ session, C, S, G, add, activate, turn }) => {
      add([ILLUSION,G]);
      activate();
      turn({ chainCodes:[FOREST] });
      const card = session.card(0, S, 0);
      assert.equal(card.code, ILLUSION);
      assert.ok(card.position & C.OcgPosition.FACEDOWN);
    });

  await branch(SHRINE, 'draw',
    ({ H, add, activate, play, session, events, offered }) => {
      add([FOXY],[JACK],[BLUE]);
      activate();
      offered(play(SHRINE, { codes:[FOXY, JACK] }), false);
      assert.equal(session.location(0,H).length, 3);
      assert.equal(events('DRAW').length, 1);
      assert.equal(events('DRAW')[0].drawn.length, 2);
    });
  await branch(SHRINE, 'link',
    ({ session, M, G, X, add, activate, inZone }) => {
      add([WOLF,M],[WOLF,X]);
      activate();
      perform(session, 'special', WOLF, { yes:false });
      inZone(WOLF, M);
      inZone(WOLF, G);
      assert.equal(session.location(0, X).length, 0);
    });
  await branch(SHRINE, 'fire',
    ({ G, M, H, add, activate, turn, play, inZone, session }) => {
      add([JACK,M],[BLASTER,H,1],[SHELL,H,1]);
      activate();
      turn();
      play(BLASTER, { codes:[SHELL,JACK] });
      requireChain(session, BLASTER);
      inZone(BLASTER, G, 1);
      inZone(SHELL, G, 1);
      inZone(JACK, M);
    });

  await branch(AUTUMN, 'seasons',
    ({ session, S, H, add, activate, play, offered }) => {
      add([DARK,H,1],[BLUE,H,1],[GIRL,H,1]);
      offered(activate(), true);
      offered(play(), false);
      assert.deepEqual(Object.values(session.card(0,S,5).counters), [3]);
    });
  await branch(AUTUMN, 'transfer',
    ({ session, S, D, H, G, add, activate, play, turn, inZone }) => {
      add([BLUE,H,1],[DARK,H,1],[SPRING,D]);
      activate();
      play();
      turn();
      turn();
      enterBattle(session, { chainCodes:[AUTUMN] });
      inZone(AUTUMN, G);
      assert.equal(session.card(0,S,5).code, SPRING);
      assert.deepEqual(Object.values(session.card(0,S,5).counters), [2]);
    });
  await branch(AUTUMN, 'substitution',
    ({ S, B, G, add, activate, play, inZone }) => {
      add([MST],[SUMMER]);
      activate();
      play(SUMMER);
      inZone(AUTUMN, G);
      play(MST, { codes:[SUMMER] });
      inZone(AUTUMN, B);
      inZone(SUMMER, S);
    });

  const replacement = await auditFieldReplacement(inputs, core, fields);
  const passed = scenarios.filter(row => row.status === 'passed');
  const distinct = distinctFieldRuns(passed);
  const counts = countFieldScenarios(fields.map(f => f.cardId), distinct);
  const ok = distinct.length === scenarios.length && replacement.passed === fields.length
    && fields.every(f => counts.get(+f.cardId) === f.scenarioCount);
  return { ok, total:fields.length, passed:passed.length, distinct:distinct.length,
    catalogue:Object.fromEntries(counts), replacement, scenarios };
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const inputs = await loadNativeAuditInputs();
  const core = await inputs.coreModule.default({ ...inputs.initializer, sync:true });
  const result = await inspectSupplementaryFields(inputs, core);
  console.log(json(result));
  if (!result.ok) process.exitCode = 1;
}
