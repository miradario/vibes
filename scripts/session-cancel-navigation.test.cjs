const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');

function fixture(fails = false) {
  const slots = [], navigations = [];
  let cursor = 0;
  const react = {
    createElement: (type, props, ...children) => ({ type, props: { ...props, children } }),
    useRef: value => { const i = cursor++; return slots[i] ??= { current: value }; },
    useState: value => { const i = cursor++; if (!(i in slots)) slots[i] = value; return [slots[i], next => { slots[i] = next; }]; },
    useEffect() {},
  };
  react.default = react;
  const tokens = new Proxy({}, { get: () => new Proxy({}, { get: () => 0 }) });
  const mutation = { isPending: false, mutateAsync: async () => { if (fails) throw new Error('failed'); } };
  const imports = {
    react,
    'react-native': { StyleSheet: { create: x => x }, View: 'View' },
    '@react-navigation/native': { useNavigation: () => ({ navigate: (...args) => navigations.push(args) }) },
    'react-native-safe-area-context': { useSafeAreaInsets: () => ({ bottom: 0 }) },
    '../components/AnimatedSheetModal': { default: 'Sheet' },
    '../components/Avatar': { default: 'Avatar' },
    '../components/Typography': { Text: 'Text' },
    '../components/learning/LearningUI': { Button: 'Button', ui: {} },
    '../components/ui/surfaceStyles': { cardStyles: {}, bannerStyles: {} },
    '../src/theme/tokens': tokens,
    '../src/sessions/sessions': {
      sessionAwaiting: () => null, sessionPayment: () => ({ kind: 'free' }), canCancelSession: () => true,
      isCheckoutProcessing: () => false, whatsappLink: () => null, sessionWhen: () => '',
      switchablePaymentMethods: () => [], sessionStatusLabel: () => '',
    },
    '../src/sessions/sessionsQueries': {
      useSessionMutation: () => mutation, useSessionCheckout: () => ({}),
      useOrganizerContact: () => ({}), useOrganizerProfilePhoto: () => ({}), useCheckoutProcessing: () => ({}),
    },
  };
  const api = {};
  const source = fs.readFileSync('screens/SessionDetail.tsx', 'utf8') + '\nexport { SessionBody };';
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.React } }).outputText;
  new Function('require', 'exports', code)(name => imports[name] ?? {}, api);
  function render() {
    cursor = 0;
    return api.SessionBody({ session: { id: 'b1', title: 'Yoga', organizer_name: 'Ana' }, readOnly: false, fromReservations: true });
  }
  function nodes(tree) { return tree && typeof tree === 'object' ? [tree, ...(tree.props?.children ?? []).flat(Infinity).flatMap(nodes)] : []; }
  const button = (tree, label) => nodes(tree).find(n => n.type === 'Button' && n.props.label === label);
  const sheet = tree => nodes(tree).find(n => n.type === 'Sheet');
  return { render, button, sheet, navigations };
}

for (const fails of [false, true]) test(`session cancellation waits for sheet dismissal (failure=${fails})`, async () => {
  const f = fixture(fails);
  f.button(f.render(), 'Cancelar sesión').props.onPress();
  let tree = f.render();
  assert.equal(f.sheet(tree).props.visible, true);
  f.button(tree, 'Confirmar cancelación').props.onPress();
  await new Promise(resolve => setImmediate(resolve));
  tree = f.render();
  assert.equal(f.sheet(tree).props.visible, false);
  assert.equal(f.navigations.length, 0, 'must not open another modal while confirmation still owns the native overlay');
  f.sheet(tree).props.onClosed?.();
  assert.equal(f.navigations.length, fails ? 0 : 1);
  f.sheet(tree).props.onClosed?.();
  assert.equal(f.navigations.length, fails ? 0 : 1, 'dismissal is consumed once');
});
