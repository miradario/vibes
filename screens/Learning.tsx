import { isVisibleClassTeacher } from "../src/learning/visibleTeachers";
import LearningSchedule from "../components/learning/LearningSchedule";
import { LearningHero, LearningTeacherRow, LearningPlaceBlock, LearningAbout, LearningPriceCard, LearningInviteButton } from "../components/learning/LearningDetailParts";
import LearningDateRange from "../components/learning/LearningDateRange";
import { learningLocality, matchesLearningDateRange, weeklyRangeMatches } from "../src/learning/filters";
import { WEEKDAYS } from "../src/learning/reservations";
import { LearningActionDock } from "../components/learning/LearningActionDock";
import ActiveCommunityFilters from "../components/ActiveCommunityFilters";
import { useCommunityFilter } from "../src/hooks/useCommunityFilter";
import { matchesCommunities } from "../src/lib/communities";
import DiscoverPathCards from "../components/DiscoverPathCards";
import EventInviteSheet from "../components/EventInviteSheet";
import ClassLocationMap from "../components/learning/ClassLocationMap";
import { ClassReservationEntry } from "../components/learning/ClassReservationPanel";
import { useReservationRequests } from "../src/learning/reservationQueries";
import { reservationDateLabel } from "../src/learning/reservations";
import {ExternalClassCard, ExternalPlaceCard} from "../components/learning/ExternalCatalog";
import {externalClasses, unimportedCatalogClasses, externalPlaces, matchesExternalClass, matchesExternalPlace} from "../src/learning/externalCatalog";
import React, { useEffect, useState } from "react";
import { Alert, View, TouchableOpacity, ScrollView, StyleSheet } from "react-native";
import { useNavigation, useRoute } from "@react-navigation/native";
import { Text, TextInput } from "../components/Typography";
import Icon from "../components/Icon";
import { CardRowSkeleton, SkeletonGroup } from "../components/ui/Skeleton";
import AnimatedSheetModal from "../components/AnimatedSheetModal";
import { useLearningData, useLearningRoster } from "../src/learning/queries";
import {
  formatSession,
  matchesActivity,
  modalityLabels,
  priceLabel,
  sessionsFor,
  statusLabels,
  wallDate,
  zonedDateToISO,
  learningError,
} from "../src/learning/utils";
import type {
  ActivityInput,
  LearningActivity,
  LearningData,
  LearningProfile,
  Modality,
} from "../src/learning/types";
import {
  ActivityCard,
  Button,
  Chips,
  Empty,
  Field,
  ImageField,
  LearningGate,
  Link,
  modalityOptions,
  Page,
  Photo,
  ProfileCard,
  ui,
  useLearningAction,
} from "../components/learning/LearningUI";
import { chipHitSlop, chipStyles } from "../components/ui/chipStyles";
import * as ds from "../src/theme/tokens";
import { teacherManagementInApp } from "../src/featureFlags/activities";
import SectionHeader from "../components/ui/SectionHeader";
import { exploreStyles } from "../components/activities/exploreStyles";
import type { ExternalClass } from "../src/learning/externalCatalog";
const useNav = () => useNavigation<any>();
const useId = () => (useRoute().params as { id?: string } | undefined)?.id;

export function LearningCreateAction() {
  const nav = useNav();
  const { data, isLoading, isError, refetch } = useLearningData();
  return <TouchableOpacity accessibilityRole="button" accessibilityLabel="Crear clase" accessibilityState={{busy:isLoading}} onPress={() => {
    if (isLoading) return;
    if (isError || !data) {
      Alert.alert("No pudimos comprobar tus permisos", "Volvé a intentar cargar la información.", [{text:"Cerrar",style:"cancel"},{text:"Reintentar",onPress:()=>{void refetch();}}]);
      return;
    }
    if (!data.access.can_create && !data.access.managed_ids.length) {
      Alert.alert("Crear clase", "Tu cuenta todavía no está habilitada como responsable de clases. Necesitás esa habilitación para crear y publicar una clase.");
      return;
    }
    nav.navigate(data.access.managed_ids.length ? "LearningActivityEditor" : "LearningProfileEditor", data.access.managed_ids.length ? undefined : { continueToClass: true });
  }} style={explore.iconButton}><Icon name="add" size={ds.iconSize.lg} color={ds.colors.text.primary} /></TouchableOpacity>;
}

/** Cantidad de clases en "Esta semana" antes de "Ver todo" (Figma P4.4: 4 cards). */
const WEEK_PREVIEW = 4;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Lista de Explorar › Clases en Actividades (P4.4): "Esta semana" (clases con un encuentro en los
 * próximos 7 días, por fecha; 4 y "Ver todo") y "Más clases" (el resto y el catálogo externo).
 * Con un rango de fechas activo, "Resultados" sin recorte.
 */
function P4ClassList({ activities, external, data, filtered, expanded, onExpand, onOpen, onOpenExternal }: {
  activities: LearningActivity[];
  external: ExternalClass[];
  data: LearningData;
  filtered: boolean;
  expanded: boolean;
  onExpand: () => void;
  onOpen: (id: string) => void;
  onOpenExternal: (id: string) => void;
}) {
  const now = Date.now();
  const nextStart = (activity: LearningActivity) => sessionsFor(data, activity.id).map(item => Date.parse(item.starts_at)).filter(time => time > now).sort((a, b) => a - b)[0] ?? Infinity;
  const sorted = [...activities].sort((a, b) => nextStart(a) - nextStart(b));
  const card = (activity: LearningActivity) => <ActivityCard key={activity.id} activity={activity} compact data={data} onPress={() => onOpen(activity.id)} />;
  const externalCards = external.map(item => <ExternalClassCard key={item.id} item={item} onPress={() => onOpenExternal(item.id)} />);
  if (filtered) {
    if (!sorted.length && !external.length) return null;
    return <View style={explore.p4Section}><SectionHeader title="Resultados" />{sorted.map(card)}{externalCards}</View>;
  }
  const week = sorted.filter(activity => nextStart(activity) - now <= WEEK_MS);
  const later = sorted.filter(activity => nextStart(activity) - now > WEEK_MS);
  const shownWeek = expanded ? week : week.slice(0, WEEK_PREVIEW);
  const hasMore = !expanded && (week.length > WEEK_PREVIEW || later.length + external.length > 0);
  return (
    <>
      {week.length ? (
        <View style={explore.p4Section}>
          <SectionHeader title="Esta semana" action={hasMore ? { label: "Ver todo", onPress: onExpand, accessibilityLabel: "Ver todas las clases" } : undefined} />
          {shownWeek.map(card)}
        </View>
      ) : null}
      {(expanded || !week.length) && later.length + external.length ? (
        <View style={explore.p4Section}>
          <SectionHeader title="Más clases" />
          {later.map(card)}
          {externalCards}
        </View>
      ) : null}
    </>
  );
}

