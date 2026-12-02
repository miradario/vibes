const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');

// Carga src/activities/myBookings.ts con sus dependencias puras (studentAgenda, filters).
const load = (file, deps = {}) => {
  const module = { exports: {} };
  const source = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText;
  new Function('require', 'module', 'exports', source)(name => deps[name] ?? {}, module, module.exports);
  return module.exports;
};
const agenda = load('src/learning/studentAgenda.ts');
const filters = load('src/learning/filters.ts');
const b = load('src/activities/myBookings.ts', { '../learning/studentAgenda': agenda, '../learning/filters': filters });

const TZ = 'America/Argentina/Buenos_Aires';
const row = (id, startsAt, extra = {}) => ({ id, kind: 'class', title: id, startsAt, endsAt: new Date(Date.parse(startsAt) + 3600000).toISOString(), timezone: TZ, status: 'confirmed', target: { route: 'LearningActivity', id }, ...extra });
const NOW = Date.parse('2026-11-30T15:00:00-03:00'); // lunes 30/11, 15:00 BA

test('legacy agenda and studio bookings map to classes with place, address and detail route', () => {
  const data = {
    profiles: [{ id: 'p', kind: 'place', name: 'Estudio Prana' }],
    activities: [{ id: 'a', title: 'Yoga Vinyasa', status: 'published', timezone: TZ, location: 'Del Carmen 520, Cañuelas', place_id: 'p', image_url: 'img' }],
    enrollments: [{ id: 'e', activity_id: 'a', status: 'confirmed' }],
    sessions: [{ id: 's', activity_id: 'a', starts_at: '2026-11-30T18:00:00-03:00', ends_at: '2026-11-30T19:00:00-03:00' }],
  };
  const [legacy, request] = b.bookingsFromAgenda(data, [{ id: 'r', source_id: 'clase_9', title: 'Danza', status: 'pending_confirmation', starts_at: ['2026-12-02T19:00:00-03:00'] }]);
  assert.equal(legacy.place, 'Estudio Prana');
  assert.equal(legacy.address, 'Del Carmen 520, Cañuelas');
  assert.deepEqual({ ...legacy.target }, { route: 'LearningActivity', id: 'a' });
  assert.equal(b.bookingDetail(legacy), 'Estudio Prana · Cañuelas');
  assert.equal(request.status, 'pending');
  assert.equal(request.target.route, 'ExternalCatalogDetail');
  const studio = b.bookingsFromStudio({ bookings: [{ id: 'k', session_id: 's', title: 'Yoga', starts_at: '2026-12-01T09:00:00-03:00', ends_at: '2026-12-01T10:00:00-03:00', status: 'waitlist' }], sessions: data.sessions, activities: [{ ...data.activities[0], organizer_name: 'Prana' }] }, data);
  assert.equal(studio[0].status, 'waitlist');
  assert.deepEqual(b.bookingTags(studio[0]).map(tag => tag.label), ['Clase', 'Lista de espera']);
});

test('session detail splits lead and place; place may wrap two lines in the row', () => {
  const session = row('s', '2026-12-05T19:00:00-03:00', {
    kind: 'session',
    facilitatorName: 'Ana Ruiz',
    place: 'Consultorio Zen · Espacio Holístico Integral de Terapias Complementarias',
    address: 'Av. Hipólito Yrigoyen 1234, San Vicente',
  });
  const parts = b.bookingDetailParts(session);
  assert.equal(parts.lead, 'Ana Ruiz');
  assert.equal(parts.place, 'Consultorio Zen · Espacio Holístico Integral de Terapias Complementarias · San Vicente');
  assert.equal(b.bookingDetail(session), 'Ana Ruiz · Consultorio Zen · Espacio Holístico Integral de Terapias Complementarias · San Vicente');
  const history = b.bookingDetailParts(session, true);
  assert.equal(history.lead, 'Sáb 5 dic · Ana Ruiz');
  assert.equal(history.place, 'Consultorio Zen · Espacio Holístico Integral de Terapias Complementarias');
  const header = fs.readFileSync('components/activities/ActivitiesHeader.tsx', 'utf8');
  assert.match(header, /componentSize\.displayTitleMin/);
  const rowSrc = fs.readFileSync('components/activities/BookingRow.tsx', 'utf8');
  assert.match(rowSrc, /parts\.place \? <Text style=\{styles.detailLine\} numberOfLines=\{2\}/);
  const sizes = fs.readFileSync('src/theme/tokens/sizes.ts', 'utf8');
  assert.match(sizes, /displayTitleMin: 28/);
});


test('tags follow the P4 legend: cancelled neutral, pago pendiente warning, te toca confirmar info', () => {
  assert.deepEqual(b.bookingTags(row('x', '2026-12-01T09:00:00-03:00', { status: 'cancelled' })).map(tag => [tag.label, tag.tone]), [['Clase', 'info'], ['Cancelada', 'neutral']]);
  assert.deepEqual(b.bookingTags(row('y', '2026-12-01T09:00:00-03:00', { kind: 'session', action: 'pay' })).map(tag => [tag.label, tag.tone]), [['Sesión', 'info'], ['Pago pendiente', 'warning']]);
  assert.deepEqual(b.bookingTags(row('z', '2026-12-01T09:00:00-03:00', { kind: 'session', action: 'confirm' })).map(tag => tag.label), ['Sesión', 'Te toca confirmar']);
});

