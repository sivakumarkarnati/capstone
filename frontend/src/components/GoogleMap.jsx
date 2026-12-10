import { useEffect, useRef, useState } from 'react';

const GOOGLE_MAPS_SCRIPT_ID = 'ecocollect-google-maps';

function loadGoogleMaps(apiKey) {
  if (!apiKey) return Promise.reject(new Error('Google Maps API key is not configured.'));
  if (window.google?.maps) return Promise.resolve(window.google);

  return new Promise((resolve, reject) => {
    const existing = document.getElementById(GOOGLE_MAPS_SCRIPT_ID);
    if (existing) {
      existing.addEventListener('load', () => resolve(window.google), { once: true });
      existing.addEventListener('error', reject, { once: true });
      return;
    }
    const script = document.createElement('script');
    script.id = GOOGLE_MAPS_SCRIPT_ID;
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&libraries=places,geometry&v=weekly`;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(window.google);
    script.onerror = () => reject(new Error('Google Maps failed to load.'));
    document.head.appendChild(script);
  });
}

export default function GoogleMap({ centres = [], selectedCentre, customerLocation, agentLocation, height = '460px' }) {
  const mapRef = useRef(null);
  const mapInstance = useRef(null);
  const markers = useRef([]);
  const [error, setError] = useState('');
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;

  useEffect(() => {
    if (!apiKey) {
      return;
    }
    let cancelled = false;
    loadGoogleMaps(apiKey)
      .then((google) => {
        if (cancelled || !mapRef.current) return;
        const centre = selectedCentre
          ? { lat: Number(selectedCentre.latitude), lng: Number(selectedCentre.longitude) }
          : customerLocation
            ? { lat: customerLocation.lat, lng: customerLocation.lng }
            : { lat: 20.5937, lng: 78.9629 };
        mapInstance.current = new google.maps.Map(mapRef.current, {
          center: centre,
          zoom: selectedCentre || customerLocation ? 11 : 5,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: true,
        });
      })
      .catch((err) => setError(err.message));
    return () => { cancelled = true; };
  }, [apiKey]);

  useEffect(() => {
    if (!mapInstance.current || !window.google?.maps) return;
    const google = window.google;
    markers.current.forEach((marker) => marker.setMap(null));
    markers.current = [];

    const bounds = new google.maps.LatLngBounds();
    const addMarker = (position, title, iconUrl, label) => {
      const marker = new google.maps.Marker({
        position,
        map: mapInstance.current,
        title,
        icon: iconUrl ? { url: iconUrl, scaledSize: new google.maps.Size(36, 36) } : undefined,
        label: label ? { text: label, color: '#14532D', fontWeight: '700' } : undefined,
      });
      markers.current.push(marker);
      bounds.extend(position);
      return marker;
    };

    if (customerLocation) addMarker(customerLocation, 'Your location', null);
    if (agentLocation) addMarker(agentLocation, 'Pickup agent', null, 'A');
    centres.forEach((centre) => {
      const marker = addMarker(
        { lat: Number(centre.latitude), lng: Number(centre.longitude) },
        centre.name,
        null,
      );
      if (centre.navigation_url) {
        const container = document.createElement('div');
        container.style.maxWidth = '240px';
        const titleEl = document.createElement('strong');
        titleEl.textContent = centre.name || '';
        container.appendChild(titleEl);
        if (centre.address) {
          container.appendChild(document.createElement('br'));
          container.appendChild(document.createTextNode(centre.address));
        }
        container.appendChild(document.createElement('br'));
        const link = document.createElement('a');
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.href = centre.navigation_url;
        link.textContent = 'Get directions';
        container.appendChild(link);
        const info = new google.maps.InfoWindow({ content: container });
        marker.addListener('click', () => info.open(mapInstance.current, marker));
      }
    });
    if (centres.length || customerLocation || agentLocation) {
      mapInstance.current.fitBounds(bounds);
    }
  }, [centres, customerLocation, agentLocation, selectedCentre]);

  useEffect(() => {
    if (!mapInstance.current || !selectedCentre) return;
    mapInstance.current.panTo({
      lat: Number(selectedCentre.latitude),
      lng: Number(selectedCentre.longitude),
    });
    mapInstance.current.setZoom(12);
  }, [selectedCentre]);

  if (error) {
    return (
      <div className="flex items-center justify-center rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900" style={{ height }}>
        {error}
      </div>
    );
  }
  if (!apiKey) {
    const location = selectedCentre
      ? `${selectedCentre.latitude},${selectedCentre.longitude}`
      : customerLocation
        ? `${customerLocation.lat},${customerLocation.lng}`
        : agentLocation
          ? `${agentLocation.lat},${agentLocation.lng}`
          : '20.5937,78.9629';
    return (
      <iframe
        title="EcoCollect Google Maps location"
        src={`https://www.google.com/maps?q=${encodeURIComponent(location)}&z=${selectedCentre || customerLocation || agentLocation ? 12 : 5}&output=embed`}
        style={{ height, border: 0 }}
        className="h-full w-full rounded-2xl"
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
      />
    );
  }
  return <div ref={mapRef} style={{ height }} className="h-full w-full rounded-2xl" />;
}
