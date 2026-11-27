'use client';

import { useEffect, useRef } from 'react';
import 'leaflet/dist/leaflet.css';

export default function MandiMap({
  farmLocation,
  mandis = [],
  bestNetMandiId = null,
  selectedMandiId = null,
  onSelectMandi,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);

  useEffect(() => {
    let isMounted = true;

    async function initOrUpdateMap() {
      if (!containerRef.current) return;
      const L = (await import('leaflet')).default;
      if (!isMounted) return;

      const centerLat = farmLocation?.lat || 30.901;
      const centerLng = farmLocation?.lng || 75.8573;

      if (!mapRef.current) {
        mapRef.current = L.map(containerRef.current, {
          center: [centerLat, centerLng],
          zoom: 9,
          scrollWheelZoom: false,
        });

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; OpenStreetMap contributors',
          maxZoom: 18,
        }).addTo(mapRef.current);

        layerGroupRef.current = L.layerGroup().addTo(mapRef.current);
      }

      const map = mapRef.current;
      const layerGroup = layerGroupRef.current;
      layerGroup.clearLayers();

      const boundsPoints = [[centerLat, centerLng]];

      // 1. Farmer's Farm Blue Pin
      const farmIcon = L.divIcon({
        className: 'km-farm-pin',
        html: `<div style="display:flex;align-items:center;gap:4px;background:#1d4ed8;color:#fff;padding:5px 10px;border-radius:9999px;font-weight:800;font-size:11px;border:2px solid #fff;box-shadow:0 4px 10px rgba(0,0,0,0.28);white-space:nowrap;">
          <span>🚜</span><span>Your Farm</span>
        </div>`,
        iconSize: [100, 30],
        iconAnchor: [50, 15],
      });

      L.marker([centerLat, centerLng], { icon: farmIcon, zIndexOffset: 1000 })
        .addTo(layerGroup)
        .bindTooltip(
          `${farmLocation?.district || 'Your Farm'}${farmLocation?.state ? `, ${farmLocation.state}` : ''}`,
          { direction: 'top' }
        );

      // 2. Nearby Mandi Price Pins + Dashed Hub-and-Spoke Lines (with collision offset)
      const seenCoords = new Map();
      mandis.forEach((mandi, idx) => {
        if (typeof mandi.lat !== 'number' || typeof mandi.lng !== 'number') return;

        let pinLat = mandi.lat;
        let pinLng = mandi.lng;
        const coordKey = `${pinLat.toFixed(3)},${pinLng.toFixed(3)}`;
        const count = seenCoords.get(coordKey) || 0;
        seenCoords.set(coordKey, count + 1);

        if (count > 0) {
          const angle = ((count * 137.5) % 360) * (Math.PI / 180);
          pinLat = Number((pinLat + Math.sin(angle) * 0.03).toFixed(4));
          pinLng = Number((pinLng + Math.cos(angle) * 0.03).toFixed(4));
        }

        const isBest = mandi._id === bestNetMandiId;
        const isSelected = mandi._id === selectedMandiId;
        boundsPoints.push([pinLat, pinLng]);

        // Dashed hub-and-spoke visual distance line
        const line = L.polyline(
          [
            [centerLat, centerLng],
            [pinLat, pinLng],
          ],
          {
            color: isBest ? '#15803d' : isSelected ? '#245A3A' : '#64748b',
            weight: isBest || isSelected ? 3 : 2,
            dashArray: '6, 8',
            opacity: isBest || isSelected ? 0.9 : 0.6,
          }
        ).addTo(layerGroup);

        line.bindTooltip(`~${mandi.approxDistanceKm} km (visual link)`, {
          sticky: true,
        });

        // Price Pin Badge
        const bgColor = isBest ? '#16a34a' : '#f59e0b';
        const textColor = isBest ? '#ffffff' : '#1f2937';
        const ringStyle = isSelected
          ? 'box-shadow:0 0 0 4px #1f2a20, 0 6px 14px rgba(0,0,0,0.3);transform:scale(1.08);'
          : 'box-shadow:0 4px 10px rgba(0,0,0,0.25);';
        const starPrefix = isBest ? '★ ' : '';

        const priceIcon = L.divIcon({
          className: 'km-mandi-pin',
          html: `<button type="button" style="cursor:pointer;background:${bgColor};color:${textColor};padding:5px 10px;border-radius:9999px;font-weight:800;font-size:12px;border:2px solid #fff;white-space:nowrap;${ringStyle}">
            ${starPrefix}₹${Math.round(mandi.modalPrice).toLocaleString('en-IN')}
          </button>`,
          iconSize: [96, 30],
          iconAnchor: [48, 15],
        });

        const marker = L.marker([pinLat, pinLng], {
          icon: priceIcon,
          zIndexOffset: isBest ? 900 : isSelected ? 800 : 500 + idx,
        }).addTo(layerGroup);

        marker.bindTooltip(
          `<strong>${mandi.market} Mandi</strong> (${mandi.district})<br/>~${mandi.approxDistanceKm} km • ₹${mandi.modalPrice}/Qtl`,
          { direction: 'top', offset: [0, -10] }
        );

        marker.on('click', () => {
          if (onSelectMandi) onSelectMandi(mandi);
        });
      });

      if (boundsPoints.length > 1) {
        map.fitBounds(boundsPoints, { padding: [45, 45], maxZoom: 11 });
      } else {
        map.setView([centerLat, centerLng], 9);
      }
    }

    initOrUpdateMap();

    return () => {
      isMounted = false;
    };
  }, [farmLocation?.lat, farmLocation?.lng, farmLocation?.district, farmLocation?.state, mandis, bestNetMandiId, selectedMandiId, onSelectMandi]);

  // Cleanup map on unmount
  useEffect(() => {
    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  return (
    <div className="relative w-full h-[360px] sm:h-[420px] rounded-2xl overflow-hidden border border-[#E0DDD0] shadow-xs bg-[#FAF9F3]">
      <div ref={containerRef} className="w-full h-full z-10" />
      <div className="absolute bottom-3 left-3 z-20 bg-white/95 backdrop-blur-xs px-3 py-1.5 rounded-xl border border-[#E0DDD0] shadow-xs text-[11px] font-semibold text-[#39473A] flex flex-wrap items-center gap-3">
        <span className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-blue-600 inline-block" /> Your Farm
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-green-600 inline-block" /> Best Net Profit
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" /> Other Local Mandi
        </span>
        <span className="text-[#5B6C5D]">• Dashed line = approx. road distance</span>
      </div>
    </div>
  );
}
