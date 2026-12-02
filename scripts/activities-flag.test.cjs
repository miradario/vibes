const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');

// Renders screens/Activities.tsx with stubbed components and hooks (no React runtime).
function loadActivities() {
  const React = {
    createElement: (type, props, ...children) => ({ type, props: { ...props, children } }),
    useState: (init) => [typeof init === 'function' ? init() : init, () => {}],
    useEffect: (fn) => { fn(); },
  };
  React.default = React;
  const tokens = new Proxy({}, { get: () => new Proxy(() => 0, { get: () => 0, apply: () => 0 }) });
  const imports = {
    react: React,
    '@react-navigation/native': { useNavigation: () => ({ navigate: () => {}, setParams: () => {} }) },
    '../components/Icon': { default: 'Icon' },
    'react-native': { View: 'View', TouchableOpacity: 'Button', StyleSheet: { create: (x) => x } },
    '../src/i18n': { useI18n: () => ({ locale: 'es' }) },
    '../src/theme/vibesTheme': { vibesTheme: { colors: {}, fonts: {} } },
    '../src/theme/tokens': tokens,
    '../components/ScreenContainer': { default: 'Screen' },
    '../components/Typography': { Text: 'Text' },
    './Events': { default: 'Events' },
    './Learning': { LearningExplore: 'Classes', LearningCreateAction: 'CreateClass' },
    './ClassesHub': { default: 'ClassesHub' },
    '../src/featureFlags/activities': { teacherManagementInApp: false },
  };
  const module = { exports: {} };
  const source = ts.transpileModule(fs.readFileSync('screens/Activities.tsx', 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React },
  }).outputText;
  new Function('require', 'module', 'exports', source)((name) => {
    if (!(name in imports)) throw new Error(`unmocked import ${name}`);
    return imports[name];
  }, module, module.exports);
  return module.exports;
}
function nodes(tree) {
  if (!tree || typeof tree !== 'object') return [];
  if (Array.isArray(tree)) return tree.flatMap(nodes);
  return [tree, ...nodes(tree.props.children)];
}

