/* The Hotels tab: the shared Champagne stays (same component as Home's row
   3) first, then the luxury hotel directory with card perks (The Edit, Fine
   Hotels + Resorts, The Hotel Collection), unchanged. */
import React from "react";
import HotelStays from "./HotelStays.jsx";
import HotelExplorer from "../v7/HotelExplorer.jsx";

export default function HotelsPage({ profile, filter, onSaveProfile }) {
  return (
    <div className="ch-hotels-page" data-testid="champagne-hotels">
      <div className="ch-container">
        <HotelStays profile={profile} headingLevel={1} title="Hotels" />
      </div>
      <HotelExplorer profile={profile} filter={filter} onSaveProfile={onSaveProfile} />
    </div>
  );
}