export function LearningExplore({ embedded = false, range, hideMineLink = false, switcher }: {
  embedded?: boolean;
  /**
   * Actividades P4.4: selector Clases / Sesiones. Con `switcher` Explorar usa el layout del
   * Prototipo 4: búsqueda + Filtros, selector y prácticas; "Esta semana · Ver todo" y "Más clases".
   * Mis clases y Lugares no se muestran (las reservas viven en Mis reservas).
   */
  switcher?: React.ReactNode;
  /** Rango de fechas inicial (Actividades P4: "Buscar actividades para ese día" / "de esta semana"). */
  range?: { from: string; to: string } | null;
  /** En Actividades, Mis reservas vive en el menú del título: sin el link "Mi agenda y reservas". */
  hideMineLink?: boolean;
}) {
  const [communities, setCommunities] = useCommunityFilter();
  const requests = useReservationRequests();
  const nav = useNav(),
    q = useLearningData();
  const [tab, setTab] = useState("activity"),
    [query, setQuery] = useState(""),
    [specialty, setSpecialty] = useState(""),
    [modality, setModality] = useState(""),
    [location, setLocation] = useState(""),
    [date, setDate] = useState(""),
    [dateTo, setDateTo] = useState(""),
    [filters, setFilters] = useState(false),
    [allWeek, setAllWeek] = useState(false);
  const p4 = switcher !== undefined;
  useEffect(() => {
    if (!range) return;
    setTab("activity");
    setDate(range.from);
    setDateTo(range.to);
  }, [range]);
  return (
    <Page title="Clases y espacios" embedded={embedded}>
      <LearningGate query={q}>
        {(data) => {
          const personalClassIds = new Set([...data.enrollments.filter(enrollment=>enrollment.status === "confirmed").map(enrollment=>enrollment.activity_id), ...(requests.data ?? []).filter(request=>request.status === "pending_confirmation").map(request=>request.source_id)]);
          const visibleTeacherIds = new Set(data.profiles.filter(profile => profile.kind === "teacher" && isVisibleClassTeacher(profile.name)).map(profile => profile.id));
          const availableClasses = data.activities.filter(activity => activity.teacher_ids.some(id => visibleTeacherIds.has(id)) && activity.status === "published" && (matchesCommunities({specialties:data.profiles.filter(profile=>activity.teacher_ids.includes(profile.id)).flatMap(profile=>profile.specialties)}, communities) || personalClassIds.has(activity.id)) && sessionsFor(data, activity.id).some(session => Date.parse(session.ends_at) > Date.now()));
          const availableExternalClasses = unimportedCatalogClasses(data.activities).filter(item => isVisibleClassTeacher(item.docente?.nombre)).filter(item => matchesCommunities(item, communities) || personalClassIds.has(item.id)).filter(item => item.horarios_semanales.some(slot => Boolean(slot.hora_inicio)) || Boolean(item.proxima_fecha_confirmada));
          const teacherIds = new Set(availableClasses.flatMap(activity => activity.teacher_ids));
          const specs = Array.from(new Set([
            ...data.profiles.filter(profile => teacherIds.has(profile.id)).flatMap(profile => profile.specialties),
            ...availableExternalClasses.map(item => item.categoria),
          ])).sort();
          const availableModalities = modalityOptions.filter(option => availableClasses.some(activity => activity.modality === option.value || activity.modality === "mixed") || availableExternalClasses.some(item => option.value === "in_person" ? /presencial/i.test(item.modalidad) : option.value === "online" ? /online|distancia/i.test(item.modalidad) : /presencial/i.test(item.modalidad) && /online|distancia/i.test(item.modalidad)));
          const activityLocality = (activity: LearningActivity) => {
            const reference = externalClasses.find(item => item.id === activity.catalog_source_id);
            const place = reference && externalPlaces.find(item => item.id === reference.lugar_id);
            return place?.ubicacion.barrio || place?.ubicacion.ciudad || learningLocality(activity.location);
          };
          const availableLocations = Array.from(new Set([
            ...availableClasses.map(activityLocality),
            ...availableExternalClasses.map(item => { const place = externalPlaces.find(place => place.id === item.lugar_id); return place?.ubicacion.barrio || place?.ubicacion.ciudad || ""; }),
          ].filter(Boolean))).sort();
          const activities = availableClasses.filter((a) =>
            sessionsFor(data, a.id).length > 0 && matchesActivity(a, data, {
              query,
              specialty,
              modality,
              location: "",
              date: "",
            }) && (!location || activityLocality(a) === location) && matchesLearningDateRange(sessionsFor(data, a.id).map(session => wallDate(session.starts_at, a.timezone)), date, dateTo)
          );
          const listedExternalClasses = availableExternalClasses.filter(item =>
            (item.horarios_semanales.some(slot => Boolean(slot.hora_inicio)) || Boolean(item.proxima_fecha_confirmada)) &&
            matchesExternalClass(item, {query,specialty,location,modality,date:""}) && (
              item.proxima_fecha_confirmada ? matchesLearningDateRange([item.proxima_fecha_confirmada], date, dateTo) : weeklyRangeMatches(item.horarios_semanales.map(slot => WEEKDAYS.indexOf(slot.dia)), date, dateTo, wallDate(new Date().toISOString(), "America/Argentina/Buenos_Aires").slice(0,10))
            ));
          const listedExternalPlaces = externalPlaces.filter(item => availableExternalClasses.some(activity => activity.lugar_id === item.id) || availableClasses.some(activity => externalClasses.find(reference => reference.id === activity.catalog_source_id)?.lugar_id === item.id)).filter(item => matchesCommunities(item, communities) && matchesExternalPlace(item,query,specialty));
          const enrolledIds = new Set(data.enrollments.filter(enrollment => enrollment.status === "confirmed").map(enrollment => enrollment.activity_id));
          const myClasses = activities.filter(activity => enrolledIds.has(activity.id));
          const requestedIds = new Set((requests.data ?? []).filter(request => request.status === "pending_confirmation" && request.starts_at.some(iso => Date.parse(iso) > Date.now())).map(request => request.source_id));
          const myRequestedClasses = listedExternalClasses.filter(item => requestedIds.has(item.id));
          const myRequestedActivities = activities.filter(activity => requestedIds.has(activity.id) && !enrolledIds.has(activity.id));
          const otherClasses = activities.filter(activity => !enrolledIds.has(activity.id) && !requestedIds.has(activity.id));
          const profiles = data.profiles.filter(
            (p) =>
              matchesCommunities(p, communities) &&
              p.kind === tab &&
              (p.kind === "teacher" ? visibleTeacherIds.has(p.id) : availableClasses.some(activity => activity.place_id === p.id)) &&
              p.published &&
              `${p.name} ${p.description} ${p.specialties.join(" ")}`
                .toLocaleLowerCase()
                .includes(query.trim().toLocaleLowerCase()) &&
              (!specialty || p.specialties.includes(specialty)) &&
              (!modality ||
                p.modality === modality ||
                p.modality === "mixed") &&
              p.location
                .toLocaleLowerCase()
                .includes(location.trim().toLocaleLowerCase()) &&
              (!(date || dateTo) ||
                activities.some((a) =>
                  p.kind === "teacher"
                    ? a.teacher_ids.includes(p.id)
                    : a.place_id === p.id
                ))
          );
          return (
            <>
              <ActiveCommunityFilters selected={communities} onRemove={value=>setCommunities(previous=>previous.filter(item=>item!==value))} onClear={()=>setCommunities([])} />
              {!embedded && teacherManagementInApp && <View style={explore.toolbar}><LearningCreateAction /></View>}
              {p4 ? <>
                <View style={exploreStyles.searchRow}>
                  <View style={exploreStyles.field}>
                    <Icon name="search" size={ds.iconSize.md} color={ds.colors.text.secondary} />
                    <TextInput accessibilityLabel="Buscar clases" placeholder="¿Qué te gustaría practicar?" placeholderTextColor={ds.colors.text.secondary} value={query} onChangeText={setQuery} style={exploreStyles.input} returnKeyType="search" />
                    {!!query && <TouchableOpacity accessibilityRole="button" accessibilityLabel="Limpiar búsqueda" onPress={() => setQuery("")} style={exploreStyles.clear}><Icon name="close" size={ds.iconSize.md} color={ds.colors.text.secondary} /></TouchableOpacity>}
                  </View>
                  <TouchableOpacity accessibilityRole="button" accessibilityLabel="Filtrar clases" activeOpacity={ds.opacity.pressed} onPress={() => setFilters(true)} style={exploreStyles.filter}><Icon name="options-outline" size={ds.iconSize.lg} color={ds.colors.icon.default} /></TouchableOpacity>
                </View>
                <View style={exploreStyles.filters}>
                  {switcher}
                  <Chips value={specialty} onChange={setSpecialty} options={[{value:"",label:"Todas las prácticas"},...specs.map(value=>({value,label:value}))]} />
                </View>
                <P4ClassList
                  activities={activities}
                  external={listedExternalClasses}
                  data={data}
                  filtered={!!(date || dateTo)}
                  expanded={allWeek}
                  onExpand={() => setAllWeek(true)}
                  onOpen={id => nav.navigate("LearningActivity", {id})}
                  onOpenExternal={id => nav.navigate("ExternalCatalogDetail", {id})}
                />
              </> : <>
              <View style={explore.search}>
                <Icon name="search" size={ds.iconSize.md} color={ds.colors.text.secondary} />
                <TextInput accessibilityLabel="Buscar clases o lugares" placeholder="¿Qué te gustaría practicar?" placeholderTextColor={ds.colors.text.secondary} value={query} onChangeText={setQuery} style={explore.searchInput} returnKeyType="search" />
                <TouchableOpacity accessibilityRole="button" accessibilityLabel="Filtrar clases" onPress={() => setFilters(true)} style={explore.clear}><Icon name="options-outline" size={ds.iconSize.lg} color={ds.colors.text.primary} /></TouchableOpacity>
                {!!query && <TouchableOpacity accessibilityRole="button" accessibilityLabel="Limpiar búsqueda" onPress={() => setQuery("")} style={explore.clear}><Icon name="close" size={ds.iconSize.md} color={ds.colors.text.secondary} /></TouchableOpacity>}
              </View>
              <Chips value={tab} onChange={setTab} options={[
                {value:"activity",label:"Clases y cursos"}, {value:"place",label:"Lugares"}
              ]} />
              <DiscoverPathCards selected={communities} onToggle={value=>setCommunities(previous=>previous.includes(value)?previous.filter(item=>item!==value):[...previous,value])} onClear={()=>setCommunities([])} />
              <Chips value={specialty} onChange={setSpecialty} options={[{value:"",label:"Todas las prácticas"},...specs.map(value=>({value,label:value}))]} />
              {tab === "activity" ? <>
                {/* Inside the Actividades tab, "Mis reservas" already lists the agenda. */}
                {embedded || hideMineLink ? null : <TouchableOpacity accessibilityRole="button" accessibilityLabel="Ver mi agenda y reservas" onPress={() => nav.navigate("LearningMine")} style={explore.mineLink}><Text style={explore.actionLabel}>Mi agenda y reservas</Text><Icon name="chevron-forward" size={ds.iconSize.md} color={ds.colors.icon.default} /></TouchableOpacity>}
                {myClasses.length + myRequestedClasses.length + myRequestedActivities.length > 0 ? <>
                <Text accessibilityRole="header" style={explore.sectionTitle}>Mis clases</Text>
                <Text style={explore.sectionHint}>Inscripciones y solicitudes pendientes</Text>
                {myRequestedActivities.map(activity => <ActivityCard key={activity.id} activity={activity} compact data={data} status="Solicitud pendiente" onPress={() => nav.navigate("LearningActivity", {id:activity.id})} />)}
                {myRequestedClasses.map(item => <View key={item.id}><ExternalClassCard item={item} onPress={() => nav.navigate("ExternalCatalogDetail", {id:item.id})} /><Text style={explore.sectionHint}>Pendiente de confirmación con el organizador</Text></View>)}
                {myClasses.map(activity => <ActivityCard key={activity.id} activity={activity} compact data={data} onPress={() => nav.navigate("LearningActivity", {id:activity.id})} />)}
                </> : null}
                {!!(otherClasses.length + listedExternalClasses.length) && <Text accessibilityRole="header" style={explore.sectionTitle}>Más clases</Text>}
                {otherClasses.map(activity => <ActivityCard key={activity.id} activity={activity} compact data={data} onPress={() => nav.navigate("LearningActivity", {id:activity.id})} />)}
                {listedExternalClasses.filter(item => !requestedIds.has(item.id)).map(item => <ExternalClassCard key={item.id} item={item} onPress={() => nav.navigate("ExternalCatalogDetail", {id:item.id})} />)}
              </> : <>
                <Text accessibilityRole="header" style={explore.sectionTitle}>Lugares para practicar</Text>
                {profiles.map(profile => <ProfileCard key={profile.id} profile={profile} onPress={() => nav.navigate("LearningProfile", {id:profile.id})} />)}
                {listedExternalPlaces.map(item => <ExternalPlaceCard key={item.id} item={item} onPress={() => nav.navigate("ExternalCatalogDetail", {id:item.id})} />)}
              </>}
              </>}
              {(tab === "activity" ? activities.length + listedExternalClasses.length : profiles.length + listedExternalPlaces.length) === 0 && (
                <View style={explore.empty}>
                  <View style={explore.emptyIcon}><Icon name="school-outline" size={ds.iconSize.xl} color={ds.colors.base.blue} /></View>
                  <Text style={explore.emptyTitle}>{query || specialty || modality || location || date || dateTo ? "No encontramos coincidencias" : tab === "activity" ? "Pronto, nuevas clases" : "Pronto, más propuestas"}</Text>
                  <Text style={explore.emptyBody}>{query || specialty || modality || location || date || dateTo ? "Probá con otra búsqueda o ajustá los filtros." : "Volvé a explorar para descubrir nuevas prácticas y personas."}</Text>
                  <TouchableOpacity accessibilityRole="button" style={explore.action} onPress={() => {if(query || specialty || modality || location || date){setQuery("");setSpecialty("");setModality("");setLocation("");setDate("");setDateTo("");}else void q.refetch();}}><Text style={explore.actionLabel}>{query || specialty || modality || location || date || dateTo ? "Limpiar filtros" : "Actualizar"}</Text></TouchableOpacity>
                </View>
              )}
              <AnimatedSheetModal
                visible={filters}
                onClose={() => setFilters(false)}
                sheetStyle={ui.sheet}
              >
                <ScrollView
                  keyboardShouldPersistTaps="handled"
                  contentContainerStyle={{ gap: ds.spacing[4] }}
                >
                  <Text style={ui.title}>Filtrar clases y perfiles</Text>
                  <Chips
                    value={modality}
                    onChange={setModality}
                    options={[
                      { value: "", label: "Todas" },
                      ...availableModalities,
                    ]}
                  />
                  {!!availableLocations.length && <><Text style={ui.body}>Ciudad o barrio</Text><Chips value={location} onChange={setLocation} options={[{value:"",label:"Todas"},...availableLocations.map(value=>({value,label:value}))]} /></>}
                  <LearningDateRange from={date} to={dateTo} onChange={(from, to) => { setDate(from); setDateTo(to); }} />
                  <Button
                    label="Ver resultados"
                    onPress={() => setFilters(false)}
                  />
                  <Button
                    label="Limpiar filtros"
                    secondary
                    onPress={() => {
                      setSpecialty("");
                      setModality("");
                      setLocation("");
                      setDate("");setDateTo("");
                      setFilters(false);
                    }}
                  />
                </ScrollView>
              </AnimatedSheetModal>
            </>
          );
        }}
      </LearningGate>
    </Page>
  );
}

