import * as L from 'leaflet';
import { useEffect, useRef, useState } from 'react';
import type { LatLngTuple } from 'leaflet';
import { coordinatesForPlace, roadCorridorForPlaces } from './road-corridors';

const TILE_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const DEFAULT_CENTER: LatLngTuple = [-13.1339, 27.8493];
const DEFAULT_ZOOM = 5;
const SIMULATION_LOOP_MS = 6_000;

interface MeasuredRoute {
  points: LatLngTuple[];
  cumulativeMeters: number[];
  totalMeters: number;
}

function distanceMeters(from: LatLngTuple, to: LatLngTuple): number {
  const radians = (degrees: number): number => (degrees * Math.PI) / 180;
  const latitudeDelta = radians(to[0] - from[0]);
  const longitudeDelta = radians(to[1] - from[1]);
  const fromLatitude = radians(from[0]);
  const toLatitude = radians(to[0]);
  const haversine =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(fromLatitude) * Math.cos(toLatitude) * Math.sin(longitudeDelta / 2) ** 2;
  return 6_371_008.8 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

function measureRoute(points: LatLngTuple[]): MeasuredRoute {
  const cumulativeMeters = [0];
  for (let index = 1; index < points.length; index += 1) {
    cumulativeMeters.push(
      cumulativeMeters[index - 1]! + distanceMeters(points[index - 1]!, points[index]!),
    );
  }
  return {
    points,
    cumulativeMeters,
    totalMeters: cumulativeMeters.at(-1) ?? 0,
  };
}

function positionAlongRoute(
  route: MeasuredRoute,
  progress: number,
): {
  position: LatLngTuple;
  trail: LatLngTuple[];
} {
  const targetMeters = route.totalMeters * progress;
  let segmentIndex = 0;
  while (
    segmentIndex < route.points.length - 2 &&
    route.cumulativeMeters[segmentIndex + 1]! < targetMeters
  ) {
    segmentIndex += 1;
  }

  const start = route.points[segmentIndex]!;
  const end = route.points[segmentIndex + 1]!;
  const segmentStart = route.cumulativeMeters[segmentIndex]!;
  const segmentLength = route.cumulativeMeters[segmentIndex + 1]! - segmentStart;
  const segmentProgress =
    segmentLength === 0 ? 1 : Math.min(1, (targetMeters - segmentStart) / segmentLength);
  const position: LatLngTuple = [
    start[0] + (end[0] - start[0]) * segmentProgress,
    start[1] + (end[1] - start[1]) * segmentProgress,
  ];

  return {
    position,
    trail: [...route.points.slice(0, segmentIndex + 1), position],
  };
}

interface Props {
  origin: string;
  destination: string;
  simulateMovement?: boolean;
}

export function OpenStreetMapRoute({ origin, destination, simulateMovement = false }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState(false);
  const originCoordinates = coordinatesForPlace(origin);
  const destinationCoordinates = coordinatesForPlace(destination);
  const routeCoordinates = roadCorridorForPlaces(origin, destination);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let map: L.Map | undefined;
    let resizeObserver: ResizeObserver | undefined;
    let animationFrame: number | null = null;

    const initializeMap = (): void => {
      if (!container.clientWidth || !container.clientHeight) return;
      if (map) {
        map.invalidateSize({ pan: false });
        return;
      }

      map = L.map(container, { scrollWheelZoom: false });
      const primary = getComputedStyle(container).getPropertyValue('--primary').trim();
      const surface = getComputedStyle(container).getPropertyValue('--surface').trim();
      const locations = [
        { name: origin, coordinates: routeCoordinates?.[0] ?? originCoordinates },
        { name: destination, coordinates: routeCoordinates?.at(-1) ?? destinationCoordinates },
      ].filter(
        (location): location is { name: string; coordinates: LatLngTuple } =>
          location.coordinates !== null,
      );

      const tileLayer = L.tileLayer(TILE_URL, {
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors',
        maxZoom: 19,
      }).addTo(map);

      tileLayer.once('tileload', () => setMapReady(true));
      tileLayer.on('tileerror', () => setMapError(true));

      if (locations.length === 2 && routeCoordinates) {
        const route = L.polyline(routeCoordinates, {
          color: primary,
          dashArray: '6 6',
          opacity: 0.55,
          weight: 4,
        }).addTo(map);
        map.fitBounds(route.getBounds(), { maxZoom: 7, padding: [28, 28] });

        if (simulateMovement) {
          const measuredRoute = measureRoute(routeCoordinates);
          const { position: startPosition } = positionAlongRoute(measuredRoute, 0);
          const trail = L.polyline([startPosition], {
            color: primary,
            opacity: 0.7,
            weight: 6,
          }).addTo(map);
          const vehicle = L.circleMarker(startPosition, {
            className: 'osm-route__simulated-vehicle',
            color: surface,
            fillColor: primary,
            fillOpacity: 1,
            radius: 8,
            weight: 3,
          })
            .bindTooltip('Simulated demo vehicle · not live GPS', {
              direction: 'top',
              offset: [0, -8],
            })
            .addTo(map);

          if (!(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)) {
            let startedAt: number | null = null;
            const animate = (timestamp: number): void => {
              startedAt ??= timestamp;
              const progress = ((timestamp - startedAt) % SIMULATION_LOOP_MS) / SIMULATION_LOOP_MS;
              const { position, trail: trailPoints } = positionAlongRoute(measuredRoute, progress);
              vehicle.setLatLng(position);
              trail.setLatLngs(trailPoints);
              animationFrame = window.requestAnimationFrame(animate);
            };
            animationFrame = window.requestAnimationFrame(animate);
          }
        }
      } else if (locations.length === 2) {
        map.fitBounds(L.latLngBounds(locations.map((location) => location.coordinates)), {
          maxZoom: 7,
          padding: [28, 28],
        });
      } else if (locations.length === 1) {
        map.setView(locations[0]!.coordinates, 8);
      } else {
        map.setView(DEFAULT_CENTER, DEFAULT_ZOOM);
      }

      locations.forEach((location) => {
        L.circleMarker(location.coordinates, {
          color: surface,
          fillColor: primary,
          fillOpacity: 1,
          radius: 8,
          weight: 3,
        })
          .bindTooltip(location.name, { direction: 'top', offset: [0, -8], permanent: true })
          .addTo(map!);
      });

      map.invalidateSize({ pan: false });
    };

    initializeMap();
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(initializeMap);
      resizeObserver.observe(container);
    }

    return () => {
      resizeObserver?.disconnect();
      if (animationFrame !== null) window.cancelAnimationFrame(animationFrame);
      map?.remove();
    };
  }, [
    destination,
    destinationCoordinates,
    origin,
    originCoordinates,
    routeCoordinates,
    simulateMovement,
  ]);

  return (
    <div
      className="osm-route"
      data-simulated={simulateMovement && routeCoordinates ? true : undefined}
    >
      <div
        ref={containerRef}
        className="corridor-map__leaflet"
        data-testid="osm-map"
        role="region"
        aria-label={`OpenStreetMap map: ${origin} to ${destination}`}
      >
        {mapError ? (
          <p className="corridor-map__map-message" role="alert">
            Map tiles could not load. Check your connection and try again.
          </p>
        ) : !mapReady ? (
          <p className="corridor-map__map-message" role="status">
            Loading OpenStreetMap…
          </p>
        ) : null}
      </div>
      {!routeCoordinates && (
        <p className="corridor-map__map-note" role="status">
          Road-following route is not configured for this border-to-destination corridor.
        </p>
      )}
    </div>
  );
}
