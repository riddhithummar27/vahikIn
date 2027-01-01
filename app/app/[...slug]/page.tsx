import {notFound} from 'next/navigation';
import FleetApp from '../../../components/fleet-app';
const pages:Record<string,'Fleet'|'Trips'|'Alerts'|'Reports'|'Vehicles'|'Devices'|'Routes & geofences'|'Team members'>={fleet:'Fleet',trips:'Trips',alerts:'Alerts',reports:'Reports','settings/vehicles':'Vehicles','settings/devices':'Devices','settings/routes':'Routes & geofences','settings/members':'Team members'};
export default async function SectionPage({params}:{params:Promise<{slug:string[]}>}){const {slug}=await params;const key=slug.join('/');const page=pages[key];if(!page)notFound();return <FleetApp initialPage={page}/>}
