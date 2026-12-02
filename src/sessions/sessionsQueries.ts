import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigation } from "@react-navigation/native";
import { useEffect, useState } from "react";
import * as WebBrowser from "expo-web-browser";
import { useAuthSession } from "../auth/auth.queries";
import {
  armCheckoutReturn, CHECKOUT_POLL_INTERVAL_MS, checkoutReturnedSuccessfully, clearCheckoutReturn,
  extendCheckoutReturnIgnore, getCheckoutProcessing, markCheckoutProcessing, shouldPollCheckoutPayments,
  subscribeCheckoutProcessing, syncCheckoutProcessingWithSessions, takeCapturedCheckoutReturnUrl,
  waitForCheckoutReturnUrl,
} from "./checkoutReturn";
import { organizersWithAvailability, withActiveAvailability } from "./professionals";
import { useSesionesEnabled } from "../featureFlags/useSesionesEnabled";
import { supabase } from "../lib/supabase";
import { withBootTimeout } from "../lib/startupBoot";
import { dayStartISO, sessionDay, sessionReturnUrl, type SessionPaymentMethod } from "./sessions";
import {
  bookSession, cancelSession, loadAllAvailability, setSessionPaymentMethod, loadOrganizerAvailability, loadOrganizerContact, loadServicePricing, loadStudentSessions,
  requestCheckoutUrl, reserveSession, respondToSession, type RpcClient,
} from "./sessionsApi";

const client: RpcClient = { rpc: (name, args) => supabase.rpc(name, args) };
// Web portal that serves /api/portal/appointment-checkout (vibes-web).
export const PORTAL_URL = process.env.EXPO_PUBLIC_PORTAL_URL || "https://vibes.gurudevelopers.dev";

export const sessionKeys = {
  all: ["sessions"] as const,
  mine: (userId?: string) => ["sessions", "mine", userId ?? "anonymous"] as const,
  organizer: (organizerId: string) => ["sessions", "organizer", organizerId] as const,
  organizerPhoto: (organizerId: string) => ["sessions", "organizer-photo", organizerId] as const,
  contact: (organizerId: string) => ["sessions", "contact", organizerId] as const,
  pricing: (organizerId: string) => ["sessions", "pricing", organizerId] as const,
};

export function useStudentSessions() {
  const { data: session } = useAuthSession();
  const enabled = useSesionesEnabled();
  return useQuery({
    queryKey: sessionKeys.mine(session?.user.id),
    enabled: enabled && !!session?.user.id,
    queryFn: () => withBootTimeout(loadStudentSessions(client), 15000, "student sessions"),
    staleTime: 15000,
    retry: 1,
    // Poll only after a successful Mercado Pago return, up to CHECKOUT_POLL_MAX_MS. Otherwise refetch on focus.
    refetchInterval: (query) => {
      const sessions = query.state.data?.sessions;
      syncCheckoutProcessingWithSessions(sessions);
      return shouldPollCheckoutPayments(sessions) ? CHECKOUT_POLL_INTERVAL_MS : false;
    },
  });
}


/** Foto del facilitador (`learning_profiles.image_url`). `portal_student_sessions('list')` no la devuelve. */
export function useOrganizerProfilePhoto(organizerId: string | undefined) {
  return useQuery({
    queryKey: sessionKeys.organizerPhoto(organizerId ?? ""),
    enabled: Boolean(organizerId),
    queryFn: async () => {
      const { data, error } = await supabase.from("learning_profiles").select("image_url").eq("id", organizerId!).maybeSingle();
      if (error) throw error;
      return data?.image_url ?? null;
    },
    staleTime: 5 * 60_000,
    retry: 1,
  });
}

export function useOrganizerAvailability(organizerId: string | undefined) {
  const { data: session } = useAuthSession();
  const enabled = useSesionesEnabled();
  return useQuery({
    queryKey: sessionKeys.organizer(organizerId ?? ""),
    enabled: enabled && !!organizerId && !!session?.user.id,
    queryFn: () => withBootTimeout(loadOrganizerAvailability(client, organizerId!, dayStartISO(sessionDay(Date.now()))), 15000, "organizer availability"),
    staleTime: 15000,
    retry: 1,
  });
}

export function useOrganizerContact(organizerId: string | undefined) {
  const { data: session } = useAuthSession();
  const enabled = useSesionesEnabled();
  return useQuery({
    queryKey: sessionKeys.contact(organizerId ?? ""),
    enabled: enabled && !!organizerId && !!session?.user.id,
    queryFn: () => loadOrganizerContact(client, organizerId!),
    staleTime: 5 * 60000,
    retry: false,
  });
}

export function useServicePricing(organizerId: string | undefined) {
  const { data: session } = useAuthSession();
  const enabled = useSesionesEnabled();
  return useQuery({
    queryKey: sessionKeys.pricing(organizerId ?? ""),
    enabled: enabled && !!organizerId && !!session?.user.id,
    queryFn: () => withBootTimeout(loadServicePricing(client, organizerId!), 15000, "service pricing"),
    staleTime: 15000,
    retry: 1,
  });
}

type SessionAction =
  | { action: "reserve"; organizerId: string; availabilityId: string; startsAt: string; duration: number }
  | { action: "book"; availabilityId: string; startsAt: string; duration: number; paymentMethod: SessionPaymentMethod | null }
  | { action: "set_payment_method"; id: string; paymentMethod: SessionPaymentMethod }
  | { action: "cancel"; id: string }
  | { action: "accept"; id: string }
  | { action: "decline"; id: string };