export function LearningProfileDetail() {
  const id = useId(),
    nav = useNav(),
    q = useLearningData();
  return (
    <Page title="Perfil">
      <LearningGate query={q}>
        {(data) => {
          const p = data.profiles.find((p) => p.id === id);
          if (!p) return <Empty text="Este perfil no está disponible." />;
          const activities = data.activities.filter(
            (a) =>
              a.status === "published" &&
              (a.teacher_ids.includes(p.id) || a.place_id === p.id)
          );
          const related = data.profiles.filter((r) =>
            data.links.some((l) =>
              p.kind === "teacher"
                ? l.teacher_id === p.id && l.place_id === r.id
                : l.place_id === p.id && l.teacher_id === r.id
            )
          );
          return (
            <>
              <Photo
                key={p.cover_url ?? p.image_url}
                url={p.cover_url ?? p.image_url}
                cover
              />
              <View style={ui.row}>
                <Photo key={p.image_url} url={p.image_url} />
                <View style={ui.grow}>
                  <Text style={ui.heading}>{p.name}</Text>
                  <Text style={ui.muted}>{p.specialties.join(" · ")}</Text>
                </View>
              </View>
              <Text style={ui.body}>{p.description}</Text>
              <Text style={ui.muted}>
                {modalityLabels[p.modality]}
                {p.location ? ` · ${p.location}` : ""}
              </Text>
              {teacherManagementInApp && data.access.managed_ids.includes(p.id) && (
                <Link
                  label="Editar perfil"
                  onPress={() =>
                    nav.navigate("LearningProfileEditor", { id: p.id })
                  }
                />
              )}
              <Text style={ui.title}>Clases y cursos disponibles</Text>
              {activities.length ? (
                activities.map((a) => (
                  <ActivityCard
                    key={a.id}
                    activity={a}
                    data={data}
                    onPress={() =>
                      nav.navigate("LearningActivity", { id: a.id })
                    }
                  />
                ))
              ) : (
                <Empty text="Todavía no hay actividades publicadas." />
              )}
              <Text style={ui.title}>
                {p.kind === "teacher"
                  ? "Lugares donde enseña"
                  : "Profesores de este lugar"}
              </Text>
              {related.length ? (
                related.map((r) => (
                  <ProfileCard
                    key={r.id}
                    profile={r}
                    onPress={() =>
                      nav.navigate("LearningProfile", { id: r.id })
                    }
                  />
                ))
              ) : (
                <Empty text="Todavía no hay perfiles vinculados." />
              )}
            </>
          );
        }}
      </LearningGate>
    </Page>
  );
}

