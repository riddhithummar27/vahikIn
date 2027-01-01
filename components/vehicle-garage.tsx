'use client';

import { useState } from 'react';
import { formatAge, trucks, type Truck } from '../lib/demo';

function TruckProfileArt() {
  return <svg className="garage-truck-art" viewBox="0 0 720 220" role="img" aria-labelledby="garage-truck-title garage-truck-description">
    <title id="garage-truck-title">Representative commercial truck profile</title>
    <desc id="garage-truck-description">Technical side illustration of a tractor and cargo trailer. It is illustrative and does not depict a live camera view or verified digital twin.</desc>
    <defs><linearGradient id="trailer" x2="0" y2="1"><stop stopColor="#e4e6de"/><stop offset="1" stopColor="#bec5bb"/></linearGradient><linearGradient id="cab" x2="0" y2="1"><stop stopColor="#77877b"/><stop offset="1" stopColor="#34463b"/></linearGradient></defs>
    <path d="M30 172h656" stroke="currentColor" strokeOpacity=".25"/>
    <path d="M73 51h377q11 0 11 11v99H73z" fill="url(#trailer)" stroke="#758078" strokeWidth="2"/>
    <path d="M86 65h353v2H86zm0 11h353v1H86zm0 11h353v1H86zm0 11h353v1H86zm0 11h353v1H86zm0 11h353v1H86zm0 11h353v1H86zm0 11h353v1H86zm0 11h353v1H86z" fill="#89948c" opacity=".55"/>
    <path d="M461 99h87q13 0 20 12l34 50v10H461z" fill="url(#cab)" stroke="#27382d" strokeWidth="2"/>
    <path d="M485 108h54q7 0 11 7l22 31h-87z" fill="#1e2b2a" stroke="#b1c0b4" strokeWidth="2"/>
    <path d="M470 151h112l19 12H470z" fill="#25352d"/>
    <path d="M459 164h143" stroke="#1b4b36" strokeWidth="5"/>
    <path d="M462 172h17m88 0h15" stroke="#c89345" strokeWidth="7" strokeLinecap="square"/>
    <path d="M88 51v110m347-110v110" stroke="#f7f7f1" strokeWidth="2" opacity=".75"/>
    <path d="M115 63h282v2H115z" fill="#fff" opacity=".6"/>
    <g fill="#19211c" stroke="#b7bdb3" strokeWidth="5"><circle cx="161" cy="164" r="22"/><circle cx="374" cy="164" r="22"/><circle cx="507" cy="164" r="22"/><circle cx="565" cy="164" r="22"/></g>
    <g fill="#d2d8cf"><circle cx="161" cy="164" r="7"/><circle cx="374" cy="164" r="7"/><circle cx="507" cy="164" r="7"/><circle cx="565" cy="164" r="7"/></g>
    <path d="M49 183h610" stroke="currentColor" strokeOpacity=".12" strokeDasharray="2 8"/>
    <text x="74" y="34" fill="currentColor" fontFamily="monospace" fontSize="9" letterSpacing="2">ILLUSTRATIVE VEHICLE PROFILE / NOT LIVE IMAGERY</text>
  </svg>;
}

function valueOrDash(value: string | number | null | undefined) { return value === null || value === undefined || value === '' ? 'N/A' : String(value); }

export function VehicleGarage({ selected, onSelect, notify }: { selected: Truck | null; onSelect: (truck: Truck) => void; notify: (message: string) => void }) {
  const [search, setSearch] = useState('');
  const current = selected || trucks[0];
  const rows = trucks.filter(t => `${t.id} ${t.label} ${t.route}`.toLowerCase().includes(search.toLowerCase()));
  return <div className="garage-page">
    <div className="page-heading generic-heading"><div><div className="eyebrow">FLEET SYSTEMS <span>·</span> VEHICLE GARAGE</div><h1>Vehicle profile</h1><p>Confirmed vehicle state, last valid position and device contact.</p></div><span className="garage-record">RECORD <b>{current.id}</b></span></div>
    <section className="garage-profile" aria-label={`${current.label} vehicle profile`}>
      <div className="garage-stage"><div className="garage-art-wrap"><TruckProfileArt/></div><div className="garage-identity"><span className="section-kicker">VEHICLE / {current.label.toUpperCase()}</span><h2>{current.id}</h2><p>{current.route}</p><div className="garage-status"><i className={`status-dot ${current.status.toLowerCase().replaceAll(' ','-')}`}/>{current.status}<span>·</span>{current.connectivity}</div><div className="garage-location"><span>LATEST VALID POSITION</span><strong>{current.gps ? `${current.city} · ${formatAge(current.gps)}` : 'No valid GPS fix available'}</strong></div></div></div>
      <div className="garage-telemetry"><div className="garage-telemetry-head"><span className="section-kicker">DEVICE & TELEMETRY</span><span>LIVE VALUES REQUIRE DEVICE DATA</span></div><div className="garage-metrics">
        <div className="garage-metric"><span>Current speed</span><strong>{current.speed === null ? 'N/A' : `${current.speed} km/h`}</strong></div>
        <div className="garage-metric"><span>Last device contact</span><strong>{valueOrDash(current.contact)}</strong></div>
        <div className="garage-metric"><span>Battery</span><strong>N/A</strong></div>
        <div className="garage-metric"><span>Ignition</span><strong>N/A</strong></div>
        <div className="garage-metric"><span>External power</span><strong>N/A</strong></div>
        <div className="garage-metric"><span>GPS quality</span><strong>N/A</strong></div>
        <div className="garage-metric"><span>Device health</span><strong>N/A</strong></div>
        <div className="garage-metric"><span>Tamper status</span><strong>N/A</strong></div>
      </div></div>
    </section>
    <section className="garage-inventory"><div className="garage-inventory-head"><div><span className="section-kicker">FLEET REGISTER / {String(rows.length).padStart(2,'0')} RECORDS</span><h2>Vehicle inventory</h2></div><label className="search-box"><input aria-label="Search vehicle inventory" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Find by registration or route"/></label></div>
      <div className="garage-inventory-list" role="listbox" aria-label="Vehicle inventory">{rows.map((t,i)=><button className={`garage-inventory-row ${t.id===current.id?'selected':''}`} key={t.id} onClick={()=>{onSelect(t);notify(`Selected ${t.id} vehicle profile`)}} role="option" aria-selected={t.id===current.id}><span className="garage-index">{String(i+1).padStart(2,'0')}</span><strong className="mono">{t.id}</strong><span>{t.route}</span><span className="garage-row-status">{t.status}</span><span className="garage-row-time">{formatAge(t.gps)}</span><span className="garage-row-arrow" aria-hidden="true">↗</span></button>)}</div>
      <p className="garage-footnote">Illustration is representative only. Battery, ignition, power, GPS-quality, device-health and tamper values are not supplied by this demo fixture.</p>
    </section>
  </div>;
}
