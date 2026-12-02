import React from "react";
import { StyleSheet, View } from "react-native";
import { useNavigation } from "@react-navigation/native";
import { Page } from "../components/learning/LearningUI";
import { BookingRow, DayTitle } from "../components/activities/BookingRow";
import { CardRowSkeleton, SkeletonGroup } from "../components/ui/Skeleton";
import { Text } from "../components/Typography";
import { useMyBookings } from "../src/activities/myBookingsQueries";
import { fullDayTitle, groupByDay, pastBookings } from "../src/activities/myBookings";
import * as ds from "../src/theme/tokens";

/** Historial de Mis actividades (P4.3 "Ver historial"): reservas pasadas, de la más reciente a la más vieja. */
export default function MyBookingsHistory() {
  const navigation = useNavigation<any>();
  const { bookings, isLoading } = useMyBookings();
  const groups = groupByDay(pastBookings(bookings));
  return (
    <Page title="Historial">
      {isLoading && !bookings.length ? (
        <SkeletonGroup label="Cargando tu historial">
          {[0, 1, 2].map(index => <CardRowSkeleton key={index} lines={[{ text: "label", width: "20%" }, { text: "subtitle", width: "60%" }, { text: "bodySmall", width: "80%" }]} pill chevron />)}
        </SkeletonGroup>
      ) : groups.length ? groups.map(group => (
        <View key={group.key} style={styles.group}>
          <DayTitle>{fullDayTitle(group.key)}</DayTitle>
          {group.items.map(item => <BookingRow key={item.id} booking={item} onPress={() => navigation.navigate(item.target.route, item.kind === "session" ? { id: item.target.id, readOnly: true } : { id: item.target.id })} />)}
        </View>
      )) : <Text style={styles.empty}>Todavía no hay actividades en tu historial.</Text>}
    </Page>
  );
}

const styles = StyleSheet.create({
  group: { gap: ds.spacing[3] },
  empty: { ...ds.textStyles.body, color: ds.colors.text.secondary },
});
