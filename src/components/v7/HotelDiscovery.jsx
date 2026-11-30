import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowUpRight, Bookmark, Check, MapPin, Search, SlidersHorizontal, X } from "lucide-react";
import catalog from "../../data/hotels/workbook.generated.json";
import photography from "../../data/hotels/photos.generated.json";
import { normalizeProfile } from "../../engine/profileDefaults.js";
import { estimateStay, filterStays, programAccess, discoveryMark, discoveryMarksWith, PROGRAM_LABELS } from "../../engine/v5/hotelDiscovery.js";
import { cardDisplayName } from "../../data/cardNames.js";
import { BY_ID } from "../../data/cards/index.js";
import HotelMapView from "./HotelMapView.jsx";
import { buildMarkers } from "../../engine/v5/hotelWorld.js";
import { programBadge, programInfo, PROGRAM_MENU_LABEL, PROGRAM_MENU_NOTE } from "../../engine/v5/hotelPrograms.js";
import "../../styles/v7/hotelDiscovery.css";
import publicDirectory from "../../data/hotels/programHotels.public.json";
import publicPhotos from "../../data/hotels/programHotelPhotos.public.json";
import { HotelStayDialog, HotelPhoto } from "../champagne/HotelStay.jsx";
const money=n=>`$${Math.round(n).toLocaleString("en-US")}`;
/* Photos: the workbook's own, else the public directory's free-licensed photo
   of the same hotel (matched by name). */