export function LearningActivityDetail() {
  const [inviteVisible, setInviteVisible] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);
  const id = useId(),
    nav = useNav(),
    q = useLearningData(),
    action = useLearningAction();
  const activity = q.data?.activities.find(item => item.id === id);
  // Management lives in the portal; the in-app editors are hidden unless the build flag is on.
  const canManage = teacherManagementInApp && Boolean(activity && q.data?.access.managed_ids.includes(activity.organizer_id));
  const canEdit = canManage && activity && !["cancelled", "completed"].includes(activity.status);
  return (
    <Page title="Actividad" headerAction={<View style={{flexDirection:"row",gap:ds.spacing[1]}}>
      <TouchableOpacity accessibilityRole="button" accessibilityLabel="Compartir clase" onPress={() => setInviteVisible(true)} style={{ width:44,height:44,alignItems:"center",justifyContent:"center" }}><Icon name="share-outline" size={ds.iconSize.lg} color={ds.colors.icon.default} /></TouchableOpacity>
      {canManage ? <TouchableOpacity accessibilityRole="button" accessibilityLabel="Administrar actividad" accessibilityState={{expanded:menuVisible}} onPress={() => setMenuVisible(true)} style={{width:44,height:44,alignItems:"center",justifyContent:"center"}}><Icon name="ellipsis-vertical" size={ds.iconSize.lg} color={ds.colors.icon.default} /></TouchableOpacity> : null}
    </View>}>
      <AnimatedSheetModal visible={menuVisible && canManage} onClose={() => setMenuVisible(false)} sheetStyle={ui.sheet}>
        <Text style={ui.title}>Administrar actividad</Text>
        <Button label="Editar actividad" disabled={!canEdit} onPress={() => {
          if (!canEdit || !activity) return;
          setMenuVisible(false);
          nav.navigate("LearningActivityEditor", {id:activity.id});
        }} />
        <Button secondary label="Cerrar" onPress={() => setMenuVisible(false)} />
      </AnimatedSheetModal>
      <LearningGate query={q}>
        {(data) => {
          const a = data.activities.find((a) => a.id === id);
          if (!a) return <Empty text="Esta actividad no está disponible." />;
          const sessions = sessionsFor(data, a.id),
            e = data.enrollments.find((e) => e.activity_id === a.id),
            started =
              !sessions[0] || Date.parse(sessions[0].starts_at) <= Date.now();
          const mine = data.access.managed_ids.includes(a.organizer_id),
            paid = Number(a.price) > 0;
          return (
            <>
              <LearningHero source={a.image_url ? { uri: a.image_url } : null} title={a.title}
                category={`${data.profiles.filter(profile => a.teacher_ids.includes(profile.id)).flatMap(profile => profile.specialties)[0] || (a.kind === "course" ? "Curso" : "Clase")} · ${modalityLabels[a.modality]}`}
                schedule={sessions.find(session => Date.parse(session.ends_at) > Date.now()) ? formatSession(sessions.find(session => Date.parse(session.ends_at) > Date.now())!, a.timezone) : undefined} />
              {data.profiles.filter(profile => a.teacher_ids.includes(profile.id)).map(profile => <LearningTeacherRow key={profile.id} name={profile.name} image={profile.image_url} onPress={() => nav.navigate("LearningProfile", {id:profile.id})} />)}
              {a.location || a.place_id ? (() => {
                const internalPlace = data.profiles.find(profile => profile.id === a.place_id);
                const reference = externalClasses.find(item => item.id === a.catalog_source_id);
                const externalPlace = reference && externalPlaces.find(item => item.id === reference.lugar_id);
                return <LearningPlaceBlock name={internalPlace?.name ?? externalPlace?.nombre} address={a.location || internalPlace?.location || ""} showMap={a.modality !== "online"}
                  onPress={internalPlace ? () => nav.navigate("LearningProfile", {id:internalPlace.id}) : externalPlace ? () => nav.navigate("ExternalCatalogDetail", {id:externalPlace.id}) : undefined} />;
              })() : null}
              <LearningAbout description={a.description} />
              <LearningPriceCard amount={Number(a.price) === 0 ? "Gratis" : new Intl.NumberFormat("es-AR", {style:"currency",currency:a.currency,minimumFractionDigits:0,maximumFractionDigits:2}).format(Number(a.price))} currency={Number(a.price) > 0 ? a.currency : undefined} unit={a.kind === "course" ? "curso completo" : "entrada individual"} capacity={a.capacity > 0 ? Math.max(0,a.capacity-a.reserved_count) : undefined} />
              <LearningSchedule sessions={sessions} timezone={a.timezone} teachers={data.profiles.filter(profile => a.teacher_ids.includes(profile.id)).map(profile => profile.name).join(" · ")} />
              <LearningInviteButton onPress={() => setInviteVisible(true)} />
              <EventInviteSheet classInvite={{id:a.id,title:a.title,date:sessions[0] ? formatSession(sessions[0],a.timezone) : undefined,url:`com.gurudevelopers.vibes://learning/${a.id}`}} visible={inviteVisible} onClose={()=>setInviteVisible(false)} onDiscover={()=>nav.navigate("Tab",{screen:"Discover"})} />
              {paid && a.kind === "course" ? <Text style={ui.body}>Los pagos desde Vibes todavía no están disponibles.</Text> : null}
              {e && (
                <Text style={ui.body}>
                  {e.status === "confirmed"
                    ? "Tu inscripción está confirmada."
                    : "Tu inscripción está cancelada."}
                </Text>
              )}
              {e?.status === "confirmed" ? (
                <Button
                  label="Cancelar mi inscripción"
                  secondary
                  disabled={
                    action.pending || started || a.status !== "published"
                  }
                  onPress={() =>
                    action.confirm({
                      text: "Vas a liberar tu lugar en la actividad completa.",
                      name: "cancel_enrollment",
                      args: { p_id: a.id },
                      success: "Inscripción cancelada. Se liberó tu cupo.",
                    })
                  }
                />
              ) : a.kind === "class" ? (
                <ClassReservationEntry id={a.id} />
              ) : (
                <Button
                  label={
                    paid
                      ? "Pago todavía no disponible"
                      : started
                      ? "Inscripción cerrada"
                      : a.status !== "published"
                      ? "Actividad no disponible"
                      : a.capacity <= a.reserved_count
                      ? "Sin cupos"
                      : "Inscribirme gratis"
                  }
                  disabled={
                    action.pending ||
                    paid ||
                    started ||
                    a.status !== "published" ||
                    a.capacity <= a.reserved_count
                  }
                  onPress={() =>
                    action.confirm({
                      text:
                        a.kind === "course"
                          ? "Te inscribís gratis en todos los encuentros del curso."
                          : "Te inscribís gratis en esta clase.",
                      name: "enroll",
                      args: { p_id: a.id },
                      success:
                        "Inscripción confirmada. Ya está en Mis clases y cursos.",
                    })
                  }
                />
              )}
              {mine && teacherManagementInApp && (
                <>
                  <LearningActionDock>
                  <Button
                    label="Ver alumnos y asistencia"
                    secondary
                    onPress={() => nav.navigate("LearningRoster", { id: a.id })}
                  /></LearningActionDock>

                </>
              )}
              {action.elements}
            </>
          );
        }}
      </LearningGate>
    </Page>
  );
}

