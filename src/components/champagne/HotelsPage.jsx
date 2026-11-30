/* The Hotels tab: the real hotel directory (The Edit, Fine Hotels + Resorts,
   The Hotel Collection). Opening a hotel prices a stay (HotelStay.jsx). */
import React from "react";
import HotelExplorer from "../v7/HotelExplorer.jsx";

export default function HotelsPage({ profile, filter, onSaveProfile }) {
  return (
    <div className="ch-hotels-page" data-testid="champagne-hotels">
      <HotelExplorer profile={profile} filter={filter} onSaveProfile={onSaveProfile} />
    </div>
  );
}