test('events and classes render independent screens without a shared selector', () => {
  const activities = loadActivities();
  let tree = nodes(activities.default({}));
  assert.ok(tree.some((node) => node.type === 'Events'));
  assert.equal(tree.filter((node) => node.props.accessibilityRole === 'tab').length, 0);
  tree = nodes(activities.default({ section: 'classes' }));
  assert.ok(tree.some((node) => node.type === 'Classes'));
  assert.ok(!tree.some((node) => node.type === 'Events'));
  const app = fs.readFileSync('App.tsx', 'utf8');
  assert.match(app, /activities\.visible \? \([\s\S]*?name="ClassesTab" component=\{ClassesTab\}/);
});

test('P4: ClassesTab is ClassesHub (title as Mis actividades / Explorar selector)', () => {
  assert.equal(loadActivities().ClassesTab().type, 'ClassesHub');
  const hub = fs.readFileSync('screens/ClassesHub.tsx', 'utf8');
  // Explorar: Clases / Sesiones selector from the flags (none with a single flag), P4.4 / P4.13.
  assert.match(hub, /activitiesSwitcherOptions\(flags\.kinds\)/);
  assert.match(hub, /<LearningExplore embedded hideMineLink range=\{range\} switcher=\{switcher\} \/>/);
  assert.match(hub, /<ProfessionalsExplore switcher=\{switcher\} \/>/);
  // `section: "mine"` (Home, checkout return, SessionDetail back) opens Mis actividades and clears the param.
  assert.match(hub, /opensReservations\(params\)/);
  assert.match(hub, /setView\("mine"\)/);
  assert.match(hub, /setParams\(\{ section: undefined, sessionId: undefined \}\)/);
  assert.match(hub, /params\?\.sessionId/);
  assert.match(hub, /setSheetId\(sessionId\)/);
  // Sessions open the P4.15 bottom sheet; classes keep their detail screens.
  assert.match(hub, /booking\.kind === "session"\s*\? setSheetId\(booking\.target\.id\)/);
  assert.match(hub, /<SessionSheet /);
  assert.match(hub, /RefreshControl/);
  assert.match(hub, /flags\.clases && teacherManagementInApp \? <LearningCreateAction \/>/);
});

test('P4 Explorar hides Lugares, path cards and Mis clases; Crear clase stays in the header', () => {
  const hub = fs.readFileSync('screens/ClassesHub.tsx', 'utf8');
  assert.match(hub, /flags\.clases && teacherManagementInApp \? <LearningCreateAction \/>/);
  const src = fs.readFileSync('screens/Learning.tsx', 'utf8');
  assert.match(src, /pathFilter = p4 \? \[\] : communities/);
  const start = src.indexOf('{p4 ? <>');
  const split = src.indexOf('</> : <>', start);
  assert.ok(start >= 0 && split > start);
  const p4Block = src.slice(start, split);
  const classic = src.slice(split, src.indexOf('export function LearningProfileDetail'));
  assert.doesNotMatch(p4Block, /DiscoverPathCards/);
  assert.doesNotMatch(p4Block, /Mis clases/);
  assert.doesNotMatch(p4Block, /Lugares para practicar/);
  assert.doesNotMatch(p4Block, /ActiveCommunityFilters/);
  assert.match(classic, /DiscoverPathCards/);
  assert.match(classic, /Mis clases/);
  assert.match(classic, /Lugares para practicar/);
});


test('Mis actividades, history and session detail routes', () => {
  const reservations = fs.readFileSync('components/activities/MyReservations.tsx', 'utf8');
  assert.match(reservations, /label: "Ver historial"/);
  assert.doesNotMatch(reservations, /LearningMine/);
  assert.doesNotMatch(reservations, /LearningLegacyMine/);
  const history = fs.readFileSync('screens/MyBookingsHistory.tsx', 'utf8');
  assert.match(history, /readOnly: true/);
  const header = fs.readFileSync('components/ui/SectionHeader.tsx', 'utf8');
  assert.match(header, /action\?: SectionHeaderAction/);
  assert.match(header, /buttonLabel\("sm", "action"\)/);
  const app = fs.readFileSync('App.tsx', 'utf8');
  for (const route of ['MyBookingsHistory', 'SessionDetail', 'SessionHistory', 'ClassHistory', 'ClassBookingDetail', 'ProfessionalDetail', 'LearningMine', 'LearningLegacyMine']) {
    assert.match(app, new RegExp(`name="${route}"`));
  }
  const detail = fs.readFileSync('screens/ClassBookingDetail.tsx', 'utf8');
  assert.match(detail, /Cancelar reserva/);
  assert.match(detail, /studioCanCancel/);
  const sessionDetail = fs.readFileSync('screens/SessionDetail.tsx', 'utf8');
  assert.match(sessionDetail, /const readOnly = params\?\.readOnly === true/);
  assert.match(sessionDetail, /beforeRemove/);
  const sheet = fs.readFileSync('components/sessions/SessionSheet.tsx', 'utf8');
  for (const copy of ['Pagar', 'Escribir por WhatsApp', 'Cancelar sesión', 'Confirmar sesión', 'Rechazar', 'Pago']) assert.ok(sheet.includes(copy), copy);
  assert.match(sheet, /useSessionCheckout/);
  assert.match(sheet, /action: "accept"/);
  assert.match(sheet, /action: "decline"/);
  assert.match(sheet, /respondSupported/);
});

test('ThumbImage is the preloaded placeholder for Explorar and NextUp thumbs; chevron shares the title fontSize', () => {
  const thumb = fs.readFileSync('components/ui/ThumbImage.tsx', 'utf8');
  assert.match(thumb, /VIBES_LOGO/);
  assert.match(thumb, /bg\.subtle/);
  assert.match(thumb, /LOGO_SIDE = "58%"/);
  assert.match(thumb, /sheetInOpacityDuration/);
  assert.match(thumb, /bg\.avatarInitials/);
  assert.match(thumb, /textStyles\.heading/);
  assert.match(thumb, /onError/);
  assert.doesNotMatch(thumb, /onLoadStart=/);
  const photo = fs.readFileSync('components/learning/LearningUI.tsx', 'utf8');
  assert.match(photo, /<ThumbImage uri=\{url\}/);
  assert.doesNotMatch(photo, /image-outline/);
  const prof = fs.readFileSync('components/sessions/ProfessionalsExplore.tsx', 'utf8');
  assert.match(prof, /<ThumbImage /);
  const header = fs.readFileSync('components/activities/ActivitiesHeader.tsx', 'utf8');
  assert.match(header, /styles\.mark, \{ height: fontSize \}/);
  assert.match(header, /includeFontPadding: false/);
});