export function LearningMine() {
  const requests = useReservationRequests();
  const q = useLearningData(),
    nav = useNav(),
    [tab, setTab] = useState("next");
  return (
    <Page title="Mis clases y cursos">
      <LearningGate query={q}>
        {(data) => {
          const entries = data.enrollments.flatMap((e) => {
            const a = data.activities.find((a) => a.id === e.activity_id);
            return a ? [{ a, e }] : [];
          });
          const next = (item: (typeof entries)[number]) =>
            item.e.status === "confirmed" &&
            item.a.status === "published" &&
            sessionsFor(data, item.a.id).some(
              (s) => Date.parse(s.ends_at) > Date.now()
            );
          const shown = entries
            .filter((i) => (tab === "next" ? next(i) : !next(i)))
            .sort(
              (a, b) =>
                Date.parse(sessionsFor(data, a.a.id)[0]?.starts_at ?? "") -
                Date.parse(sessionsFor(data, b.a.id)[0]?.starts_at ?? "")
            );
          return (
            <>
              <Chips
                value={tab}
                onChange={setTab}
                options={[
                  { value: "next", label: "Próximas" },
                  { value: "history", label: "Historial" },
                ]}
              />
              {requests.isError && <Button secondary label="Reintentar cargar solicitudes" onPress={() => void requests.refetch()} />}
              {(requests.data ?? []).filter(request => {
                const upcoming = request.status === "pending_confirmation" && request.starts_at.some(iso => Date.parse(iso) > Date.now());
                return tab === "next" ? upcoming : !upcoming;
              }).map(request => <TouchableOpacity key={request.id} accessibilityRole="button" onPress={() => nav.navigate(request.source_id.startsWith("clase_") ? "ExternalCatalogDetail" : "LearningActivity", {id:request.source_id})} style={ui.card}>
                <Text style={ui.title}>{request.title}</Text>
                <Text style={ui.body}>{request.status === "cancelled" ? "Solicitud cancelada" : "Pendiente de confirmación con el organizador"}</Text>
                <Text style={ui.muted}>{request.mode === "monthly" ? "Plan mensual" : "Clase suelta"} · {request.starts_at.length} fechas</Text>
                {request.starts_at.map(iso => <Text key={iso} style={ui.muted}>{reservationDateLabel(iso)}</Text>)}
              </TouchableOpacity>)}
              {shown.length ? (
                shown.map(({ a, e }) => (
                  <ActivityCard
                    key={a.id}
                    activity={a}
                    data={data}
                    status={`${
                      e.status === "confirmed"
                        ? "Inscripción confirmada"
                        : "Inscripción cancelada"
                    } · ${statusLabels[a.status]}`}
                    onPress={() =>
                      nav.navigate("LearningActivity", { id: a.id })
                    }
                  />
                ))
              ) : !(requests.data ?? []).some(request => {
                const upcoming = request.status === "pending_confirmation" && request.starts_at.some(iso => Date.parse(iso) > Date.now());
                return tab === "next" ? upcoming : !upcoming;
              }) && !requests.isLoading ? (
                <Empty
                  text={
                    tab === "next"
                      ? "Todavía no tenés próximas actividades."
                      : "Todavía no hay actividades en tu historial."
                  }
                />
              ) : null}
              <Button
                label="Explorar clases y cursos"
                secondary
                onPress={() => nav.navigate("LearningExplore")}
              />
            </>
          );
        }}
      </LearningGate>
    </Page>
  );
}

export function LearningManage() {
  const q = useLearningData(),
    nav = useNav(),
    action = useLearningAction();
  const [teacher, setTeacher] = useState(""),
    [place, setPlace] = useState("");
  return (
    <Page title="Mi espacio">
      <LearningGate query={q}>
        {(data) => {
          const mine = data.profiles.filter((p) =>
              data.access.managed_ids.includes(p.id)
            ),
            activities = data.activities.filter((a) =>
              data.access.managed_ids.includes(a.organizer_id)
            );
          if (!data.access.can_create && !mine.length)
            return (
              <Empty text="El panel está disponible únicamente para responsables autorizados." />
            );
          const linked = data.links.some(
            (l) => l.teacher_id === teacher && l.place_id === place
          );
          return (
            <>
              <Text style={ui.muted}>
                Administrá tus perfiles y tu oferta. Los alumnos se muestran
                solo a los responsables.
              </Text>
              {data.access.can_create && (
                <Button
                  label="Crear perfil de profesor o lugar"
                  onPress={() => nav.navigate("LearningProfileEditor")}
                />
              )}
              {mine.map((p) => (
                <View key={p.id} style={ui.card}>
                  <Text style={ui.title}>{p.name}</Text>
                  <Text style={ui.muted}>
                    {p.kind === "teacher" ? "Profesor" : "Lugar"} ·{" "}
                    {p.published ? "Publicado" : "Borrador"}
                  </Text>
                  <Link
                    label="Editar perfil"
                    onPress={() =>
                      nav.navigate("LearningProfileEditor", { id: p.id })
                    }
                  />
                  <Link
                    label="Ver perfil"
                    onPress={() =>
                      nav.navigate("LearningProfile", { id: p.id })
                    }
                  />
                </View>
              ))}
              {mine.some((p) => p.kind === "teacher") &&
                mine.some((p) => p.kind === "place") && (
                  <View style={ui.card}>
                    <Text style={ui.title}>Vincular profesores y lugares</Text>
                    <Text style={ui.muted}>
                      Podés vincular los perfiles que administrás. Para lugares
                      de otro responsable se requiere aprobación del
                      administrador.
                    </Text>
                    <Chips
                      value={teacher}
                      onChange={setTeacher}
                      options={mine
                        .filter((p) => p.kind === "teacher")
                        .map((p) => ({ value: p.id, label: p.name }))}
                    />
                    <Chips
                      value={place}
                      onChange={setPlace}
                      options={mine
                        .filter((p) => p.kind === "place")
                        .map((p) => ({ value: p.id, label: p.name }))}
                    />
                    <Button
                      label={linked ? "Quitar vínculo" : "Vincular perfiles"}
                      secondary
                      disabled={!teacher || !place || action.pending}
                      onPress={() =>
                        void action.run(
                          "link_profiles",
                          {
                            p_teacher: teacher,
                            p_place: place,
                            p_link: !linked,
                          },
                          linked
                            ? "Vínculo quitado."
                            : "Profesor y lugar vinculados."
                        )
                      }
                    />
                  </View>
                )}
              {!!mine.length && (
                <Button
                  label="Crear clase o curso"
                  onPress={() => nav.navigate("LearningActivityEditor")}
                />
              )}
              <Text style={ui.title}>Mis actividades</Text>
              {activities.length ? (
                activities.map((a) => (
                  <View key={a.id} style={ui.card}>
                    <Text style={ui.title}>{a.title}</Text>
                    <Text style={ui.muted}>
                      {statusLabels[a.status]} · {a.reserved_count}/{a.capacity}{" "}
                      inscriptos
                    </Text>
                    <Link
                      label="Ver detalle"
                      onPress={() =>
                        nav.navigate("LearningActivity", { id: a.id })
                      }
                    />
                    <Link
                      label="Alumnos y asistencia"
                      onPress={() =>
                        nav.navigate("LearningRoster", { id: a.id })
                      }
                    />
                    {!["cancelled", "completed"].includes(a.status) && (
                      <Link
                        label="Editar actividad"
                        onPress={() =>
                          nav.navigate("LearningActivityEditor", { id: a.id })
                        }
                      />
                    )}
                    {a.status === "draft" && (
                      <Button
                        label="Publicar"
                        disabled={action.pending}
                        onPress={() =>
                          action.confirm({
                            text: "La actividad estará visible para los alumnos.",
                            name: "set_status",
                            args: { p_id: a.id, p_status: "published" },
                            success: "Actividad publicada.",
                          })
                        }
                      />
                    )}
                    {a.status === "published" && (
                      <Button
                        label="Finalizar actividad"
                        secondary
                        disabled={action.pending}
                        onPress={() =>
                          action.confirm({
                            text: "Solo podés finalizar cuando haya terminado el último encuentro.",
                            name: "set_status",
                            args: { p_id: a.id, p_status: "completed" },
                            success: "Actividad finalizada.",
                          })
                        }
                      />
                    )}
                    {["draft", "published"].includes(a.status) && (
                      <Link
                        label="Cancelar actividad"
                        onPress={() =>
                          action.confirm({
                            text: "Se cancelará la actividad y todas sus inscripciones. Esta acción no se puede deshacer.",
                            name: "set_status",
                            args: { p_id: a.id, p_status: "cancelled" },
                            success: "Actividad e inscripciones canceladas.",
                          })
                        }
                      />
                    )}
                  </View>
                ))
              ) : (
                <Empty text="Creá una clase gratuita para comenzar." />
              )}
              {action.elements}
            </>
          );
        }}
      </LearningGate>
    </Page>
  );
}

