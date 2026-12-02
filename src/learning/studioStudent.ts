import type { LearningActivity, LearningSession } from "./types";
// Contract: vibes-web/lib/portal/studio.ts, commit 7ad7f8c.
// Gated by the Remote Config `clases` flag (useClasesEnabled); the server kill switch
// private.learning_settings.enabled still applies through learning_actor().
export type StudioActivity = LearningActivity & { organizer_name?: string; cancellation_hours: number; waitlist_enabled: boolean };
export type StudioPack = { id:string; organizer_id:string; name:string; credits:number; valid_days:number; price:number; currency:string; activity_ids:string[]; active:boolean };
export type StudioOrder = { id:string; organizer_id:string; name:string; credits:number; remaining:number; amount:number; currency:string; status:"pending"|"paid"|"refunded"|"cancelled"; expires_at:string|null; created_at:string; activity_ids?:string[] };
export type StudioBooking = { id:string; organizer_id:string; session_id:string; title:string; starts_at:string; ends_at:string; timezone?:string; status:"confirmed"|"waitlist"|"cancelled"; present:boolean|null; cancellation_hours:number };
export type StudioContact = { organizer_id:string; phone:string; whatsapp_opt_in:boolean };
export type StudioStudentData = { activities:StudioActivity[]; sessions:LearningSession[]; packs:StudioPack[]; orders:StudioOrder[]; bookings:StudioBooking[]; contacts:StudioContact[]; routines:{organizer_id:string;organizer_name:string;routine:string;updated_at:string}[]; legacy_enrollments:{activity_id:string;title:string;status:string}[] };
export type StudentAction = "get"|"book"|"cancel"|"contact";
type RpcClient = { rpc:(name:string,args:Record<string,unknown>)=>PromiseLike<{data:unknown;error:unknown}> };
export async function requestStudioStudent<T>(client:RpcClient, action:StudentAction="get", id?:string, values:Record<string,unknown>={}):Promise<T> {
  const result=await client.rpc("portal_student",{p_action:action,p_id:id??null,p_data:values});
  if(result.error) throw result.error;
  return result.data as T;
}
export function studioCreditBalance(orders:StudioOrder[],now=Date.now()) {
  return orders.filter(order=>order.status==="paid" && order.expires_at && Date.parse(order.expires_at)>now).reduce((sum,order)=>sum+order.remaining,0);
}
export const STUDIO_BOOKING_STATUS_LABEL = { confirmed:"Confirmada", waitlist:"Lista de espera", cancelled:"Cancelada" } as const;
export function studioCanCancel(booking:StudioBooking,now=Date.now()) {
  return booking.status==="waitlist" || (booking.status==="confirmed" && Date.parse(booking.starts_at)>now+booking.cancellation_hours*3600000);
}
export function studioBookingWhen(booking:Pick<StudioBooking,"starts_at"|"timezone">) {
  return new Date(booking.starts_at).toLocaleString("es-AR",{timeZone:booking.timezone??"America/Argentina/Buenos_Aires",weekday:"long",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"});
}
export function upcomingStudioBookings(bookings:StudioBooking[],now=Date.now()) {
  return bookings
    .filter((item)=>item.status!=="cancelled" && Date.parse(item.ends_at)>now)
    .sort((a,b)=>Date.parse(a.starts_at)-Date.parse(b.starts_at));
}
/** Historial de clases: confirmadas que ya terminaron y canceladas, de la más reciente a la más antigua.
 * Las reservas próximas quedan en Mis actividades. Una espera que venció sin confirmarse no entra: el alumno no tomó la clase. */
export function pastStudioBookings(bookings:StudioBooking[],now=Date.now()) {
  return bookings
    .filter((item)=>item.status==="cancelled" || (item.status==="confirmed" && Date.parse(item.ends_at)<=now))
    .sort((a,b)=>Date.parse(b.starts_at)-Date.parse(a.starts_at));
}
export function studioStudentError(cause:unknown) {
  const error=cause as {code?:string;message?:string};
  if(error?.code==="PGRST202" || error?.code==="42883") return "La nueva agenda todavía no está habilitada. Podés consultar tus reservas anteriores.";
  const messages:Record<string,string>={CREDITS_REQUIRED:"Necesitás un crédito vigente de un pack compatible con esta clase.",NOT_BOOKABLE:"Este encuentro ya no está disponible.",FULL_CAPACITY:"El cupo está completo. Podés elegir otro encuentro o entrar en espera si está habilitada.",CANCELLATION_CLOSED:"Ya pasó el plazo para cancelar. Contactá al estudio.",ALREADY_ENROLLED:"Ya estás inscripto en la actividad completa.",FORBIDDEN:"No tenés permiso para realizar esta acción.",AUTH_REQUIRED:"Iniciá sesión nuevamente.",LEARNING_DISABLED:"Las clases no están disponibles en este momento. Probá más tarde.",PHONE_REQUIRED:"Ingresá tu teléfono con código de país, usando entre 8 y 15 dígitos."};
  return messages[error?.message??""] ?? "No pudimos completar la operación. Actualizá la agenda y volvé a intentar.";
}