test('upcoming, banner and menu subtitle', () => {
  const list = [row('past', '2026-11-29T10:00:00-03:00'), row('next', '2026-11-30T18:00:00-03:00'), row('c', '2026-12-01T09:00:00-03:00', { status: 'cancelled' }), row('s', '2026-12-01T19:30:00-03:00', { kind: 'session', action: 'confirm' })];
  assert.deepEqual(b.activeUpcoming(list, NOW).map(item => item.id), ['next', 's']);
  assert.deepEqual(b.upcomingBookings(list, NOW).map(item => item.id), ['next', 'c', 's']);
  assert.equal(b.actionBannerText(list, NOW), 'Tenés 1 sesión para confirmar.');
  assert.equal(b.mineMenuSubtitle(list, true, NOW), '2 próximas · 1 para confirmar');
  assert.equal(b.mineMenuSubtitle([], false, NOW), 'Todavía no tenés reservas');
  assert.equal(b.actionBannerText([row('p', '2026-12-01T19:30:00-03:00', { kind: 'session', action: 'pay' })], NOW), 'Tenés 1 sesión pendiente de pago.');
  assert.equal(b.defaultActivitiesView(true), 'mine');
  assert.equal(b.defaultActivitiesView(false), 'explore');
});

test('dates in Buenos Aires: groups, next-up labels and calendar grid', () => {
  const next = row('next', '2026-11-30T18:00:00-03:00');
  assert.equal(b.relativeStart(next, NOW), 'En 3 h');
  assert.equal(b.nextUpWhen(next, NOW), 'Hoy · 18:00 a 19:00');
  assert.equal(b.durationLabel(next), '60 min');
  assert.equal(b.groupTitle('2026-12-01', '2026-11-30'), 'Martes 1 de diciembre');
  assert.equal(b.groupTitle('2026-12-02', '2026-11-30', '2026-12-01'), 'Miércoles 2');
  assert.equal(b.groupTitle('2026-11-30', '2026-11-30'), 'Hoy · lunes 30');
  assert.equal(b.groupTitle('2026-12-01', '2026-11-30', '2026-11-30', false), 'Martes 1');
  assert.equal(b.dayKey('2026-12-01T01:30:00Z'), '2026-11-30');
  const grid = b.monthGrid('2026-12');
  assert.equal(grid[0][0], '2026-11-30');
  assert.equal(grid.at(-1)[6], '2027-01-03');
  assert.equal(grid.length, 5);
  assert.equal(b.weekTitle('2026-12-03'), '30 nov – 6 dic');
  assert.equal(b.weekTitle('2026-12-24'), '21 – 27 dic');
  assert.equal(b.weekRangeText('2026-12-24'), 'entre el 21 y el 27 de diciembre');
  assert.equal(b.monthTitle('2026-12'), 'Diciembre 2026');
  assert.equal(b.monthShortTitle('2026-09'), 'Sep 2026');
  assert.deepEqual(b.dayDots([row('c', '2026-12-05T08:00:00-03:00', { status: 'cancelled' }), row('b', '2026-12-05T09:00:00-03:00', { kind: 'session', action: 'confirm' }), row('a', '2026-12-05T10:00:00-03:00')]), ['class', 'session', 'action', 'cancelled']);
  assert.equal(b.shortDayLabel('2026-11-21'), 'Sáb 21 nov');
  // Anteriores: más reciente primero, aunque el input venga en otro orden (P4.3).
  const now = Date.parse('2026-11-30T16:00:00-03:00');
  const previous = b.pastBookings([
    row('o1', '2026-11-21T10:00:00-03:00'),
    row('o2', '2026-11-18T19:30:00-03:00'),
  ], now);
  assert.deepEqual(previous.map((item) => item.id), ['o1', 'o2']);
});

test('NextUpCard shows facilitator photo or initial, and the facilitator name under the date', () => {
  const src = fs.readFileSync('components/activities/BookingRow.tsx', 'utf8');
  const next = src.slice(src.indexOf('export function NextUpCard'), src.indexOf('export function ActionBanner'));
  assert.match(next, /booking\.kind === "session"/);
  assert.match(next, /<ThumbImage uri=\{booking\.facilitatorPhotoUrl\}/);
  assert.match(next, /<InitialThumb name=\{booking\.facilitatorName/);
  assert.match(next, /bookingDetailParts\(booking\)\.lead/);
  assert.match(next, /numberOfLines=\{1\}>\{lead\}/);
  assert.match(next, /<ThumbImage uri=\{booking\.imageUrl\}/);
  assert.doesNotMatch(next, /calendar-outline/);
  assert.doesNotMatch(next, />Cómo llegar</);
  assert.match(next, /accessibilityLabel=\{`Cómo llegar a \$\{location\}`\}/);
  assert.match(next, /location-outline/);
  assert.match(src, /textDecorationLine: "underline"/);
  assert.match(src, /directionsLabel[\s\S]*colors\.text\.secondary/);
  assert.match(src, /nextCard:[\s\S]*borderColor: ds\.colors\.border\.default/);
  assert.doesNotMatch(src, /nextCard:[\s\S]*border\.selected/);
  assert.match(next, /colors\.icon\.muted/);
  assert.doesNotMatch(next, /icon\.accent/);
  assert.match(src, /relative:[\s\S]*colors\.text\.accent/);
  assert.match(src, /minHeight: ds\.touchTarget/);
  assert.match(next, /opacity\.pressed/);
  assert.match(next, /buttonStyle\("secondary", "sm"\)/);
  assert.equal((next.match(/Ver detalle/g) || []).length, 2);
});