export function LearningRoster() {
  const id = useId() ?? "",
    q = useLearningData(),
    action = useLearningAction(),
    [sessionId, setSessionId] = useState("");
  const a = q.data?.activities.find((a) => a.id === id),
    allowed = !!a && !!q.data?.access.managed_ids.includes(a.organizer_id);
  const roster = useLearningRoster(id, allowed);
  return (
    <Page title="Alumnos y asistencia">
      <LearningGate query={q}>
        {(data) => {
          if (!a || !allowed)
            return (
              <Empty text="No tenés permiso para ver los alumnos de esta actividad." />
            );
          const sessions = sessionsFor(data, id),
            selected = sessions.find((s) => s.id === sessionId) ?? sessions[0];
          const canMark =
            !!selected &&
            Date.parse(selected.starts_at) <= Date.now() &&
            ["published", "completed"].includes(a.status);
          return (
            <>
              <Text style={ui.heading}>{a.title}</Text>
              <Text style={ui.body}>
                {a.reserved_count} inscriptos · {a.capacity - a.reserved_count}{" "}
                cupos libres
              </Text>
              <Text style={ui.muted}>
                Lista privada. Solo se muestra el nombre, estado de inscripción
                y asistencia.
              </Text>
              <Chips
                value={selected?.id ?? ""}
                onChange={setSessionId}
                options={sessions.map((s, i) => ({
                  value: s.id,
                  label: `${i + 1}. ${s.title}`,
                }))}
              />
              {selected && (
                <Text style={ui.body}>
                  {formatSession(selected, a.timezone)}
                </Text>
              )}
              {!canMark && (
                <Text style={ui.muted}>
                  La asistencia se habilita al comenzar el encuentro, salvo que
                  la actividad esté cancelada.
                </Text>
              )}
              {roster.isPending && (
                <SkeletonGroup label="Cargando alumnos">
                  {[0, 1, 2].map((index) => <CardRowSkeleton key={index} cardStyle={ui.card} lines={[{ text: "title", width: "60%" }, { text: "body", width: "45%" }]} />)}
                </SkeletonGroup>
              )}
              {roster.isError && (
                <View style={ui.notice}>
                  <Text style={ui.body}>{learningError(roster.error)}</Text>
                  <Button
                    label="Reintentar"
                    secondary
                    onPress={() => void roster.refetch()}
                  />
                </View>
              )}
              {roster.data?.length === 0 && (
                <Empty text="Todavía no hay alumnos inscriptos." />
              )}
              {roster.data?.map((student) => {
                const mark = student.attendance.find(
                  (r) => r.session_id === selected?.id
                );
                return (
                  <View key={student.id} style={ui.card}>
                    <Text style={ui.title}>{student.name}</Text>
                    <Text style={ui.muted}>
                      {student.status === "cancelled"
                        ? "Inscripción cancelada"
                        : mark
                        ? mark.present
                          ? "Presente"
                          : "Ausente"
                        : "Asistencia sin registrar"}
                    </Text>
                    {student.status === "confirmed" && (
                      <View style={ui.row}>
                        <Link
                          disabled={!canMark || action.pending}
                          label={
                            mark?.present ? "✓ Presente" : "Marcar presente"
                          }
                          onPress={() => {
                            if (canMark && !action.pending)
                              void action.run(
                                "record_attendance",
                                {
                                  p_session: selected!.id,
                                  p_enrollment: student.id,
                                  p_present: true,
                                },
                                "Asistencia guardada."
                              );
                          }}
                        />
                        <Link
                          disabled={!canMark || action.pending}
                          label={
                            mark?.present === false
                              ? "✓ Ausente"
                              : "Marcar ausente"
                          }
                          onPress={() => {
                            if (canMark && !action.pending)
                              void action.run(
                                "record_attendance",
                                {
                                  p_session: selected!.id,
                                  p_enrollment: student.id,
                                  p_present: false,
                                },
                                "Asistencia guardada."
                              );
                          }}
                        />
                      </View>
                    )}
                  </View>
                );
              })}
              {action.elements}
            </>
          );
        }}
      </LearningGate>
    </Page>
  );
}

