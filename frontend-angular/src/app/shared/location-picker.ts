import {
  Component,
  ElementRef,
  OnDestroy,
  afterNextRender,
  effect,
  model,
  signal,
  viewChild,
} from '@angular/core';
import * as L from 'leaflet';
import { GeoPoint } from '../core/report.models';

/** Plaza de Armas de Trujillo: punto inicial del mapa. */
const TRUJILLO: L.LatLngTuple = [-8.1116, -79.0287];

@Component({
  selector: 'app-location-picker',
  template: `
    <div class="picker-actions">
      <button type="button" class="btn-secondary" (click)="useMyLocation()" [disabled]="locating()">
        {{ locating() ? 'Buscando tu ubicación…' : 'Usar mi ubicación actual' }}
      </button>
      <span class="picker-hint">o toca el mapa donde ocurre la incidencia</span>
    </div>
    @if (geoError()) {
      <p class="field-error" role="alert">{{ geoError() }}</p>
    }
    <div #mapEl class="map" role="application" aria-label="Mapa para marcar la ubicación del incidente"></div>
    <p class="picker-coords" aria-live="polite">
      @if (value(); as point) {
        Ubicación marcada: {{ point.latitude.toFixed(5) }}, {{ point.longitude.toFixed(5) }}
      } @else {
        Aún no marcaste la ubicación.
      }
    </p>
  `,
})
export class LocationPicker implements OnDestroy {
  readonly value = model<GeoPoint | null>(null);
  protected readonly locating = signal(false);
  protected readonly geoError = signal<string | null>(null);

  private readonly mapEl = viewChild.required<ElementRef<HTMLDivElement>>('mapEl');
  private map?: L.Map;
  private marker?: L.Marker;

  constructor() {
    afterNextRender(() => this.initMap());

    effect(() => {
      const point = this.value();
      if (this.map && point) {
        this.placeMarker(point);
      }
    });
  }

  protected useMyLocation(): void {
    if (!('geolocation' in navigator)) {
      this.geoError.set('Tu navegador no permite obtener la ubicación. Marca el punto en el mapa.');
      return;
    }
    this.locating.set(true);
    this.geoError.set(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        this.locating.set(false);
        const point = { latitude: position.coords.latitude, longitude: position.coords.longitude };
        this.value.set(point);
        this.map?.setView([point.latitude, point.longitude], 17);
      },
      (error) => {
        this.locating.set(false);
        this.geoError.set(
          error.code === error.PERMISSION_DENIED
            ? 'No diste permiso para usar tu ubicación. Marca el punto en el mapa.'
            : 'No se pudo obtener tu ubicación. Marca el punto en el mapa.',
        );
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    );
  }

  private initMap(): void {
    const start = this.value();
    this.map = L.map(this.mapEl().nativeElement, { zoomControl: true }).setView(
      start ? [start.latitude, start.longitude] : TRUJILLO,
      start ? 17 : 14,
    );

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(this.map);

    this.map.on('click', (event: L.LeafletMouseEvent) => {
      this.value.set({ latitude: event.latlng.lat, longitude: event.latlng.lng });
    });

    if (start) {
      this.placeMarker(start);
    }
  }

  private placeMarker(point: GeoPoint): void {
    const latLng: L.LatLngTuple = [point.latitude, point.longitude];
    if (!this.marker) {
      this.marker = L.marker(latLng, {
        draggable: true,
        keyboard: true,
        title: 'Ubicación del incidente',
        icon: L.divIcon({ className: 'pin', html: '<span></span>', iconSize: [28, 28], iconAnchor: [14, 28] }),
      }).addTo(this.map!);
      this.marker.on('dragend', () => {
        const p = this.marker!.getLatLng();
        this.value.set({ latitude: p.lat, longitude: p.lng });
      });
    } else {
      this.marker.setLatLng(latLng);
    }
  }

  ngOnDestroy(): void {
    this.map?.remove();
  }
}
