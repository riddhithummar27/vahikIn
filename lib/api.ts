import {alerts,trips as demoTrips,trucks} from './demo';

export type Connectivity='online'|'stale'|'offline'|'never_seen';
export type Motion='moving'|'stopped'|'unknown';
export type PositionStatus='valid'|'no_fix'|'stale'|'unknown';
export type TripStatus='planned'|'active'|'arrived'|'completed'|'cancelled';
export type AlertLifecycle='open'|'acknowledged'|'resolved';
export type VehiclePosition={lat:number;lon:number;hacc_m:number|null;recorded_at:string;speed_mps:number|null;heading_deg:number|null};
/** Mirrors the shared vehicle item in handbook volume 03, page 07. */
export type ApiVehicle={vehicle_id:string;label:string;version:number;connectivity:Connectivity;motion:Motion;position_status:PositionStatus;position:VehiclePosition|null;last_contact_at:string|null;expected_interval_s:number;trip_id:string|null;trip_status:TripStatus|null;open_alert_count:number};
export type VehicleListResponse={items:ApiVehicle[];next_cursor:string|null};
export type ApiError={error:{code:string;message:string;request_id:string}};
const requestId=()=>`demo-${Math.random().toString(36).slice(2,10)}`;

/** Mock adapter. Fixture values are fictional; endpoints beyond the shared vehicle read remain provisional. */
export const mockApi={
 async vehicles(signal?:AbortSignal):Promise<VehicleListResponse>{
  if(signal?.aborted)throw new DOMException('Request cancelled','AbortError');
  return {items:trucks.map(t=>({vehicle_id:t.id,label:t.label,version:1,connectivity:t.connectivity.toLowerCase().replace(' ','_') as Connectivity,motion:t.status==='Moving'?'moving':t.status==='Stopped'?'stopped':'unknown',position_status:t.status==='Never seen'?'unknown':t.status==='Stale'||t.status==='Offline'?'stale':t.status==='GPS unavailable'?'no_fix':'valid',position:t.gps&&t.lat!==null&&t.lon!==null?{lat:t.lat,lon:t.lon,hacc_m:18,recorded_at:new Date(t.gps).toISOString(),speed_mps:t.speed===null?null:Number((t.speed/3.6).toFixed(2)),heading_deg:t.heading}:null,last_contact_at:t.contact==='—'?null:new Date(t.contact).toISOString(),expected_interval_s:30,trip_id:t.trip,trip_status:t.trip?demoTrips.find(trip=>trip.id===t.trip)?.status.toLowerCase() as TripStatus||null:null,open_alert_count:t.alerts})),next_cursor:null};
 },
 async trips(signal?:AbortSignal){if(signal?.aborted)throw new DOMException('Request cancelled','AbortError');return{items:demoTrips,next_cursor:null}},
 async alerts(signal?:AbortSignal){if(signal?.aborted)throw new DOMException('Request cancelled','AbortError');return{items:alerts,next_cursor:null}},
 async updateAlert(id:string,expectedVersion:number,status:AlertLifecycle,feedback?:'useful'|'routine'|'unknown'):Promise<{request_id:string;data?:{id:string;status:AlertLifecycle;feedback?:string;version:number};error?:ApiError['error']}>{if(expectedVersion!==1)return{request_id:requestId(),error:{code:'VERSION_CONFLICT',message:'Alert changed since it was opened.',request_id:requestId()}};return{request_id:requestId(),data:{id,status,feedback,version:2}}}
};
export async function getVehicles(signal?:AbortSignal):Promise<VehicleListResponse>{
 if(process.env.NEXT_PUBLIC_API_MODE==='backend'){
  const r=await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/api/v1/vehicles?limit=50`,{signal,credentials:'include',headers:{Accept:'application/json'}});
  if(!r.ok)throw new Error(`Vehicle request failed (${r.status})`);
  return r.json() as Promise<VehicleListResponse>;
 }
 return mockApi.vehicles(signal);
}