function ProfileEditorForm({ data, id }: { data: LearningData; id?: string }) {
  const continueToClass = Boolean((useRoute().params as { continueToClass?: boolean } | undefined)?.continueToClass);
  const nav = useNav(),
    action = useLearningAction(),
    existing = data.profiles.find((p) => p.id === id);
  const [imageBusy, setImageBusy] = useState(false),
    [coverBusy, setCoverBusy] = useState(false);
  const [kind, setKind] = useState(existing?.kind ?? "teacher"),
    [name, setName] = useState(existing?.name ?? ""),
    [description, setDescription] = useState(existing?.description ?? ""),
    [specialties, setSpecialties] = useState(
      existing?.specialties.join(", ") ?? ""
    ),
    [location, setLocation] = useState(existing?.location ?? ""),
    [modality, setModality] = useState<Modality>(
      existing?.modality ?? "online"
    ),
    [image, setImage] = useState(existing?.image_url ?? ""),
    [cover, setCover] = useState(existing?.cover_url ?? ""),
    [published, setPublished] = useState(existing?.published ?? false);
  if (
    id
      ? !existing || !data.access.managed_ids.includes(id)
      : !data.access.can_create
  )
    return <Empty text="No tenés permiso para editar este perfil." />;
  return (
    <>
      <Text style={ui.muted}>
        El perfil se vincula con tu cuenta actual de Vibes.
      </Text>
      {!id && (
        <Chips
          value={kind}
          onChange={(v) => setKind(v as "teacher" | "place")}
          options={[
            { value: "teacher", label: "Profesor" },
            { value: "place", label: "Lugar" },
          ]}
        />
      )}
      <Field label="Nombre" value={name} onChange={setName} />
      <Field
        label="Descripción"
        value={description}
        onChange={setDescription}
        multiline
      />
      <Field
        label="Especialidades"
        value={specialties}
        onChange={setSpecialties}
        hint="Separalas con comas: Yoga, Meditación, Respiración."
      />
      <Chips
        value={modality}
        onChange={(v) => setModality(v as Modality)}
        options={modalityOptions}
      />
      <Field
        label="Ubicación"
        value={location}
        onChange={setLocation}
        hint="Ciudad, barrio y dirección para actividades presenciales."
      />
      <ImageField
        label="Foto o logo"
        value={image}
        onChange={setImage}
        onBusy={setImageBusy}
      />
      <Photo key={image} url={image} />
      <ImageField
        label="Portada"
        value={cover}
        onChange={setCover}
        onBusy={setCoverBusy}
      />
      {!!cover && <Photo key={cover} url={cover} cover />}
      <Chips
        value={published ? "published" : "draft"}
        onChange={(v) => setPublished(v === "published")}
        options={[
          { value: "draft", label: "Borrador" },
          { value: "published", label: "Publicado" },
        ]}
      />
      <Button
        label={action.pending ? "Guardando…" : "Guardar perfil"}
        disabled={
          action.pending ||
          imageBusy ||
          coverBusy ||
          !name.trim() ||
          (modality !== "online" && !location.trim())
        }
        onPress={() =>
          void action.run(
            "save_profile",
            {
              p_id: id ?? null,
              p_data: {
                kind,
                name: name.trim(),
                description,
                specialties: specialties
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean),
                location,
                modality,
                image_url: image.trim(),
                cover_url: cover.trim(),
                published,
              },
            },
            "Perfil guardado.",
            () => continueToClass ? nav.replace("LearningActivityEditor") : nav.goBack()
          )
        }
      />
      {action.elements}
    </>
  );
}
export function LearningProfileEditor() {
  const id = useId(),
    q = useLearningData();
  return (
    <Page title={id ? "Editar perfil" : "Nuevo perfil"}>
      <LearningGate query={q}>
        {(data) => <ProfileEditorForm key={id ?? "new"} data={data} id={id} />}
      </LearningGate>
    </Page>
  );
}