/** Shared "Procesando pago…" state for a recent checkout return (survives leaving SessionDetail). */
export function useCheckoutProcessing(orderId?: string | null) {
  const [, bump] = useState(0);
  useEffect(() => subscribeCheckoutProcessing(() => bump((count) => count + 1)), []);
  const entry = getCheckoutProcessing(orderId);
  return {
    entry,
    isProcessing: entry?.state === "processing",
    showRetryWarning: entry?.state === "expired",
  };
}

export function useSessionMutation() {
  const queryClient = useQueryClient();
  const enabled = useSesionesEnabled();
  return useMutation({
    mutationFn: async (input: SessionAction) => {
      if (!enabled) throw new Error("LEARNING_DISABLED");
      const run = () => {
        switch (input.action) {
          case "reserve": return reserveSession(client, input.organizerId, input.availabilityId, input.startsAt, input.duration);
          case "book": return bookSession(client, input.availabilityId, input.startsAt, input.duration, input.paymentMethod);
          case "set_payment_method": return setSessionPaymentMethod(client, input.id, input.paymentMethod);
          case "cancel": return cancelSession(client, input.id);
          default: return respondToSession(client, input.id, input.action);
        }
      };
      return await withBootTimeout(Promise.resolve(run()), 15000, "session action");
    },
    retry: false,
    onSettled: () => queryClient.invalidateQueries({ queryKey: sessionKeys.all }),
  });
}

function dismissCheckoutBrowser() {
  try { WebBrowser.dismissAuthSession(); } catch { /* already closed, or no session on this platform */ }
}

/** Opens the Mercado Pago web checkout. On a successful return, closes the browser, opens Mis actividades
 * and marks the order as processing until the webhook confirms or CHECKOUT_POLL_MAX_MS elapses. */
export function useSessionCheckout() {
  const queryClient = useQueryClient();
  const nav = useNavigation<any>();
  return useMutation({
    mutationFn: async ({ orderId, bookingId }: { orderId: string; bookingId: string }) => {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (!token) throw new Error("Iniciá sesión nuevamente para continuar con el pago.");
      const url = await requestCheckoutUrl(fetch, PORTAL_URL, token, orderId);
      armCheckoutReturn(bookingId);
      const returnUrl = sessionReturnUrl(bookingId);
      // The OS may deliver the return URL to Linking instead of (or as well as) the auth session.
      const result = await Promise.race([
        WebBrowser.openAuthSessionAsync(url, returnUrl),
        waitForCheckoutReturnUrl(bookingId).then((captured) => (
          captured ? { type: "success" as const, url: captured } : new Promise<never>(() => {})
        )),
      ]);
      dismissCheckoutBrowser();
      const returnedUrl = (result.type === "success" ? result.url : null) ?? takeCapturedCheckoutReturnUrl();
      if (checkoutReturnedSuccessfully(returnedUrl, bookingId)) {
        return { outcome: "paid" as const, bookingId, orderId, url: returnedUrl ?? undefined, type: "success" as const };
      }
      clearCheckoutReturn();
      return { outcome: "cancel" as const, bookingId, orderId, type: result.type, url: returnedUrl ?? undefined };
    },
    retry: false,
    onSuccess: (result) => {
      if (result.outcome !== "paid") return;
      extendCheckoutReturnIgnore();
      markCheckoutProcessing(result.orderId, result.bookingId);
      // ClassesTab is the Activities tab (label follows the clases/sesiones flags). `section: "mine"` opens Mis actividades.
      nav.navigate("Tab", { screen: "ClassesTab", params: { section: "mine" } });
    },
    onError: () => {
      dismissCheckoutBrowser();
      clearCheckoutReturn();
    },
    // The payment is credited by the webhook; the return URL never marks it as paid. Cancel/dismiss stays put and refreshes.
    onSettled: () => queryClient.invalidateQueries({ queryKey: sessionKeys.all }),
  });
}

export type Professional = {
  id: string;
  kind: "teacher" | "place";
  name: string;
  description: string;
  specialties: string[];
  image_url: string | null;
  location: string;
  modality: string;
  published: boolean;
  approved?: boolean;
};

/**
 * Published and approved learning profiles with active session availability (Explorar › Sesiones).
 * Availability comes from portal_scheduler('get') without organizer, the same windows
 * ProfessionalDetail shows; profiles that only give classes are left out.
 */
export function useProfessionals() {
  const { data: session } = useAuthSession();
  const enabled = useSesionesEnabled();
  return useQuery({
    queryKey: ["sessions", "professionals", session?.user.id ?? "anonymous"] as const,
    enabled: enabled && !!session?.user.id,
    queryFn: async () => {
      const [profiles, windows] = await withBootTimeout(
        Promise.all([
          Promise.resolve(supabase.from("learning_profiles").select("id,kind,name,description,specialties,image_url,location,modality,published,approved").eq("published", true).eq("approved", true).order("name").limit(500)),
          loadAllAvailability(client, dayStartISO(sessionDay(Date.now()))),
        ]),
        15000,
        "professionals"
      );
      if (profiles.error) throw profiles.error;
      return withActiveAvailability((profiles.data ?? []) as Professional[], organizersWithAvailability(windows));
    },
    staleTime: 60000,
    retry: 1,
  });
}
