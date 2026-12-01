import React, { useState, type ReactNode } from "react";
import { StyleSheet, TouchableOpacity, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { ChevronRight, MapPin } from "lucide-react-native";
import { Text, TextInput } from "../Typography";
import Icon from "../Icon";
import Avatar from "../Avatar";
import { Button, Chips, Empty, ui } from "../learning/LearningUI";
import { cardStyles } from "../ui/surfaceStyles";
import { CardRowSkeleton, SkeletonGroup } from "../ui/Skeleton";
import { useProfessionals } from "../../src/sessions/sessionsQueries";
import { filterProfessionals, professionalSpecialties } from "../../src/sessions/professionals";
import { sessionError } from "../../src/sessions/sessions";
import { exploreStyles } from "../activities/exploreStyles";
import * as ds from "../../src/theme/tokens";

/** Explorar › Sesiones (P4.13): published and approved profiles with active session availability
 * (profiles that only give classes don't show up here). `switcher` (Clases / Sesiones) goes
 * between the search and the chips, as in Figma. */
export default function ProfessionalsExplore({ switcher }: { switcher?: ReactNode } = {}) {
  const nav = useNavigation<any>();
  const query = useProfessionals();
  const [specialty, setSpecialty] = useState("");
  const [search, setSearch] = useState("");
  const searchRow = (
    <View style={exploreStyles.field}>
      <Icon name="search" size={ds.iconSize.md} color={ds.colors.text.secondary} />
      <TextInput accessibilityLabel="Buscar sesiones con facilitadores" placeholder="Buscá por nombre o práctica" placeholderTextColor={ds.colors.text.secondary}
        value={search} onChangeText={setSearch} style={exploreStyles.input} returnKeyType="search" />
      {search ? <TouchableOpacity accessibilityRole="button" accessibilityLabel="Limpiar búsqueda" onPress={() => setSearch("")} style={exploreStyles.clear}><Icon name="close" size={ds.iconSize.md} color={ds.colors.text.secondary} /></TouchableOpacity> : null}
    </View>
  );
  if (query.isLoading) return <View style={s.list}>{searchRow}{switcher}<ProfessionalsSkeleton /></View>;
  if (query.isError) return <View style={s.list}>{searchRow}{switcher}<View style={[ui.notice, ui.error]}><Text accessibilityRole="alert" style={ui.body}>{sessionError(query.error)}</Text><Button secondary label="Reintentar" onPress={() => void query.refetch()} /></View></View>;
  const profiles = query.data ?? [];
  const specialties = professionalSpecialties(profiles);
  const shown = filterProfessionals(profiles, specialty, search);
  return (
    <View style={s.list}>
      {searchRow}
      <View style={exploreStyles.filters}>
        {switcher}
        {specialties.length ? <Chips value={specialty} onChange={setSpecialty} options={[{ value: "", label: "Todas las especialidades" }, ...specialties.map((value) => ({ value, label: value }))]} /> : null}
      </View>
      {shown.map((profile) => (
        <TouchableOpacity key={profile.id} accessibilityRole="button" accessibilityLabel={`Ver perfil de ${profile.name}`} activeOpacity={ds.opacity.pressed}
          onPress={() => nav.navigate("ProfessionalDetail", { id: profile.id })} style={[cardStyles.base, cardStyles.padding, s.card]}>
          <Avatar key={profile.image_url ?? profile.id} uri={profile.image_url} size={PHOTO} shape="rounded" borderRadius={ds.radii.md} style={s.photo} />
          <View style={s.copy}>
            <Text style={s.name}>{profile.name}</Text>
            {profile.specialties.length ? <Text style={s.meta}>{profile.specialties.join(" · ")}</Text> : null}
            {profile.location ? <View style={s.place}><MapPin size={ds.iconSize.sm} color={ds.colors.text.secondary} /><Text style={[s.meta, s.placeText]}>{profile.location}</Text></View> : null}
            <View style={s.link}><Text style={s.linkText}>Ver disponibilidad</Text><ChevronRight size={ds.iconSize.md} color={ds.colors.icon.default} /></View>
          </View>
        </TouchableOpacity>
      ))}
      {!shown.length ? (
        <Empty text={specialty || search ? "No encontramos facilitadores con ese filtro. Probá con otra especialidad." : "Todavía no hay facilitadores con turnos disponibles. Volvé pronto."} />
      ) : null}
      {specialty || search ? <Button secondary label="Limpiar filtros" onPress={() => { setSpecialty(""); setSearch(""); }} /> : null}
    </View>
  );
}

/** Carga inicial: tres filas con la geometría de la card de facilitador (foto + nombre, práctica, lugar y enlace). */
function ProfessionalsSkeleton() {
  return (
    <SkeletonGroup label="Cargando facilitadores">
      {Array.from({ length: 3 }, (_, index) => (
        <CardRowSkeleton key={index} thumb={ui.photo}
          lines={[{ text: "subtitle", width: "70%" }, { text: "bodySmall", width: "85%" }, { text: "bodySmall", width: "55%" }, { text: "label", width: "45%" }]} />
      ))}
    </SkeletonGroup>
  );
}

/* Foto 64, radio md (Figma P4.13 · Facilitador/foto), medida del componente. */
const PHOTO = 64;
const s = StyleSheet.create({
  list: { gap: ds.spacing[3] },
  /* Card de facilitador (P4.13): borde border/default, padding spacing/4, gap spacing/3, arriba. */
  card: { flexDirection: "row", alignItems: "flex-start", gap: ds.spacing[3], borderColor: ds.colors.border.default },
  photo: { width: PHOTO, height: PHOTO, borderRadius: ds.radii.md, overflow: "hidden" },
  copy: { flex: 1, minWidth: 0, gap: ds.spacing[1] },
  place: { flexDirection: "row", alignItems: "center", gap: ds.spacing[1] },
  placeText: { flex: 1 },
  name: { ...ds.textStyles.subtitle, color: ds.colors.text.primary },
  meta: { ...ds.textStyles.bodySmall, color: ds.colors.text.secondary },
  link: { flexDirection: "row", alignItems: "center", gap: ds.spacing["0.5"] },
  linkText: { ...ds.textStyles.label, color: ds.colors.text.primary },
});