type DraftMeeting = {
  key: string;
  title: string;
  date: string;
  duration: string;
};
let meetingKey = 0;
function newMeeting(): DraftMeeting {
  return { key: `new-${++meetingKey}`, title: "", date: "", duration: "60" };
}
function ActivityEditorForm({ data, id }: { data: LearningData; id?: string }) {
  const nav = useNav(),
    action = useLearningAction(),
    existing = data.activities.find((a) => a.id === id),
    mine = data.profiles.filter((p) => data.access.managed_ids.includes(p.id));
  const [imageBusy, setImageBusy] = useState(false);
  const [organizer, setOrganizer] = useState(
      existing?.organizer_id ?? mine[0]?.id ?? ""
    ),
    [kind, setKind] = useState(existing?.kind ?? "class"),
    [title, setTitle] = useState(existing?.title ?? ""),
    [description, setDescription] = useState(existing?.description ?? ""),
    [image, setImage] = useState(existing?.image_url ?? ""),
    [teachers, setTeachers] = useState(existing?.teacher_ids ?? []),
    [place, setPlace] = useState(existing?.place_id ?? ""),
    [modality, setModality] = useState<Modality>(
      existing?.modality ?? "online"
    ),
    [location, setLocation] = useState(existing?.location ?? ""),
    [capacity, setCapacity] = useState(String(existing?.capacity ?? 12)),
    [price, setPrice] = useState(String(existing?.price ?? 0)),
    [currency, setCurrency] = useState(existing?.currency ?? "ARS"),
    [timezone, setTimezone] = useState(
      existing?.timezone ?? "America/Argentina/Buenos_Aires"
    );
  const initialSessions = existing ? sessionsFor(data, existing.id) : [];
  const [meetings, setMeetings] = useState<DraftMeeting[]>(
    initialSessions.length
      ? initialSessions.map((s) => ({
          key: s.id,
          title: s.title,
          date: wallDate(s.starts_at, existing!.timezone),
          duration: String(
            (Date.parse(s.ends_at) - Date.parse(s.starts_at)) / 60000
          ),
        }))
      : [newMeeting()]
  );
  const [error, setError] = useState("");
  // Server also enforces this after any enrollment, including cancelled enrollments.
  const locked = !!existing?.schedule_locked;
  if (
    !mine.length ||
    (id &&
      (!existing || !data.access.managed_ids.includes(existing.organizer_id)))
  )
    return <Empty text="No tenés permiso para editar esta actividad." />;
  if (existing && ["cancelled", "completed"].includes(existing.status))
    return <Empty text="Esta actividad está cerrada." />;
  const teacherOptions = data.profiles.filter(
    (p) =>
      p.kind === "teacher" &&
      (data.access.managed_ids.includes(p.id) ||
        (organizer === place &&
          data.links.some(
            (l) => l.teacher_id === p.id && l.place_id === place
          )))
  );
  const updateMeeting = (key: string, patch: Partial<DraftMeeting>) =>
    setMeetings((m) => m.map((s) => (s.key === key ? { ...s, ...patch } : s)));
  const save = () => {
    setError("");
    try {
      if (
        !title.trim() ||
        !teachers.length ||
        !Number.isInteger(Number(capacity)) ||
        Number(capacity) < 1 ||
        !Number.isFinite(Number(price)) ||
        Number(price) < 0 ||
        !/^[A-Z]{3}$/.test(currency)
      )
        throw Error("Revisá título, profesores, cupos, precio y moneda.");
      const sessions = locked
        ? initialSessions.map((s) => ({
            title: s.title,
            starts_at: new Date(s.starts_at).toISOString(),
            ends_at: new Date(s.ends_at).toISOString(),
          }))
        : meetings
            .map((m) => {
              const starts_at = zonedDateToISO(m.date, timezone),
                duration = Number(m.duration);
              if (
                !m.title.trim() ||
                !Number.isFinite(duration) ||
                duration <= 0 ||
                duration > 1440
              )
                throw Error(
                  "Completá el título y una duración entre 1 y 1440 minutos para cada encuentro."
                );
              return {
                title: m.title.trim(),
                starts_at,
                ends_at: new Date(
                  Date.parse(starts_at) + duration * 60000
                ).toISOString(),
              };
            })
            .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
      const input: ActivityInput = {
        organizer_id: organizer,
        kind,
        title: title.trim(),
        description,
        image_url: image.trim() || null,
        teacher_ids: teachers,
        place_id: place || null,
        modality,
        location,
        timezone,
        capacity: Number(capacity),
        price: Number(price),
        currency,
        sessions,
      };
      void action.run(
        "save_activity",
        { p_id: id ?? null, p_data: input },
        existing ? "Cambios guardados." : "Clase guardada como borrador.",
        () => existing ? nav.goBack() : nav.replace("LearningManage")
      );
    } catch (e) {
      setError(learningError(e));
    }
  };
  return (
    <>
      <Text style={ui.muted}>
        Primero guardá el borrador. Después publicalo desde Mi espacio.
      </Text>
      {locked && (
        <Text style={ui.muted}>
          Con inscripciones, el servidor conserva programa, profesores, lugar y
          precio. Podés editar título, descripción, imagen y cupos.
        </Text>
      )}
      <Text style={ui.body}>Perfil responsable</Text>
      <Chips
        value={organizer}
        onChange={(v) => {
          if (!id) setOrganizer(v);
        }}
        options={mine.map((p) => ({ value: p.id, label: p.name }))}
      />
      <Chips
        value={kind}
        onChange={(v) => {
          if (!locked) {
            setKind(v as "class" | "course");
            setMeetings((m) =>
              v === "class" ? [m[0]] : m.length < 2 ? [...m, newMeeting()] : m
            );
          }
        }}
        options={[
          { value: "class", label: "Clase" },
          { value: "course", label: "Curso" },
        ]}
      />
      <Field label="Título" value={title} onChange={setTitle} />
      <Field
        label="Descripción y programa"
        value={description}
        onChange={setDescription}
        multiline
      />
      <ImageField
        label="Imagen de la actividad"
        value={image}
        onChange={setImage}
        onBusy={setImageBusy}
      />
      {!!image && <Photo key={image} url={image} cover />}
      <Text style={ui.body}>Lugar (opcional para online)</Text>
      <Chips
        value={place}
        onChange={(v) => {
          if (!locked) setPlace(v);
        }}
        options={[
          { value: "", label: "Sin lugar" },
          ...data.profiles
            .filter(
              (p) =>
                p.kind === "place" &&
                (data.access.managed_ids.includes(p.id) ||
                  data.links.some(
                    (l) =>
                      l.place_id === p.id && teachers.includes(l.teacher_id)
                  ))
            )
            .map((p) => ({ value: p.id, label: p.name })),
        ]}
      />
      <Text style={ui.body}>Profesores · selección múltiple</Text>
      <View style={ui.row}>
        {teacherOptions.map((p) => (
          <TouchableOpacity
            key={p.id}
            accessibilityRole="checkbox"
            accessibilityState={{
              checked: teachers.includes(p.id),
              disabled: locked,
            }}
            disabled={locked}
            hitSlop={chipHitSlop}
            style={[chipStyles.base, teachers.includes(p.id) && chipStyles.selected, locked && chipStyles.disabled]}
            onPress={() =>
              setTeachers((t) =>
                t.includes(p.id) ? t.filter((id) => id !== p.id) : [...t, p.id]
              )
            }
          >
            <Text
              style={[chipStyles.label, teachers.includes(p.id) && chipStyles.labelSelected]}
            >
              {p.name}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      {!teacherOptions.length && (
        <Text style={ui.muted}>
          Creá un perfil de profesor o vinculalo con el lugar responsable.
        </Text>
      )}
      <Chips
        value={modality}
        onChange={(v) => {
          if (!locked) setModality(v as Modality);
        }}
        options={modalityOptions}
      />
      <Field
        label="Ubicación presencial"
        value={location}
        onChange={setLocation}
        editable={!locked}
      />
      <Field
        label="Zona horaria IANA"
        value={timezone}
        onChange={setTimezone}
        editable={!locked}
        hint="Ejemplo: America/Argentina/Buenos_Aires"
      />
      <Field
        label="Cupos"
        value={capacity}
        onChange={setCapacity}
        keyboardType="numeric"
      />
      <Field
        label={
          kind === "course" ? "Precio total del curso" : "Precio de la clase"
        }
        value={price}
        onChange={setPrice}
        keyboardType="decimal-pad"
        editable={!locked}
        hint="0 = gratis. Las inscripciones pagas están bloqueadas hasta integrar Mercado Pago."
      />
      <Field
        label="Moneda"
        value={currency}
        onChange={(v) => setCurrency(v.toUpperCase())}
        editable={!locked}
        hint="ARS, USD, EUR…"
      />
      <Text style={ui.title}>Encuentros</Text>
      {meetings.map((m, index) => (
        <View key={m.key} style={ui.card}>
          <Text style={ui.title}>Encuentro {index + 1}</Text>
          <Field
            label={`Título del encuentro ${index + 1}`}
            value={m.title}
            onChange={(title) => updateMeeting(m.key, { title })}
            editable={!locked}
          />
          <Field
            label={`Fecha y hora del encuentro ${index + 1}`}
            value={m.date}
            onChange={(date) => updateMeeting(m.key, { date })}
            editable={!locked}
            hint="AAAA-MM-DD HH:mm, en la zona horaria seleccionada."
          />
          <Field
            label={`Duración en minutos del encuentro ${index + 1}`}
            value={m.duration}
            onChange={(duration) => updateMeeting(m.key, { duration })}
            keyboardType="numeric"
            editable={!locked}
          />
          {kind === "course" && !locked && meetings.length > 2 && (
            <Link
              label="Quitar encuentro"
              onPress={() =>
                setMeetings((s) => s.filter((x) => x.key !== m.key))
              }
            />
          )}
        </View>
      ))}
      {kind === "course" && !locked && (
        <Button
          label="Agregar encuentro"
          secondary
          onPress={() => setMeetings((m) => [...m, newMeeting()])}
        />
      )}
      {!!error && (
        <Text accessibilityRole="alert" style={ui.body}>
          {error}
        </Text>
      )}
      <Button
        label={action.pending ? "Guardando…" : "Guardar actividad"}
        disabled={action.pending || imageBusy}
        onPress={save}
      />
      {action.elements}
    </>
  );
}
export function LearningActivityEditor() {
  const id = useId(),
    q = useLearningData();
  return (
    <Page title={id ? "Editar actividad" : "Crear clase"}>
      <LearningGate query={q}>
        {(data) => <ActivityEditorForm key={id ?? "new"} data={data} id={id} />}
      </LearningGate>
    </Page>
  );
}

const explore = StyleSheet.create({
  p4Section: { gap: ds.spacing[3] },
  toolbar: {flexDirection:"row",alignItems:"center",justifyContent:"space-between",gap:ds.spacing[2]},
  subtitle: {flex:1,...ds.textStyles.body,color:ds.colors.text.secondary},
  iconButton: {width:44,height:44,borderRadius:ds.radii.lg,alignItems:"center",justifyContent:"center",backgroundColor:ds.withAlpha(ds.colors.base.inkSoft, ds.opacity.subtle)},
  search: {flexDirection:"row",alignItems:"center",gap:ds.spacing[3],minHeight:48,paddingHorizontal:ds.spacing[4],borderRadius:ds.radii.lg,backgroundColor:ds.withAlpha(ds.colors.base.inkSoft, ds.opacity.subtle)},
  searchInput: {flex:1,minHeight:48,...ds.textStyles.body,color:ds.colors.text.primary},
  clear: {minWidth:44,minHeight:44,alignItems:"center",justifyContent:"center"},
  actions: {flexDirection:"row",gap:ds.spacing[3]},
  action: {flexDirection:"row",gap:ds.spacing[2],minHeight:44,paddingHorizontal:ds.spacing[4],paddingVertical:ds.spacing[3],borderRadius:ds.radii.pill,alignItems:"center",justifyContent:"center",borderWidth:1,borderColor:ds.colors.border.default},
  actionLabel: {...ds.textStyles.label,color:ds.colors.text.primary},
  filterLabel: {...ds.textStyles.label,color:ds.colors.base.blue},
  activeFilter: {backgroundColor:ds.withAlpha(ds.colors.base.blue, ds.opacity.subtle),borderColor:ds.colors.base.blue},
  sectionHint: {...ds.textStyles.body,color:ds.colors.text.secondary},
  mineLink: {flexDirection:"row",alignItems:"center",justifyContent:"space-between",minHeight:44},
  sectionTitle: {...ds.textStyles.title,color:ds.colors.text.primary,marginTop:ds.spacing[2]},
  empty: {paddingVertical:ds.spacing[8],paddingHorizontal:ds.spacing[4],alignItems:"center",gap:ds.spacing[3]},
  emptyIcon: {width:64,height:64,borderRadius:ds.radii.pill,backgroundColor:ds.withAlpha(ds.colors.base.blue, ds.opacity.subtle),alignItems:"center",justifyContent:"center"},
  emptyTitle: {...ds.textStyles.heading,color:ds.colors.text.primary,textAlign:"center"},
  emptyBody: {...ds.textStyles.body,color:ds.colors.text.secondary,textAlign:"center",maxWidth:300},
});