const nameKey=s=>String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
const publicPhotoByName=new Map(publicDirectory.hotels.filter(h=>publicPhotos.photos[h.id]).map(h=>{const p=publicPhotos.photos[h.id];return [nameKey(h.name),{url:p.src,filePage:p.page,author:p.author,license:p.license,licenseUrl:p.licenseUrl}];}));
const hotels=catalog.hotels.map(h=>({...h,photo:photography.photos[h.id]||publicPhotoByName.get(nameKey(h.name))||null}));
export const WORKBOOK_PHOTO_COUNT={total:hotels.length,withPhoto:hotels.filter(h=>h.photo).length};
const countries=[...new Set(hotels.map(h=>h.country))].sort();
const count=n=>n.toLocaleString("en-US");
function PropertyPhoto({hotel,hero=false}) {
 const [failed,setFailed]=useState(false);
 return hotel.photo&&!failed?<img src={hotel.photo.url} alt={`${hotel.name}, ${hotel.city}`} loading={hero?"eager":"lazy"} decoding="async" onError={()=>setFailed(true)}/>:<div className="stay-no-photo"><span>{hotel.city}</span><small>Property photo unavailable</small></div>;
}
function PropertyMap({rows,onChoose,onPick}) {
 const {markers,unmapped}=useMemo(()=>buildMarkers(rows,h=>h.coords),[rows]);
 return <HotelMapView markers={markers} unmapped={unmapped.length} ariaLabel="Map of workbook hotel locations" onShowCity={m=>onChoose(m.name)} onPickHotel={onPick} priceOf={h=>h.averageNightly}/>;
}
/* Which of this hotel's programs the person's cards unlock, in plain words. */
function accessLine(h,profile) {
 const held=h.programs.filter(p=>programAccess(p,profile).held.length);
 if(held.length)return <><Check size={12}/> Credit applies: {held.map(p=>programInfo(p).name).join(" + ")} via your {[...new Set(held.flatMap(p=>programAccess(p,profile).held.map(id=>cardDisplayName(BY_ID[id]))))].join(", ")}</>;
 return `Needs ${[...new Set(h.programs.map(p=>programInfo(p).card))].join(" or ")} for the hotel credit`;
}
export default function HotelDiscovery({profile:raw,onSaveProfile,onCreditView,initialSearch=""}) {
 const profile=useMemo(()=>normalizeProfile(raw),[raw]);
 const [query,setQuery]=useState(initialSearch),[programs,setPrograms]=useState([]),[country,setCountry]=useState("");
 const [scope,setScope]=useState("under350"),[savedOnly,setSavedOnly]=useState(false),[heldOnly,setHeldOnly]=useState(false),[sort,setSort]=useState("photos"),[view,setView]=useState("list"),[shown,setShown]=useState(24),[selected,setSelected]=useState(null);
 const marks=Object.fromEntries(hotels.map(h=>[h.id,discoveryMark(profile,h)]));
 const saveHotel=id=>onSaveProfile?.({...profile,hotelMarks:discoveryMarksWith(profile,hotels.find(h=>h.id===id),marks[id]==="stay"?null:"stay")});
 const rows=useMemo(()=>filterStays(hotels,{query,programs,country,maxPrice:scope==="under350"?350:Infinity,includeUnpriced:scope==="all",savedOnly,marks,sort,heldOnly,profile}),[query,programs,country,scope,savedOnly,marks,sort,heldOnly,profile]);
 useEffect(()=>setShown(24),[query,programs,country,scope,savedOnly,heldOnly,sort]);
 const feature=hotels.find(h=>h.photo&&h.averageNightly<350)||hotels.find(h=>h.photo);
 const toggle=p=>setPrograms(programs.includes(p)?programs.filter(x=>x!==p):[...programs,p]);
 const savedCount=Object.values(marks).filter(m=>m==="stay").length;
 return <section className="page stay-discovery" data-testid="hotel-discovery">
  <header className="stay-hero">
   <div className="stay-hero-copy"><p className="t-eyebrow">THE CARDWISE HOTEL EDIT</p><h1>Find a<br/>remarkable stay.</h1><p className="stay-intro">Explore exceptional hotels. See where your cards work, what a stay could cost, and what the credit actually saves.</p>
    <div className="stay-hero-meta"><span><strong>{count(hotels.length)}</strong> hotels</span><span><strong>3</strong> collections</span><span>Research collected<br/><strong>Nov 24, 2026</strong></span></div>
   </div>
   {feature?<button className="stay-feature" onClick={()=>setSelected(feature)} aria-label={`Explore featured ${feature.name}`}><HotelPhoto hotel={feature} eager className="stay-feature-img"/><span className="stay-feature-caption"><span>{feature.city}, {feature.country}<strong>{feature.name}</strong></span><ArrowUpRight size={24}/></span></button>:<div className="stay-feature stay-feature-empty"><MapPin size={48}/><span>Every stay starts with a place.</span><small>Verified property photography is being matched.</small></div>}
  </header>
  <div className="stay-search-bar"><Search size={20} aria-hidden="true"/><input type="search" aria-label="Search hotels, cities or countries" placeholder="Where would you like to stay?" value={query} onChange={e=>setQuery(e.target.value)}/><select aria-label="Country" value={country} onChange={e=>setCountry(e.target.value)}><option value="">Anywhere</option>{countries.map(c=><option key={c}>{c}</option>)}</select></div>
  <p className="stay-programs-label" id="stay-programs-label" data-testid="program-menu-label"><strong>{PROGRAM_MENU_LABEL}</strong></p><div className="stay-collections" role="group" aria-labelledby="stay-programs-label">{Object.entries(PROGRAM_LABELS).map(([p,label])=><button type="button" key={p} aria-pressed={programs.includes(p)} onClick={()=>toggle(p)}><span className={`stay-collection-symbol ${p}`}>{p==="edit"?"e.":p==="fhr"?"FHR":"THC"}</span><span>{label} ({programInfo(p).issuer})<small>{count(catalog.metadata.programCounts[p])} hotels · {programInfo(p).card}</small></span>{programs.includes(p)&&<Check size={16}/>}</button>)}</div>
  <p className="stay-programs-note t-caption" data-testid="program-note">{PROGRAM_MENU_NOTE} {programs.length?`Showing ${programs.map(p=>programInfo(p).label).join(" + ")} only.`:"Showing all three programs."}</p>
  <div className="stay-toolbar">
   <div className="stay-scope">{[["under350","Under $350"],["priced","All priced"],["all","All hotels"]].map(([k,label])=><button key={k} aria-pressed={scope===k} onClick={()=>setScope(k)}>{label}</button>)}</div>
   <button className="stay-filter-toggle" aria-pressed={heldOnly} onClick={()=>setHeldOnly(!heldOnly)}>With my cards</button>
   <button className="stay-filter-toggle" aria-pressed={savedOnly} onClick={()=>setSavedOnly(!savedOnly)}><Bookmark size={14}/> Saved stays{savedCount?` (${savedCount})`:""}</button>
   <div className="stay-view" role="radiogroup" aria-label="Hotel view">{["list","map"].map(v=><button key={v} role="radio" aria-checked={view===v} onClick={()=>setView(v)}>{v==="list"?"Gallery":"Map"}</button>)}</div>
  </div>
  <div className="stay-results-head"><div><h2>{savedOnly?"Your saved stays":query?`Stays matching “${query}”`:"Places worth discovering"}</h2><p>{count(rows.length)} hotels{scope==="under350"?" under $350 before taxes":""} · Public-rate snapshots, not live quotes</p></div><label><SlidersHorizontal size={14}/><select aria-label="Sort hotels" value={sort} onChange={e=>setSort(e.target.value)}><option value="photos">With photos first</option><option value="price">Price: low to high</option><option value="name">Hotel name</option></select></label></div>
  {view==="map"?<PropertyMap rows={rows} onChoose={city=>{setQuery(city);setView("list");}} onPick={h=>setSelected(h)}/>:<>
   {!rows.length&&<div className="stay-empty"><MapPin size={30}/><h3>No stays match these filters.</h3><p>Try another place or widen the price range.</p><button className="btn btn-quiet" onClick={()=>{setQuery("");setPrograms([]);setCountry("");setHeldOnly(false);setSavedOnly(false);setScope("all");}}>Reset filters</button></div>}
   <ul className="stay-grid" aria-label="Hotel results">{rows.slice(0,shown).map(h=><li className="stay-card" key={h.id}>
    <div className="stay-card-photo"><button onClick={()=>setSelected(h)} aria-label={`Explore ${h.name}`}><HotelPhoto hotel={h} width={500} className="stay-card-img"/></button><span className="stay-programs">{h.programs.map(p=><span key={p} title={programInfo(p).label}>{programBadge(p)}</span>)}</span><button className="stay-save" aria-label={`${marks[h.id]==="stay"?"Unsave":"Save"} ${h.name}`} aria-pressed={marks[h.id]==="stay"} onClick={()=>saveHotel(h.id)}><Bookmark size={18} fill={marks[h.id]==="stay"?"currentColor":"none"}/></button></div>
    <div className="stay-card-body"><p className="stay-location">{h.city}, {h.country}</p><button className="stay-card-title" onClick={()=>setSelected(h)}>{h.name}</button><p className="stay-brand">{h.brand||"Independent hotel"}</p><div className="stay-card-bottom"><div>{h.averageNightly==null?<strong className="stay-price-missing">Price unavailable</strong>:<><strong className="stay-card-price">{money(h.averageNightly)}</strong><span> / night</span><small>Average before taxes · Nov 24</small></>}</div><button className="stay-details-link" aria-label={`View details for ${h.name}`} onClick={()=>setSelected(h)}><ArrowUpRight size={20}/></button></div><p className="stay-access">{accessLine(h,profile)}</p></div>
   </li>)}</ul>
   {rows.length>shown&&<div className="stay-more"><button className="btn btn-quiet" onClick={()=>setShown(shown+24)}>Discover more stays ({count(rows.length-shown)} left)</button></div>}
  </>}
  <footer className="stay-provenance"><p className="t-eyebrow">A clearer view of the price</p><p>Prices are averages of public booking-site rates for sampled nights in December 2026–February 2027, collected November 24, 2026. Taxes, resort fees and card-program pricing may add to the total. A hotel’s inclusion does not confirm availability for your dates.</p><details><summary>Sources, coverage and photography</summary><p>{catalog.metadata.coverageNote}</p><p>Imported {count(catalog.metadata.sourceRows)} workbook rows; {catalog.metadata.exactDuplicateRowsMerged} exact duplicate identities merged. {count(photography.coverage)} properties have an attributed, verified public photograph. Missing photos are labeled; no unrelated hotel photographs stand in for them.</p><p>{catalog.metadata.workbookNotes['Avg nightly']}</p></details>{onCreditView&&<button className="link" onClick={onCreditView}>Open hotel-credit estimates from your plan <ArrowUpRight size={14}/></button>}</footer>
  {selected&&<HotelStayDialog hotel={selected} profile={profile} onClose={()=>setSelected(null)}/>}
 </section>;
}
